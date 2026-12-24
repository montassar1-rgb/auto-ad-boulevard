import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Car, X } from "lucide-react";
import { useCompared } from "@/components/compare-button";
import { Button } from "@/components/ui/button";
import { comparedListingsQueryOptions, parseCompareIds, writeCompared } from "@/lib/compare";
import {
  FUELS,
  GEARBOXES,
  SELLER_TYPES,
  USED_BODY_TYPES,
  formatKm,
  formatPrice,
  optionLabel,
  type Listing,
} from "@/lib/listings";
import { seoHead, slugParam } from "@/lib/seo";

export const Route = createFileRoute("/comparateur-occasion")({
  staticData: { sitemap: true },
  validateSearch: (search: Record<string, unknown>): { ids?: string } => {
    const ids = parseCompareIds(search["ids"]);
    return ids.length ? { ids: ids.join(",") } : {};
  },
  head: () =>
    seoHead({
      title: "Comparateur de voitures d’occasion | Sayara",
      description:
        "Comparez côte à côte jusqu’à trois annonces de voitures d’occasion : prix, année, kilométrage, carburant, boîte, puissance et ville.",
      path: "/comparateur-occasion",
    }),
  component: UsedComparator,
});

const MISSING = "Non renseigné";

const ROWS: { label: string; value: (l: Listing) => string }[] = [
  { label: "Prix", value: (l) => formatPrice(l.price, l.currency) },
  { label: "Année", value: (l) => String(l.year) },
  { label: "Kilométrage", value: (l) => formatKm(l.mileage) },
  { label: "Carburant", value: (l) => optionLabel(FUELS, l.fuel) },
  { label: "Boîte", value: (l) => optionLabel(GEARBOXES, l.gearbox) },
  {
    label: "Carrosserie",
    value: (l) => (l.body_type ? optionLabel(USED_BODY_TYPES, l.body_type) : MISSING),
  },
  { label: "Cylindrée", value: (l) => (l.engine_cc ? `${l.engine_cc} cm³` : MISSING) },
  { label: "Puissance fiscale", value: (l) => (l.fiscal_hp ? `${l.fiscal_hp} CV` : MISSING) },
  { label: "Couleur", value: (l) => l.color || MISSING },
  { label: "Ville", value: (l) => l.city },
  { label: "Vendeur", value: (l) => `${l.seller_name} (${optionLabel(SELLER_TYPES, l.seller_type)})` },
];

function UsedComparator() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const stored = useCompared();
  // A shared link wins over this browser's own selection.
  const ids = search.ids ? parseCompareIds(search.ids) : stored;
  const listings = useQuery(comparedListingsQueryOptions(ids));

  function remove(id: string) {
    const next = ids.filter((other) => other !== id);
    writeCompared(stored.filter((other) => other !== id));
    void navigate({ to: ".", search: next.length ? { ids: next.join(",") } : {}, replace: true });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Comparateur d’occasions</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Comparez jusqu’à trois annonces côte à côte. Ajoutez-les avec le bouton « Ajouter à la
        comparaison » présent sur chaque annonce d’occasion.
      </p>

      {ids.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border p-10 text-center">
          <p className="text-muted-foreground">Aucune annonce sélectionnée pour le moment.</p>
          <Button asChild className="mt-4">
            <Link to="/annonces" search={{}}>
              Choisir des annonces
            </Link>
          </Button>
        </div>
      ) : listings.isPending ? (
        <p className="mt-8 text-muted-foreground">Chargement des annonces…</p>
      ) : listings.isError ? (
        <div className="mt-8">
          <p className="text-muted-foreground">{listings.error.message}</p>
          <Button variant="outline" className="mt-3" onClick={() => void listings.refetch()}>
            Réessayer
          </Button>
        </div>
      ) : listings.data.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
          Ces annonces ne sont plus en ligne.
        </p>
      ) : (
        <>
          {listings.data.length < ids.length ? (
            <p className="mt-6 text-sm text-muted-foreground">
              Une annonce sélectionnée n’est plus en ligne et n’apparaît pas.
            </p>
          ) : null}
          {listings.data.length === 1 ? (
            <p className="mt-6 text-sm text-muted-foreground">
              Ajoutez une deuxième annonce pour comparer.{" "}
              <Link to="/annonces" search={{}} className="font-medium text-primary underline">
                Voir les annonces
              </Link>
            </p>
          ) : null}
          <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full min-w-[26rem] border-collapse text-sm">
              <caption className="sr-only">Comparaison des annonces sélectionnées</caption>
              <thead>
                <tr>
                  <td className="w-24 p-3 sm:w-40" />
                  {listings.data.map((l) => (
                    <th key={l.id} scope="col" className="p-3 text-left align-top font-normal">
                      <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-muted">
                        {l.images[0] ? (
                          <img
                            src={l.images[0]}
                            alt=""
                            width={320}
                            height={240}
                            loading="lazy"
                            decoding="async"
                            className="size-full object-cover"
                          />
                        ) : (
                          <div className="flex size-full items-center justify-center text-muted-foreground">
                            <Car className="size-8" aria-hidden="true" />
                          </div>
                        )}
                        <button
                          type="button"
                          aria-label={`Retirer ${l.title} de la comparaison`}
                          onClick={() => remove(l.id)}
                          className="absolute top-1.5 right-1.5 flex size-9 cursor-pointer items-center justify-center rounded-full bg-card shadow-sm hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
                        >
                          <X className="size-4" aria-hidden="true" />
                        </button>
                      </div>
                      <Link
                        to="/annonces/$id"
                        params={{ id: slugParam(l.title, l.id) }}
                        className="mt-2 block [overflow-wrap:anywhere] font-semibold hover:underline"
                      >
                        {l.title}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROWS.map((row) => (
                  <tr key={row.label} className="border-t border-border">
                    <th scope="row" className="p-3 text-left font-medium text-muted-foreground">
                      {row.label}
                    </th>
                    {listings.data.map((l) => (
                      <td
                        key={l.id}
                        className={
                          row.label === "Prix"
                            ? "p-3 font-display text-lg font-bold text-price"
                            : "p-3 [overflow-wrap:anywhere] font-semibold"
                        }
                      >
                        {row.value(l)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
