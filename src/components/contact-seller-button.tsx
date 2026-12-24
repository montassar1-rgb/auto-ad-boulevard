import { Link, useHydrated, useNavigate } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { canContactSeller } from "@/lib/messaging";

export function ContactSellerButton({ listingId, sellerId, status }: { listingId: string; sellerId: string; status: string }) {
  const { user, loading } = useAuth();
  const hydrated = useHydrated();
  const navigate = useNavigate();
  const start = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("start_listing_conversation", { _listing_id: listingId });
      if (error) throw new Error("Unable to contact this seller. Check that your profile is complete and the listing is online.");
      return data;
    },
    onSuccess: (id) => void navigate({ to: "/messages", search: { conversation: id } }),
    onError: (error) => toast.error(error.message),
  });
  if (!hydrated || loading || !canContactSeller(user?.id ?? null, sellerId, status)) return null;
  return user ? (
    <Button className="mt-3 w-full" variant="outline" size="lg" disabled={start.isPending} onClick={() => start.mutate()}>
      <MessageCircle /> {start.isPending ? "Opening…" : "Send a message"}
    </Button>
  ) : (
    <div className="mt-3">
      <Button asChild className="w-full" variant="outline" size="lg"><Link to="/auth"><MessageCircle /> Send a message</Link></Button>
      <p className="mt-2 text-center text-xs text-muted-foreground">Sign in to contact the seller.</p>
    </div>
  );
}