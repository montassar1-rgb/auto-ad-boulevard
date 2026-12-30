import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { EXPORT_COUNTRIES } from "@/lib/export-countries";
import { BRANDS } from "@/lib/vehicle-models";
import { delegationsOf } from "@/lib/governorates";

export { BRANDS };

export type Listing = Tables<"listings">;

// Lists only read what a card shows; the description and the technical fields stay on the detail page.
export const LISTING_CARD_COLUMNS =
  "id,ref,images,seller_type,title,price,currency,year,condition,mileage,fuel,city,origin_country,seller_name,featured_until,urgent_until";
export type ListingCardData = Pick<
  Listing,
  | "id"
  | "ref"
  | "images"
  | "seller_type"
  | "title"
  | "price"
  | "currency"
  | "year"
  | "condition"
  | "mileage"
  | "fuel"
  | "city"
  | "origin_country"
  | "seller_name"
  | "featured_until"
  | "urgent_until"
>;
export type Profile = Tables<"profiles">;

type Option = { value: string; label: string };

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

export const VEHICLE_COLORS: Option[] = [
  "Blanc",
  "Noir",
  "Gris",
  "Argent",
  "Bleu",
  "Rouge",
  "Vert",
  "Beige",
  "Marron",
  "Jaune",
  "Orange",
  "Violet",
  "Autre",
].map((value) => ({ value, label: value }));

export const USED_BODY_TYPES: Option[] = [
  { value: "citadine", label: "Citadine" },
  { value: "compact", label: "Compact" },
  { value: "berline", label: "Berline" },
  { value: "suv", label: "SUV / 4×4" },
  { value: "break", label: "Break" },
  { value: "coupe", label: "Coupé" },
  { value: "cabriolet", label: "Cabriolet" },
  { value: "monospace", label: "Monospace" },
  { value: "utilitaire", label: "Utilitaire" },
  { value: "pick-up", label: "Pick-up" },
  { value: "autre", label: "Autre" },
];

export const SELLER_TYPES: Option[] = [
  { value: "particulier", label: "Particulier" },
  { value: "garage", label: "Professionnel" },
];

// Export professionals sell from abroad and appear only in the « Voiture Export » section.
export const ACCOUNT_TYPES: Option[] = [
  ...SELLER_TYPES,
  { value: "export", label: "Professionnel export" },
];

// Service accounts are independent of car-seller accounts: they only publish service ads.
export const SERVICE_ACCOUNT_TYPES: Option[] = [
  { value: "service_particulier", label: "Services auto — Particulier" },
  { value: "service_pro", label: "Services auto — Professionnel" },
];

export const ALL_ACCOUNT_TYPES: Option[] = [...ACCOUNT_TYPES, ...SERVICE_ACCOUNT_TYPES];

export function isServiceAccount(type: string | null | undefined): boolean {
  return SERVICE_ACCOUNT_TYPES.some((o) => o.value === type);
}

export const CONDITIONS: Option[] = [
  { value: "occasion", label: "Occasion" },
  { value: "neuf", label: "Neuf" },
];

export const LISTING_STATUSES: Option[] = [
  { value: "pending", label: "En attente de validation" },
  { value: "active", label: "En ligne" },
  { value: "sold", label: "Vendue" },
  { value: "rejected", label: "Refusée" },
  { value: "suspended", label: "Suspendue" },
];

// A seller only switches a validated listing between online and sold; the administrator decides the rest.
export function sellerCanToggleSold(status: string): boolean {
  return status === "active" || status === "sold";
}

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

// Export professionals price in the currency of their choice; every other listing is in dinars.
export const CURRENCIES: Option[] = [
  { value: "TND", label: "Dinar tunisien (DT)" },
  { value: "EUR", label: "Euro (€)" },
  { value: "USD", label: "Dollar ($)" },
];

const CURRENCY_SIGNS: Record<string, string> = { TND: "DT", EUR: "€", USD: "$" };

export function formatPrice(price: number, currency = "TND"): string {
  return `${group(price)} ${CURRENCY_SIGNS[currency] ?? "DT"}`;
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
  anneeMax?: number;
  kmMin?: number;
  modele?: string;
  couleur?: string;
  carrosserie?: string;
  cylindreeMin?: number;
  cylindreeMax?: number;
  puissanceMin?: number;
  puissanceMax?: number;
  kmMax?: number;
  ville?: string;
  delegation?: string;
  tri?: string;
  page?: number;
  batterie?: string;
  recharge_ac?: string;
  recharge_dc?: string;
};

