import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { ListingCard } from "@/components/listing-card";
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
import {
  BRANDS,
  FUELS,
  PAGE_SIZE,
  listingsQueryOptions,
  parseListingSearch,
  type ListingSearch,
} from "@/lib/listings";

const TITLE = "Annonces de voitures d'occasion — Karhba";
const DESCRIPTION =
  "Toutes les annonces de voitures d'occasion de particuliers et de garages : filtrez par marque, carburant, prix et type de vendeur.";

export const Route = createFileRoute("/annonces/")({
  validateSearch: parseListingSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(listingsQueryOptions(deps)),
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
  { value: "garage", label: "Garages" },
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

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next: ListingSearch = { ...search };
    delete next.page;
    const q = String(form.get("q") ?? "").trim();
    if (q) next.q = q;
    else delete next.q;
    const prixMax = Number(form.get("prixMax"));
    if (Number.isFinite(prixMax) && prixMax > 0) next.prixMax = Math.floor(prixMax);
    else delete next.prixMax;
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
        className="mt-6 inline-flex rounded-full border border-border bg-card p-1"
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
                "cursor-pointer rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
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

      <form
        key={`${search.q ?? ""}|${search.prixMax ?? ""}`}
        onSubmit={handleSubmit}
        className="mt-4 grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto] lg:items-end"
      >
        <div className="grid gap-1.5">
          <Label htmlFor="q">Recherche</Label>
          <Input
            id="q"
            name="q"
            placeholder="Modèle, ville…"
            defaultValue={search.q ?? ""}
            maxLength={60}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="marque">Marque</Label>
          <Select value={search.marque ?? "tous"} onValueChange={(v) => setFilter("marque", v)}>
            <SelectTrigger id="marque" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="tous">Toutes</SelectItem>
              {BRANDS.map((b) => (
                <SelectItem key={b} value={b}>
                  {b}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="carburant">Carburant</Label>
          <Select
            value={search.carburant ?? "tous"}
            onValueChange={(v) => setFilter("carburant", v)}
          >
            <SelectTrigger id="carburant" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="tous">Tous</SelectItem>
              {FUELS.map((f) => (
                <SelectItem key={f.value} value={f.value}>
                  {f.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="prixMax">Prix max (DT)</Label>
          <Input
            id="prixMax"
            name="prixMax"
            type="number"
            min={0}
            step={500}
            inputMode="numeric"
            placeholder="50000"
            defaultValue={search.prixMax ?? ""}
          />
        </div>
        <Button type="submit">
          <Search /> Rechercher
        </Button>
      </form>

      {hasFilters ? (
        <Link
          to="/annonces"
          className="mt-3 inline-block text-sm font-medium text-primary hover:underline"
        >
          Effacer les filtres
        </Link>
      ) : null}

      {data.items.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-border p-12 text-center text-muted-foreground">
          Aucune annonce ne correspond à votre recherche.
        </p>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((l, i) => (
            <ListingCard key={l.id} listing={l} eager={i < 3} />
          ))}
        </div>
      )}

      {pageCount > 1 ? (
        <div className="mt-10 flex items-center justify-center gap-4">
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
    </div>
  );
}
