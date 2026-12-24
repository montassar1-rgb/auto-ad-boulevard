import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { InfoPage } from "@/components/info-page";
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
  IMPORT_ENERGIES,
  IMPORT_REGIMES,
  estimateImport,
  importVatRate,
} from "@/lib/import-estimate";
import { CURRENCIES, formatPrice } from "@/lib/listings";
import { seoHead } from "@/lib/seo";

export const Route = createFileRoute("/guide-import")({
  staticData: { sitemap: true },
  validateSearch: (search: Record<string, unknown>): { prix?: number; devise?: string } => {
    const out: { prix?: number; devise?: string } = {};
    const prix = Number(search["prix"]);
    if (Number.isFinite(prix) && prix > 0) out.prix = Math.floor(prix);
    const devise = search["devise"];
    if (typeof devise === "string" && CURRENCIES.some((c) => c.value === devise)) out.devise = devise;
    return out;
  },
  head: () =>
    seoHead({
      title: "Importer une voiture en Tunisie : guide et estimation des frais | Sayara",
      description:
        "Les étapes pour importer une voiture en Tunisie et un estimateur indicatif des droits et taxes : valeur en douane, droit de consommation, TVA et régime FCR.",
      path: "/guide-import",
    }),
  component: ImportGuide,
});

const number = (value: string) => Number(value.replace(",", ".") || 0);