const LISTING_SORTS: Record<string, { column: "price" | "year" | "mileage"; ascending: boolean }> = {
  "prix-croissant": { column: "price", ascending: true },
  "prix-decroissant": { column: "price", ascending: false },
  "annee-recent": { column: "year", ascending: false },
  "km-croissant": { column: "mileage", ascending: true },
};

// Newest first unless the visitor picked another order.
export function listingOrder(tri: string | undefined): {
  column: "price" | "year" | "mileage" | "created_at";
  ascending: boolean;
} {
  return (tri ? LISTING_SORTS[tri] : undefined) ?? { column: "created_at", ascending: false };
}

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
  const delegation = s["delegation"];
  if (
    out.ville &&
    typeof delegation === "string" &&
    delegationsOf(out.ville).includes(delegation.trim())
  )
    out.delegation = delegation.trim();
  // Models such as 208 arrive from the address as numbers.
  const modele = typeof s["modele"] === "number" ? String(s["modele"]) : s["modele"];
  if (typeof modele === "string" && modele.trim() && modele !== "tous")
    out.modele = modele.trim().slice(0, 60);
  for (const [key, options] of [
    ["couleur", VEHICLE_COLORS],
    ["carrosserie", USED_BODY_TYPES],
  ] as const) {
    const value = s[key];
    if (typeof value === "string" && options.some((o) => o.value === value)) out[key] = value;
  }
  const tri = s["tri"];
  if (typeof tri === "string" && tri in LISTING_SORTS) out.tri = tri;
  for (const key of [
    "prixMin",
    "anneeMin",
    "anneeMax",
    "kmMin",
    "kmMax",
    "cylindreeMin",
    "cylindreeMax",
    "puissanceMin",
    "puissanceMax",
  ] as const) {
    const value = Number(s[key]);
    if (Number.isFinite(value) && value > 0) out[key] = Math.floor(value);
  }
  const prixMax = Number(s["prixMax"]);
  if (Number.isFinite(prixMax) && prixMax > 0) out.prixMax = Math.floor(prixMax);
  const page = Number(s["page"]);
  if (Number.isInteger(page) && page > 1) out.page = page;
  if (out.carburant === "electrique") {
    for (const key of ["batterie", "recharge_ac", "recharge_dc"] as const) {
      const value = s[key];
      if (typeof value === "string" && value.trim()) out[key] = value.trim();
    }
  }
  return out;
}

export function electricSearchPattern(value: string) {
  return `%${value.replace(/[\\%_]/g, "\\$&")}%`;
}

