import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { parseListingSearch, type ListingSearch } from "@/lib/listings";

export function savedSearchCriteria(search: ListingSearch): ListingSearch {
  const criteria = parseListingSearch(search);
  delete criteria.page;
  delete criteria.tri;
  for (const key of ["batterie", "recharge_ac", "recharge_dc"] as const) {
    if (criteria[key]) criteria[key] = criteria[key].slice(0, 120);
  }
  return criteria;
}
export const savedSearchName = z.string().trim().min(1, "Donnez un nom à votre recherche.").max(80, "Le nom est limité à 80 caractères.");
export function savedSearchesQueryOptions(userId: string) {
  return queryOptions({
    queryKey: ["saved-searches", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("saved_searches").select("id,name,criteria,created_at").eq("user_id", userId).order("created_at", { ascending: false }).order("id").limit(50);
      if (error) throw error;
      return data;
    },
  });
}

export function searchAlertsQueryOptions(userId: string, searchId: string, page: number) {
  return queryOptions({
    queryKey: ["search-alerts", userId, searchId, page],
    queryFn: async () => {
      const { data, error, count } = await supabase.from("search_alerts")
        .select("id,listing_id,created_at,read_at,listings(id,ref,title,price,currency)", { count: "exact" })
        .eq("saved_search_id", searchId)
        .order("created_at", { ascending: false }).order("id")
        .range((page - 1) * 10, page * 10 - 1);
      if (error) throw error;
      return { items: data, count: count ?? 0 };
    },
  });
}
