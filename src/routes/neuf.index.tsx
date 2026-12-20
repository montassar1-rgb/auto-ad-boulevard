import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { NewCarCard } from "@/components/new-car-card";
import { Pager } from "@/components/pager";
import { cn } from "@/lib/utils";
import { NEW_CARS_PAGE_SIZE, newCarsQueryOptions, parseNewCarSearch } from "@/lib/catalog";
import { BRANDS } from "@/lib/listings";

const TITLE = "Voitures neuves : prix et versions — Karhba";
const DESCRIPTION =
  "Le catalogue des voitures neuves par marque : prix à partir de, motorisations et versions de chaque modèle.";

export const Route = createFileRoute("/neuf/")({
  validateSearch: parseNewCarSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(newCarsQueryOptions(deps)),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NewCarsPage,
  errorComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">
      Les voitures neuves n'ont pas pu être chargées. Rechargez la page pour réessayer.
    </p>
  ),
  notFoundComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">Page introuvable.</p>
  ),
});

const chip =
  "rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden";
const chipOn = "border-primary bg-primary text-primary-foreground";
const chipOff = "border-border bg-card text-muted-foreground hover:text-foreground";

function NewCarsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(newCarsQueryOptions(search));
  const page = search.page ?? 1;
  const pageCount = Math.max(1, Math.ceil(data.count / NEW_CARS_PAGE_SIZE));
  const brands = BRANDS.filter((b) => b !== "Autre");

  function setPage(p: number) {
    void navigate({
      to: ".",
      search: {
        ...(search.marque ? { marque: search.marque } : {}),
        ...(p > 1 ? { page: p } : {}),
      },
    });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-extrabold sm:text-4xl">
        Voitures neuves{search.marque ? ` ${search.marque}` : ""}
      </h1>
      <p className="mt-2 text-muted-foreground">
        {data.count} modèle{data.count > 1 ? "s" : ""} au catalogue. Choisissez une marque pour voir
        ses prix.
      </p>

      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Marques">
        <Link to="/neuf" className={cn(chip, search.marque ? chipOff : chipOn)}>
          Toutes
        </Link>
        {brands.map((b) => (
          <Link
            key={b}
            to="/neuf"
            search={{ marque: b }}
            className={cn(chip, search.marque === b ? chipOn : chipOff)}
          >
            {b}
          </Link>
        ))}
      </nav>

      {data.items.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-border p-12 text-center text-muted-foreground">
          Aucun modèle neuf {search.marque ? `${search.marque} ` : ""}au catalogue pour le moment.
        </p>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {data.items.map((car, i) => (
            <NewCarCard key={car.id} car={car} eager={i < 4} />
          ))}
        </div>
      )}

      <Pager page={page} pageCount={pageCount} onPage={setPage} />
    </div>
  );
}
