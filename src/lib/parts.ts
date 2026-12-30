import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { GOVERNORATE_NAMES, delegationsOf } from "@/lib/governorates";
import { BRANDS, modelsForBrand } from "@/lib/vehicle-models";

export type PartListing = Tables<"part_listings">;
export type PartCategory = Pick<Tables<"part_categories">, "value" | "label" | "parent" | "position">;
export type PartFamily = PartCategory & { children: PartCategory[] };

export const PART_CONDITIONS = [
  { value: "neuf", label: "Neuf" },
  { value: "occasion", label: "Occasion" },
];

export const PART_STATUSES = [
  { value: "pending", label: "En attente de validation" },
  { value: "active", label: "En ligne" },
  { value: "rejected", label: "Refusée" },
  { value: "suspended", label: "Suspendue" },
];

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const VIN = /^[A-HJ-NPR-Z0-9]{17}$/;
/** Characters of a VIN that describe the manufacturer and the vehicle type. */
export const VIN_TYPE_LENGTH = 8;

/** A VIN as it is stored: upper case, without spaces or hyphens. */
export function normalizeVin(value: string): string {
  return value.toUpperCase().replace(/[\s-]/g, "");
}

/** 17 letters and digits; the letters I, O and Q never appear in a VIN. */
export function isVin(value: string): boolean {
  return VIN.test(value);
}

/** Families in their order, each with its sub-categories. */
export function partFamilies(categories: readonly PartCategory[]): PartFamily[] {
  const byPosition = (a: PartCategory, b: PartCategory) =>
    a.position - b.position || a.label.localeCompare(b.label, "fr");
  return categories
    .filter((c) => c.parent === null)
    .sort(byPosition)
    .map((family) => ({
      ...family,
      children: categories.filter((c) => c.parent === family.value).sort(byPosition),
    }));
}

export function partCategoryLabel(value: string, categories?: readonly PartCategory[]): string {
  return categories?.find((c) => c.value === value)?.label ?? value;
}

export function partConditionLabel(value: string): string {
  return PART_CONDITIONS.find((c) => c.value === value)?.label ?? value;
}

export type PartSearch = {
  categorie?: string;
  sous?: string;
  etat?: string;
  marque?: string;
  modele?: string;
  moteur?: string;
  annee?: number;
  ville?: string;
  delegation?: string;
  q?: string;
  vin?: string;
  page?: number;
};