export function listingsQueryOptions(search: ListingSearch) {
  return queryOptions({
    queryKey: ["listings", "list", search],
    queryFn: async (): Promise<{ items: ListingCardData[]; count: number }> => {
      const page = search.page ?? 1;
      let query = supabase
        .from("listings")
        .select(LISTING_CARD_COLUMNS, { count: "exact" })
        .eq("status", "active")
        .neq("seller_type", "export");
      if (search.marque) query = query.eq("brand", search.marque);
      if (search.vendeur) query = query.eq("seller_type", search.vendeur);
      if (search.carburant) query = query.eq("fuel", search.carburant);
      if (search.carburant === "electrique") {
        for (const [key, column] of [
          ["batterie", "battery"],
          ["recharge_ac", "recharge_ac"],
          ["recharge_dc", "recharge_dc"],
        ] as const) {
          const value = search[key];
          if (value) query = query.ilike(column, electricSearchPattern(value));
        }
      }
      if (search.boite) query = query.eq("gearbox", search.boite);
      if (search.modele) query = query.ilike("model", search.modele.replace(/[%_]/g, ""));
      if (search.couleur) query = query.eq("color", search.couleur);
      if (search.carrosserie) query = query.eq("body_type", search.carrosserie);
      if (search.anneeMax) query = query.lte("year", search.anneeMax);
      if (search.kmMin) query = query.gte("mileage", search.kmMin);
      if (search.cylindreeMin) query = query.gte("engine_cc", search.cylindreeMin);
      if (search.cylindreeMax) query = query.lte("engine_cc", search.cylindreeMax);
      if (search.puissanceMin) query = query.gte("fiscal_hp", search.puissanceMin);
      if (search.puissanceMax) query = query.lte("fiscal_hp", search.puissanceMax);
      if (search.anneeMin) query = query.gte("year", search.anneeMin);
      if (search.kmMax) query = query.lte("mileage", search.kmMax);
      if (search.ville) query = query.ilike("city", search.ville.replace(/[%_]/g, ""));
      if (
        search.ville &&
        search.delegation &&
        delegationsOf(search.ville).includes(search.delegation)
      )
        query = query.eq("delegation", search.delegation);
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
        .order(listingOrder(search.tri).column, { ascending: listingOrder(search.tri).ascending })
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
  queryFn: async (): Promise<ListingCardData[]> => {
    const { data, error } = await supabase
      .from("listings")
      .select(LISTING_CARD_COLUMNS)
      .eq("status", "active")
      .neq("seller_type", "export")
      .order("created_at", { ascending: false })
      .order("id")
      .limit(8);
    if (error) throw new Error(error.message);
    return data;
  },
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const REF = /^\d{1,15}$/;

// `key` is the listing's UUID or its short public number, as `listingKeyFromParam` reads it from an address.
export function listingQueryOptions(key: string) {
  return queryOptions({
    queryKey: ["listings", "detail", key],
    queryFn: async (): Promise<Listing> => {
      const byId = UUID.test(key);
      if (!byId && !REF.test(key)) throw notFound();
      const query = supabase.from("listings").select("*");
      const { data, error } = await (byId
        ? query.eq("id", key)
        : query.eq("ref", Number(key))
      ).maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) throw notFound();
      return data;
    },
  });
}

type SimilarFields = Pick<Listing, "id" | "brand" | "model" | "body_type" | "price" | "fuel" | "status">;

export function rankSimilarListings<T extends SimilarFields>(current: SimilarFields, candidates: T[]): T[] {
  const score = (item: T) =>
    (item.brand === current.brand ? 8 : 0) +
    (item.brand === current.brand && item.model.toLowerCase() === current.model.toLowerCase()
      ? 8
      : 0) +
    (current.body_type && item.body_type === current.body_type ? 4 : 0) +
    (Math.abs(item.price - current.price) <= current.price * 0.25 ? 2 : 0) +
    (item.fuel === current.fuel ? 1 : 0);
  return [...new Map(candidates.map((item) => [item.id, item])).values()]
    .filter(
      (item) =>
        item.id !== current.id &&
        item.status === "active" &&
        (item.brand === current.brand ||
          (current.body_type && item.body_type === current.body_type) ||
          Math.abs(item.price - current.price) <= current.price * 0.25),
    )
    .sort(
      (a, b) =>
        score(b) - score(a) ||
        Math.abs(a.price - current.price) - Math.abs(b.price - current.price) ||
        a.id.localeCompare(b.id),
    )
    .slice(0, 8);
}

export function similarListingsQueryOptions(listing: Listing) {
  return queryOptions({
    queryKey: ["listings", "similar", listing],
    queryFn: async () => {
      // Export cars and local used cars are two separate sections: suggestions stay in the same one.
      const base = () => {
        const q = supabase
          .from("listings")
          .select("*")
          .eq("status", "active")
          .neq("id", listing.id);
        return listing.seller_type === "export"
          ? q.eq("seller_type", "export")
          : q.neq("seller_type", "export");
      };
      const queries = [
        base()
          .eq("brand", listing.brand)
          .eq("model", listing.model)
          .order("created_at", { ascending: false })
          .order("id")
          .limit(8),
        base()
          .eq("brand", listing.brand)
          .order("created_at", { ascending: false })
          .order("id")
          .limit(8),
        base()
          .gte("price", Math.ceil(listing.price * 0.75))
          .lte("price", Math.floor(listing.price * 1.25))
          .order("price")
          .order("id")
          .limit(8),
      ];
      if (listing.body_type)
        queries.push(
          base()
            .eq("body_type", listing.body_type)
            .order("created_at", { ascending: false })
            .order("id")
            .limit(8),
        );
      const results = await Promise.all(queries);
      for (const result of results)
        if (result.error) throw new Error("Les annonces similaires n’ont pas pu être chargées.");
      return rankSimilarListings(
        listing,
        results.flatMap((result) => result.data ?? []),
      );
    },
  });
}

const optionalPositive = (max: number) =>
  z.preprocess(
    (value) => (value === "" || value == null ? null : value),
    z.coerce
      .number()
      .int("Indiquez un nombre entier")
      .min(1, "La valeur doit être positive")
      .max(max, "Valeur trop élevée")
      .nullable(),
  );

const phone = z
  .string()
  .trim()
  .regex(/^\+?[\d ]{6,19}$/, "Numéro de téléphone invalide");
const city = z.string().trim().min(2, "Indiquez la ville").max(60, "Ville trop longue");

export const MAX_PHOTOS = 6;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const MAX_LISTING_YEAR = new Date().getFullYear() + 1;
export const LISTING_DEFAULTS = {
  fuel: "diesel",
  gearbox: "manuelle",
} as const;

export const listingFormSchema = z
  .object({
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
      .max(MAX_LISTING_YEAR, `L'année ne peut pas dépasser ${MAX_LISTING_YEAR}`),
    mileage: z.coerce
      .number("Kilométrage invalide")
      .int("Kilométrage invalide")
      .min(0, "Kilométrage invalide")
      .max(2_000_000, "Kilométrage invalide"),
    fuel: z
      .string()
      .refine((f) => FUELS.some((o) => o.value === f), "Choisissez le carburant")
      .default(LISTING_DEFAULTS.fuel),
    gearbox: z
      .string()
      .refine((g) => GEARBOXES.some((o) => o.value === g), "Choisissez la boîte de vitesses")
      .default(LISTING_DEFAULTS.gearbox),
    color: z
      .string()
      .refine(
        (v) => v === "" || VEHICLE_COLORS.some((o) => o.value === v),
        "Choisissez une couleur",
      )
      .optional()
      .transform((v) => v || null),
    body_type: z
      .string()
      .refine(
        (v) => v === "" || USED_BODY_TYPES.some((o) => o.value === v),
        "Choisissez une carrosserie",
      )
      .optional()
      .transform((v) => v || null),
    // The database keeps « neuf » only for export professionals.
    condition: z
      .string()
      .refine((v) => CONDITIONS.some((o) => o.value === v), "Choisissez l'état du véhicule")
      .default("occasion"),
    currency: z
      .string()
      .refine((v) => CURRENCIES.some((o) => o.value === v), "Choisissez la monnaie du prix")
      .default("TND"),
    engine_cc: optionalPositive(20000),
    fiscal_hp: optionalPositive(200),
    battery: z
      .string()
      .trim()
      .optional()
      .transform((v) => v || null),
    recharge_ac: z
      .string()
      .trim()
      .optional()
      .transform((v) => v || null),
    recharge_dc: z
      .string()
      .trim()
      .optional()
      .transform((v) => v || null),
    price: z.coerce
      .number("Prix invalide")
      .int("Le prix doit être un nombre entier")
      .positive("Le prix doit être supérieur à 0")
      .max(99_999_999, "Prix trop élevé"),
    city,
    delegation: z
      .string()
      .trim()
      .max(80)
      .optional()
      .transform((value) => value || null),
    phone,
    phone_visible: z
      .enum(["true", "false"])
      .default("true")
      .transform((value) => value === "true"),
    description: z.string().trim().max(3000, "Description trop longue (3000 caractères max)"),
  })
  .refine((value) => !value.delegation || delegationsOf(value.city).includes(value.delegation), {
    message: "Choisissez une délégation de la ville sélectionnée",
    path: ["delegation"],
  })
  .transform((value) =>
    value.fuel === "electrique"
      ? value
      : {
          ...value,
          battery: null,
          recharge_ac: null,
          recharge_dc: null,
        },
  );

export const profileFieldsSchema = z.object({
  account_type: z
    .string()
    .refine((t) => ALL_ACCOUNT_TYPES.some((o) => o.value === t), "Choisissez le type de compte"),
  display_name: z.string().trim().min(2, "Indiquez un nom").max(80, "Nom trop long"),
  phone,
  city,
  country: z.string().optional(),
});

// An export professional must say which country the cars ship from; other accounts have none.
export const profileFormSchema = profileFieldsSchema
  .refine((v) => v.account_type !== "export" || EXPORT_COUNTRIES.includes(v.country ?? ""), {
    message: "Choisissez votre pays",
    path: ["country"],
  })
  .transform((v) => ({
    ...v,
    country: v.account_type === "export" ? (v.country ?? null) : null,
  }));

export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Vérifiez les informations saisies";
}

/** Choosing professional status requests approval; it never creates an approval row. */
export const signupProfileFormSchema = profileFormSchema;

export function sellerNeedsProfessionalApproval(type: string, approved: boolean): boolean {
  return (type === "garage" || type === "export") && !approved;
}

/** Seller's account number, proposed again when a listing kept no number because it was hidden. */
export function sellerPhoneQueryOptions(userId: string) {
  return queryOptions({
    queryKey: ["profile", userId, "phone"],
    queryFn: async (): Promise<string> => {
      const { data, error } = await supabase
        .from("profiles")
        .select("phone")
        .eq("id", userId)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data?.phone ?? "";
    },
  });
}

/** Same proposal in the administrator's editor, which may not read another member's profile. */
export function adminSellerPhoneQueryOptions(userId: string) {
  return queryOptions({
    queryKey: ["profile", userId, "phone", "admin"],
    queryFn: async (): Promise<string> => {
      const { data, error } = await supabase.rpc("admin_account_phone", { _user_id: userId });
      if (error) throw new Error(error.message);
      return data ?? "";
    },
  });
}
