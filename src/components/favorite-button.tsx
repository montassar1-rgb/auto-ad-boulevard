import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { favoriteIdsQueryOptions, favoritesKey } from "@/lib/favorites";
import { cn } from "@/lib/utils";

export function FavoriteButton({
  listingId,
  full = false,
  className,
}: {
  listingId: string;
  full?: boolean;
  className?: string;
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const client = useQueryClient();
  const ids = useQuery({ ...favoriteIdsQueryOptions(user?.id ?? ""), enabled: Boolean(user) });
  const saved = Boolean(user && ids.data?.includes(listingId));
  const toggle = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = saved
        ? await supabase.from("favorites").delete().eq("user_id", userId).eq("listing_id", listingId)
        : await supabase.from("favorites").upsert(
            { user_id: userId, listing_id: listingId },
            { onConflict: "user_id,listing_id", ignoreDuplicates: true },
          );
      if (error) throw new Error("Vos favoris n’ont pas pu être mis à jour.");
      return !saved;
    },
    onSuccess: async (added, userId) => {
      await client.invalidateQueries({ queryKey: favoritesKey(userId) });
      toast.success(added ? "Annonce ajoutée à vos favoris." : "Annonce retirée de vos favoris.");
    },
    onError: (error) => toast.error(error.message),
  });
  const label = saved ? "Retirer des favoris" : "Ajouter aux favoris";
  const onClick = () => {
    if (!user) {
      toast.info("Connectez-vous pour enregistrer vos annonces favorites.");
      void navigate({ to: "/auth" });
      return;
    }
    toggle.mutate(user.id);
  };
  const heart = <Heart className={cn(saved && "fill-primary text-primary")} aria-hidden="true" />;
  return full ? (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className={cn("w-full", className)}
      aria-pressed={saved}
      disabled={toggle.isPending}
      onClick={onClick}
    >
      {heart} {label}
    </Button>
  ) : (
    <button
      type="button"
      aria-label={label}
      aria-pressed={saved}
      disabled={toggle.isPending}
      onClick={onClick}
      className={cn(
        "flex size-10 cursor-pointer items-center justify-center rounded-full bg-card text-foreground shadow-sm transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden [&_svg]:size-5",
        className,
      )}
    >
      {heart}
    </button>
  );
}
