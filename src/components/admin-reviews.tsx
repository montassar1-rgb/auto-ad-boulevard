import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Route } from "@/routes/_authenticated/admin";
import { Button } from "@/components/ui/button";
import { DeleteButton } from "@/components/delete-button";

export function ReviewsAdmin() {
  const { avisPage = 1 } = Route.useSearch();
  const navigate = Route.useNavigate();
  const client = useQueryClient();
  const reviews = useQuery({
    queryKey: ["admin", "reviews", avisPage],
    queryFn: async () => {
      const { data, error, count } = await supabase
        .from("new_car_reviews")
        .select(
          "*,new_cars(brand,model,slug),new_car_versions(name,slug),new_car_review_reports(id)",
          { count: "exact" },
        )
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range((avisPage - 1) * 10, avisPage * 10 - 1);
      if (error) throw new Error("Les commentaires n’ont pas pu être chargés.");
      return { items: data, count: count ?? 0 };
    },
  });
  const action = useMutation({
    mutationFn: async ({ id, dismiss }: { id: string; dismiss: boolean }) => {
      const { error, data } = dismiss
        ? await supabase.from("new_car_review_reports").delete().eq("review_id", id).select("id")
        : await supabase.from("new_car_reviews").delete().eq("id", id).select("id");
      if (error || !data?.length)
        throw new Error("L’action n’a pas pu être effectuée. Rechargez la liste.");
    },
    onSuccess: async (_, variables) => {
      await client.invalidateQueries({ queryKey: ["admin", "reviews"] });
      await client.invalidateQueries({ queryKey: ["new-car-reviews"] });
      toast.success(
        variables.dismiss
          ? "Signalements traités ; le commentaire est conservé."
          : "Commentaire supprimé.",
      );
    },
    onError: (error) => toast.error(error.message),
  });
  return (
    <section>
      <h2 className="text-xl font-bold">Commentaires sur les voitures neuves</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Les commentaires sont publiés directement. Vous pouvez supprimer un commentaire ou conserver
        un commentaire signalé.
      </p>
      {reviews.isPending ? (
        <p className="mt-4">Chargement…</p>
      ) : reviews.isError ? (
        <div className="mt-4">
          <p>{reviews.error.message}</p>
          <Button variant="outline" onClick={() => void reviews.refetch()}>
            Réessayer
          </Button>
        </div>
      ) : (
        <>
          <p className="mt-4 text-sm">{reviews.data.count} commentaires</p>
          <div className="mt-4 space-y-4">
            {reviews.data.items.map((review) => (
              <article key={review.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex flex-wrap gap-2">
                  <h3 className="font-bold">{review.author_name}</h3>
                  {review.new_car_review_reports.length ? (
                    <span className="rounded-full bg-destructive/10 px-2 py-1 text-xs font-semibold text-destructive">
                      {review.new_car_review_reports.length} signalement(s)
                    </span>
                  ) : null}
                </div>
                {review.new_cars ? (
                  <p className="mt-2 text-sm text-primary">
                    {review.new_car_versions ? (
                      <Link
                        to="/neuf/$slug/$version"
                        params={{
                          slug: review.new_cars.slug,
                          version: review.new_car_versions.slug,
                        }}
                      >
                        {review.new_cars.brand} {review.new_cars.model} ·{" "}
                        {review.new_car_versions.name}
                      </Link>
                    ) : (
                      <Link to="/neuf/$slug" params={{ slug: review.new_cars.slug }}>
                        {review.new_cars.brand} {review.new_cars.model} · Modèle
                      </Link>
                    )}
                  </p>
                ) : null}
                {review.parent_id ? (
                  <p className="mt-2 text-sm text-muted-foreground">Réponse à un commentaire</p>
                ) : null}
                <p className="mt-3 whitespace-pre-line [overflow-wrap:anywhere]">{review.body}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <DeleteButton
                    label={`le commentaire de ${review.author_name}`}
                    onConfirm={() => {
                      if (!action.isPending) action.mutate({ id: review.id, dismiss: false });
                    }}
                  />
                  {review.new_car_review_reports.length ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={action.isPending}
                      onClick={() => action.mutate({ id: review.id, dismiss: true })}
                    >
                      Conserver et traiter les signalements
                    </Button>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
          <div className="mt-5 flex items-center gap-3">
            <Button
              variant="outline"
              disabled={avisPage <= 1}
              onClick={() =>
                void navigate({ to: "/admin", search: { onglet: "avis", avisPage: avisPage - 1 } })
              }
            >
              Précédent
            </Button>
            <span className="text-sm">Page {avisPage}</span>
            <Button
              variant="outline"
              disabled={avisPage * 10 >= reviews.data.count}
              onClick={() =>
                void navigate({ to: "/admin", search: { onglet: "avis", avisPage: avisPage + 1 } })
              }
            >
              Suivant
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
