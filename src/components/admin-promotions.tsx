import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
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
import { formatDate, optionLabel } from "@/lib/listings";
import { PROMOTION_DURATIONS, PROMOTION_KINDS, isPromoted } from "@/lib/promotions";
import { slugParam } from "@/lib/seo";

const KEY = ["admin", "promotions"];

/** Requests from professionals and the promotions currently running. */
export function PromotionsAdmin() {
  const client = useQueryClient();
  const [days, setDays] = useState(String(PROMOTION_DURATIONS[0] ?? 7));
  const requests = useQuery({
    queryKey: [...KEY, "requests"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("listing_promotion_requests")
        .select("id,kind,created_at,listings(id,title,seller_name,status)")
        .order("created_at")
        .order("id")
        .limit(100);
      if (error) throw new Error("Les demandes n’ont pas pu être chargées.");
      return data;
    },
  });
  const running = useQuery({
    queryKey: [...KEY, "running"],
    queryFn: async () => {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from("listings")
        .select("id,title,seller_name,featured_until,urgent_until")
        .or(`featured_until.gt.${now},urgent_until.gt.${now}`)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(100);
      if (error) throw new Error("Les mises en avant n’ont pas pu être chargées.");
      return data;
    },
  });
  const apply = useMutation({
    mutationFn: async (input: { listingId: string; kind: string; days: number }) => {
      const { error } = await supabase.rpc("admin_set_listing_promotion", {
        _listing_id: input.listingId,
        _kind: input.kind,
        _days: input.days,
      });
      if (error) throw new Error("L’action n’a pas pu être effectuée. Réessayez.");
      return input.days;
    },
    onSuccess: async (applied) => {
      await client.invalidateQueries({ queryKey: KEY });
      await client.invalidateQueries({ queryKey: ["listings"] });
      await client.invalidateQueries({ queryKey: ["my-listings"] });
      await client.invalidateQueries({ queryKey: ["promotion-requests"] });
      toast.success(applied > 0 ? "Mise en avant enregistrée." : "Mise en avant retirée.");
    },
    onError: (error) => toast.error(error.message),
  });
  const refuse = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from("listing_promotion_requests")
        .delete()
        .eq("id", id)
        .select("id");
      if (error || !data.length) throw new Error("L’action n’a pas pu être effectuée. Réessayez.");
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: KEY });
      await client.invalidateQueries({ queryKey: ["promotion-requests"] });
      toast.success("Demande refusée.");
    },
    onError: (error) => toast.error(error.message),
  });
  const busy = apply.isPending || refuse.isPending;
  return (
    <div className="grid gap-10">
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-xl font-bold">Demandes de mise en avant</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Les professionnels demandent « À la une » ou « Urgent » depuis « Mes annonces ». La
              mise en avant est gratuite et démarre quand vous l’activez.
            </p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="promotion-days">Durée à appliquer</Label>
            <Select value={days} onValueChange={setDays}>
              <SelectTrigger id="promotion-days" className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PROMOTION_DURATIONS.map((d) => (
                  <SelectItem key={d} value={String(d)}>
                    {d} jours
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        {requests.isPending ? (
          <p className="mt-4">Chargement…</p>
        ) : requests.isError ? (
          <div className="mt-4">
            <p>{requests.error.message}</p>
            <Button variant="outline" onClick={() => void requests.refetch()}>
              Réessayer
            </Button>
          </div>
        ) : requests.data.length === 0 ? (
          <p className="mt-4 text-sm">Aucune demande en attente.</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {requests.data.map((request) => (
              <li
                key={request.id}
                className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-primary">
                    {optionLabel(PROMOTION_KINDS, request.kind)}
                  </p>
                  <p className="[overflow-wrap:anywhere] font-bold">
                    {request.listings?.title ?? "Annonce supprimée"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {request.listings?.seller_name} · demandée le {formatDate(request.created_at)}
                    {request.listings && request.listings.status !== "active"
                      ? " · annonce hors ligne"
                      : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {request.listings ? (
                    <>
                      <Button asChild variant="outline" size="sm">
                        <Link
                          to="/annonces/$id"
                          params={{ id: slugParam(request.listings.title, request.listings.id) }}
                        >
                          Voir
                        </Link>
                      </Button>
                      <Button
                        size="sm"
                        disabled={busy}
                        aria-label={`Activer ${optionLabel(PROMOTION_KINDS, request.kind)} pour ${request.listings.title}`}
                        onClick={() =>
                          request.listings &&
                          apply.mutate({
                            listingId: request.listings.id,
                            kind: request.kind,
                            days: Number(days),
                          })
                        }
                      >
                        Activer {days} jours
                      </Button>
                    </>
                  ) : null}
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => refuse.mutate(request.id)}
                  >
                    Refuser
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2 className="text-xl font-bold">Mises en avant en cours</h2>
        {running.isPending ? (
          <p className="mt-4">Chargement…</p>
        ) : running.isError ? (
          <div className="mt-4">
            <p>{running.error.message}</p>
            <Button variant="outline" onClick={() => void running.refetch()}>
              Réessayer
            </Button>
          </div>
        ) : running.data.length === 0 ? (
          <p className="mt-4 text-sm">Aucune annonce mise en avant pour le moment.</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {running.data.map((listing) => (
              <li key={listing.id} className="rounded-xl border border-border bg-card p-4">
                <p className="[overflow-wrap:anywhere] font-bold">{listing.title}</p>
                <p className="text-sm text-muted-foreground">{listing.seller_name}</p>
                <div className="mt-2 grid gap-2">
                  {PROMOTION_KINDS.map((kind) => {
                    const until =
                      kind.value === "featured" ? listing.featured_until : listing.urgent_until;
                    return isPromoted(until) && until ? (
                      <div key={kind.value} className="flex flex-wrap items-center gap-2 text-sm">
                        <p>
                          « {kind.label} » jusqu’au {formatDate(until)}
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          aria-label={`Prolonger ${kind.label} de ${listing.title}`}
                          onClick={() =>
                            apply.mutate({
                              listingId: listing.id,
                              kind: kind.value,
                              days: Number(days),
                            })
                          }
                        >
                          Prolonger {days} jours
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          aria-label={`Retirer ${kind.label} de ${listing.title}`}
                          onClick={() =>
                            apply.mutate({ listingId: listing.id, kind: kind.value, days: 0 })
                          }
                        >
                          Retirer
                        </Button>
                      </div>
                    ) : null;
                  })}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
