import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Listing = Tables<"listings">;
export type Profile = Tables<"profiles">;

type Option = { value: string; label: string };

export const BRANDS = [
  "Audi",
  "BMW",
  "Chery",
  "Citroën",
  "Dacia",
  "Fiat",
  "Ford",
  "Hyundai",
  "Isuzu",
  "Kia",
  "Mercedes-Benz",
  "MG",
  "Nissan",
  "Opel",
  "Peugeot",
  "Renault",
  "Seat",
  "Skoda",
  "Suzuki",
  "Toyota",
  "Volkswagen",
  "Autre",
];

export const FUELS: Option[] = [
  { value: "essence", label: "Essence" },
  { value: "diesel", label: "Diesel" },
  { value: "hybride", label: "Hybride" },
  { value: "electrique", label: "Électrique" },
  { value: "gpl", label: "GPL" },
];

export const GEARBOXES: Option[] = [
  { value: "manuelle", label: "Manuelle" },
  { value: "automatique", label: "Automatique" },
];

export const SELLER_TYPES: Option[] = [
  { value: "particulier", label: "Particulier" },
  { value: "garage", label: "Professionnel" },
];

export function optionLabel(options: Option[], value: string): string {
  return options.find((o) => o.value === value)?.label ?? value;
}

const numberFormat = new Intl.NumberFormat("fr-FR");
const dateFormat = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function group(n: number): string {
  // A plain space keeps the text identical on the server and in every browser.
  return numberFormat.format(n).replace(/\s/g, " ");
}

export function formatPrice(price: number): string {
  return `${group(price)} DT`;
}

export function formatKm(km: number): string {
  return `${group(km)} km`;
}

export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

export const PAGE_SIZE = 12;

export type ListingSearch = {
  q?: string;
  marque?: string;
  vendeur?: string;
  carburant?: string;
  prixMin?: number;
  prixMax?: number;
  boite?: string;
  anneeMin?: number;
  kmMax?: number;
  ville?: string;
  tri?: string;
  page?: number;
};

export function parseListingSearch(s: Record<string, unknown>): ListingSearch {
  const out: ListingSearch = {};
  const q = s["q"];
  if (typeof q === "string" && q.trim()) out.q = q.trim().slice(0, 60);
  const marque = s["marque"];
  if (typeof marque === "string" && BRANDS.includes(marque)) out.marque = marque;
  const vendeur = s["vendeur"];
  if (typeof vendeur === "string" && SELLER_TYPES.some((o) => o.value === vendeur))
    out.vendeur = vendeur;
  const carburant = s["carburant"];
  if (typeof carburant === "string" && FUELS.some((o) => o.value === carburant))
    out.carburant = carburant;
  const boite = s["boite"];
  if (typeof boite === "string" && GEARBOXES.some((o) => o.value === boite)) out.boite = boite;
  const ville = s["ville"];
  if (typeof ville === "string" && ville.trim()) out.ville = ville.trim().slice(0, 60);
  const tri = s["tri"];
  if (tri === "prix-croissant" || tri === "prix-decroissant") out.tri = tri;
  for (const key of ["prixMin", "anneeMin", "kmMax"] as const) {
    const value = Number(s[key]);
    if (Number.isFinite(value) && value > 0) out[key] = Math.floor(value);
  }
  const prixMax = Number(s["prixMax"]);
  if (Number.isFinite(prixMax) && prixMax > 0) out.prixMax = Math.floor(prixMax);
  const page = Number(s["page"]);
  if (Number.isInteger(page) && page > 1) out.page = page;
  return out;
}

