import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Car, Pencil, Plus } from "lucide-react";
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
import { PromotionControls } from "@/components/promotion-controls";
import { ListingStatusBadge } from "@/components/listing-status-badge";
import { formatDate, formatPrice, sellerCanToggleSold, type Listing } from "@/lib/listings";
import { removeStoredPhotos } from "@/lib/photos";
import { listingStatisticsQueryOptions } from "@/lib/listing-statistics";

export const Route = createFileRoute("/_authenticated/mes-annonces")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Mes annonces — Sayara" },
      {
        name: "description",
        content:
          "Gérez vos annonces auto : modifiez-les, marquez-les comme vendues ou supprimez-les.",
      },
      { property: "og:title", content: "Mes annonces — Sayara" },
      {
        property: "og:description",
        content:
          "Gérez vos annonces auto : modifiez-les, marquez-les comme vendues ou supprimez-les.",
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

  const statistics = useQuery(listingStatisticsQueryOptions(user.id, listings.data?.map((l) => l.id) ?? []));

  const suspended = useQuery({
    queryKey: ["suspended", user.id],
    queryFn: async (): Promise<boolean> => {
      const { data, error } = await supabase
        .from("suspended_accounts")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data !== null;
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
      return input.status;
    },
    onSuccess: async (status) => {
      await refresh();
      // A sold car put back on sale waits for the administrator again.
      if (status === "active")
        toast.success("Annonce envoyée pour validation avant sa remise en ligne.");
    },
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

      <p className="mt-4 text-sm text-muted-foreground">Statistiques depuis leur activation : ouvertures de fiche, clics sur le téléphone et « Envoyer un message ». Ce ne sont pas des visiteurs uniques, des appels aboutis ou des messages envoyés. Vos propres visites ne sont pas comptées.</p>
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
            const stats = statistics.data?.find((row) => row.listing_id === l.id);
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
                  <ListingStatusBadge status={l.status} />
                  <Link
                    to="/annonces/$id"
                    params={{ id: l.id }}
                    className="mt-1 block truncate font-semibold hover:underline"
                  >
                    {l.title}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {formatPrice(l.price, l.currency)} · déposée le {formatDate(l.created_at)}
                  </p>
                  {l.status === "pending" ? (
                    <p className="text-sm text-muted-foreground">
                      Elle sera visible sur le site dès sa validation par l'administrateur.
                    </p>
                  ) : l.status === "rejected" ? (
                    <p className="text-sm text-muted-foreground">
                      Cette annonce n'a pas été acceptée par l'administrateur.
                    </p>
                  ) : l.status === "suspended" ? (
                    <p className="text-sm text-muted-foreground">
                      Votre compte est suspendu : cette annonce est masquée.
                    </p>
                  ) : null}
                  {statistics.isPending ? <p className="mt-3 text-sm text-muted-foreground">Chargement des statistiques…</p> : statistics.isError ? (
                    <button type="button" className="mt-3 text-sm text-primary underline" onClick={() => void statistics.refetch()}>Réessayer les statistiques</button>
                  ) : (
                    <dl aria-label="Statistiques de l’annonce" className="mt-3 grid grid-cols-3 gap-2 text-sm">
                      <div><dt className="text-muted-foreground">Vues</dt><dd className="font-semibold">{stats?.views ?? 0}</dd></div>
                      <div><dt className="text-muted-foreground">Clics téléphone</dt><dd className="font-semibold">{stats?.phone_clicks ?? 0}</dd></div>
                      <div><dt className="text-muted-foreground">Clics messages</dt><dd className="font-semibold">{stats?.message_clicks ?? 0}</dd></div>
                    </dl>
                  )}
                  {suspended.data ? null : <PromotionControls listing={l} userId={user.id} />}
                </div>
                <div className="flex flex-wrap gap-2">
                  {sellerCanToggleSold(l.status) && !suspended.data ? (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={setStatus.isPending}
                      onClick={() =>
                        setStatus.mutate({ id: l.id, status: sold ? "active" : "sold" })
                      }
                    >
                      {sold ? "Demander la remise en ligne" : "Marquer vendue"}
                    </Button>
                  ) : null}
                  {suspended.data ? null : (
                    <Button asChild variant="outline" size="sm">
                      <Link to="/mes-annonces/$id" params={{ id: l.id }}>
                        <Pencil /> Modifier
                      </Link>
                    </Button>
                  )}
                  {suspended.data ? null : (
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
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
