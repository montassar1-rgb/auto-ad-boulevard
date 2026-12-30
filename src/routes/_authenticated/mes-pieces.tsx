import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Cog, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { DeleteButton } from "@/components/delete-button";
import { ListingStatusBadge } from "@/components/listing-status-badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatDate } from "@/lib/listings";
import {
  formatPartPrice,
  partCategoriesQueryOptions,
  partCategoryLabel,
  partConditionLabel,
  type PartListing,
} from "@/lib/parts";
import { removeStoredPhotos } from "@/lib/photos";
import { slugParam } from "@/lib/seo";

const TITLE = "Mes pièces — Sayara";
const DESCRIPTION = "Gérez vos annonces de pièces détachées : modifiez-les ou supprimez-les.";

export const Route = createFileRoute("/_authenticated/mes-pieces")({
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
  component: MyPartsPage,
});

function MyPartsPage() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const key = ["my-parts", user.id];

  const parts = useQuery({
    queryKey: key,
    queryFn: async (): Promise<PartListing[]> => {
      const { data, error } = await supabase
        .from("part_listings")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(200);
      if (error) throw new Error(error.message);
      return data;
    },
  });
  const categories = useQuery(partCategoriesQueryOptions);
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
    mutationFn: async (part: PartListing) => {
      const { data, error } = await supabase.from("part_listings").delete().eq("id", part.id).select("id");
      if (error || data.length === 0) throw new Error("La suppression a échoué. Réessayez.");
      // The ad is gone; its photo files are withdrawn so their links stop working.
      await removeStoredPhotos(part.images).catch(() => undefined);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: key });
      await queryClient.invalidateQueries({ queryKey: ["parts"] });
      await queryClient.invalidateQueries({ queryKey: ["admin", "parts"] });
      toast.success("Annonce de pièce supprimée.");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold sm:text-4xl">Mes pièces</h1>
        <Button asChild variant="highlight">
          <Link to="/deposer-piece">
            <Plus /> Nouvelle pièce
          </Link>
        </Button>
      </div>
      {parts.isPending ? (
        <p className="mt-8 text-muted-foreground">Chargement…</p>
      ) : parts.isError ? (
        <p className="mt-8 text-muted-foreground">
          Vos pièces n'ont pas pu être chargées. Rechargez la page pour réessayer.
        </p>
      ) : parts.data.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border p-12 text-center">
          <p className="text-muted-foreground">Vous n'avez pas encore d'annonce de pièce.</p>
          <Button asChild className="mt-4">
            <Link to="/deposer-piece">Déposer ma première pièce</Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4">
          {parts.data.map((p) => {
            const image = p.images[0];
            return (
              <li
                key={p.id}
                className="grid gap-4 rounded-2xl border border-border bg-card p-4 sm:grid-cols-[8rem_minmax(0,1fr)_auto] sm:items-center"
              >
                <div className="aspect-[4/3] overflow-hidden rounded-lg bg-muted">
                  {image ? (
                    <img src={image} alt="" loading="lazy" className="size-full object-cover" />
                  ) : (
                    <div className="flex size-full items-center justify-center text-muted-foreground">
                      <Cog className="size-8" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <ListingStatusBadge status={p.status} />
                  {p.status === "active" ? (
                    <Link
                      to="/pieces-detachees/$id"
                      params={{ id: slugParam(p.title, p.id) }}
                      className="mt-1 block truncate font-semibold hover:underline"
                    >
                      {p.title}
                    </Link>
                  ) : (
                    <p className="mt-1 truncate font-semibold">{p.title}</p>
                  )}
                  <p className="text-sm text-muted-foreground">
                    {partCategoryLabel(p.subcategory, categories.data)} · {partConditionLabel(p.condition)} ·{" "}
                    {formatPartPrice(p.price)} · {p.city} · déposée le {formatDate(p.created_at)}
                  </p>
                  {p.status === "pending" ? (
                    <p className="text-sm text-muted-foreground">
                      Elle sera visible sur le site dès sa validation par l'administrateur.
                    </p>
                  ) : p.status === "rejected" ? (
                    <p className="text-sm text-muted-foreground">
                      Cette annonce n'a pas été acceptée par l'administrateur.
                    </p>
                  ) : p.status === "suspended" ? (
                    <p className="text-sm text-muted-foreground">
                      Votre compte est suspendu : cette annonce est masquée.
                    </p>
                  ) : null}
                </div>
                {suspended.data === false ? (
                  <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link to="/mes-pieces/$id" params={{ id: p.id }}>
                        <Pencil /> Modifier
                      </Link>
                    </Button>
                    <DeleteButton label={p.title} onConfirm={() => remove.mutate(p)} />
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
