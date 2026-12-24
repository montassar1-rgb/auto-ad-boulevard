import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/info-page";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { simulateFinance } from "@/lib/finance";
import { formatPrice } from "@/lib/listings";
import { seoHead } from "@/lib/seo";

const MODES = [
  { value: "credit", label: "Crédit auto" },
  { value: "leasing", label: "Leasing" },
];
const DURATIONS = [12, 24, 36, 48, 60, 72, 84];

export const Route = createFileRoute("/simulateur-credit")({
  staticData: { sitemap: true },
  validateSearch: (search: Record<string, unknown>): { prix?: number } => {
    const prix = Number(search["prix"]);
    return Number.isFinite(prix) && prix > 0 ? { prix: Math.floor(prix) } : {};
  },
  head: () =>
    seoHead({
      title: "Simulateur de crédit auto et leasing en Tunisie | Sayara",
      description:
        "Estimez la mensualité d’un crédit auto ou d’un leasing : prix de la voiture, apport, durée et taux. Calcul indicatif et gratuit sur Sayara.",
      path: "/simulateur-credit",
    }),
  component: CreditSimulator,
});

function CreditSimulator() {
  const { prix } = Route.useSearch();
  const [mode, setMode] = useState("credit");
  const [price, setPrice] = useState(prix ? String(prix) : "");
  const [deposit, setDeposit] = useState(prix ? String(Math.round(prix * 0.2)) : "");
  const [months, setMonths] = useState(60);
  const [rate, setRate] = useState("10");
  const [residual, setResidual] = useState("10");
  const leasing = mode === "leasing";
  const filled = price !== "" && rate !== "";
  const result = filled
    ? simulateFinance({
        price: Number(price),
        deposit: Number(deposit || 0),
        months,
        annualRate: Number(rate.replace(",", ".")),
        ...(leasing ? { residualPercent: Number(residual.replace(",", ".") || 0) } : {}),
      })
    : null;
  const money = (n: number) => formatPrice(Math.round(n));

  return (
    <InfoPage
      title="Simulateur de crédit auto et leasing"
      intro="Estimez votre mensualité selon le prix de la voiture, votre apport, la durée et le taux."
    >
      <div
        className="flex w-full rounded-full border border-border bg-card p-1 sm:inline-flex sm:w-auto"
        role="group"
        aria-label="Type de financement"
      >
        {MODES.map((m) => (
          <button
            key={m.value}
            type="button"
            aria-pressed={mode === m.value}
            onClick={() => setMode(m.value)}
            className={cn(
              "min-h-11 flex-1 cursor-pointer rounded-full px-5 py-2 text-sm font-semibold transition-colors",
              mode === m.value
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {m.label}
          </button>
        ))}
      </div>

      <form
        className="mt-5 grid gap-4 rounded-2xl border border-border bg-card p-5 shadow-card sm:grid-cols-2"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className="grid gap-1.5">
          <Label htmlFor="credit-price">Prix de la voiture (DT)</Label>
          <Input
            id="credit-price"
            type="number"
            inputMode="numeric"
            min={1}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Ex. 60000"
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="credit-deposit">{leasing ? "Premier loyer / apport (DT)" : "Apport (DT)"}</Label>
          <Input
            id="credit-deposit"
            type="number"
            inputMode="numeric"
            min={0}
            value={deposit}
            onChange={(e) => setDeposit(e.target.value)}
            placeholder="Ex. 12000"
          />
        </div>
        <div className="grid gap-1.5 sm:col-span-2">
          <p id="credit-months" className="text-sm leading-none font-medium">
            Durée
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-labelledby="credit-months">
            {DURATIONS.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={months === d}
                onClick={() => setMonths(d)}
                className={cn(
                  "min-h-10 cursor-pointer rounded-full border px-3.5 text-sm font-semibold transition-colors",
                  months === d
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                {d} mois
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="credit-rate">Taux annuel (%)</Label>
          <Input
            id="credit-rate"
            inputMode="decimal"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Exemple à remplacer par le taux proposé par votre banque ou société de leasing.
          </p>
        </div>
        {leasing ? (
          <div className="grid gap-1.5">
            <Label htmlFor="credit-residual">Valeur résiduelle (% du prix)</Label>
            <Input
              id="credit-residual"
              inputMode="decimal"
              value={residual}
              onChange={(e) => setResidual(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Montant à régler en fin de contrat pour devenir propriétaire.
            </p>
          </div>
        ) : null}
      </form>

      <section
        aria-live="polite"
        aria-label="Résultat de la simulation"
        className="mt-5 rounded-2xl border border-border bg-card p-5"
      >
        {result ? (
          <>
            <p className="text-sm text-muted-foreground">
              {leasing ? "Loyer mensuel estimé" : "Mensualité estimée"}
            </p>
            <p className="font-display text-3xl font-extrabold text-price sm:text-4xl">
              {money(result.monthly)} <span className="text-base font-semibold">/ mois</span>
            </p>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-muted-foreground">Montant financé</dt>
                <dd className="font-semibold">{money(result.financed)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Coût du financement</dt>
                <dd className="font-semibold">{money(result.cost)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Total payé</dt>
                <dd className="font-semibold">{money(result.totalPaid)}</dd>
              </div>
              {leasing ? (
                <div>
                  <dt className="text-muted-foreground">Valeur résiduelle</dt>
                  <dd className="font-semibold">{money(result.residual)}</dd>
                </div>
              ) : null}
            </dl>
          </>
        ) : (
          <p className="text-muted-foreground">
            {filled
              ? "Vérifiez les montants : l’apport et la valeur résiduelle doivent rester inférieurs au prix."
              : "Indiquez le prix de la voiture pour voir la mensualité."}
          </p>
        )}
      </section>
      <p className="text-sm text-muted-foreground">
        Simulation indicative à mensualités constantes, hors assurance, frais de dossier et taxes.
        Elle ne constitue pas une offre de financement : seul votre établissement financier peut
        vous communiquer les conditions réelles.
      </p>
    </InfoPage>
  );
}
