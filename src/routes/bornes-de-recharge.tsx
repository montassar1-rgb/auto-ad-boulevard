import { seoHead } from "@/lib/seo";
import { useRef } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { MapPin, Navigation, PlugZap, Search, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { chargingOperatorsQueryOptions, chargingStationsQueryOptions } from "@/lib/charging-stations";
import { delegationsOf, GOVERNORATE_NAMES } from "@/lib/governorates";

const TITLE = "Bornes de recharge en Tunisie : liste par gouvernorat | Sayara";
const DESCRIPTION = "Consultez la liste des bornes de recharge en Tunisie, recherchez un lieu par opérateur, gouvernorat et délégation et ouvrez son emplacement pour préparer votre trajet.";

export const Route = createFileRoute("/bornes-de-recharge")({
  staticData: { sitemap: true },
  validateSearch: (s: Record<string, unknown>): { q?: string; region?: string; delegation?: string; page?: number; operator?: string } => ({
    ...(typeof s["operator"] === "string" && s["operator"].trim() ? { operator: s["operator"].trim() } : {}),
    ...(typeof s["q"] === "string" && s["q"].trim() ? { q: s["q"].trim() } : {}),
    ...(typeof s["region"] === "string" && s["region"].trim() ? { region: s["region"] } : {}),
    ...(typeof s["delegation"] === "string" && s["delegation"].trim() ? { delegation: s["delegation"] } : {}),
    ...(Number(s["page"]) > 1 ? { page: Math.floor(Number(s["page"])) } : {}),
  }),
  loaderDeps: ({ search }) => ({ q: search.q ?? "", region: search.region ?? "", delegation: search.delegation ?? "", page: search.page ?? 1, operator: search.operator ?? "" }),
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(chargingStationsQueryOptions(deps.q, deps.region, deps.delegation, deps.page, deps.operator)),
      context.queryClient.ensureQueryData(chargingOperatorsQueryOptions()),
    ]);
  },
  errorComponent: () => <p className="mx-auto max-w-6xl p-8">La liste des bornes n’a pas pu être chargée. Rechargez la page pour réessayer.</p>,
  notFoundComponent: () => <p className="p-8">Page introuvable.</p>,
  head: () => seoHead({ title: TITLE, description: DESCRIPTION, path: "/bornes-de-recharge" }),
  component: ChargingStationsPage,
});

