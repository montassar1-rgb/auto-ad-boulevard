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
import { firstError } from "@/lib/listings";

const adminRoute = getRouteApi("/_authenticated/admin");
export function ChargingStationsAdmin() {
  const { bornesPage = 1 } = adminRoute.useSearch();
  const navigate = adminRoute.useNavigate();
  const queryClient = useQueryClient();
  const stations = useQuery(chargingStationsQueryOptions("", "", "", bornesPage));
  const [editing, setEditing] = useState<ChargingStation | null>(null);
  const [formKey, setFormKey] = useState(0);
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
      if (result.error) throw new Error("L’enregistrement a échoué. Vérifiez vos droits et réessayez.");
    },
    onSuccess: async () => {
      toast.success("Borne enregistrée.");
      setEditing(null); setFormKey((key) => key + 1);
      await refresh();
    },
    onError: (error) => toast.error(error.message),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.from("charging_stations").delete().eq("id", id).select("id").single();
      if (error || !data) throw new Error("La suppression a échoué. Réessayez.");
    },
    onSuccess: async (_, id) => {
      toast.success("Borne supprimée.");
      if (editing?.id === id) { setEditing(null); setFormKey((key) => key + 1); }
      await refresh();
      if (stations.data?.rows.length === 1 && bornesPage > 1)
        await navigate({ to: ".", search: { onglet: "bornes", bornesPage: bornesPage - 1 } });
    },
    onError: (error) => toast.error(error.message),
  });
  const fields = [
    { name: "name", label: "Nom du lieu", required: true },
    { name: "region", label: "Région", required: true },
    { name: "delegation", label: "Délégation", required: true },
    { name: "address", label: "Adresse", required: false },
    { name: "maps_url", label: "Lien d’emplacement (HTTPS)", required: true },
    { name: "source_url", label: "Lien source (facultatif)", required: false },
  ] as const;
  return <div className="grid gap-8">
    <form key={`${editing?.id ?? "new"}:${formKey}`} className="grid gap-4 rounded-2xl border border-border bg-card p-5" onSubmit={(event) => {
      event.preventDefault(); save.mutate({ form: new FormData(event.currentTarget), id: editing?.id ?? null });
    }}>
      <h2 className="text-xl font-bold">{editing ? "Modifier une borne" : "Ajouter une borne"}</h2>
      <p className="text-sm text-muted-foreground">Vos modifications apparaissent dans la liste publique. N’indiquez que des informations confirmées.</p>
      {fields.map((field) => <div key={field.name} className="grid gap-1.5"><Label htmlFor={`station-${field.name}`}>{field.label}</Label><Input id={`station-${field.name}`} name={field.name} required={field.required} defaultValue={editing?.[field.name] ?? ""} type={field.name.endsWith("url") ? "url" : "text"} maxLength={field.name === "name" ? 200 : field.name === "region" || field.name === "delegation" ? 100 : 1000} /></div>)}
      <div className="grid gap-1.5"><Label htmlFor="station-note">Note (facultative)</Label><Textarea id="station-note" name="note" defaultValue={editing?.note ?? ""} maxLength={2000} rows={3} /></div>
      <div className="flex flex-wrap gap-3"><Button type="submit" disabled={save.isPending}>{save.isPending ? "Enregistrement…" : "Enregistrer la borne"}</Button>{editing ? <Button type="button" variant="outline" disabled={save.isPending} onClick={() => { setEditing(null); setFormKey((key) => key + 1); }}>Annuler la modification</Button> : null}</div>
    </form>
    <section><h2 className="text-xl font-bold">Bornes enregistrées</h2>
      {stations.isPending ? <p className="mt-4">Chargement…</p> : stations.isError ? <p className="mt-4">Les bornes n’ont pas pu être chargées.</p> : <>
        <p className="mt-2 text-sm text-muted-foreground">{stations.data.total} lieux référencés</p>
        <ul className="mt-4 grid gap-3">{stations.data.rows.map((station) => <li key={station.id} className="grid min-w-0 gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0"><h3 className="break-words font-semibold">{station.name}</h3><p className="text-sm text-muted-foreground">{station.region} · {station.delegation}</p></div>
          <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" disabled={save.isPending || remove.isPending} aria-label={`Modifier ${station.name}`} onClick={() => { setEditing(station); setFormKey((key) => key + 1); }}>Modifier</Button><DeleteButton label={station.name} onConfirm={() => { if (!remove.isPending) remove.mutate(station.id); }} /></div>
        </li>)}</ul>
        <nav aria-label="Pagination des bornes administrateur" className="mt-4 flex flex-wrap justify-center gap-3">
          {bornesPage > 1 ? <Button asChild variant="outline"><Link to="/admin" search={{ onglet: "bornes", bornesPage: bornesPage - 1 }}>Précédent</Link></Button> : null}
          <span className="self-center text-sm">Page {bornesPage}</span>
          {bornesPage * 12 < stations.data.total ? <Button asChild variant="outline"><Link to="/admin" search={{ onglet: "bornes", bornesPage: bornesPage + 1 }}>Suivant</Link></Button> : null}
        </nav>
      </>}
    </section>
  </div>;
}
