import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { EXPORT_COUNTRIES, EXPORT_REGIONS, countriesOfRegion } from "@/lib/export-countries";
import {
  BRANDS,
  CONDITIONS,
  CURRENCIES,
  FUELS,
  LISTING_CARD_COLUMNS,
  PAGE_SIZE,
  type Listing,
  type ListingCardData,
} from "@/lib/listings";

export type ExportSearch = {
  region?: string;
  pays?: string;
  etat?: string;
  marque?: string;
  carburant?: string;
  devise?: string;
  prixMax?: number;
  page?: number;
};

export function parseExportSearch(s: Record<string, unknown>): ExportSearch {
  const out: ExportSearch = {};
  const region = s["region"];
  if (typeof region === "string" && EXPORT_REGIONS.some((r) => r.value === region))
    out.region = region;
  const pays = s["pays"];
  // A country outside the chosen region would always give an empty page: it is dropped.
  if (
    typeof pays === "string" &&
    (out.region ? countriesOfRegion(out.region) : EXPORT_COUNTRIES).includes(pays)
  )
    out.pays = pays;
  const etat = s["etat"];
  if (typeof etat === "string" && CONDITIONS.some((o) => o.value === etat)) out.etat = etat;
  const marque = s["marque"];
  if (typeof marque === "string" && BRANDS.includes(marque)) out.marque = marque;
  const carburant = s["carburant"];
  if (typeof carburant === "string" && FUELS.some((o) => o.value === carburant))
    out.carburant = carburant;
  const devise = s["devise"];
  if (typeof devise === "string" && CURRENCIES.some((o) => o.value === devise)) out.devise = devise;
  // Prices are in three currencies: a budget only makes sense within one of them.
  const prixMax = Number(s["prixMax"]);
  if (out.devise && Number.isFinite(prixMax) && prixMax > 0) out.prixMax = Math.floor(prixMax);
  const page = Number(s["page"]);
  if (Number.isInteger(page) && page > 1) out.page = page;
  return out;
}

export function exportListingsQueryOptions(search: ExportSearch) {
  return queryOptions({
    queryKey: ["listings", "export", search],
    queryFn: async (): Promise<{ items: ListingCardData[]; count: number }> => {
      const page = search.page ?? 1;
      let query = supabase
        .from("listings")
        .select(LISTING_CARD_COLUMNS, { count: "exact" })
        .eq("status", "active")
        .eq("seller_type", "export");
      if (search.pays) query = query.eq("origin_country", search.pays);
      else if (search.region) query = query.in("origin_country", countriesOfRegion(search.region));
      if (search.etat) query = query.eq("condition", search.etat);
      if (search.marque) query = query.eq("brand", search.marque);
      if (search.carburant) query = query.eq("fuel", search.carburant);
      if (search.devise) query = query.eq("currency", search.devise);
      if (search.prixMax) query = query.lte("price", search.prixMax);
      const { data, error, count } = await query
        .order("created_at", { ascending: false })
        .order("id")
        .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
      if (error) {
        if (error.code === "PGRST103") return { items: [], count: 0 };
        throw new Error(error.message);
      }
      return { items: data, count: count ?? data.length };
    },
  });
}