/** Keeps what a keyword search may contain: letters, digits, spaces and . _ / - */
export function cleanKeyword(value: string): string {
  return value
    .replace(/[^\p{L}\p{N} ._/-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

/** A motorisation as it is stored: single spaces, 60 characters at most. */
export function cleanEngine(value: string): string {
  return value.replace(/\s+/g, " ").trim().slice(0, 60);
}

/** Unknown values are dropped; a model only counts for its brand, a delegation for its governorate. */
export function parsePartSearch(search: Record<string, unknown>): PartSearch {
  const text = (key: string) => {
    const value = search[key];
    return typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
  };
  const result: PartSearch = {};
  const category = text("categorie");
  if (SLUG.test(category)) {
    result.categorie = category;
    const sub = text("sous");
    if (SLUG.test(sub)) result.sous = sub;
  }
  const condition = text("etat");
  if (PART_CONDITIONS.some((c) => c.value === condition)) result.etat = condition;
  const brand = text("marque");
  if (BRANDS.includes(brand)) {
    result.marque = brand;
    const model = text("modele");
    if (modelsForBrand(brand).includes(model)) {
      result.modele = model;
      // A motorisation only narrows a chosen model.
      const engine = cleanEngine(text("moteur"));
      if (engine) result.moteur = engine;
    }
  }
  const year = Math.floor(Number(text("annee")));
  if (year >= 1950 && year <= 2100) result.annee = year;
  const city = text("ville");
  if (GOVERNORATE_NAMES.includes(city)) {
    result.ville = city;
    const delegation = text("delegation");
    if (delegationsOf(city).includes(delegation)) result.delegation = delegation;
  }
  const keyword = cleanKeyword(text("q"));
  if (keyword.length >= 2) result.q = keyword;
  const vin = normalizeVin(text("vin"));
  if (isVin(vin)) result.vin = vin;
  const page = Math.floor(Number(search["page"]));
  if (Number.isFinite(page) && page > 1) result.page = page;
  return result;
}

const optionalNumber = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .optional()
    .transform((value, context) => {
      if (!value) return null;
      const number = Number(value.replace(/\s/g, ""));
      if (!Number.isInteger(number) || number < min || number > max) {
        context.addIssue({ code: "custom", message: label });
        return z.NEVER;
      }
      return number;
    });

export const partFormSchema = z
  .object({
    category: z.string().regex(SLUG, "Choisissez une catégorie"),
    subcategory: z.string().regex(SLUG, "Choisissez une sous-catégorie"),
    title: z
      .string()
      .trim()
      .min(3, "Le titre doit compter au moins 3 caractères")
      .max(120, "Le titre ne peut pas dépasser 120 caractères"),
    description: z
      .string()
      .trim()
      .min(10, "Décrivez la pièce en 10 caractères au moins")
      .max(4000, "La description ne peut pas dépasser 4000 caractères"),
    condition: z
      .string()
      .refine((v) => PART_CONDITIONS.some((c) => c.value === v), "Indiquez si la pièce est neuve ou d'occasion"),
    reference: z.string().trim().max(60, "La référence ne peut pas dépasser 60 caractères").default(""),
    brand: z
      .string()
      .default("")
      .refine((v) => v === "" || BRANDS.includes(v), "Choisissez une marque dans la liste"),
    model: z.string().trim().max(60, "Le modèle ne peut pas dépasser 60 caractères").default(""),
    engine: z
      .string()
      .default("")
      .transform(cleanEngine)
      .refine((v) => v.length <= 60, "La motorisation ne peut pas dépasser 60 caractères"),
    year: optionalNumber("Saisissez une année valide", 1950, new Date().getFullYear() + 1),
    vin: z
      .string()
      .default("")
      .transform(normalizeVin)
      .refine((v) => v === "" || isVin(v), "Le VIN compte 17 lettres et chiffres, sans I, O ni Q"),
    price: optionalNumber("Saisissez un prix valide en dinars", 1, 100_000_000),
    city: z.string().refine((v) => GOVERNORATE_NAMES.includes(v), "Choisissez une ville"),
    delegation: z.string().trim().optional(),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9 ]{8,20}$/, "Saisissez un numéro de téléphone valide"),
  })
  .transform((data, context) => {
    const delegation = data.delegation ?? "";
    if (delegation && !delegationsOf(data.city).includes(delegation)) {
      context.addIssue({ code: "custom", message: "Cette délégation n'appartient pas à la ville choisie" });
      return z.NEVER;
    }
    // A model without its brand says nothing about the vehicle.
    const model = data.brand ? data.model : "";
    // A motorisation only describes a named model.
    return { ...data, model, engine: model ? data.engine : "", delegation: delegation || null };
  });

export function formatPartPrice(price: number | null): string {
  return price === null ? "Prix sur demande" : `${price.toLocaleString("fr-FR").replace(/\u202f/g, " ")} DT`;
}

/** The vehicle a part fits, as the seller described it; empty when nothing was given. */
export function partVehicle(part: { brand: string; model: string; year: number | null }): string {
  return [part.brand, part.model, part.year ? String(part.year) : ""].filter(Boolean).join(" ");
}

export const PART_PAGE_SIZE = 12;

export const partCategoriesQueryOptions = queryOptions({
  queryKey: ["part-categories"],
  staleTime: 60 * 60 * 1000,
  queryFn: async (): Promise<PartCategory[]> => {
    const { data, error } = await supabase
      .from("part_categories")
      .select("value,label,parent,position")
      .order("position")
      .order("value")
      .limit(1000);
    if (error) throw new Error(error.message);
    return data;
  },
});

const PART_CARD_COLUMNS =
  "id,title,category,subcategory,condition,reference,brand,model,engine,year,price,seller_name,seller_type,city,delegation,images,created_at" as const;

export function partsQueryOptions(search: PartSearch) {
  const page = search.page ?? 1;
  return queryOptions({
    queryKey: ["parts", "list", search],
    queryFn: async () => {
      let query = supabase
        .from("part_listings")
        .select(PART_CARD_COLUMNS, { count: "exact" })
        .eq("status", "active");
      if (search.categorie) query = query.eq("category", search.categorie);
      if (search.sous) query = query.eq("subcategory", search.sous);
      if (search.etat) query = query.eq("condition", search.etat);
      if (search.marque) query = query.eq("brand", search.marque);
      if (search.modele) query = query.eq("model", search.modele);
      if (search.moteur) query = query.eq("engine", search.moteur);
      if (search.annee) query = query.eq("year", search.annee);
      if (search.ville) query = query.eq("city", search.ville);
      if (search.delegation) query = query.eq("delegation", search.delegation);
      // Vehicles of the same type share the first characters of their VIN.
      if (search.vin) query = query.like("vin", `${search.vin.slice(0, VIN_TYPE_LENGTH)}%`);
      if (search.q) query = query.or(`title.ilike."%${search.q}%",reference.ilike."%${search.q}%"`);
      const { data, error, count } = await query
        .order("created_at", { ascending: false })
        .order("id")
        .range((page - 1) * PART_PAGE_SIZE, page * PART_PAGE_SIZE - 1);
      if (error) {
        // A page past the last one is an empty page, not a failure.
        if (error.code === "PGRST103") return { items: [], count: 0 };
        throw new Error(error.message);
      }
      return { items: data, count: count ?? data.length };
    },
  });
}

/** The motorisations offered for one model: its new-car versions, oldest first, then those sellers gave on online ads. */
export function mergeEngines(versions: string[], fromAds: string[]): string[] {
  return [...new Set([...versions, ...fromAds].map(cleanEngine).filter(Boolean))];
}

/** The motorisations of one model: the versions of the new-car catalogue and those of the online ads. */
export function partEnginesQueryOptions(brand: string, model: string) {
  return queryOptions({
    queryKey: ["parts", "engines", brand, model],
    enabled: brand !== "" && model !== "",
    queryFn: async (): Promise<string[]> => {
      const versions = await supabase
        .from("new_car_versions")
        .select("name, new_cars!inner(brand, model)")
        .eq("new_cars.brand", brand)
        .eq("new_cars.model", model)
        .order("created_at")
        .order("name")
        .limit(200);
      if (versions.error) throw new Error(versions.error.message);
      const { data, error } = await supabase
        .from("part_listings")
        .select("engine")
        .eq("status", "active")
        .eq("brand", brand)
        .eq("model", model)
        .neq("engine", "")
        .order("engine")
        .limit(1000);
      if (error) throw new Error(error.message);
      return mergeEngines(
        versions.data.map((row) => row.name),
        data.map((row) => row.engine),
      );
    },
  });
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Reads what the current visitor may see: an online ad, or the reader's own, or any for the administrator. */
export function partQueryOptions(id: string) {
  return queryOptions({
    queryKey: ["parts", "detail", id],
    queryFn: async (): Promise<PartListing> => {
      if (!UUID.test(id)) throw notFound();
      const { data, error } = await supabase.from("part_listings").select("*").eq("id", id).maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) throw notFound();
      return data;
    },
  });
}
