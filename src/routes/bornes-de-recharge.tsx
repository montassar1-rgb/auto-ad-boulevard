import { seoHead } from "@/lib/seo";
import { useRef } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { MapPin, Navigation, PlugZap, Search, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { chargingStationsQueryOptions } from "@/lib/charging-stations";
import { delegationsOf, GOVERNORATE_NAMES } from "@/lib/governorates";

const TITLE = "Charging stations in Tunisia: browse by governorate | Sayara";
const DESCRIPTION = "Browse charging stations in Tunisia, search by governorate and district, and open a location to plan your journey.";

export const Route = createFileRoute("/bornes-de-recharge")({
  staticData: { sitemap: true },
  validateSearch: (s: Record<string, unknown>): { q?: string; region?: string; delegation?: string; page?: number } => ({
    ...(typeof s["q"] === "string" && s["q"].trim() ? { q: s["q"].trim() } : {}),
    ...(typeof s["region"] === "string" && s["region"].trim() ? { region: s["region"] } : {}),
    ...(typeof s["delegation"] === "string" && s["delegation"].trim() ? { delegation: s["delegation"] } : {}),
    ...(Number(s["page"]) > 1 ? { page: Math.floor(Number(s["page"])) } : {}),
  }),
  loaderDeps: ({ search }) => ({ q: search.q ?? "", region: search.region ?? "", delegation: search.delegation ?? "", page: search.page ?? 1 }),
  loader: async ({ context, deps }) => {
    await context.queryClient.ensureQueryData(chargingStationsQueryOptions(deps.q, deps.region, deps.delegation, deps.page));
  },
  errorComponent: () => <p className="mx-auto max-w-6xl p-8">Charging stations could not be loaded. Reload the page to try again.</p>,
  notFoundComponent: () => <p className="p-8">Page not found.</p>,
  head: () => seoHead({ title: TITLE, description: DESCRIPTION, path: "/bornes-de-recharge" }),
  component: ChargingStationsPage,
});

function ChargingStationsPage() {
  const { q = "", region = "", delegation = "", page = 1 } = Route.useSearch();
  const navigate = Route.useNavigate();
  const formRef = useRef<HTMLFormElement>(null);
  const { data } = useSuspenseQuery(chargingStationsQueryOptions(q, region, delegation, page));
  const stations = data.rows;
  const regions = [...new Set([...GOVERNORATE_NAMES, ...(region ? [region] : [])])];
  const delegations = [...new Set([...delegationsOf(region), ...(delegation ? [delegation] : [])])];

  function changeRegion(value: string) {
    const currentQuery = formRef.current ? new FormData(formRef.current).get("q") : q;
    const query = typeof currentQuery === "string" ? currentQuery.trim() : q;
    const selectedRegion = value === "all" ? "" : value;
    void navigate({ to: ".", search: {
      ...(query ? { q: query } : {}),
      ...(selectedRegion ? { region: selectedRegion } : {}),
    } });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="rounded-3xl bg-primary p-8 text-primary-foreground sm:p-10">
        <p className="text-sm font-semibold tracking-widest uppercase text-primary-foreground/75">Electric cars · Sayara</p>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl">Charging stations</h1>
        <p className="mt-4 max-w-2xl text-primary-foreground/85">Find a charging station in Tunisia and plan your next electric journey.</p>
        <div className="mt-6 flex flex-wrap gap-3 text-sm font-semibold">
          <span className="rounded-full bg-primary-foreground/15 px-4 py-2">Charging station directory</span>
          <span className="rounded-full bg-primary-foreground/15 px-4 py-2">From Greater Tunis to the south</span>
        </div>
      </header>

      <form ref={formRef} key={`${q}:${region}:${delegation}`} className="mt-8 grid items-end gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_180px_180px_auto_auto]" onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const value = form.get("q");
        const regionValue = form.get("region");
        const delegationValue = form.get("delegation");
        const query = typeof value === "string" ? value.trim() : "";
        const selectedRegion = typeof regionValue === "string" && regionValue !== "all" ? regionValue : "";
        const selectedDelegation = typeof delegationValue === "string" && delegationValue !== "all" ? delegationValue : "";
        void navigate({ to: ".", search: {
          ...(query ? { q: query } : {}),
          ...(selectedRegion ? { region: selectedRegion } : {}),
          ...(selectedDelegation ? { delegation: selectedDelegation } : {}),
        } });
      }}>
        <div className="grid min-w-0 gap-2"><Label htmlFor="charging-search">Name or location</Label><Input id="charging-search" name="q" defaultValue={q} placeholder="E.g. Shell, La Marsa, hotel…" /></div>
        <div className="grid min-w-0 gap-2"><Label htmlFor="charging-region">Governorate</Label><select id="charging-region" name="region" defaultValue={region || "all"} onChange={(event) => changeRegion(event.target.value)} className="h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 text-sm shadow-sm outline-hidden focus:ring-1 focus:ring-ring"><option value="all">All governorates</option>{regions.map((value) => <option key={value} value={value}>{value}</option>)}</select></div>
        <div className="grid min-w-0 gap-2"><Label htmlFor="charging-delegation">District</Label><select id="charging-delegation" name="delegation" defaultValue={delegation || "all"} disabled={!region} className="disabled:cursor-not-allowed disabled:opacity-60 h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 text-sm shadow-sm outline-hidden focus:ring-1 focus:ring-ring"><option value="all">{region ? "All districts" : "Choose a governorate"}</option>{delegations.map((value) => <option key={value} value={value}>{value}</option>)}</select></div>
        <Button type="submit"><Search aria-hidden="true" /> Search</Button>
        <Button asChild variant="outline"><Link to="/bornes-de-recharge" search={{}}>Reset</Link></Button>
      </form>

      <div className="mt-6 rounded-xl bg-muted/50 p-4 text-sm leading-relaxed text-muted-foreground">
        Managed by the Sayara administrator, initially compiled from Borne de Recharge Tunisie. Confirm access, opening hours, prices, power and connectors with the location before visiting; Sayara does not provide real-time availability.
      </div>
      <h2 className="mt-8 text-2xl font-bold" aria-live="polite">{data.total} charging location{data.total > 1 ? "s" : ""}</h2>
      {stations.length ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stations.map((station) => (
            <article key={station.id} className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-5">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-wrap gap-2"><span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">{station.region}</span><span className="rounded-full border border-border px-3 py-1 text-xs font-semibold">{station.delegation}</span></div>
                <PlugZap className="size-6 shrink-0 text-primary" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold">{station.name}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{station.address || "Listed charging location."}</p>
              {station.note ? <p className="mt-3 text-sm text-muted-foreground">{station.note}</p> : null}
              {station.source_url ? <a href={station.source_url} target="_blank" rel="noopener noreferrer" className="mt-3 text-sm text-primary underline">Location source</a> : null}
              <div className="mt-auto pt-5"><Button asChild variant="outline" className="w-full"><a href={station.maps_url} target="_blank" rel="noopener noreferrer" aria-label={`View location of ${station.name}`}><Navigation aria-hidden="true" /> View location</a></Button></div>
            </article>
          ))}
        </div>
      ) : <p className="mt-5 rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">No locations match your search. Try another governorate, district or name.</p>}

      <nav aria-label="Charging station pagination" className="mt-6 flex items-center justify-center gap-4">
        {page > 1 ? <Button asChild variant="outline"><Link to="/bornes-de-recharge" search={{ q, region, delegation, page: page - 1 }}>Previous</Link></Button> : null}
        <span className="text-sm text-muted-foreground">Page {page} on {Math.max(1, Math.ceil(data.total / 12))}</span>
        {page * 12 < data.total ? <Button asChild variant="outline"><Link to="/bornes-de-recharge" search={{ q, region, delegation, page: page + 1 }}>Next</Link></Button> : null}
      </nav>

      <section className="mt-10 grid gap-5 rounded-2xl border border-border bg-card p-6 sm:grid-cols-3" aria-label="Before charging">
        <div><MapPin className="size-6 text-primary" aria-hidden="true" /><h2 className="mt-3 font-bold">Find your charging stop</h2><p className="mt-2 text-sm text-muted-foreground">Check the location and plan a backup along your route.</p></div>
        <div><PlugZap className="size-6 text-primary" aria-hidden="true" /><h2 className="mt-3 font-bold">Check compatibility</h2><p className="mt-2 text-sm text-muted-foreground">Check the AC or DC connector and the power supported by your vehicle.</p></div>
        <div><ShieldCheck className="size-6 text-primary" aria-hidden="true" /><h2 className="mt-3 font-bold">Confirm access</h2><p className="mt-2 text-sm text-muted-foreground">Some locations may restrict access to their customers. Check before setting off.</p></div>
      </section>
    </div>
  );
}
