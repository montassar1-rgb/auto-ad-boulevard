import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { GOVERNORATE_NAMES, delegationsOf } from "@/lib/governorates";

export type ServiceListing = Tables<"service_listings">;

/** The nine service categories; the stored value never changes once ads use it. */
export const SERVICE_CATEGORIES = [
  {
    value: "diagnostic-inspection",
    label: "Diagnostic & Inspection Automobile",
    description: "Identifiez les anomalies de votre véhicule et anticipez les pannes.",
  },
  {
    value: "pieces-de-rechange",
    label: "Pièces de rechange",
    description: "Vente de pièces de rechange pour votre voiture.",
  },
  {
    value: "import-voiture",
    label: "Import Voiture",
    description: "Faites-vous accompagner pour importer votre voiture en Tunisie.",
  },
  {
    value: "lavage-entretien",
    label: "Lavage & Entretien",
    description: "Un nettoyage professionnel adapté à vos besoins.",
  },
  {
    value: "carrosserie-peinture",
    label: "Carrosserie & Peinture",
    description: "Réparations de carrosserie et travaux de peinture.",
  },
  {
    value: "pneus-jantes",
    label: "Pneus et jantes",
    description: "Réparation et remplacement des pneus et des jantes.",
  },
  {
    value: "assurance-leasing",
    label: "Assurance et leasing",
    description: "Assurance et leasing des voitures.",
  },
  {
    value: "mecanique-electrique",
    label: "Mécanique & Électrique",
    description: "Réparation mécanique et électrique.",
  },
  {
    value: "location-voitures",
    label: "Location de voitures",
    description: "Sociétés de location de voitures.",
  },
] as const;

const CATEGORY_VALUES: readonly string[] = SERVICE_CATEGORIES.map((c) => c.value);

export function serviceCategoryLabel(value: string): string {
  return SERVICE_CATEGORIES.find((c) => c.value === value)?.label ?? value;
}

export const SERVICE_STATUSES = [
  { value: "pending", label: "En attente de validation" },
  { value: "active", label: "En ligne" },
  { value: "rejected", label: "Refusée" },
  { value: "suspended", label: "Suspendue" },
];

export type ServiceSearch = {
  categorie?: string;
  ville?: string;
  delegation?: string;
  page?: number;
};

/** Unknown values are dropped; a delegation only counts inside its own governorate. */
export function parseServiceSearch(search: Record<string, unknown>): ServiceSearch {
  const text = (key: string) => {
    const value = search[key];
    return typeof value === "string" ? value.trim() : "";
  };
  const result: ServiceSearch = {};
  const category = text("categorie");
  if (CATEGORY_VALUES.includes(category)) result.categorie = category;
  const city = text("ville");
  if (GOVERNORATE_NAMES.includes(city)) {
    result.ville = city;
    const delegation = text("delegation");
    if (delegationsOf(city).includes(delegation)) result.delegation = delegation;
  }
  const page = Math.floor(Number(search["page"]));
  if (Number.isFinite(page) && page > 1) result.page = page;
  return result;
}

export const serviceFormSchema = z
  .object({
    category: z.string().refine((v) => CATEGORY_VALUES.includes(v), "Choisissez une catégorie"),
    title: z
      .string()
      .trim()
      .min(3, "Le titre doit compter au moins 3 caractères")
      .max(120, "Le titre ne peut pas dépasser 120 caractères"),
    description: z
      .string()
      .trim()
      .min(20, "Décrivez votre service en 20 caractères au moins")
      .max(4000, "La description ne peut pas dépasser 4000 caractères"),
    city: z.string().refine((v) => GOVERNORATE_NAMES.includes(v), "Choisissez une ville"),
    delegation: z.string().trim().optional(),
    address: z.string().trim().max(200, "L'adresse ne peut pas dépasser 200 caractères"),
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
    return { ...data, delegation: delegation || null };
  });

/** A Tunisian number of 8 digits gets the 216 prefix; a number written with its prefix is kept. */
export function whatsappLink(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits.length === 8 ? `216${digits}` : digits}`;
}

export const SERVICE_PAGE_SIZE = 12;

const SERVICE_CARD_COLUMNS =
  "id,title,category,provider_name,city,delegation,phone,images,description,created_at" as const;

export function servicesQueryOptions(search: ServiceSearch) {
  const page = search.page ?? 1;
  return queryOptions({
    queryKey: [
      "services",
      "list",
      search.categorie ?? "",
      search.ville ?? "",
      search.delegation ?? "",
      page,
    ],
    queryFn: async () => {
      let query = supabase
        .from("service_listings")
        .select(SERVICE_CARD_COLUMNS, { count: "exact" })
        .eq("status", "active");
      if (search.categorie) query = query.eq("category", search.categorie);
      if (search.ville) query = query.eq("city", search.ville);
      if (search.delegation) query = query.eq("delegation", search.delegation);
      const { data, error, count } = await query
        .order("created_at", { ascending: false })
        .order("id")
        .range((page - 1) * SERVICE_PAGE_SIZE, page * SERVICE_PAGE_SIZE - 1);
      if (error) {
        // A page past the last one is an empty page, not a failure.
        if (error.code === "PGRST103") return { items: [], count: 0 };
        throw new Error(error.message);
      }
      return { items: data, count: count ?? data.length };
    },
  });
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Reads what the current visitor may see: an online ad, or the reader's own, or any for the administrator. */
export function serviceQueryOptions(id: string) {
  return queryOptions({
    queryKey: ["services", "detail", id],
    queryFn: async (): Promise<ServiceListing> => {
      if (!UUID.test(id)) throw notFound();
      const { data, error } = await supabase
        .from("service_listings")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) throw notFound();
      return data;
    },
  });
}
