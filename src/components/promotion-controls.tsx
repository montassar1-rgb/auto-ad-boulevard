import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, type Listing } from "@/lib/listings";
import {
  PROMOTION_KINDS,
  canRequestPromotion,
  isPromoted,
  myPromotionRequestsQueryOptions,
  promotionRequestsKey,
} from "@/lib/promotions";

/** A professional asks to promote an online listing; the administrator activates it. */
export function PromotionControls({ listing, userId }: { listing: Listing; userId: string }) {
  const client = useQueryClient();
  const requests = useQuery(myPromotionRequestsQueryOptions(userId));
  const change = useMutation({
    mutationFn: async (input: { kind: string; requestId?: string }) => {
      const { error } = input.requestId
        ? await supabase.from("listing_promotion_requests").delete().eq("id", input.requestId)
        : await supabase
            .from("listing_promotion_requests")
            .insert({ listing_id: listing.id, user_id: userId, kind: input.kind });
      if (error) throw new Error("La demande n’a pas pu être enregistrée. Réessayez.");
      return Boolean(input.requestId);
    },
    onSuccess: async (cancelled) => {
      await client.invalidateQueries({ queryKey: promotionRequestsKey(userId) });
      await client.invalidateQueries({ queryKey: ["admin", "promotions"] });
      toast.success(
        cancelled ? "Demande annulée." : "Demande envoyée : l’administrateur l’examinera.",
      );
    },
    onError: (error) => toast.error(error.message),
  });
  if (!canRequestPromotion(listing.seller_type, listing.status) || !requests.data) return null;
  return (
    <div className="mt-3 grid gap-2 border-t border-border pt-3 text-sm" aria-label="Mise en avant">
      <p className="font-semibold">Mise en avant gratuite</p>
      {PROMOTION_KINDS.map((kind) => {
        const until = kind.value === "featured" ? listing.featured_until : listing.urgent_until;
        const request = requests.data.find(
          (row) => row.listing_id === listing.id && row.kind === kind.value,
        );
        return (
          <div key={kind.value} className="flex flex-wrap items-center gap-2">
            {isPromoted(until) && until ? (
              <p className="text-muted-foreground">
                « {kind.label} » jusqu’au {formatDate(until)}
              </p>
            ) : request ? (
              <>
                <p className="text-muted-foreground">Demande « {kind.label} » envoyée</p>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={change.isPending}
                  onClick={() => change.mutate({ kind: kind.value, requestId: request.id })}
                >
                  Annuler
                </Button>
              </>
            ) : (
              <Button
                variant="outline"
                size="sm"
                disabled={change.isPending}
                onClick={() => change.mutate({ kind: kind.value })}
              >
                Demander « {kind.label} »
              </Button>
            )}
          </div>
        );
      })}
    </div>
  );
}
