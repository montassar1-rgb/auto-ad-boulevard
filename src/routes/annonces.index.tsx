import { pathWithSearch, seoHead } from "@/lib/seo";
import { Fragment } from "react";
import { Advertisement } from "@/components/advertisement";
import { SaveSearchButton } from "@/components/save-search-button";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { VehicleSearchForm } from "@/components/vehicle-search-form";
import { ListingCard } from "@/components/listing-card";
import { FeaturedListings } from "@/components/featured-listings";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  PAGE_SIZE,
  listingsQueryOptions,
  parseListingSearch,
  type ListingSearch,
} from "@/lib/listings";

const TITLE = "Voitures d'occasion en Tunisie : annonces auto | Sayara";
const DESCRIPTION =
  "Toutes les annonces de voitures d'occasion de particuliers et de professionnels : filtrez par marque, carburant, prix et type de vendeur.";

export const Route = createFileRoute("/annonces/")({
  staticData: { sitemap: true },
  validateSearch: parseListingSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(listingsQueryOptions(deps)),
  head: ({ match }) => {
    const { marque, ville } = match.search;
    if (marque)
      return seoHead({
        title: `${marque} d'occasion en Tunisie : annonces et prix | Sayara`,
        description: `Annonces de voitures ${marque} d'occasion en Tunisie, publiées par des particuliers et des professionnels : prix, kilométrage, année et photos.`,
        path: pathWithSearch("/annonces", { marque }),
      });
    if (ville)
      return seoHead({
        title: `Voitures d'occasion à ${ville} : annonces auto | Sayara`,
        description: `Annonces de voitures d'occasion à ${ville}, publiées par des particuliers et des professionnels : prix, kilométrage, année et photos.`,
        path: pathWithSearch("/annonces", { ville }),
      });
    return seoHead({ title: TITLE, description: DESCRIPTION, path: "/annonces" });
  },
  component: ListingsPage,
  errorComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">
      Les annonces n'ont pas pu être chargées. Rechargez la page pour réessayer.
    </p>
  ),
  notFoundComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">Page introuvable.</p>
  ),
});

type FilterKey = "marque" | "vendeur" | "carburant";

const SELLER_TABS = [
  { value: "tous", label: "Tous" },
  { value: "particulier", label: "Particuliers" },
  { value: "garage", label: "Professionnels" },
];

function ListingsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(listingsQueryOptions(search));
  const page = search.page ?? 1;
  const pageCount = Math.max(1, Math.ceil(data.count / PAGE_SIZE));

  function go(next: ListingSearch) {
    void navigate({ to: ".", search: next });
  }

  function setFilter(key: FilterKey, value: string) {
    const next: ListingSearch = { ...search };
    delete next.page;
    if (value === "tous") delete next[key];
    else next[key] = value;
    go(next);
  }

  function setPage(p: number) {
    const next: ListingSearch = { ...search };
    if (p > 1) next.page = p;
    else delete next.page;
    go(next);
  }

  const hasFilters = Object.keys(search).some((k) => k !== "page");

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Annonces de voitures</h1>
      <p className="mt-2 text-muted-foreground">
        {data.count} annonce{data.count > 1 ? "s" : ""} en ligne
        {hasFilters ? " pour votre recherche" : ""}.
      </p>

      <div
        className="mt-6 flex w-full rounded-full border border-border bg-card p-1 sm:inline-flex sm:w-auto"
        role="group"
        aria-label="Type de vendeur"
      >
        {SELLER_TABS.map((tab) => {
          const active = (search.vendeur ?? "tous") === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter("vendeur", tab.value)}
              className={cn(
                "min-h-11 min-w-0 flex-1 cursor-pointer rounded-full px-2 py-2 text-xs font-semibold transition-colors sm:flex-none sm:px-4 sm:text-sm",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <VehicleSearchForm
        key={JSON.stringify(search)}
        primaryFilter="ville"
        showDelegation
        search={search}
        onSearch={(values) => go(parseListingSearch(values))}
      />
      <SaveSearchButton search={search} />

      {hasFilters ? (
        <Link
          to="/annonces"
          className="mt-3 inline-block text-sm font-medium text-primary hover:underline"
        >
          Effacer les filtres
        </Link>
      ) : null}

      {page === 1 && !hasFilters ? <FeaturedListings section="local" className="mt-8" /> : null}

      {data.items.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-border p-12 text-center text-muted-foreground">
          Aucune annonce ne correspond à votre recherche.
        </p>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {data.items.map((l, i) => (
            <Fragment key={l.id}>
              <ListingCard listing={l} eager={i < 4} />
              {i === 3 ? <Advertisement placement="used_list" className="col-span-full" /> : null}
            </Fragment>
          ))}
        </div>
      )}

      {data.items.length < 4 ? <Advertisement placement="used_list" previewOnly /> : null}

      {pageCount > 1 ? (
        <div className="mt-10 flex items-center justify-center gap-2 sm:gap-4">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Précédent
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {Math.min(page, pageCount)} sur {pageCount}
          </span>
          <Button variant="outline" disabled={page >= pageCount} onClick={() => setPage(page + 1)}>
            Suivant
          </Button>
        </div>
      ) : null}
      <Advertisement placement="used_list_bottom" previewOnly={data.items.length <= 4} />
    </div>
  );
}
