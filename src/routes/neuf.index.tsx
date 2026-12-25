import { pathWithSearch, seoHead } from "@/lib/seo";
import { Fragment } from "react";
import { Advertisement } from "@/components/advertisement";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { NewCarCard } from "@/components/new-car-card";
import { Pager } from "@/components/pager";
import { cn } from "@/lib/utils";
import {
  NEW_CARS_PAGE_SIZE,
  electricNewCarChoicesQueryOptions,
  newCarBrandChoices,
  newCarsQueryOptions,
  parseNewCarSearch,
} from "@/lib/catalog";
import { VehicleSearchForm } from "@/components/vehicle-search-form";
import { BRANDS } from "@/lib/listings";
import { BRAND_LOGOS } from "@/lib/brand-logos";
import { LayoutGrid } from "lucide-react";

const TITLE = "Prix des voitures neuves en Tunisie : modèles et versions | Sayara";
const DESCRIPTION =
  "Le catalogue des voitures neuves par marque : prix à partir de, motorisations et versions de chaque modèle.";

export const Route = createFileRoute("/neuf/")({
  staticData: { sitemap: true },
  validateSearch: parseNewCarSearch,
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(newCarsQueryOptions(deps)),
      context.queryClient.ensureQueryData(electricNewCarChoicesQueryOptions),
    ]);
  },
  head: ({ match }) => {
    const { marque, carburant } = match.search;
    const electric = carburant === "electrique";
    if (marque)
      return seoHead({
        title: electric
          ? `${marque} électrique neuve en Tunisie : prix et autonomie | Sayara`
          : `Prix ${marque} neuve en Tunisie : modèles et versions | Sayara`,
        description: `Prix des ${marque} neuves${electric ? " électriques" : ""} en Tunisie : modèles, versions, fiches techniques et concessionnaire.`,
        path: pathWithSearch("/neuf", { marque, carburant: electric ? carburant : undefined }),
      });
    if (electric)
      return seoHead({
        title: "Voitures électriques neuves en Tunisie : prix et autonomie | Sayara",
        description:
          "Prix des voitures électriques neuves en Tunisie : batterie, autonomie, temps de recharge et fiches techniques de chaque version.",
        path: pathWithSearch("/neuf", { carburant }),
      });
    return seoHead({ title: TITLE, description: DESCRIPTION, path: "/neuf" });
  },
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
  const electric = search.carburant === "electrique";
  const showModels = Object.entries(search).some(
    ([key, value]) => key !== "page" && !(electric && key === "carburant") && value !== undefined,
  );
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(newCarsQueryOptions(search));
  const { data: electricChoices } = useSuspenseQuery(electricNewCarChoicesQueryOptions);
  const page = search.page ?? 1;
  const pageCount = Math.max(1, Math.ceil(data.count / NEW_CARS_PAGE_SIZE));
  const brands = newCarBrandChoices(BRANDS, electricChoices.map((car) => car.brand), electric);
  const allBrandsSearch = { ...search };
  delete allBrandsSearch.page;

  function setPage(p: number) {
    void navigate({
      to: ".",
      search: {
        ...search,
        page: p,
      },
    });
  }

  const searchForm = (
    <VehicleSearchForm
      key={JSON.stringify(search)}
      mode="neuf"
      electricNew={electric}
      electricChoices={electricChoices}
      search={search}
      onSearch={(values) =>
        void navigate({
          to: ".",
          search: parseNewCarSearch({ ...values, concessionnaire: search.concessionnaire }),
        })
      }
    />
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="rounded-3xl bg-primary p-8 text-primary-foreground sm:p-10">
        <p className="text-sm font-semibold tracking-widest uppercase text-primary-foreground/75">
          Le guide du neuf · Sayara
        </p>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl">
          Voitures neuves{search.marque ? ` ${search.marque}` : ""}
        </h1>
        {search.concessionnaire ? (
          <p className="mt-4 text-xl font-bold">Concessionnaire : {search.concessionnaire}</p>
        ) : null}
        <p className="mt-4 max-w-2xl text-primary-foreground/80">
          Toutes les marques, les prix et les fiches techniques. Trouvez votre modèle, puis
          découvrez chaque version en détail.
        </p>
      </header>
      <div id={!electric ? "marques" : undefined} className="scroll-mt-32">
      {!electric ? searchForm : null}
      {!search.marque ? (
        <section id={electric ? "marques" : undefined} className="mt-8 scroll-mt-32" aria-label="Choisir une marque">
          <h2 className="text-xl font-bold">Les voitures neuves par marque</h2>
          <nav
            className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6"
            aria-label="Marques"
          >
            <Link
              to="/neuf"
              search={allBrandsSearch}
              className={cn(
                chip,
                "flex flex-col items-center justify-center gap-3 rounded-xl py-4 text-center",
                chipOn,
              )}
            >
              <span className="flex h-16 w-24 items-center justify-center">
                <LayoutGrid className="size-8" aria-hidden="true" />
              </span>
              <span>Toutes les marques</span>
            </Link>
            {brands.map((b, index) => (
              <Link
                key={b}
                to="/neuf"
                search={{ ...search, marque: b, page: 1 }}
                className={cn(
                  chip,
                  "flex flex-col items-center justify-center gap-3 rounded-xl py-4 text-center",
                  chipOff,
                )}
              >
                <span className="flex h-16 w-24 items-center justify-center rounded-lg bg-card p-2">
                  <img
                    src={BRAND_LOGOS[b]}
                    alt=""
                    width={80}
                    height={48}
                    loading={index < 12 ? "eager" : "lazy"}
                    className="h-12 w-20 object-contain"
                  />
                </span>
                <span>{b}</span>
              </Link>
            ))}
          </nav>
        </section>
      ) : null}
      {electric ? searchForm : null}
      </div>
      {showModels ? <>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">
          {data.count} modèle{data.count > 1 ? "s" : ""} au catalogue
        </h2>
        {Object.keys(search).some((key) => key !== "page") ? (
          <Link to="/neuf" search={electric ? { carburant: "electrique" } : {}} className="text-sm font-semibold text-primary hover:underline">
            Effacer les filtres
          </Link>
        ) : null}
      </div>

      {data.items.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-border p-12 text-center text-muted-foreground">
          Aucun modèle neuf {search.marque ? `${search.marque} ` : ""}
          {search.concessionnaire ? `rattaché à ${search.concessionnaire} ` : ""}au catalogue pour
          le moment.
        </p>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {data.items.map((car, i) => (
            <Fragment key={car.id}>
              <NewCarCard car={car} eager={i < 4} />
              {i === 3 ? <Advertisement placement="new_list" className="col-span-full" /> : null}
            </Fragment>
          ))}
        </div>
      )}

      {data.items.length < 4 ? <Advertisement placement="new_list" previewOnly /> : null}
      <Pager page={page} pageCount={pageCount} onPage={setPage} />
      <Advertisement placement="new_list_bottom" previewOnly={data.items.length <= 4} />
      </> : null}
    </div>
  );
}
