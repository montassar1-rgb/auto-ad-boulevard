import { createFileRoute, Link } from "@tanstack/react-router";
import { CitySelect } from "@/components/city-select";
import { useSuspenseQuery } from "@tanstack/react-query";
import { MapPin, Phone, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProfessionalLogo } from "@/components/professional-logo";
import { parseProfessionalSearch, professionalsQueryOptions } from "@/lib/professionals";
const title = "Professionnels de l’automobile — Sayara";
const description =
  "Découvrez les vendeurs professionnels en Tunisie, leurs adresses, leurs coordonnées et leurs annonces de voitures d’occasion.";
export const Route = createFileRoute("/professionnels/")({
  validateSearch: parseProfessionalSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(professionalsQueryOptions(deps)),
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfessionalsPage,
  errorComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16">
      L’annuaire n’a pas pu être chargé. Rechargez la page pour réessayer.
    </p>
  ),
  notFoundComponent: () => <p className="p-8">Page introuvable.</p>,
});
function ProfessionalsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(professionalsQueryOptions(search));
  const page = search.page ?? 1;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-10">
        <p className="text-sm font-semibold text-primary">L’annuaire Sayara</p>
        <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">Professionnels de l’automobile</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Trouvez un vendeur professionnel près de chez vous et découvrez ses voitures d’occasion.
        </p>
      </div>
      <form
        key={`${search.q ?? ""}-${search.ville ?? ""}`}
        className="mt-6 grid items-end gap-4 rounded-xl border border-border bg-card p-4 sm:grid-cols-[1fr_1fr_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          void navigate({ to: ".", search: parseProfessionalSearch(Object.fromEntries(form)) });
        }}
      >
        <div className="grid gap-1.5">
          <Label htmlFor="professional-search">Nom du professionnel</Label>
          <Input
            id="professional-search"
            name="q"
            defaultValue={search.q ?? ""}
            placeholder="Rechercher une entreprise"
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="professional-city-search">Ville</Label>
          <CitySelect
            id="professional-city-search"
            name="ville"
            defaultValue={search.ville ?? ""}
          />
        </div>
        <Button type="submit">Rechercher</Button>
      </form>
      {search.q || search.ville ? (
        <Link
          to="/professionnels"
          search={{}}
          className="mt-3 inline-block text-sm font-medium text-primary"
        >
          Effacer les filtres
        </Link>
      ) : null}
      <p className="mt-6 text-sm text-muted-foreground">
        {data.count} professionnel{data.count > 1 ? "s" : ""}
        {search.q || search.ville ? " pour votre recherche" : " dans l’annuaire"}
      </p>
      <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.items.map((p) => (
          <article
            key={p.id}
            className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-6 shadow-card"
          >
            <ProfessionalLogo url={p.logo_url} name={p.display_name} />
            <h2 className="mt-4 text-xl font-bold break-words">{p.display_name}</h2>
            <p className="mt-2 flex gap-2 text-sm text-muted-foreground">
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span className="break-words">
                {p.full_address || "Adresse complète à renseigner"} · {p.city}
              </span>
            </p>
            <a
              className="mt-3 flex items-center gap-2 text-sm font-medium"
              href={`tel:${p.phone.replace(/[^\d+]/g, "")}`}
            >
              <Phone className="size-4" aria-hidden="true" />
              {p.phone}
            </a>
            <p className="mt-4 text-sm text-muted-foreground">
              {p.listings_count} annonce{p.listings_count > 1 ? "s" : ""} en ligne
            </p>
            <Button asChild variant="outline" className="mt-5">
              <Link to="/professionnels/$id" params={{ id: p.id }} search={{}}>
                Voir les annonces <ArrowRight />
              </Link>
            </Button>
          </article>
        ))}
      </div>
      {!data.items.length ? (
        <p className="mt-4 rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
          {search.q || search.ville
            ? "Aucun professionnel ne correspond à votre recherche."
            : "Aucun professionnel dans l’annuaire pour le moment."}
        </p>
      ) : null}
      {page > 1 || data.count > 12 ? (
        <div className="mt-8 flex items-center justify-center gap-4">
          <Button
            variant="outline"
            disabled={page <= 1}
            onClick={() => void navigate({ to: ".", search: { ...search, page: page - 1 } })}
          >
            Précédent
          </Button>
          <span>Page {page}</span>
          <Button
            variant="outline"
            disabled={page * 12 >= data.count}
            onClick={() => void navigate({ to: ".", search: { ...search, page: page + 1 } })}
          >
            Suivant
          </Button>
        </div>
      ) : null}
      <section className="mt-10 rounded-2xl bg-accent p-6">
        <h2 className="text-xl font-bold">Vous êtes un professionnel ?</h2>
        <p className="mt-2 text-muted-foreground">
          Ajoutez votre logo et votre adresse dans « Mon compte » pour compléter votre fiche et
          présenter vos véhicules.
        </p>
        <Button asChild className="mt-4">
          <Link to="/mon-compte">Créer ma fiche professionnelle</Link>
        </Button>
      </section>
    </div>
  );
}
