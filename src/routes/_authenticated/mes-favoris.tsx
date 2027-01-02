import { accountHead } from "@/lib/account-pages";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ListingCard } from "@/components/listing-card";
import { Button } from "@/components/ui/button";
import { favoriteListingsQueryOptions } from "@/lib/favorites";

export const Route = createFileRoute("/_authenticated/mes-favoris")({
  staticData: { sitemap: false },
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(favoriteListingsQueryOptions(context.user.id)),
  head: () => accountHead("/_authenticated/mes-favoris"),
  component: Favorites,
  errorComponent: () => (
    <p className="p-8">Vos favoris n’ont pas pu être chargés. Rechargez la page pour réessayer.</p>
  ),
  notFoundComponent: () => <p className="p-8">Page introuvable.</p>,
});

function Favorites() {
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(favoriteListingsQueryOptions(user.id));
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-bold">Mes favoris</h1>
      <p className="mt-2 text-muted-foreground">
        Les annonces que vous avez enregistrées. Une annonce vendue ou retirée n’apparaît plus ici.
      </p>
      {data.length === 0 ? (
        <div className="mt-6">
          <p>Vous n’avez pas encore de favori. Cliquez sur le cœur d’une annonce pour l’enregistrer.</p>
          <Button asChild className="mt-4">
            <Link to="/annonces">Voir les annonces</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {data.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  );
}