export function listingsQueryOptions(search: ListingSearch) {
  return queryOptions({
    queryKey: ["listings", "list", search],
    queryFn: async (): Promise<{ items: Listing[]; count: number }> => {
      const page = search.page ?? 1;
      let query = supabase.from("listings").select("*", { count: "exact" }).eq("status", "active");
      if (search.marque) query = query.eq("brand", search.marque);
      if (search.vendeur) query = query.eq("seller_type", search.vendeur);
      if (search.carburant) query = query.eq("fuel", search.carburant);
      if (search.boite) query = query.eq("gearbox", search.boite);
      if (search.anneeMin) query = query.gte("year", search.anneeMin);
      if (search.kmMax) query = query.lte("mileage", search.kmMax);
      if (search.ville) query = query.ilike("city", search.ville.replace(/[%_]/g, ""));
      if (search.prixMin) query = query.gte("price", search.prixMin);
      if (search.prixMax) query = query.lte("price", search.prixMax);
      if (search.q) {
        const term = search.q.replace(/[^\p{L}\p{N} -]/gu, " ").trim();
        if (term) {
          query = query.or(
            `title.ilike.%${term}%,brand.ilike.%${term}%,model.ilike.%${term}%,city.ilike.%${term}%`,
          );
        }
      }
      const { data, error, count } = await query
        .order(search.tri ? "price" : "created_at", { ascending: search.tri === "prix-croissant" })
        .order("id")
        .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
      if (error) {
        // Asking for a page past the last one is not a failure: show it as empty.
        if (error.code === "PGRST103") return { items: [], count: 0 };
        throw new Error(error.message);
      }
      return { items: data, count: count ?? data.length };
    },
  });
}

export const latestListingsQueryOptions = queryOptions({
  queryKey: ["listings", "latest"],
  queryFn: async (): Promise<Listing[]> => {
    const { data, error } = await supabase
      .from("listings")
      .select("*")
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .order("id")
      .limit(8);
    if (error) throw new Error(error.message);
    return data;
  },
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function listingQueryOptions(id: string) {
  return queryOptions({
    queryKey: ["listings", "detail", id],
    queryFn: async (): Promise<Listing> => {
      if (!UUID.test(id)) throw notFound();
      const { data, error } = await supabase
        .from("listings")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) throw notFound();
      return data;
    },
  });
}

const phone = z
  .string()
  .trim()
  .regex(/^\+?[\d ]{6,19}$/, "Numéro de téléphone invalide");
const city = z.string().trim().min(2, "Indiquez la ville").max(60, "Ville trop longue");

export const MAX_PHOTOS = 6;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export const listingFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Le titre doit faire au moins 5 caractères")
    .max(100, "Le titre est trop long"),
  brand: z.string().refine((b) => BRANDS.includes(b), "Choisissez une marque"),
  model: z.string().trim().min(1, "Indiquez le modèle").max(60, "Modèle trop long"),
  year: z.coerce
    .number("Année invalide")
    .int("Année invalide")
    .min(1950, "Année invalide")
    .max(2100, "Année invalide"),
  mileage: z.coerce
    .number("Kilométrage invalide")
    .int("Kilométrage invalide")
    .min(0, "Kilométrage invalide")
    .max(2_000_000, "Kilométrage invalide"),
  fuel: z.string().refine((f) => FUELS.some((o) => o.value === f), "Choisissez le carburant"),
  gearbox: z
    .string()
    .refine((g) => GEARBOXES.some((o) => o.value === g), "Choisissez la boîte de vitesses"),
  price: z.coerce
    .number("Prix invalide")
    .int("Le prix doit être un nombre entier")
    .positive("Le prix doit être supérieur à 0")
    .max(99_999_999, "Prix trop élevé"),
  city,
  phone,
  description: z.string().trim().max(3000, "Description trop longue (3000 caractères max)"),
});

export const profileFormSchema = z.object({
  account_type: z
    .string()
    .refine((t) => SELLER_TYPES.some((o) => o.value === t), "Choisissez le type de compte"),
  display_name: z.string().trim().min(2, "Indiquez un nom").max(80, "Nom trop long"),
  phone,
  city,
});

export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Vérifiez les informations saisies";
}
