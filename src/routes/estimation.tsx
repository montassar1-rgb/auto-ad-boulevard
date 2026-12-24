import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BrandModelFields } from "@/components/brand-model-fields";
import { InfoPage } from "@/components/info-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BRANDS, MAX_LISTING_YEAR, formatKm, formatPrice } from "@/lib/listings";
import { seoHead, slugParam } from "@/lib/seo";
import {
  MIN_COMPARABLES,
  VALUATION_YEAR_SPAN,
  comparablesQueryOptions,
  parseValuationSearch,
  valuationFromPrices,
} from "@/lib/valuation";

export const Route = createFileRoute("/estimation")({
  staticData: { sitemap: true },
  validateSearch: parseValuationSearch,
  head: () =>
    seoHead({
      title: "Estimer le prix d’une voiture d’occasion en Tunisie | Sayara",
      description:
        "Estimation indicative du prix d’une voiture d’occasion à partir des annonces similaires en ligne sur Sayara : marque, modèle et année.",
      path: "/estimation",
    }),
  component: ValuationPage,
});

function ValuationPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { marque, modele, annee } = search;
  const complete = Boolean(marque && modele && annee);
  const comparables = useQuery({
    ...comparablesQueryOptions(marque ?? "", modele ?? "", annee ?? 0),
    enabled: complete,
  });
  const valuation = comparables.data
    ? valuationFromPrices(comparables.data.map((c) => c.price))
    : null;

  return (
    <InfoPage
      title="Estimer une voiture d’occasion"
      intro="Une fourchette de prix indicative, calculée à partir des annonces similaires actuellement en ligne sur Sayara."
    >
      <form
        key={JSON.stringify(search)}
        aria-label="Voiture à estimer"
        className="grid items-end gap-4 rounded-2xl border border-border bg-card p-5 shadow-card sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          const values = Object.fromEntries(new FormData(e.currentTarget));
          void navigate({
            to: ".",
            search: parseValuationSearch({
              marque: values["brand"],
              modele: values["model"],
              annee: values["annee"],
            }),
          });
        }}
      >
        <BrandModelFields
          idPrefix="valuation-"
          brands={BRANDS}
          defaultBrand={marque ?? ""}
          defaultModel={modele ?? ""}
        />
        <div className="grid gap-1.5">
          <Label htmlFor="valuation-year">Année</Label>
          <Input
            id="valuation-year"
            name="annee"
            type="number"
            inputMode="numeric"
            required
            min={1950}
            max={MAX_LISTING_YEAR}
            defaultValue={annee ?? ""}
          />
        </div>
        <Button type="submit">Estimer</Button>
      </form>

      {complete ? (
        <section
          aria-live="polite"
          aria-label="Résultat de l’estimation"
          className="mt-5 rounded-2xl border border-border bg-card p-5"
        >
          {comparables.isPending ? (
            <p className="text-muted-foreground">Recherche des annonces similaires…</p>
          ) : comparables.isError ? (
            <>
              <p className="text-muted-foreground">{comparables.error.message}</p>
              <Button variant="outline" className="mt-3" onClick={() => void comparables.refetch()}>
                Réessayer
              </Button>
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                {marque} {modele} · {(annee ?? 0) - VALUATION_YEAR_SPAN} à{" "}
                {(annee ?? 0) + VALUATION_YEAR_SPAN}
              </p>
              {valuation ? (
                <>
                  <p className="font-display text-3xl font-extrabold text-price sm:text-4xl">
                    {formatPrice(valuation.low)} – {formatPrice(valuation.high)}
                  </p>
                  <p className="text-sm">
                    Prix médian : <strong>{formatPrice(valuation.median)}</strong>, d’après{" "}
                    {valuation.count} annonces en ligne.
                  </p>
                </>
              ) : (
                <p className="font-semibold">
                  Pas encore assez d’annonces similaires pour une estimation fiable (
                  {comparables.data.length} trouvée{comparables.data.length > 1 ? "s" : ""}, il en
                  faut au moins {MIN_COMPARABLES}).
                </p>
              )}
              {comparables.data.length > 0 ? (
                <>
                  <p className="text-sm font-semibold">Annonces prises en compte</p>
                  <ul className="!list-none !pl-0">
                    {comparables.data.slice(0, 8).map((c) => (
                      <li key={c.id} className="text-sm">
                        <Link to="/annonces/$id" params={{ id: slugParam(c.title, c.id) }}>
                          {c.title}
                        </Link>{" "}
                        — {c.year}, {formatKm(c.mileage)}, {formatPrice(c.price)}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
              <p className="text-sm">
                <Link to="/annonces" search={{ marque: marque ?? "", modele: modele ?? "" }}>
                  Voir toutes les annonces {marque} {modele}
                </Link>
              </p>
            </>
          )}
        </section>
      ) : null}
      <p className="text-sm text-muted-foreground">
        Estimation indicative : elle reflète les prix demandés par les vendeurs pour la même marque
        et le même modèle, à deux ans près, et non les prix de vente réels. Le kilométrage, l’état
        et les options de votre voiture peuvent justifier un prix différent.
      </p>
    </InfoPage>
  );
}
