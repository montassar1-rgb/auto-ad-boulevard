import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { LISTING_CARD_COLUMNS, type ListingCardData } from "@/lib/listings";

export const PROMOTION_KINDS = [
  { value: "featured", label: "À la une" },
  { value: "urgent", label: "Urgent" },
];
export type PromotionKind = "featured" | "urgent";
export const PROMOTION_DURATIONS = [7, 15, 30];

/** A promotion shows only until its end date. */
export function isPromoted(until: string | null | undefined, now = Date.now()): boolean {
  return Boolean(until) && Date.parse(until ?? "") > now;
}

/** Only professionals (local or export) may ask to promote a listing, and only while it is online. */
export function canRequestPromotion(sellerType: string, status: string): boolean {
  return (sellerType === "garage" || sellerType === "export") && status === "active";
}

// Listings currently « À la une » in one section: local used cars or export.
export function featuredListingsQueryOptions(section: "local" | "export") {
  return queryOptions({
    queryKey: ["listings", "featured", section],
    queryFn: async (): Promise<ListingCardData[]> => {
      const base = supabase
        .from("listings")
        .select(LISTING_CARD_COLUMNS)
        .eq("status", "active")
        .gt("featured_until", new Date().toISOString());
      const { data, error } = await (section === "export"
        ? base.eq("seller_type", "export")
        : base.neq("seller_type", "export"))
        .order("featured_until", { ascending: false })
        .order("id")
        .limit(4);
      if (error) throw new Error(error.message);
      return data;
    },
  });
}

export const promotionRequestsKey = (userId: string) => ["promotion-requests", userId] as const;

export function myPromotionRequestsQueryOptions(userId: string) {
  return queryOptions({
    queryKey: promotionRequestsKey(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("listing_promotion_requests")
        .select("id,listing_id,kind")
        .eq("user_id", userId)
        .limit(400);
      if (error) throw new Error("Vos demandes de mise en avant n’ont pas pu être chargées.");
      return data;
    },
  });
}
