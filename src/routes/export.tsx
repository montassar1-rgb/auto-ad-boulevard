import { seoHead } from "@/lib/seo";
import { Fragment } from "react";
import { Advertisement } from "@/components/advertisement";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Globe, Search } from "lucide-react";
import { ListingCard } from "@/components/listing-card";
import { FeaturedListings } from "@/components/featured-listings";
import { ExportDemoListings } from "@/components/export-demo-listings";
import { Pager } from "@/components/pager";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { EXPORT_COUNTRIES, EXPORT_REGIONS, countriesOfRegion } from "@/lib/export-countries";
import { exportListingsQueryOptions, parseExportSearch, type ExportSearch } from "@/lib/export";
import { BRANDS, CONDITIONS, CURRENCIES, FUELS, PAGE_SIZE } from "@/lib/listings";

const TITLE = "Voiture Export — Europe, Chine, Corée du Sud et Golfe | Sayara";
const DESCRIPTION =
  "Voitures neuves et d’occasion proposées par des vendeurs professionnels en Europe, en Chine, en Corée du Sud et dans les pays du Golfe, à envoyer en Tunisie.";

export const Route = createFileRoute("/export")({
  staticData: { sitemap: false },
  // The Voiture Export section is hidden: its address sends visitors to the used-car ads.
  beforeLoad: () => {
    throw redirect({ to: "/annonces", search: {}, statusCode: 301 });
  },
  validateSearch: parseExportSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(exportListingsQueryOptions(deps)),
  head: () => seoHead({ title: TITLE, description: DESCRIPTION, path: "/export" }),
  component: ExportPage,
  errorComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">
      Les voitures export n'ont pas pu être chargées. Rechargez la page pour réessayer.
    </p>
  ),
  notFoundComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">Page introuvable.</p>
  ),
});

const REGION_TABS = [{ value: "tous", label: "Toutes les régions" }, ...EXPORT_REGIONS];

function ExportPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(exportListingsQueryOptions(search));
  const page = search.page ?? 1;
  const pageCount = Math.max(1, Math.ceil(data.count / PAGE_SIZE));
  const countries = search.region ? countriesOfRegion(search.region) : EXPORT_COUNTRIES;
  const hasFilters = Object.keys(search).some((k) => k !== "page");

  function go(next: ExportSearch) {
    void navigate({ to: ".", search: next });
  }

  const select = (
    name: keyof ExportSearch,
    label: string,
    options: { value: string; label: string }[],
    empty: string,
  ) => (
    <div className="grid min-w-0 gap-1.5">
      <Label htmlFor={`export-${name}`}>{label}</Label>
      <Select name={name} defaultValue={String(search[name] ?? "tous")}>
        <SelectTrigger id={`export-${name}`} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="tous">{empty}</SelectItem>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="grid gap-6 rounded-2xl border border-border bg-card p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-semibold text-primary">
            <Globe className="size-4 shrink-0" aria-hidden="true" /> Europe · Chine · Corée du Sud · Pays du Golfe
          </p>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">Voiture Export</h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Des voitures neuves et d’occasion proposées par des vendeurs professionnels à
            l’étranger, à envoyer en Tunisie. Contactez directement le vendeur pour le prix final et
            les conditions d’envoi.
          </p>
        </div>
        <div className="rounded-xl bg-accent p-5 lg:max-w-xs">
          <p className="font-semibold">Vous êtes un professionnel à l’étranger ?</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Créez un compte « Professionnel export » et publiez vos voitures.
          </p>
          <Button asChild variant="highlight" className="mt-3">
            <Link to="/deposer">Publier une voiture</Link>
          </Button>
        </div>
        <p className="text-sm lg:col-span-2">
          Avant d’acheter, consultez le{" "}
          <Link to="/guide-import" search={{}} className="font-medium text-primary underline">
            guide d’importation et l’estimateur des frais
          </Link>
          .
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Région d’origine">
        {REGION_TABS.map((tab) => {
          const active = (search.region ?? "tous") === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              aria-pressed={active}
              onClick={() => {
                // Changing region restarts from page one and drops a country of another region.
                const { page: _page, pays: _pays, region: _region, ...rest } = search;
                go(tab.value === "tous" ? rest : { ...rest, region: tab.value });
              }}
              className={cn(
                "cursor-pointer rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <form
        key={JSON.stringify(search)}
        aria-label="Recherche de voitures export"
        onSubmit={(e) => {
          e.preventDefault();
          const values = Object.fromEntries(new FormData(e.currentTarget));
          go(parseExportSearch({ ...values, region: search.region }));
        }}
        className="mt-4 grid items-end gap-3 rounded-2xl border border-border bg-card p-5 shadow-card sm:grid-cols-2 lg:grid-cols-4"
      >
        {select(
          "pays",
          "Pays d’origine",
          countries.map((c) => ({ value: c, label: c })),
          "Tous les pays",
        )}
        {select("etat", "État", CONDITIONS, "Neuf et occasion")}
        {select(
          "marque",
          "Marque",
          BRANDS.map((b) => ({ value: b, label: b })),
          "Toutes les marques",
        )}
        {select("carburant", "Carburant", FUELS, "Tous")}
        {select("devise", "Monnaie du prix", CURRENCIES, "Toutes les monnaies")}
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor="export-prixMax">Budget max</Label>
          <Input
            id="export-prixMax"
            name="prixMax"
            type="number"
            min={0}
            placeholder="Dans la monnaie choisie"
            defaultValue={search.prixMax ?? ""}
          />
        </div>
        <Button type="submit" className="lg:col-start-4">
          <Search aria-hidden="true" /> Rechercher
        </Button>
        <p className="text-sm text-muted-foreground sm:col-span-2 lg:col-span-4">
          Les prix sont affichés dans la monnaie choisie par chaque vendeur ; le budget s’applique
          une fois la monnaie sélectionnée.
        </p>
      </form>

      <ExportDemoListings />
      {page === 1 && !hasFilters ? <FeaturedListings section="export" className="mt-8" /> : null}

      <p className="mt-6 text-muted-foreground">
        {data.count} voiture{data.count > 1 ? "s" : ""} export en ligne
        {hasFilters ? " pour votre recherche" : ""}.
        {hasFilters ? (
          <>
            {" "}
            <Link to="/export" search={{}} className="font-medium text-primary hover:underline">
              Effacer les filtres
            </Link>
          </>
        ) : null}
      </p>

      {data.items.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-border p-12 text-center text-muted-foreground">
          {hasFilters
            ? "Aucune voiture export ne correspond à votre recherche."
            : "Aucune voiture export pour le moment. Les annonces des vendeurs apparaîtront ici après validation."}
        </p>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {data.items.map((l, i) => (
            <Fragment key={l.id}>
              <ListingCard listing={l} eager={i < 4} />
              {i === 3 ? <Advertisement placement="export_list" className="col-span-full" /> : null}
            </Fragment>
          ))}
        </div>
      )}

      {data.items.length < 4 ? <Advertisement placement="export_list" previewOnly /> : null}
      <Pager
        page={page}
        pageCount={pageCount}
        onPage={(p) => {
          const { page: _page, ...rest } = search;
          go(p > 1 ? { ...rest, page: p } : rest);
        }}
      />
      <Advertisement placement="export_list_bottom" previewOnly={data.items.length <= 4} />
    </div>
  );
}