function ChargingStationsPage() {
  const { q = "", region = "", delegation = "", page = 1, operator = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const formRef = useRef<HTMLFormElement>(null);
  const { data } = useSuspenseQuery(chargingStationsQueryOptions(q, region, delegation, page, operator));
  const { data: operatorNames } = useSuspenseQuery(chargingOperatorsQueryOptions());
  const operators = [...new Set([...operatorNames, ...(operator ? [operator] : [])])];
  const stations = data.rows;
  const regions = [...new Set([...GOVERNORATE_NAMES, ...(region ? [region] : [])])];
  const delegations = [...new Set([...delegationsOf(region), ...(delegation ? [delegation] : [])])];

  function changeRegion(value: string) {
    const currentQuery = formRef.current ? new FormData(formRef.current).get("q") : q;
    const query = typeof currentQuery === "string" ? currentQuery.trim() : q;
    const selectedRegion = value === "all" ? "" : value;
    const operatorValue = formRef.current ? new FormData(formRef.current).get("operator") : operator;
    const selectedOperator = typeof operatorValue === "string" && operatorValue !== "all" ? operatorValue : "";
    void navigate({ to: ".", search: {
      ...(query ? { q: query } : {}),
      ...(selectedRegion ? { region: selectedRegion } : {}),
      ...(selectedOperator ? { operator: selectedOperator } : {}),
    } });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="rounded-3xl bg-primary p-8 text-primary-foreground sm:p-10">
        <p className="text-sm font-semibold tracking-widest uppercase text-primary-foreground/75">Voitures électriques · Sayara</p>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl">Listes des Bornes</h1>
        <p className="mt-4 max-w-2xl text-primary-foreground/85">Trouvez un point de recharge en Tunisie et préparez votre prochain trajet électrique.</p>
        <div className="mt-6 flex flex-wrap gap-3 text-sm font-semibold">
          <span className="rounded-full bg-primary-foreground/15 px-4 py-2">Liste des points de recharge</span>
          <span className="rounded-full bg-primary-foreground/15 px-4 py-2">Du Grand Tunis au Sud</span>
        </div>
      </header>

      <form ref={formRef} key={`${q}:${region}:${delegation}:${operator}`} className="mt-8 grid items-end gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const value = form.get("q");
        const regionValue = form.get("region");
        const delegationValue = form.get("delegation");
        const operatorValue = form.get("operator");
        const query = typeof value === "string" ? value.trim() : "";
        const selectedRegion = typeof regionValue === "string" && regionValue !== "all" ? regionValue : "";
        const selectedDelegation = typeof delegationValue === "string" && delegationValue !== "all" ? delegationValue : "";
        const selectedOperator = typeof operatorValue === "string" && operatorValue !== "all" ? operatorValue : "";
        void navigate({ to: ".", search: {
          ...(query ? { q: query } : {}),
          ...(selectedRegion ? { region: selectedRegion } : {}),
          ...(selectedDelegation ? { delegation: selectedDelegation } : {}),
          ...(selectedOperator ? { operator: selectedOperator } : {}),
        } });
      }}>
        <div className="grid min-w-0 gap-2"><Label htmlFor="charging-search">Nom ou emplacement</Label><Input id="charging-search" name="q" defaultValue={q} placeholder="Ex. Shell, La Marsa, hôtel…" /></div>
        <div className="grid min-w-0 gap-2"><Label htmlFor="charging-operator">Opérateur</Label><select id="charging-operator" name="operator" defaultValue={operator || "all"} className="h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 text-sm shadow-sm outline-hidden focus:ring-1 focus:ring-ring"><option value="all">Tous les opérateurs</option>{operators.map((value) => <option key={value} value={value}>{value}</option>)}</select></div>
        <div className="grid min-w-0 gap-2"><Label htmlFor="charging-region">Gouvernorat</Label><select id="charging-region" name="region" defaultValue={region || "all"} onChange={(event) => changeRegion(event.target.value)} className="h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 text-sm shadow-sm outline-hidden focus:ring-1 focus:ring-ring"><option value="all">Tous les gouvernorats</option>{regions.map((value) => <option key={value} value={value}>{value}</option>)}</select></div>
        <div className="grid min-w-0 gap-2"><Label htmlFor="charging-delegation">Délégation</Label><select id="charging-delegation" name="delegation" defaultValue={delegation || "all"} disabled={!region} className="disabled:cursor-not-allowed disabled:opacity-60 h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 text-sm shadow-sm outline-hidden focus:ring-1 focus:ring-ring"><option value="all">{region ? "Toutes les délégations" : "Choisissez un gouvernorat"}</option>{delegations.map((value) => <option key={value} value={value}>{value}</option>)}</select></div>
        <Button type="submit"><Search aria-hidden="true" /> Rechercher</Button>
        <Button asChild variant="outline"><Link to="/bornes-de-recharge" search={{}}>Réinitialiser</Link></Button>
      </form>

      <div className="mt-6 rounded-xl bg-muted/50 p-4 text-sm leading-relaxed text-muted-foreground">
        Liste gérée par l’administrateur Sayara. Confirmez l’accès, les horaires, la puissance et les prises auprès du lieu avant de vous déplacer ; Sayara ne dispose pas de leur disponibilité en temps réel. Les informations absentes restent non renseignées.
      </div>
      <h2 className="mt-8 text-2xl font-bold" aria-live="polite">{data.total} lieu{data.total > 1 ? "x" : ""} de recharge</h2>
      {stations.length ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stations.map((station) => (
            <article key={station.id} className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-5">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-wrap gap-2"><span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">{station.region}</span><span className="rounded-full border border-border px-3 py-1 text-xs font-semibold">{station.delegation === "Non renseignée" ? "Délégation à confirmer" : station.delegation}</span></div>
                <PlugZap className="size-6 shrink-0 text-primary" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold">{station.name}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{station.address || "Point de recharge référencé."}</p>
              <dl className="mt-3 grid gap-2 text-sm">
                <div><dt className="font-semibold">Puissance et prises</dt><dd className="whitespace-pre-line text-muted-foreground">{station.charging_details || "Non renseignées"}</dd></div>
                {station.operator_name ? <div><dt className="font-semibold">Opérateur</dt><dd className="text-muted-foreground">{station.operator_name}</dd></div> : null}
              </dl>
              {station.note ? <p className="mt-3 text-sm text-muted-foreground">{station.note.replace(/ selon charge\.tn/gi, "")}</p> : null}
              <div className="mt-auto pt-5"><Button asChild variant="outline" className="w-full"><a href={station.maps_url} target="_blank" rel="noopener noreferrer" aria-label={`Voir l’emplacement de ${station.name}`}><Navigation aria-hidden="true" /> Voir l’emplacement</a></Button></div>
            </article>
          ))}
        </div>
      ) : <p className="mt-5 rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">Aucun lieu ne correspond à votre recherche. Essayez un autre opérateur, un autre gouvernorat, une autre délégation ou un autre nom.</p>}

      <nav aria-label="Pagination des bornes" className="mt-6 flex items-center justify-center gap-4">
        {page > 1 ? <Button asChild variant="outline"><Link to="/bornes-de-recharge" search={{ q, region, delegation, operator, page: page - 1 }}>Précédent</Link></Button> : null}
        <span className="text-sm text-muted-foreground">Page {page} sur {Math.max(1, Math.ceil(data.total / 12))}</span>
        {page * 12 < data.total ? <Button asChild variant="outline"><Link to="/bornes-de-recharge" search={{ q, region, delegation, operator, page: page + 1 }}>Suivant</Link></Button> : null}
      </nav>

      <section className="mt-10 grid gap-5 rounded-2xl border border-border bg-card p-6 sm:grid-cols-3" aria-label="Conseils avant la recharge">
        <div><MapPin className="size-6 text-primary" aria-hidden="true" /><h2 className="mt-3 font-bold">Repérez votre arrêt</h2><p className="mt-2 text-sm text-muted-foreground">Consultez l’emplacement et prévoyez une alternative sur votre trajet.</p></div>
        <div><PlugZap className="size-6 text-primary" aria-hidden="true" /><h2 className="mt-3 font-bold">Vérifiez la compatibilité</h2><p className="mt-2 text-sm text-muted-foreground">Confirmez le connecteur AC ou DC et la puissance acceptée par votre véhicule.</p></div>
        <div><ShieldCheck className="size-6 text-primary" aria-hidden="true" /><h2 className="mt-3 font-bold">Confirmez l’accès</h2><p className="mt-2 text-sm text-muted-foreground">Certains lieux peuvent réserver l’accès à leurs clients. Renseignez-vous avant votre départ.</p></div>
      </section>
    </div>
  );
}