function ImportGuide() {
  const search = Route.useSearch();
  const [price, setPrice] = useState(search.prix ? String(search.prix) : "");
  const [currency, setCurrency] = useState(search.devise ?? "EUR");
  const [exchange, setExchange] = useState("");
  const [shipping, setShipping] = useState("");
  const [energy, setEnergy] = useState("essence");
  const [engine, setEngine] = useState("");
  const [customs, setCustoms] = useState("0");
  const [consumption, setConsumption] = useState("");
  const [regime, setRegime] = useState("commun");
  const dinars = currency === "TND";
  const noConsumption = energy === "electrique" || energy === "hybride-rechargeable";
  const ready = price !== "" && (dinars || exchange !== "") && (noConsumption || consumption !== "");
  const result = ready
    ? estimateImport({
        price: number(price),
        exchangeRate: dinars ? 1 : number(exchange),
        shipping: number(shipping),
        energy,
        engineCc: number(engine),
        customsDutyRate: number(customs),
        consumptionRate: noConsumption ? 0 : number(consumption),
        regime,
      })
    : null;
  const money = (n: number) => formatPrice(Math.round(n));

  const select = (
    id: string,
    label: string,
    value: string,
    onChange: (value: string) => void,
    options: { value: string; label: string }[],
  ) => (
    <div className="grid min-w-0 gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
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
    <InfoPage
      title="Importer une voiture en Tunisie"
      intro="Les grandes étapes d’une importation et un estimateur indicatif des droits et taxes, pour préparer votre achat dans la rubrique Voiture Export."
    >
      <h2>Les étapes</h2>
      <ul>
        <li>
          <strong>Choisir la voiture et le vendeur.</strong> Parcourez les{" "}
          <Link to="/export" search={{}}>
            voitures export
          </Link>{" "}
          et demandez au vendeur une facture détaillée, le certificat d’immatriculation et les
          conditions d’envoi.
        </li>
        <li>
          <strong>Vérifier votre régime.</strong> Les taxes dépendent de votre situation : droit
          commun, ou franchise partielle pour le retour définitif d’un Tunisien résidant à
          l’étranger (FCR), soumise à des conditions fixées par la douane.
        </li>
        <li>
          <strong>Organiser le transport.</strong> Convenez avec le vendeur du port d’arrivée, de
          l’assurance et de qui paie le fret.
        </li>
        <li>
          <strong>Dédouaner le véhicule.</strong> La douane calcule les droits et taxes sur la
          valeur du véhicule, transport et assurance compris.
        </li>
        <li>
          <strong>Immatriculer la voiture.</strong> Après le dédouanement, le véhicule passe la
          visite technique puis reçoit son immatriculation tunisienne.
        </li>
      </ul>
      <p>
        Les règles changent régulièrement. Vérifiez toujours votre cas sur le site de la douane :{" "}
        <a href="https://www.douane.gov.tn/taxation-vehicules/" target="_blank" rel="noopener noreferrer">
          calcul officiel de la taxation des véhicules
        </a>{" "}
        et{" "}
        <a href="https://www.douane.gov.tn/retour-definitif/" target="_blank" rel="noopener noreferrer">
          conditions du retour définitif (FCR)
        </a>
        .
      </p>

      <h2>Estimateur des frais d’importation</h2>
      <form
        className="mt-4 grid gap-4 rounded-2xl border border-border bg-card p-5 shadow-card sm:grid-cols-2"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className="grid gap-1.5">
          <Label htmlFor="import-price">Prix de la voiture</Label>
          <Input
            id="import-price"
            type="number"
            inputMode="numeric"
            min={1}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </div>
        {select("import-currency", "Monnaie du prix", currency, setCurrency, CURRENCIES)}
        {dinars ? null : (
          <div className="grid gap-1.5">
            <Label htmlFor="import-exchange">Taux de change (DT pour 1 {currency === "EUR" ? "€" : "$"})</Label>
            <Input
              id="import-exchange"
              inputMode="decimal"
              value={exchange}
              onChange={(e) => setExchange(e.target.value)}
              placeholder="Cours du jour de votre banque"
            />
          </div>
        )}
        <div className="grid gap-1.5">
          <Label htmlFor="import-shipping">Transport et assurance (DT)</Label>
          <Input
            id="import-shipping"
            type="number"
            inputMode="numeric"
            min={0}
            value={shipping}
            onChange={(e) => setShipping(e.target.value)}
          />
        </div>
        {select("import-energy", "Énergie", energy, setEnergy, IMPORT_ENERGIES)}
        <div className="grid gap-1.5">
          <Label htmlFor="import-engine">Cylindrée (cm³)</Label>
          <Input
            id="import-engine"
            type="number"
            inputMode="numeric"
            min={0}
            value={engine}
            onChange={(e) => setEngine(e.target.value)}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="import-customs">Droits de douane (%)</Label>
          <Input
            id="import-customs"
            inputMode="decimal"
            value={customs}
            onChange={(e) => setCustoms(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            0 % pour les voitures électriques ; pour les autres, selon l’origine du véhicule.
          </p>
        </div>
        {noConsumption ? null : (
          <div className="grid gap-1.5">
            <Label htmlFor="import-consumption">Droit de consommation (%)</Label>
            <Input
              id="import-consumption"
              inputMode="decimal"
              value={consumption}
              onChange={(e) => setConsumption(e.target.value)}
              placeholder="Selon la cylindrée"
            />
            <p className="text-xs text-muted-foreground">
              En régime général, il varie selon la cylindrée : environ 63 % à 250 % en essence et
              94 % à 334 % en diesel. Le taux exact de votre véhicule est donné par la douane.
            </p>
          </div>
        )}
        <div className="sm:col-span-2">
          {select("import-regime", "Votre situation", regime, setRegime, IMPORT_REGIMES)}
        </div>
      </form>

      <section
        aria-live="polite"
        aria-label="Estimation des frais d’importation"
        className="mt-5 rounded-2xl border border-border bg-card p-5"
      >
        {result ? (
          <>
            <p className="text-sm text-muted-foreground">Coût total estimé, taxes comprises</p>
            <p className="font-display text-3xl font-extrabold text-price sm:text-4xl">
              {money(result.total)}
            </p>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Valeur en douane (prix + transport)</dt>
                <dd className="font-semibold">{money(result.customsValue)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Droits de douane</dt>
                <dd className="font-semibold">{money(result.customsDuty)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Droit de consommation</dt>
                <dd className="font-semibold">{money(result.consumptionDuty)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">TVA ({result.vatRate} %)</dt>
                <dd className="font-semibold">{money(result.vat)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">
                  Taxes à payer
                  {result.share < 1 ? ` (FCR : ${Math.round(result.share * 100)} % du total)` : ""}
                </dt>
                <dd className="font-semibold">{money(result.taxes)}</dd>
              </div>
            </dl>
          </>
        ) : (
          <p className="text-muted-foreground">
            Indiquez le prix{dinars ? "" : ", le taux de change"}
            {noConsumption ? "" : " et le droit de consommation"} pour voir l’estimation.
          </p>
        )}
      </section>
      <p className="text-sm text-muted-foreground">
        Estimation simplifiée et sans valeur officielle : le droit de consommation s’ajoute à la
        valeur en douane, puis la TVA ({importVatRate("essence")} %, ou {importVatRate("electrique")}{" "}
        % pour l’électrique et l’hybride rechargeable) s’applique à l’ensemble. En FCR, 25 % des
        taxes sont dus, ou 30 % au-delà de 2000 cm³ en essence et 2500 cm³ en diesel. Les frais de
        port, de transit, de visite technique et d’immatriculation ne sont pas compris. Seule la
        douane fixe le montant réellement dû.
      </p>
    </InfoPage>
  );
}
