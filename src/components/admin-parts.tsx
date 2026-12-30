import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { DeleteButton } from "@/components/delete-button";
import { ListingStatusBadge } from "@/components/listing-status-badge";
import { Pager } from "@/components/pager";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { formatDate } from "@/lib/listings";
import {
  PART_STATUSES,
  formatPartPrice,
  partCategoriesQueryOptions,
  partCategoryLabel,
  partConditionLabel,
  partVehicle,
} from "@/lib/parts";
import { removeStoredPhotos } from "@/lib/photos";
import { clip } from "@/lib/seo";

const PAGE_SIZE = 20;

/** The administrator's view of every spare-part ad: accept, refuse, edit or delete. */
export function PartsAdmin() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);
  const categories = useQuery(partCategoriesQueryOptions);

  const parts = useQuery({
    queryKey: ["admin", "parts", status, page],
    queryFn: async () => {
      let query = supabase
        .from("part_listings")
        .select("id,title,subcategory,condition,reference,brand,model,engine,year,vin,price,status,seller_name,city,delegation,phone,description,created_at", {
          count: "exact",
        });
      if (status !== "all") query = query.eq("status", status);
      const { data, error, count } = await query
        .order("created_at", { ascending: false })
        .order("id")
        .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
      if (error) {
        if (error.code === "PGRST103") return { items: [], count: 0 };
        throw new Error(error.message);
      }
      return { items: data, count: count ?? data.length };
    },
  });

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ["admin", "parts"] });
    await queryClient.invalidateQueries({ queryKey: ["parts"] });
    await queryClient.invalidateQueries({ queryKey: ["my-parts"] });
  }

  const decide = useMutation({
    mutationFn: async (input: { id: string; status: string }) => {
      const { data, error } = await supabase
        .from("part_listings")
        .update({ status: input.status })
        .eq("id", input.id)
        .select("id");
      if (error || data.length === 0) throw new Error("La modification a échoué. Réessayez.");
      return input.status;
    },
    onSuccess: async (next) => {
      toast.success(next === "active" ? "Pièce validée : elle est en ligne." : "Pièce refusée.");
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const row = await supabase.from("part_listings").select("images").eq("id", id).maybeSingle();
      if (row.error) throw new Error("La suppression a échoué. Réessayez.");
      if (row.data) await removeStoredPhotos(row.data.images);
      const { error } = await supabase.from("part_listings").delete().eq("id", id);
      if (error) throw new Error("La suppression a échoué. Réessayez.");
    },
    onSuccess: async () => {
      toast.success("Pièce supprimée.");
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Annonces de pièces détachées</h2>
          <p className="text-sm text-muted-foreground">
            Acceptez les annonces en attente pour les publier dans la rubrique Pièces détachées.
          </p>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="part-status-filter">Afficher</Label>
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          >
            <SelectTrigger id="part-status-filter" className="w-60">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PART_STATUSES.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
              <SelectItem value="all">Toutes les pièces</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {parts.isPending ? (
        <p className="mt-4 text-muted-foreground">Chargement…</p>
      ) : parts.isError ? (
        <p className="mt-4 text-muted-foreground">Les pièces n'ont pas pu être chargées.</p>
      ) : parts.data.items.length === 0 ? (
        <p className="mt-4 text-muted-foreground">Aucune pièce dans cette liste.</p>
      ) : (
        <>
          <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
            {parts.data.count} pièce{parts.data.count > 1 ? "s" : ""}
          </p>
          <ul className="mt-2 grid gap-2">
            {parts.data.items.map((s) => (
              <li
                key={s.id}
                className="grid gap-3 rounded-xl border border-border bg-card px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
              >
                <div className="min-w-0">
                  <ListingStatusBadge status={s.status} />
                  <p className="mt-1 truncate font-semibold">{s.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {partCategoryLabel(s.subcategory, categories.data)} · {partConditionLabel(s.condition)} ·{" "}
                    {formatPartPrice(s.price)} · {s.seller_name} · {s.city}
                    {s.delegation ? `, ${s.delegation}` : ""} · {s.phone} · {formatDate(s.created_at)}
                  </p>
                  {partVehicle(s) || s.engine || s.reference || s.vin ? (
                    <p className="text-sm break-words text-muted-foreground">
                      {[partVehicle(s), s.engine, s.reference ? `Réf. ${s.reference}` : "", s.vin ? `VIN ${s.vin}` : ""]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  ) : null}
                  <p className="mt-1 text-sm break-words text-muted-foreground">
                    {clip(s.description, 220)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {s.status === "pending" || s.status === "rejected" ? (
                    <Button
                      size="sm"
                      disabled={decide.isPending}
                      aria-label={`Accepter ${s.title}`}
                      onClick={() => decide.mutate({ id: s.id, status: "active" })}
                    >
                      Accepter
                    </Button>
                  ) : null}
                  {s.status === "pending" || s.status === "active" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={decide.isPending}
                      aria-label={`Refuser ${s.title}`}
                      onClick={() => decide.mutate({ id: s.id, status: "rejected" })}
                    >
                      {s.status === "active" ? "Retirer du site" : "Refuser"}
                    </Button>
                  ) : null}
                  <Button asChild size="sm" variant="outline">
                    <Link
                      to="/mes-pieces/$id"
                      params={{ id: s.id }}
                      aria-label={`Modifier ${s.title}`}
                    >
                      Modifier
                    </Link>
                  </Button>
                  <DeleteButton label={s.title} onConfirm={() => remove.mutate(s.id)} />
                </div>
              </li>
            ))}
          </ul>
          <Pager
            page={page}
            pageCount={Math.ceil(parts.data.count / PAGE_SIZE)}
            onPage={setPage}
          />
        </>
      )}
    </section>
  );
}
