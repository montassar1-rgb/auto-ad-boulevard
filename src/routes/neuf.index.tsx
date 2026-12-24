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
  electricNewCarBrandsQueryOptions,
  newCarBrandChoices,
  newCarsQueryOptions,
  parseNewCarSearch,
} from "@/lib/catalog";
import { VehicleSearchForm } from "@/components/vehicle-search-form";
import { BRANDS } from "@/lib/listings";
import { BRAND_LOGOS } from "@/lib/brand-logos";
import { LayoutGrid } from "lucide-react";

const TITLE = "New car prices in Tunisia: models and trims | Sayara";
const DESCRIPTION =
  "Browse new cars by brand: starting prices, powertrains and trims for each model.";

export const Route = createFileRoute("/neuf/")({
  staticData: { sitemap: true },
  validateSearch: parseNewCarSearch,
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(newCarsQueryOptions(deps)),
      context.queryClient.ensureQueryData(electricNewCarBrandsQueryOptions),
    ]);
  },
  head: ({ match }) => {
    const { marque, carburant } = match.search;
    const electric = carburant === "electrique";
    if (marque)
      return seoHead({
        title: electric
          ? `New ${marque} electric cars in Tunisia: prices and range | Sayara`
          : `Price ${marque} car prices in Tunisia: models and trims | Sayara`,
        description: `New ${marque}${electric ? " electric" : ""} car prices in Tunisia: models, trims, specifications and dealerships.`,
        path: pathWithSearch("/neuf", { marque, carburant: electric ? carburant : undefined }),
      });
    if (electric)
      return seoHead({
        title: "New electric cars in Tunisia: prices and range | Sayara",
        description:
          "New electric car prices in Tunisia: battery, range, charging times and specifications for each trim.",
        path: pathWithSearch("/neuf", { carburant }),
      });
    return seoHead({ title: TITLE, description: DESCRIPTION, path: "/neuf" });
  },
  component: NewCarsPage,
  errorComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">
      New cars could not be loaded. Reload the page to try again.
    </p>
  ),
  notFoundComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">Page not found.</p>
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
  const { data: electricBrands } = useSuspenseQuery(electricNewCarBrandsQueryOptions);
  const page = search.page ?? 1;
  const pageCount = Math.max(1, Math.ceil(data.count / NEW_CARS_PAGE_SIZE));
  const brands = newCarBrandChoices(BRANDS, electricBrands, search.carburant === "electrique");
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

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="rounded-3xl bg-primary p-8 text-primary-foreground sm:p-10">
        <p className="text-sm font-semibold tracking-widest uppercase text-primary-foreground/75">
          The new car guide · Sayara
        </p>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl">
          New cars{search.marque ? ` ${search.marque}` : ""}
        </h1>
        {search.concessionnaire ? (
          <p className="mt-4 text-xl font-bold">Dealership: {search.concessionnaire}</p>
        ) : null}
        <p className="mt-4 max-w-2xl text-primary-foreground/80">
          All brands, prices and specifications. Find your model, then explore each trim in detail.
        </p>
      </header>
      {!search.marque ? (
        <section id="marques" className="mt-8 scroll-mt-32" aria-label="Choose a brand">
          <h2 className="text-xl font-bold">New cars by brand</h2>
          <nav
            className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6"
            aria-label="Brands"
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
              <span>All brands</span>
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
      <VehicleSearchForm
        mode="neuf"
        search={search}
        onSearch={(values) =>
          void navigate({
            to: ".",
            search: parseNewCarSearch({ ...values, concessionnaire: search.concessionnaire }),
          })
        }
      />
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">
          {data.count} model{data.count > 1 ? "s" : ""} in the catalog
        </h2>
        {Object.keys(search).some((key) => key !== "page") ? (
          <Link to="/neuf" className="text-sm font-semibold text-primary hover:underline">
            Clear filters
          </Link>
        ) : null}
      </div>

      {data.items.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-border p-12 text-center text-muted-foreground">
          No new car models {search.marque ? `${search.marque} ` : ""}
          {search.concessionnaire ? `assigned to ${search.concessionnaire} ` : ""}in the catalog yet.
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
    </div>
  );
}
