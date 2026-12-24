import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { LISTING_CARD_COLUMNS, type ListingCardData } from "@/lib/listings";

export const favoritesKey = (userId: string) => ["favorites", userId] as const;

// Ids of the member's favourites, newest first.
export function favoriteIdsQueryOptions(userId: string) {
  return queryOptions({
    queryKey: [...favoritesKey(userId), "ids"],
    queryFn: async (): Promise<string[]> => {
      const { data, error } = await supabase
        .from("favorites")
        .select("listing_id")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .order("listing_id")
        .limit(200);
      if (error) throw new Error("Vos favoris n’ont pas pu être chargés.");
      return data.map((row) => row.listing_id);
    },
  });
}

export function favoriteListingsQueryOptions(userId: string) {
  return queryOptions({
    queryKey: [...favoritesKey(userId), "listings"],
    queryFn: async (): Promise<ListingCardData[]> => {
      const { data: rows, error: idsError } = await supabase
        .from("favorites")
        .select("listing_id")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .order("listing_id")
        .limit(200);
      if (idsError) throw new Error("Vos favoris n’ont pas pu être chargés.");
      const ids = rows.map((row) => row.listing_id);
      if (ids.length === 0) return [];
      const { data, error } = await supabase
        .from("listings")
        .select(LISTING_CARD_COLUMNS)
        .in("id", ids)
        .eq("status", "active");
      if (error) throw new Error("Vos favoris n’ont pas pu être chargés.");
      return [...data].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    },
  });
}
