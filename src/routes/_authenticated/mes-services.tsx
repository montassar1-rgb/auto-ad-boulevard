import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Wrench } from "lucide-react";
import { toast } from "sonner";
import { DeleteButton } from "@/components/delete-button";
import { ListingStatusBadge } from "@/components/listing-status-badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatDate } from "@/lib/listings";
import { removeStoredPhotos } from "@/lib/photos";
import { slugParam } from "@/lib/seo";
import {
  serviceCategoriesQueryOptions,
  serviceCategoryLabel,
  type ServiceListing,
} from "@/lib/services";

const TITLE = "Mes services — Sayara";
const DESCRIPTION = "Gérez vos annonces de services auto : modifiez-les ou supprimez-les.";

export const Route = createFileRoute("/_authenticated/mes-services")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MyServicesPage,
});

function MyServicesPage() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const key = ["my-services", user.id];

  const services = useQuery({
    queryKey: key,
    queryFn: async (): Promise<ServiceListing[]> => {
      const { data, error } = await supabase
        .from("service_listings")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(200);
      if (error) throw new Error(error.message);
      return data;
    },
  });

  const categories = useQuery(serviceCategoriesQueryOptions);

  const suspended = useQuery({
    queryKey: ["suspended", user.id],
    queryFn: async (): Promise<boolean> => {
      const { data, error } = await supabase
        .from("suspended_accounts")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data !== null;
    },
  });

  const remove = useMutation({
    mutationFn: async (service: ServiceListing) => {
      const { data, error } = await supabase
        .from("service_listings")
        .delete()
        .eq("id", service.id)
        .select("id");
      if (error || data.length === 0) throw new Error("La suppression a échoué. Réessayez.");
      // The ad is gone; its photo files are withdrawn so their links stop working.
      await removeStoredPhotos(service.images).catch(() => undefined);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: key });
      await queryClient.invalidateQueries({ queryKey: ["services"] });
      await queryClient.invalidateQueries({ queryKey: ["admin", "services"] });
      toast.success("Annonce de service supprimée.");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold sm:text-4xl">Mes services</h1>
        <Button asChild variant="highlight">
          <Link to="/deposer-service">
            <Plus /> Nouveau service
          </Link>
        </Button>
      </div>
      {services.isPending ? (
        <p className="mt-8 text-muted-foreground">Chargement…</p>
      ) : services.isError ? (
        <p className="mt-8 text-muted-foreground">
          Vos services n'ont pas pu être chargés. Rechargez la page pour réessayer.
        </p>
      ) : services.data.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border p-12 text-center">
          <p className="text-muted-foreground">Vous n'avez pas encore d'annonce de service.</p>
          <Button asChild className="mt-4">
            <Link to="/deposer-service">Déposer mon premier service</Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4">
          {services.data.map((s) => {
            const image = s.images[0];
            return (
              <li
                key={s.id}
                className="grid gap-4 rounded-2xl border border-border bg-card p-4 sm:grid-cols-[8rem_minmax(0,1fr)_auto] sm:items-center"
              >
                <div className="aspect-[4/3] overflow-hidden rounded-lg bg-muted">
                  {image ? (
                    <img src={image} alt="" loading="lazy" className="size-full object-cover" />
                  ) : (
                    <div className="flex size-full items-center justify-center text-muted-foreground">
                      <Wrench className="size-8" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <ListingStatusBadge status={s.status} />
                  {s.status === "active" ? (
                    <Link
                      to="/services/$id"
                      params={{ id: slugParam(s.title, s.id) }}
                      className="mt-1 block truncate font-semibold hover:underline"
                    >
                      {s.title}
                    </Link>
                  ) : (
                    <p className="mt-1 truncate font-semibold">{s.title}</p>
                  )}
                  <p className="text-sm text-muted-foreground">
                    {serviceCategoryLabel(s.category, categories.data)} · {s.city}
                    {s.delegation ? `, ${s.delegation}` : ""} · déposée le {formatDate(s.created_at)}
                  </p>
                  {s.status === "pending" ? (
                    <p className="text-sm text-muted-foreground">
                      Elle sera visible sur le site dès sa validation par l'administrateur.
                    </p>
                  ) : s.status === "rejected" ? (
                    <p className="text-sm text-muted-foreground">
                      Cette annonce n'a pas été acceptée par l'administrateur.
                    </p>
                  ) : s.status === "suspended" ? (
                    <p className="text-sm text-muted-foreground">
                      Votre compte est suspendu : cette annonce est masquée.
                    </p>
                  ) : null}
                </div>
                {suspended.data === false ? (
                  <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link to="/mes-services/$id" params={{ id: s.id }}>
                        <Pencil /> Modifier
                      </Link>
                    </Button>
                    <DeleteButton label={s.title} onConfirm={() => remove.mutate(s)} />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
