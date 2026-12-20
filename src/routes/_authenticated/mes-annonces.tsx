import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Car, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, formatPrice, type Listing } from "@/lib/listings";
import { removeStoredPhotos } from "@/lib/photos";

export const Route = createFileRoute("/_authenticated/mes-annonces")({
  head: () => ({
    meta: [
      { title: "Mes annonces — Sayara" },
      {
        name: "description",
        content: "Gérez vos annonces auto : marquez-les comme vendues ou supprimez-les.",
      },
      { property: "og:title", content: "Mes annonces — Sayara" },
      {
        property: "og:description",
        content: "Gérez vos annonces auto : marquez-les comme vendues ou supprimez-les.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MyListingsPage,
});

function MyListingsPage() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const key = ["my-listings", user.id];

  const listings = useQuery({
    queryKey: key,
    queryFn: async (): Promise<Listing[]> => {
      const { data, error } = await supabase
        .from("listings")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(200);
      if (error) throw new Error(error.message);
      return data;
    },
  });

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: key });
    await queryClient.invalidateQueries({ queryKey: ["listings"] });
  }

  const setStatus = useMutation({
    mutationFn: async (input: { id: string; status: string }) => {
      const { error } = await supabase
        .from("listings")
        .update({ status: input.status })
        .eq("id", input.id);
      if (error) throw new Error("La modification a échoué. Réessayez.");
    },
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const listing = await supabase.from("listings").select("images").eq("id", id).maybeSingle();
      if (listing.error) throw new Error("La suppression a échoué. Réessayez.");
      // The photo files go first: their links must stop working once the listing is removed.
      if (listing.data) await removeStoredPhotos(listing.data.images);
      const { error } = await supabase.from("listings").delete().eq("id", id);
      if (error) throw new Error("La suppression a échoué. Réessayez.");
    },
    onSuccess: async () => {
      await refresh();
      toast.success("Annonce supprimée.");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold sm:text-4xl">Mes annonces</h1>
        <Button asChild variant="highlight">
          <Link to="/deposer">
            <Plus /> Nouvelle annonce
          </Link>
        </Button>
      </div>

      {listings.isPending ? (
        <p className="mt-8 text-muted-foreground">Chargement…</p>
      ) : listings.isError ? (
        <p className="mt-8 text-muted-foreground">
          Vos annonces n'ont pas pu être chargées. Rechargez la page pour réessayer.
        </p>
      ) : listings.data.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border p-12 text-center">
          <p className="text-muted-foreground">Vous n'avez pas encore d'annonce.</p>
          <Button asChild className="mt-4">
            <Link to="/deposer">Déposer ma première annonce</Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4">
          {listings.data.map((l) => {
            const sold = l.status === "sold";
            const image = l.images[0];
            return (
              <li
                key={l.id}
                className="grid gap-4 rounded-2xl border border-border bg-card p-4 sm:grid-cols-[8rem_minmax(0,1fr)_auto] sm:items-center"
              >
                <div className="aspect-[4/3] overflow-hidden rounded-lg bg-muted">
                  {image ? (
                    <img src={image} alt="" loading="lazy" className="size-full object-cover" />
                  ) : (
                    <div className="flex size-full items-center justify-center text-muted-foreground">
                      <Car className="size-8" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <span
                    className={
                      sold
                        ? "rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground"
                        : "rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground"
                    }
                  >
                    {sold ? "Vendue" : "En ligne"}
                  </span>
                  <Link
                    to="/annonces/$id"
                    params={{ id: l.id }}
                    className="mt-1 block truncate font-semibold hover:underline"
                  >
                    {l.title}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {formatPrice(l.price)} · publiée le {formatDate(l.created_at)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={setStatus.isPending}
                    onClick={() => setStatus.mutate({ id: l.id, status: sold ? "active" : "sold" })}
                  >
                    {sold ? "Remettre en ligne" : "Marquer vendue"}
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" size="sm">
                        Supprimer
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Supprimer cette annonce ?</AlertDialogTitle>
                        <AlertDialogDescription>
                          « {l.title} » sera définitivement retirée du site.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Annuler</AlertDialogCancel>
                        <AlertDialogAction onClick={() => remove.mutate(l.id)}>
                          Supprimer
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
