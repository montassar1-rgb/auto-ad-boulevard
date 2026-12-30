import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const MIN_COMPARABLES = 3;
export const VALUATION_YEAR_SPAN = 2;

export type Valuation = { count: number; low: number; median: number; high: number };

function quantile(sorted: number[], q: number): number {
  const position = (sorted.length - 1) * q;
  const lower = Math.floor(position);
  const a = sorted[lower] ?? 0;
  const b = sorted[Math.ceil(position)] ?? a;
  return a + (b - a) * (position - lower);
}

/** Median and middle half of comparable prices; null below three comparables, too few to mean anything. */
export function valuationFromPrices(prices: number[]): Valuation | null {
  const sorted = prices.filter((p) => p > 0).sort((a, b) => a - b);
  if (sorted.length < MIN_COMPARABLES) return null;
  const round = (n: number) => Math.round(n / 100) * 100;
  return {
    count: sorted.length,
    low: round(quantile(sorted, 0.25)),
    median: round(quantile(sorted, 0.5)),
    high: round(quantile(sorted, 0.75)),
  };
}

export type ValuationSearch = { marque?: string; modele?: string; annee?: number };

export function parseValuationSearch(s: Record<string, unknown>): ValuationSearch {
  const out: ValuationSearch = {};
  const marque = s["marque"];
  if (typeof marque === "string" && marque.trim()) out.marque = marque.trim().slice(0, 60);
  const modele = typeof s["modele"] === "number" ? String(s["modele"]) : s["modele"];
  if (typeof modele === "string" && modele.trim()) out.modele = modele.trim().slice(0, 60);
  const annee = Number(s["annee"]);
  if (Number.isInteger(annee) && annee >= 1950 && annee <= 2100) out.annee = annee;
  return out;
}

export type Comparable = { id: string; ref: number; title: string; price: number; year: number; mileage: number };

// Comparable cars: same brand and model, within two model years, on sale locally in dinars.
export function comparablesQueryOptions(brand: string, model: string, year: number) {
  return queryOptions({
    queryKey: ["listings", "valuation", brand, model, year],
    queryFn: async (): Promise<Comparable[]> => {
      const { data, error } = await supabase
        .from("listings")
        .select("id,ref,title,price,year,mileage")
        .eq("status", "active")
        .neq("seller_type", "export")
        .eq("currency", "TND")
        .eq("brand", brand)
        .ilike("model", model.replace(/[\\%_]/g, "\\$&"))
        .gte("year", year - VALUATION_YEAR_SPAN)
        .lte("year", year + VALUATION_YEAR_SPAN)
        .order("price")
        .order("id")
        .limit(200);
      if (error) throw new Error("L’estimation n’a pas pu être calculée. Réessayez.");
      return data;
    },
  });
}
