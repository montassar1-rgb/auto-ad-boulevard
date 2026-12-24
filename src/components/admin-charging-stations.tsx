import { useState } from "react";
import { getRouteApi, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DeleteButton } from "@/components/delete-button";
import { supabase } from "@/integrations/supabase/client";
import { chargingStationSchema, chargingStationsQueryOptions, type ChargingStation } from "@/lib/charging-stations";
import { delegationsOf, GOVERNORATE_NAMES } from "@/lib/governorates";
import { firstError } from "@/lib/listings";

const adminRoute = getRouteApi("/_authenticated/admin");
export function ChargingStationsAdmin() {
  const { bornesPage = 1 } = adminRoute.useSearch();
  const navigate = adminRoute.useNavigate();
  const queryClient = useQueryClient();
  const stations = useQuery(chargingStationsQueryOptions("", "", "", bornesPage));
  const [editing, setEditing] = useState<ChargingStation | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [governorate, setGovernorate] = useState("");
  const [delegation, setDelegation] = useState("");
  function openForm(station: ChargingStation | null) {
    setEditing(station); setFormKey((key) => key + 1);
    setGovernorate(station?.region ?? ""); setDelegation(station?.delegation ?? "");
  }
  const governorates = [...new Set([...GOVERNORATE_NAMES, ...(governorate ? [governorate] : [])])];
  const delegations = [...new Set([...delegationsOf(governorate), ...(delegation ? [delegation] : [])])];
  const selectClass = "h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 text-sm shadow-sm outline-hidden focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-60";
  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ["charging-stations"] });
  }
  const save = useMutation({
    mutationFn: async ({ form, id }: { form: FormData; id: string | null }) => {
      const parsed = chargingStationSchema.safeParse(Object.fromEntries(form));
      if (!parsed.success) throw new Error(firstError(parsed.error));
      const result = id
        ? await supabase.from("charging_stations").update(parsed.data).eq("id", id).select("id").single()
        : await supabase.from("charging_stations").insert(parsed.data).select("id").single();
      if (result.error) throw new Error("Saving failed. Check your permissions and try again.");
    },
    onSuccess: async () => {
      toast.success("Charging station saved.");
      openForm(null);
      await refresh();
    },
    onError: (error) => toast.error(error.message),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.from("charging_stations").delete().eq("id", id).select("id").single();
      if (error || !data) throw new Error("Deletion failed. Try again.");
    },
    onSuccess: async (_, id) => {
      toast.success("Charging station deleted.");
      if (editing?.id === id) openForm(null);
      await refresh();
      if (stations.data?.rows.length === 1 && bornesPage > 1)
        await navigate({ to: ".", search: { onglet: "bornes", bornesPage: bornesPage - 1 } });
    },
    onError: (error) => toast.error(error.message),
  });
  const fields = [
    { name: "name", label: "Location name", required: true },
    { name: "address", label: "Address", required: false },
    { name: "maps_url", label: "Location URL (HTTPS)", required: true },
    { name: "source_url", label: "Source URL (optional)", required: false },
  ] as const;
  return <div className="grid gap-8">
    <form key={`${editing?.id ?? "new"}:${formKey}`} className="grid gap-4 rounded-2xl border border-border bg-card p-5" onSubmit={(event) => {
      event.preventDefault(); save.mutate({ form: new FormData(event.currentTarget), id: editing?.id ?? null });
    }}>
      <h2 className="text-xl font-bold">{editing ? "Edit charging station" : "Add a charging station"}</h2>
      <p className="text-sm text-muted-foreground">Your changes appear in the public directory. Only enter confirmed information.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5"><Label htmlFor="station-region">Governorate</Label><select id="station-region" name="region" required value={governorate} onChange={(event) => { setGovernorate(event.target.value); setDelegation(""); }} className={selectClass}><option value="">Choose a governorate</option>{governorates.map((value) => <option key={value} value={value}>{value}</option>)}</select></div>
        <div className="grid gap-1.5"><Label htmlFor="station-delegation">District</Label><select id="station-delegation" name="delegation" required disabled={!governorate} value={delegation} onChange={(event) => setDelegation(event.target.value)} className={selectClass}><option value="">{governorate ? "Choose a district" : "Choose a governorate first"}</option>{delegations.map((value) => <option key={value} value={value}>{value}</option>)}</select></div>
      </div>
      {fields.map((field) => <div key={field.name} className="grid gap-1.5"><Label htmlFor={`station-${field.name}`}>{field.label}</Label><Input id={`station-${field.name}`} name={field.name} required={field.required} defaultValue={editing?.[field.name] ?? ""} type={field.name.endsWith("url") ? "url" : "text"} maxLength={field.name === "name" ? 200 : 1000} /></div>)}
      <div className="grid gap-1.5"><Label htmlFor="station-note">Note (optional)</Label><Textarea id="station-note" name="note" defaultValue={editing?.note ?? ""} maxLength={2000} rows={3} /></div>
      <div className="flex flex-wrap gap-3"><Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save charging station"}</Button>{editing ? <Button type="button" variant="outline" disabled={save.isPending} onClick={() => openForm(null)}>Cancel editing</Button> : null}</div>
    </form>
    <section><h2 className="text-xl font-bold">Saved charging stations</h2>
      {stations.isPending ? <p className="mt-4">Loading…</p> : stations.isError ? <p className="mt-4">Charging stations could not be loaded.</p> : <>
        <p className="mt-2 text-sm text-muted-foreground">{stations.data.total} listed locations</p>
        <ul className="mt-4 grid gap-3">{stations.data.rows.map((station) => <li key={station.id} className="grid min-w-0 gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0"><h3 className="break-words font-semibold">{station.name}</h3><p className="text-sm text-muted-foreground">{station.region} · {station.delegation}</p></div>
          <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" disabled={save.isPending || remove.isPending} aria-label={`Edit ${station.name}`} onClick={() => openForm(station)}>Edit</Button><DeleteButton label={station.name} onConfirm={() => { if (!remove.isPending) remove.mutate(station.id); }} /></div>
        </li>)}</ul>
        <nav aria-label="Administrator charging station pagination" className="mt-4 flex flex-wrap justify-center gap-3">
          {bornesPage > 1 ? <Button asChild variant="outline"><Link to="/admin" search={{ onglet: "bornes", bornesPage: bornesPage - 1 }}>Previous</Link></Button> : null}
          <span className="self-center text-sm">Page {bornesPage}</span>
          {bornesPage * 12 < stations.data.total ? <Button asChild variant="outline"><Link to="/admin" search={{ onglet: "bornes", bornesPage: bornesPage + 1 }}>Next</Link></Button> : null}
        </nav>
      </>}
    </section>
  </div>;
}
