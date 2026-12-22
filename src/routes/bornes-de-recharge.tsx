import { createFileRoute, Link } from "@tanstack/react-router";
import { ExternalLink, MapPin, Navigation, PlugZap, Search, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CHARGING_CHECKED, CHARGING_REGIONS, CHARGING_SOURCE, CHARGING_STATIONS, searchChargingStations } from "@/lib/charging-stations";

const TITLE = "Bornes de recharge en Tunisie — Sayara";
const DESCRIPTION = "Consultez la liste des bornes de recharge en Tunisie, recherchez un lieu par région et ouvrez son emplacement pour préparer votre trajet.";

export const Route = createFileRoute("/bornes-de-recharge")({
  validateSearch: (s: Record<string, unknown>): { q?: string; region?: string } => ({
    ...(typeof s["q"] === "string" && s["q"].trim() ? { q: s["q"].trim() } : {}),
    ...(typeof s["region"] === "string" && CHARGING_REGIONS.some((region) => region === s["region"]) ? { region: s["region"] } : {}),
  }),
  head: () => ({ meta: [
    { title: TITLE }, { name: "description", content: DESCRIPTION },
    { property: "og:title", content: TITLE }, { property: "og:description", content: DESCRIPTION },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: ChargingStationsPage,
});

function ChargingStationsPage() {
  const { q = "", region = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const stations = searchChargingStations(q, region);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="rounded-3xl bg-primary p-8 text-primary-foreground sm:p-10">
        <p className="text-sm font-semibold tracking-widest uppercase text-primary-foreground/75">Voitures électriques · Sayara</p>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl">Listes des Bornes</h1>
        <p className="mt-4 max-w-2xl text-primary-foreground/85">Trouvez un point de recharge en Tunisie et préparez votre prochain trajet électrique.</p>
        <div className="mt-6 flex flex-wrap gap-3 text-sm font-semibold">
          <span className="rounded-full bg-primary-foreground/15 px-4 py-2">{CHARGING_STATIONS.length} lieux référencés</span>
          <span className="rounded-full bg-primary-foreground/15 px-4 py-2">Du Grand Tunis au Sud</span>
        </div>
      </header>

      <section aria-labelledby="charging-map-heading" className="mt-8 overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">
          <h2 id="charging-map-heading" className="flex items-center gap-2 text-xl font-bold"><MapPin className="size-5 text-primary" aria-hidden="true" /> Carte des bornes</h2>
          <a href={CHARGING_SOURCE} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-primary underline">Ouvrir le site source <ExternalLink className="size-4" aria-hidden="true" /></a>
        </div>
          <div className="grid min-h-64 place-items-center bg-muted/40 p-6 text-center sm:p-10">
            <div className="max-w-xl">
              <PlugZap className="mx-auto size-12 text-primary" aria-hidden="true" />
              <h3 className="mt-4 text-xl font-bold">Explorez les points de recharge</h3>
              <p className="mt-3 text-sm text-muted-foreground">Consultez la carte interactive sur Borne de Recharge Tunisie dans un nouvel onglet. Le site source n’autorise pas son intégration ici ; retrouvez les lieux et les filtres directement ci-dessous.</p>
              <Button asChild className="mt-5"><a href={CHARGING_SOURCE} target="_blank" rel="noopener noreferrer">Consulter la carte externe <ExternalLink aria-hidden="true" /></a></Button>
            </div>
          </div>
      </section>

      <form key={`${q}:${region}`} className="mt-8 grid items-end gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_240px_auto_auto]" onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const value = form.get("q");
        const regionValue = form.get("region");
        const query = typeof value === "string" ? value.trim() : "";
        const selectedRegion = typeof regionValue === "string" && regionValue !== "all" ? regionValue : "";
        void navigate({ to: ".", search: { ...(query ? { q: query } : {}), ...(selectedRegion ? { region: selectedRegion } : {}) } });
      }}>
        <div className="grid min-w-0 gap-2"><Label htmlFor="charging-search">Nom ou emplacement</Label><Input id="charging-search" name="q" defaultValue={q} placeholder="Ex. Shell, La Marsa, hôtel…" /></div>
        <div className="grid min-w-0 gap-2"><Label htmlFor="charging-region">Région</Label><Select name="region" defaultValue={region || "all"}><SelectTrigger id="charging-region"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Toutes les régions</SelectItem>{CHARGING_REGIONS.map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent></Select></div>
        <Button type="submit"><Search aria-hidden="true" /> Rechercher</Button>
        <Button asChild variant="outline"><Link to="/bornes-de-recharge" search={{}}>Réinitialiser</Link></Button>
      </form>

      <div className="mt-6 rounded-xl bg-muted/50 p-4 text-sm leading-relaxed text-muted-foreground">
        Liste issue de <a href={CHARGING_SOURCE} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">Borne de Recharge Tunisie</a>, consultée le {CHARGING_CHECKED}. Les filtres concernent la liste ci-dessous, pas la carte externe. Confirmez l’accès, les horaires, le tarif, la puissance et les prises auprès du lieu avant de vous déplacer ; Sayara ne dispose pas de leur disponibilité en temps réel.
      </div>
      <h2 className="mt-8 text-2xl font-bold" aria-live="polite">{stations.length} lieu{stations.length > 1 ? "x" : ""} de recharge</h2>
      {stations.length ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stations.map((station) => (
            <article key={`${station.region}:${station.name}`} className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-5">
              <div className="mb-4 flex items-center justify-between gap-3"><span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">{station.region}</span><PlugZap className="size-6 shrink-0 text-primary" aria-hidden="true" /></div>
              <h3 className="text-lg font-bold">{station.name}</h3>
              <p className="mt-2 text-sm text-muted-foreground">Point de recharge indiqué par la source.</p>
              {station.locationNeedsConfirmation ? <p className="mt-3 text-sm text-muted-foreground">Emplacement à confirmer : la source utilise le même lien pour deux lieux à Grombalia.</p> : null}
              <div className="mt-auto pt-5"><Button asChild variant="outline" className="w-full"><a href={station.mapsUrl} target="_blank" rel="noopener noreferrer" aria-label={`Voir l’emplacement de ${station.name}`}><Navigation aria-hidden="true" /> Voir l’emplacement</a></Button></div>
            </article>
          ))}
        </div>
      ) : <p className="mt-5 rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">Aucun lieu ne correspond à votre recherche. Essayez une autre région ou un autre nom.</p>}

      <section className="mt-10 grid gap-5 rounded-2xl border border-border bg-card p-6 sm:grid-cols-3" aria-label="Conseils avant la recharge">
        <div><MapPin className="size-6 text-primary" aria-hidden="true" /><h2 className="mt-3 font-bold">Repérez votre arrêt</h2><p className="mt-2 text-sm text-muted-foreground">Consultez l’emplacement et prévoyez une alternative sur votre trajet.</p></div>
        <div><PlugZap className="size-6 text-primary" aria-hidden="true" /><h2 className="mt-3 font-bold">Vérifiez la compatibilité</h2><p className="mt-2 text-sm text-muted-foreground">Confirmez le connecteur AC ou DC et la puissance acceptée par votre véhicule.</p></div>
        <div><ShieldCheck className="size-6 text-primary" aria-hidden="true" /><h2 className="mt-3 font-bold">Confirmez l’accès</h2><p className="mt-2 text-sm text-muted-foreground">Certains lieux peuvent réserver l’accès à leurs clients. Renseignez-vous avant votre départ.</p></div>
      </section>
    </div>
  );
}