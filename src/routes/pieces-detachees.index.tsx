import { useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, CarFront, Cog, MapPin, Plus } from "lucide-react";
import { CitySelect } from "@/components/city-select";
import { DelegationSelect } from "@/components/delegation-select";
import { Pager } from "@/components/pager";
import { PartCategoryFields } from "@/components/part-category-fields";
import { PartVehicleFields } from "@/components/part-vehicle-fields";
import { SellerBadge } from "@/components/seller-badge";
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
import {
  PART_CONDITIONS,
  PART_PAGE_SIZE,
  VIN_TYPE_LENGTH,
  formatPartPrice,
  isVin,
  normalizeVin,
  parsePartSearch,
  partCategoriesQueryOptions,
  partCategoryLabel,
  partConditionLabel,
  partFamilies,
  partVehicle,
  partsQueryOptions,
} from "@/lib/parts";
import { seoHead, slugParam } from "@/lib/seo";

const title = "Pièces détachées auto en Tunisie, neuves et d’occasion | Sayara";
const description =
  "Trouvez une pièce auto en Tunisie : filtres, freinage, embrayage, moteur, éclairage, carrosserie… Annonces de particuliers et de professionnels, recherche par véhicule, référence ou numéro de châssis (VIN).";

export const Route = createFileRoute("/pieces-detachees/")({
  staticData: { sitemap: true },
  validateSearch: parsePartSearch,
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(partsQueryOptions(deps)),
      context.queryClient.ensureQueryData(partCategoriesQueryOptions),
    ]);
  },
  head: () => seoHead({ title, description, path: "/pieces-detachees" }),
  component: PartsPage,
  errorComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16">
      Les pièces n’ont pas pu être chargées. Rechargez la page pour réessayer.
    </p>
  ),
  notFoundComponent: () => <p className="p-8">Page introuvable.</p>,
});

function PartsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(partsQueryOptions(search));
  const { data: categories } = useSuspenseQuery(partCategoriesQueryOptions);
  const families = partFamilies(categories);
  const page = search.page ?? 1;
  const { page: _page, ...criteria } = search;
  const filtered = Object.keys(criteria).length > 0;
  const initialCity = search.ville ?? "";
  const [city, setCity] = useState(initialCity);
  const [condition, setCondition] = useState(search.etat ?? "tous");
  const [vinError, setVinError] = useState("");
  const family = families.find((f) => f.value === search.categorie);
  const formRef = useRef<HTMLFormElement>(null);
  /** Runs the search with what the form holds; `vehicle` wins over fields not yet re-rendered. */
  const runSearch = (vehicle?: { brand: string; model: string; engine: string }) => {
    if (!formRef.current) return;
    const form: Record<string, unknown> = Object.fromEntries(new FormData(formRef.current));
    if (vehicle) {
      form["marque"] = vehicle.brand;
      form["modele"] = vehicle.model;
      form["moteur"] = vehicle.engine;
    }
    const vin = normalizeVin(String(form["vin"] ?? ""));
    if (vin && !isVin(vin)) {
      setVinError("Le VIN compte 17 lettres et chiffres, sans I, O ni Q.");
      return;
    }
    setVinError("");
    void navigate({ to: ".", search: parsePartSearch(form) });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-10">
        <p className="text-sm font-semibold text-primary">Pièces détachées</p>
        <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
          Pièces auto neuves et d’occasion en Tunisie
        </h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Cherchez par catégorie, par véhicule, par référence ou par numéro de châssis (VIN), puis
          contactez directement le vendeur, particulier ou professionnel.
        </p>
        <Button asChild variant="highlight" className="mt-5">
          <Link to="/deposer-piece">
            <Plus /> Vendre une pièce
          </Link>
        </Button>
      </div>

      <form
        key={JSON.stringify(criteria)}
        ref={formRef}
        aria-label="Rechercher une pièce"
        className="mt-6 grid items-end gap-4 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault();
          runSearch();
        }}
      >
        <fieldset className="min-w-0 rounded-xl bg-accent p-4 sm:col-span-2 lg:col-span-4">
          <legend className="float-left mb-3 flex w-full items-center gap-2 text-base font-bold">
            <CarFront className="size-5 text-primary" aria-hidden="true" />
            Sélectionnez votre véhicule
          </legend>
          <div className="clear-both grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <PartVehicleFields
              idPrefix="part-filter-"
              brandName="marque"
              modelName="modele"
              engineName="moteur"
              defaultBrand={search.marque ?? ""}
              defaultModel={search.modele ?? ""}
              defaultEngine={search.moteur ?? ""}
              filter
              onPick={runSearch}
            />
            <div className="grid min-w-0 gap-1.5">
              <Label htmlFor="part-filter-year">Année du véhicule</Label>
              <Input
                id="part-filter-year"
                name="annee"
                inputMode="numeric"
                maxLength={4}
                defaultValue={search.annee ?? ""}
                placeholder="Toutes"
              />
            </div>
          </div>
        </fieldset>
        <PartCategoryFields
          idPrefix="part-filter-"
          families={families}
          categoryName="categorie"
          subcategoryName="sous"
          defaultCategory={search.categorie ?? ""}
          defaultSubcategory={search.sous ?? ""}
          filter
        />
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor="part-filter-condition">État</Label>
          <input type="hidden" name="etat" value={condition === "tous" ? "" : condition} />
          <Select value={condition} onValueChange={setCondition}>
            <SelectTrigger id="part-filter-condition" className="w-full min-w-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="tous">Neuf et occasion</SelectItem>
              {PART_CONDITIONS.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor="part-filter-city">Ville</Label>
          <CitySelect id="part-filter-city" name="ville" defaultValue={initialCity} onValueChange={setCity} />
        </div>
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor="part-filter-delegation">Délégation</Label>
          <DelegationSelect
            key={city}
            id="part-filter-delegation"
            governorate={city}
            defaultValue={city === initialCity ? (search.delegation ?? "") : ""}
            filter
          />
        </div>
        <div className="grid min-w-0 gap-1.5 sm:col-span-2">
          <Label htmlFor="part-filter-vin">Numéro de châssis (VIN)</Label>
          <Input
            id="part-filter-vin"
            name="vin"
            maxLength={20}
            autoCapitalize="characters"
            spellCheck={false}
            defaultValue={search.vin ?? ""}
            placeholder="17 caractères, sur la carte grise"
            aria-describedby="part-filter-vin-help"
            aria-invalid={vinError ? true : undefined}
            className="uppercase placeholder:normal-case"
          />
        </div>
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor="part-filter-keyword">Référence ou mot-clé</Label>
          <Input id="part-filter-keyword" name="q" maxLength={60} defaultValue={search.q ?? ""} />
        </div>
        <Button type="submit">Rechercher</Button>
        <p
          id="part-filter-vin-help"
          role={vinError ? "alert" : undefined}
          className={`text-sm sm:col-span-2 lg:col-span-4 ${vinError ? "font-medium text-destructive" : "text-muted-foreground"}`}
        >
          {vinError ||
            `La recherche par VIN affiche les pièces dont le vendeur a indiqué un véhicule du même type (mêmes ${VIN_TYPE_LENGTH} premiers caractères). Vérifiez toujours la compatibilité avec le vendeur.`}
        </p>
      </form>
      {filtered ? (
        <Link to="/pieces-detachees" search={{}} className="mt-3 inline-block text-sm font-medium text-primary">
          Effacer les filtres
        </Link>
      ) : null}

      {!filtered ? (
        <section aria-labelledby="part-categories" className="mt-8">
          <h2 id="part-categories" className="text-xl font-bold">
            Catalogue des pièces
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {families.map((f) => (
              <Link
                key={f.value}
                to="/pieces-detachees"
                search={{ categorie: f.value }}
                className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-xl border border-border bg-card p-4 hover:border-primary"
              >
                <span className="rounded-lg bg-accent p-2 text-accent-foreground">
                  <Cog className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold">{f.label}</span>
                  <span className="line-clamp-2 text-sm text-muted-foreground">
                    {f.children.map((c) => c.label).join(" · ")}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : family && !search.sous ? (
        <nav aria-label={`Sous-catégories de ${family.label}`} className="mt-6 flex flex-wrap gap-2">
          {family.children.map((c) => (
            <Link
              key={c.value}
              to="/pieces-detachees"
              search={{ ...criteria, sous: c.value }}
              className="rounded-full border border-border bg-card px-3 py-1.5 text-sm font-medium hover:border-primary"
            >
              {c.label}
            </Link>
          ))}
        </nav>
      ) : null}

      <h2 className="mt-8 text-xl font-bold">
        {filtered ? "Résultats de votre recherche" : "Dernières pièces déposées"}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
        {data.count} pièce{data.count > 1 ? "s" : ""}
        {filtered ? " pour votre recherche" : " en ligne"}
      </p>
      <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {data.items.map((p) => {
          const image = p.images[0];
          const vehicle = partVehicle(p);
          return (
            <article
              key={p.id}
              className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card"
            >
              <div className="relative aspect-[3/2] bg-muted">
                {image ? (
                  <img
                    src={image}
                    alt={p.title}
                    width={640}
                    height={427}
                    loading="lazy"
                    className="size-full object-cover"
                  />
                ) : (
                  <div className="flex size-full items-center justify-center text-muted-foreground">
                    <Cog className="size-10" aria-hidden="true" />
                  </div>
                )}
                <span className="absolute top-2 left-2 rounded-full bg-card px-2.5 py-1 text-xs font-semibold shadow-sm">
                  {partConditionLabel(p.condition)}
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-1 p-3">
                <p className="text-xs font-semibold text-primary">
                  {partCategoryLabel(p.subcategory, categories)}
                </p>
                <h3 className="line-clamp-2 text-base leading-snug font-semibold break-words">{p.title}</h3>
                <p className="text-lg font-extrabold text-price">{formatPartPrice(p.price)}</p>
                {vehicle || p.engine || p.reference ? (
                  <p className="text-sm break-words text-muted-foreground">
                    {[vehicle, p.engine, p.reference ? `Réf. ${p.reference}` : ""].filter(Boolean).join(" · ")}
                  </p>
                ) : null}
                <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <span className="break-words">{p.seller_name}</span>
                  <SellerBadge type={p.seller_type} />
                </p>
                <p className="flex gap-2 text-sm text-muted-foreground">
                  <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span className="break-words">
                    {p.city}
                    {p.delegation ? `, ${p.delegation}` : ""}
                  </span>
                </p>
                <Button asChild variant="outline" className="mt-auto self-start" size="sm">
                  <Link to="/pieces-detachees/$id" params={{ id: slugParam(p.title, p.id) }}>
                    Voir la pièce <ArrowRight />
                  </Link>
                </Button>
              </div>
            </article>
          );
        })}
      </div>
      {!data.items.length ? (
        <p className="mt-4 rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
          {search.vin
            ? "Aucune pièce n’est encore associée à ce type de véhicule. Essayez avec la marque et le modèle."
            : filtered
              ? "Aucune pièce ne correspond à votre recherche."
              : "Aucune pièce en ligne pour le moment."}
        </p>
      ) : null}
      <Pager
        page={page}
        pageCount={Math.ceil(data.count / PART_PAGE_SIZE)}
        onPage={(next) => void navigate({ to: ".", search: parsePartSearch({ ...search, page: next }) })}
      />

      <section className="mt-10 rounded-2xl bg-accent p-6">
        <h2 className="text-xl font-bold">Vous avez des pièces à vendre ?</h2>
        <p className="mt-2 text-muted-foreground">
          Particulier ou professionnel, déposez gratuitement vos pièces neuves ou d’occasion : elles
          sont publiées après validation.
        </p>
        <Button asChild className="mt-4">
          <Link to="/deposer-piece">Déposer une annonce de pièce</Link>
        </Button>
      </section>
    </div>
  );
}
