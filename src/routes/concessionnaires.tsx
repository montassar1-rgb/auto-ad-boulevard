import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BRANDS } from "@/lib/listings";
import {
  DEALERS_SOURCE,
  DEALER_CONTACTS_SOURCE,
  DEALER_CONTACTS_CHECKED,
  searchDealers,
} from "@/lib/dealers";
import { BRAND_LOGOS } from "@/lib/brand-logos";
import { MapPin, Phone } from "lucide-react";

const TITLE = "Recherche par concessionnaires — Sayara";
const DESCRIPTION =
  "Trouvez un concessionnaire automobile en Tunisie, son adresse et son téléphone, puis consultez notre catalogue de voitures neuves.";

export const Route = createFileRoute("/concessionnaires")({
  validateSearch: (s: Record<string, unknown>): { q?: string } =>
    typeof s["q"] === "string" && s["q"].trim() ? { q: s["q"].trim() } : {},
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DealersPage,
});

function DealersPage() {
  const { q = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const dealers = searchDealers(q);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="rounded-3xl bg-primary p-8 text-primary-foreground sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-widest">Le guide du neuf · Sayara</p>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl">Recherche par concessionnaires</h1>
        <p className="mt-4 max-w-2xl text-primary-foreground/80">
          Trouvez un concessionnaire par son nom ou ses marques, puis consultez les voitures neuves
          qui lui sont rattachées dans Sayara.
        </p>
      </header>
      <form
        key={q}
        className="mt-6 grid items-end gap-3 rounded-2xl border border-border bg-card p-5 sm:grid-cols-[minmax(0,1fr)_auto_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          const value = new FormData(e.currentTarget).get("q");
          const query = typeof value === "string" ? value.trim() : "";
          void navigate({ to: ".", search: query ? { q: query } : {} });
        }}
      >
        <div className="grid min-w-0 gap-2">
          <Label htmlFor="dealer-search">Nom du concessionnaire ou marque</Label>
          <Input
            id="dealer-search"
            name="q"
            defaultValue={q}
            placeholder="Ex. Ennakl, Kia, Renault…"
          />
        </div>
        <Button type="submit">Rechercher</Button>
        {q ? (
          <Button asChild variant="outline">
            <Link to="/concessionnaires" search={{}}>
              Effacer la recherche
            </Link>
          </Button>
        ) : null}
      </form>
      <p className="mt-6 text-sm text-muted-foreground">
        Liste issue d’
        <a
          href={DEALERS_SOURCE}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-primary underline"
        >
          Auto Plus Tunisie
        </a>
        , consultée le 20 décembre 2026. Les marques distribuées sont à confirmer auprès des
        concessionnaires. Les voitures affichées sont celles rattachées par l’administrateur dans
        Sayara, sans indication de stock en temps réel.
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        Adresses et téléphones issus d’
        <a
          href={DEALER_CONTACTS_SOURCE}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-primary underline"
        >
          Automobile.tn
        </a>
        , consultés le {DEALER_CONTACTS_CHECKED}, sauf les coordonnées d’AURES AUTO, fournies par le
        propriétaire du site. Coordonnées à confirmer avant votre déplacement.
      </p>
      <h2 className="mt-8 text-2xl font-bold" aria-live="polite">
        {dealers.length} concessionnaire{dealers.length > 1 ? "s" : ""}
      </h2>
      {dealers.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
          Aucun concessionnaire ne correspond à votre recherche.
        </p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {dealers.map((dealer) => (
            <article
              key={dealer.sourceUrl}
              className="min-w-0 rounded-2xl border border-border bg-card p-5"
            >
              <h3 className="text-lg font-bold">{dealer.name}</h3>
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-start gap-2">
                  <MapPin
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold">Adresse</p>
                    <p className="whitespace-pre-line break-words text-muted-foreground">
                      {dealer.address || "Adresse non disponible dans la source"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Phone
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold">Téléphone</p>
                    {dealer.phones?.length ? (
                      <ul className="space-y-1">
                        {dealer.phones.map((phone) => (
                          <li key={phone}>
                            <a
                              href={`tel:${phone.replace(/[^+\d]/g, "")}`}
                              className="inline-block py-1 font-medium text-primary underline"
                            >
                              {phone}
                            </a>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-muted-foreground">
                        Téléphone non disponible dans la source
                      </p>
                    )}
                  </div>
                </div>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">Marques indiquées par la source</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {dealer.brands.map((brand) => {
                  const logo = BRAND_LOGOS[brand];
                  const content = (
                    <>
                      {logo ? (
                        <img
                          src={logo}
                          alt=""
                          width={48}
                          height={32}
                          loading="lazy"
                          className="h-8 w-12 shrink-0 object-contain"
                        />
                      ) : null}
                      <span>{brand}</span>
                    </>
                  );
                  return BRANDS.includes(brand) ? (
                    <Link
                      key={brand}
                      to="/neuf"
                      search={{ marque: brand, concessionnaire: dealer.name }}
                      className="inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-sm font-semibold text-primary hover:bg-accent"
                    >
                      {content}
                    </Link>
                  ) : (
                    <span
                      key={brand}
                      className="inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-sm text-muted-foreground"
                    >
                      {content}
                    </span>
                  );
                })}
              </div>
              <Link
                to="/neuf"
                search={{ concessionnaire: dealer.name }}
                className="mt-5 inline-block text-sm font-semibold text-primary underline"
                aria-label={`Voir les voitures de ${dealer.name}`}
              >
                Voir les voitures neuves
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
