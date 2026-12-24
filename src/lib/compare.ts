import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Listing } from "@/lib/listings";

export const MAX_COMPARED = 3;
const KEY = "sayara-compare";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Distinct listing ids from the address, at most three. */
export function parseCompareIds(value: unknown): string[] {
  if (typeof value !== "string") return [];
  return [...new Set(value.split(",").filter((id) => UUID.test(id)))].slice(0, MAX_COMPARED);
}

/** Adds or removes a listing; null when the selection is already full. */
export function toggleCompared(ids: string[], id: string): string[] | null {
  if (ids.includes(id)) return ids.filter((other) => other !== id);
  return ids.length >= MAX_COMPARED ? null : [...ids, id];
}

// The selection lives in this browser only: it needs no account.
const listeners = new Set<() => void>();
let cache: { raw: string | null; ids: string[] } = { raw: null, ids: [] };
const EMPTY: string[] = [];

export function readCompared(): string[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return cache.ids;
  }
  if (raw !== cache.raw) cache = { raw, ids: parseCompareIds(raw) };
  return cache.ids;
}

export function writeCompared(ids: string[]) {
  const raw = ids.join(",");
  cache = { raw, ids };
  try {
    window.localStorage.setItem(KEY, raw);
  } catch {
    // Private browsing: the selection then lasts for this page only.
  }
  for (const listener of listeners) listener();
}

export function subscribeCompared(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export const serverCompared = () => EMPTY;

export function comparedListingsQueryOptions(ids: string[]) {
  return queryOptions({
    queryKey: ["listings", "compare", ids],
    queryFn: async (): Promise<Listing[]> => {
      if (ids.length === 0) return [];
      const { data, error } = await supabase
        .from("listings")
        .select("*")
        .in("id", ids)
        .eq("status", "active");
      if (error) throw new Error("Les annonces à comparer n’ont pas pu être chargées.");
      return [...data].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    },
  });
}
