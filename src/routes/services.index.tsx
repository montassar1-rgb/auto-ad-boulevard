import { SellerBadge } from "@/components/seller-badge";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CircleDot,
  Cog,
  Droplets,
  KeyRound,
  MapPin,
  PaintRoller,
  Plus,
  ScanSearch,
  ShieldCheck,
  Ship,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { CitySelect } from "@/components/city-select";
import { DelegationSelect } from "@/components/delegation-select";
import { Pager } from "@/components/pager";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { clip, seoHead, slugParam } from "@/lib/seo";
import { logoUrl } from "@/lib/professionals";
import {
  SERVICE_PAGE_SIZE,
  serviceCategoriesQueryOptions,
  parseServiceSearch,
  serviceCategoryLabel,
  servicesQueryOptions,
} from "@/lib/services";

const title = "Services auto en Tunisie : garages, lavage, pneus, location | Sayara";
const description =
  "Trouvez un professionnel de l’automobile près de chez vous : diagnostic, mécanique, carrosserie, lavage, pneus, pièces de rechange, import, assurance et location de voitures.";

const ICONS: Record<string, LucideIcon> = {
  "diagnostic-inspection": ScanSearch,
  "pieces-de-rechange": Cog,
  "import-voiture": Ship,
  "lavage-entretien": Droplets,
  "carrosserie-peinture": PaintRoller,
  "pneus-jantes": CircleDot,
  "assurance-leasing": ShieldCheck,
  "mecanique-electrique": Wrench,
  "location-voitures": KeyRound,
};

export const Route = createFileRoute("/services/")({
  staticData: { sitemap: true },
  validateSearch: parseServiceSearch,
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(servicesQueryOptions(deps)),
      context.queryClient.ensureQueryData(serviceCategoriesQueryOptions),
    ]);
  },
  head: () => seoHead({ title, description, path: "/services" }),
  component: ServicesPage,
  errorComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16">
      Les services n’ont pas pu être chargés. Rechargez la page pour réessayer.
    </p>
  ),
  notFoundComponent: () => <p className="p-8">Page introuvable.</p>,
});

function ServicesPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(servicesQueryOptions(search));
  const { data: categories } = useSuspenseQuery(serviceCategoriesQueryOptions);
  const page = search.page ?? 1;
  const filtered = Boolean(search.categorie || search.ville || search.delegation);
  const initialCity = search.ville ?? "";
  const [city, setCity] = useState(initialCity);
  const [category, setCategory] = useState(search.categorie ?? "toutes");

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-10">
        <p className="text-sm font-semibold text-primary">Services auto</p>
        <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
          Tous vos services automobiles, au même endroit
        </h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Entretien et réparation, lavage, pneus, carrosserie, pièces, import, assurance et location :
          trouvez un prestataire près de chez vous et contactez-le directement.
        </p>
        <Button asChild variant="highlight" className="mt-5">
          <Link to="/deposer-service">
            <Plus /> Proposer un service
          </Link>
        </Button>
      </div>

      <form
        key={`${search.categorie ?? ""}-${search.ville ?? ""}-${search.delegation ?? ""}`}
        aria-label="Filtrer les services"
        className="mt-6 grid items-end gap-4 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          void navigate({ to: ".", search: parseServiceSearch(Object.fromEntries(form)) });
        }}
      >
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor="service-filter-category">Catégorie</Label>
          <input type="hidden" name="categorie" value={category === "toutes" ? "" : category} />
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger id="service-filter-category" className="w-full min-w-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="toutes">Toutes les catégories</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor="service-filter-city">Ville</Label>
          <CitySelect
            id="service-filter-city"
            name="ville"
            defaultValue={initialCity}
            onValueChange={setCity}
          />
        </div>
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor="service-filter-delegation">Délégation</Label>
          <DelegationSelect
            key={city}
            id="service-filter-delegation"
            governorate={city}
            defaultValue={city === initialCity ? (search.delegation ?? "") : ""}
            filter
          />
        </div>
        <Button type="submit">Rechercher</Button>
      </form>
      {filtered ? (
        <Link
          to="/services"
          search={{}}
          className="mt-3 inline-block text-sm font-medium text-primary"
        >
          Effacer les filtres
        </Link>
      ) : null}

      {!filtered ? (
        <section aria-labelledby="service-categories" className="mt-8">
          <h2 id="service-categories" className="text-xl font-bold">
            Toutes les catégories
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((c) => {
              const Icon = ICONS[c.value] ?? Wrench;
              return (
                <Link
                  key={c.value}
                  to="/services"
                  search={{ categorie: c.value }}
                  className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-xl border border-border bg-card p-4 hover:border-primary"
                >
                  <span className="rounded-lg bg-accent p-2 text-accent-foreground">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{c.label}</span>
                    <span className="block text-sm text-muted-foreground">{c.description}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      <h2 className="mt-8 text-xl font-bold">
        {filtered ? "Résultats de votre recherche" : "Dernières annonces de services"}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
        {data.count} service{data.count > 1 ? "s" : ""}
        {filtered ? " pour votre recherche" : " en ligne"}
      </p>
      <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {data.items.map((s) => {
          const Icon = ICONS[s.category] ?? Wrench;
          const image = s.images[0];
          return (
            <article
              key={s.id}
              className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card"
            >
              <div className="relative aspect-[4/3] bg-muted">
                {image ? (
                  <img
                    src={image}
                    alt={s.title}
                    width={640}
                    height={480}
                    loading="lazy"
                    className="size-full object-cover"
                  />
                ) : (
                  <div className="flex size-full items-center justify-center text-muted-foreground">
                    <Icon className="size-10" aria-hidden="true" />
                  </div>
                )}
                {s.provider_logo_path ? (
                  <ServiceCardLogo path={s.provider_logo_path} name={s.provider_name} />
                ) : null}
              </div>
              <div className={`flex flex-1 flex-col gap-1.5 p-4 ${s.provider_logo_path ? "pt-10" : ""}`}>
                <p className="text-xs font-semibold text-primary">
                  {serviceCategoryLabel(s.category, categories)}
                </p>
                <h3 className="line-clamp-2 text-base leading-snug font-semibold break-words">{s.title}</h3>
                <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <span className="break-words">{s.provider_name}</span>
                  <SellerBadge type={s.provider_type} />
                </p>
                <p className="flex gap-2 text-sm text-muted-foreground">
                  <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span className="break-words">
                    {s.city}
                    {s.delegation ? `, ${s.delegation}` : ""}
                  </span>
                </p>
                <p className="line-clamp-2 text-sm break-words text-muted-foreground">
                  {clip(s.description, 110)}
                </p>
                <Button asChild variant="outline" className="mt-auto self-start" size="sm">
                  <Link to="/services/$id" params={{ id: slugParam(s.title, s.id) }}>
                    Voir le service <ArrowRight />
                  </Link>
                </Button>
              </div>
            </article>
          );
        })}
      </div>
      {!data.items.length ? (
        <p className="mt-4 rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
          {filtered
            ? "Aucun service ne correspond à votre recherche."
            : "Aucun service en ligne pour le moment."}
        </p>
      ) : null}
      <Pager
        page={page}
        pageCount={Math.ceil(data.count / SERVICE_PAGE_SIZE)}
        onPage={(next) =>
          void navigate({ to: ".", search: parseServiceSearch({ ...search, page: next }) })
        }
      />

      <section className="mt-10 rounded-2xl bg-accent p-6">
        <h2 className="text-xl font-bold">Vous proposez un service automobile ?</h2>
        <p className="mt-2 text-muted-foreground">
          Déposez gratuitement votre annonce de service : elle est publiée après validation.
        </p>
        <Button asChild className="mt-4">
          <Link to="/deposer-service">Déposer une annonce de service</Link>
        </Button>
      </section>
    </div>
  );
}

function ServiceCardLogo({ path, name }: { path: string; name: string }) {
  const { data } = useQuery({
    queryKey: ["professional-logo", path],
    queryFn: () => logoUrl(path),
    staleTime: 5 * 60 * 1000,
  });
  return (
    <div className="absolute bottom-0 left-1/2 flex size-16 -translate-x-1/2 translate-y-1/2 items-center justify-center overflow-hidden rounded-full border-4 border-card bg-card shadow-sm">
      {data ? (
        <img
          src={data}
          alt={`Logo de ${name}`}
          width={64}
          height={64}
          loading="lazy"
          className="size-full object-contain"
        />
      ) : (
        <Wrench className="size-8 text-muted-foreground" aria-hidden="true" />
      )}
    </div>
  );
}
