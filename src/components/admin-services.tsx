import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AccountsAdmin } from "@/components/admin-accounts";
import { ServiceCategoriesAdmin } from "@/components/admin-service-categories";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { formatDate } from "@/lib/listings";
import { removeStoredPhotos } from "@/lib/photos";
import { clip } from "@/lib/seo";
import {
  SERVICE_STATUSES,
  serviceCategoriesQueryOptions,
  serviceCategoryLabel,
} from "@/lib/services";

const PAGE_SIZE = 20;

export function ServicesAdmin({ adminId }: { adminId: string }) {
  return (
    <Tabs defaultValue="annonces">
      <TabsList>
        <TabsTrigger value="annonces">Annonces de services</TabsTrigger>
        <TabsTrigger value="categories">Catégories</TabsTrigger>
        <TabsTrigger value="comptes">Comptes</TabsTrigger>
      </TabsList>
      <TabsContent value="annonces" className="mt-6">
        <ServiceAdsAdmin />
      </TabsContent>
      <TabsContent value="categories" className="mt-6">
        <ServiceCategoriesAdmin />
      </TabsContent>
      <TabsContent value="comptes" className="mt-6">
        <AccountsAdmin adminId={adminId} scope="services" />
      </TabsContent>
    </Tabs>
  );
}

/** The administrator's view of every service ad: accept, refuse, edit or delete. */
function ServiceAdsAdmin() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);
  const categories = useQuery(serviceCategoriesQueryOptions);

  const services = useQuery({
    queryKey: ["admin", "services", status, page],
    queryFn: async () => {
      let query = supabase
        .from("service_listings")
        .select("id,title,category,status,provider_name,city,delegation,phone,description,created_at", {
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
    await queryClient.invalidateQueries({ queryKey: ["admin", "services"] });
    await queryClient.invalidateQueries({ queryKey: ["services"] });
    await queryClient.invalidateQueries({ queryKey: ["my-services"] });
  }

  const decide = useMutation({
    mutationFn: async (input: { id: string; status: string }) => {
      const { data, error } = await supabase
        .from("service_listings")
        .update({ status: input.status })
        .eq("id", input.id)
        .select("id");
      if (error || data.length === 0) throw new Error("La modification a échoué. Réessayez.");
      return input.status;
    },
    onSuccess: async (next) => {
      toast.success(next === "active" ? "Service validé : il est en ligne." : "Service refusé.");
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const row = await supabase.from("service_listings").select("images").eq("id", id).maybeSingle();
      if (row.error) throw new Error("La suppression a échoué. Réessayez.");
      if (row.data) await removeStoredPhotos(row.data.images);
      const { error } = await supabase.from("service_listings").delete().eq("id", id);
      if (error) throw new Error("La suppression a échoué. Réessayez.");
    },
    onSuccess: async () => {
      toast.success("Service supprimé.");
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Annonces de services auto</h2>
          <p className="text-sm text-muted-foreground">
            Acceptez les annonces en attente pour les publier dans la rubrique Services auto.
          </p>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="service-status-filter">Afficher</Label>
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          >
            <SelectTrigger id="service-status-filter" className="w-60">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SERVICE_STATUSES.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
              <SelectItem value="all">Tous les services</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {services.isPending ? (
        <p className="mt-4 text-muted-foreground">Chargement…</p>
      ) : services.isError ? (
        <p className="mt-4 text-muted-foreground">Les services n'ont pas pu être chargés.</p>
      ) : services.data.items.length === 0 ? (
        <p className="mt-4 text-muted-foreground">Aucun service dans cette liste.</p>
      ) : (
        <>
          <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
            {services.data.count} service{services.data.count > 1 ? "s" : ""}
          </p>
          <ul className="mt-2 grid gap-2">
            {services.data.items.map((s) => (
              <li
                key={s.id}
                className="grid gap-3 rounded-xl border border-border bg-card px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
              >
                <div className="min-w-0">
                  <ListingStatusBadge status={s.status} />
                  <p className="mt-1 truncate font-semibold">{s.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {serviceCategoryLabel(s.category, categories.data)} · {s.provider_name} · {s.city}
                    {s.delegation ? `, ${s.delegation}` : ""} · {s.phone} · {formatDate(s.created_at)}
                  </p>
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
                      to="/mes-services/$id"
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
            pageCount={Math.ceil(services.data.count / PAGE_SIZE)}
            onPage={setPage}
          />
        </>
      )}
    </section>
  );
}
