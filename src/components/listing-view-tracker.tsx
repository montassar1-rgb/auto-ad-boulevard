import { useEffect, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { recordListingInteraction, shouldCountInteraction } from "@/lib/listing-statistics";

export function ListingViewTracker({ id, sellerId, status }: { id: string; sellerId: string; status: string }) {
  const { user, loading } = useAuth();
  const counted = useRef<string | null>(null);
  useEffect(() => {
    if (loading || counted.current === id || !shouldCountInteraction(status, sellerId, user?.id ?? null)) return;
    counted.current = id;
    void recordListingInteraction(id, "view");
  }, [id, sellerId, status, user?.id, loading]);
  return null;
}