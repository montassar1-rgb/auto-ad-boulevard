import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type ListingInteraction = "view" | "phone" | "message";

export function shouldCountInteraction(status: string, sellerId: string, viewerId: string | null) {
  return status === "active" && sellerId !== viewerId;
}

// Best effort: statistics must never prevent reading or contacting a seller.
export async function recordListingInteraction(listingId: string, kind: ListingInteraction) {
  try {
    await supabase.rpc("record_listing_interaction", { _listing_id: listingId, _kind: kind });
  } catch {
    // A failed count must not interrupt the visitor's action.
  }
}

export function listingStatisticsQueryOptions(userId: string, ids: string[]) {
  return queryOptions({
    queryKey: ["listing-statistics", userId, ids],
    staleTime: 0,
    queryFn: async () => {
      if (!ids.length) return [];
      const { data, error } = await supabase.from("listing_statistics")
        .select("listing_id, views, phone_clicks, message_clicks").in("listing_id", ids);
      if (error) throw new Error("Les statistiques n’ont pas pu être chargées.");
      return data;
    },
  });
}