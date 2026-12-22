import { useState } from "react";
import { Link, useHydrated } from "@tanstack/react-router";
import {
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseInfiniteQuery,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import {
  type ReviewTarget,
  ownReviewQueryOptions,
  reviewKey,
  reviewSchema,
  reviewSaveError,
  reviewsQueryOptions,
  reviewSummaryQueryOptions,
} from "@/lib/new-car-reviews";
import { formatDate } from "@/lib/listings";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { DeleteButton } from "@/components/delete-button";

export function NewCarReviews({ target, name }: { target: ReviewTarget; name: string }) {
  const { user, loading } = useAuth();
  const hydrated = useHydrated();
  const client = useQueryClient();
  const reviews = useSuspenseInfiniteQuery(reviewsQueryOptions(target));
  const { data: summary } = useSuspenseQuery(reviewSummaryQueryOptions(target));
  const own = useQuery(ownReviewQueryOptions(target, hydrated ? (user?.id ?? "") : ""));
  const [rating, setRating] = useState(0);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [reported, setReported] = useState<string[]>([]);
  const refresh = async () => {
    await client.invalidateQueries({ queryKey: reviewKey(target) });
    await client.invalidateQueries({ queryKey: ["admin", "reviews"] });
  };
  const save = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Connectez-vous pour donner votre avis.");
      const parsed = reviewSchema.safeParse({ rating, body: draft });
      if (!parsed.success)
        throw new Error(parsed.error.issues[0]?.message ?? "Vérifiez votre avis.");
      const result = own.data
        ? await supabase
            .from("new_car_reviews")
            .update(parsed.data)
            .eq("id", own.data.id)
            .eq("user_id", user.id)
            .select("id")
            .single()
        : await supabase
            .from("new_car_reviews")
            .insert({
              car_id: target.carId,
              version_id: target.versionId ?? null,
              user_id: user.id,
              ...parsed.data,
            })
            .select("id")
            .single();
      if (result.error) throw new Error(reviewSaveError(result.error.code));
    },
    onSuccess: async () => {
      setEditing(false);
      setDraft("");
      setRating(0);
      await refresh();
      toast.success("Votre avis est publié.");
    },
    onError: (error) => toast.error(error.message),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from("new_car_reviews")
        .delete()
        .eq("id", id)
        .select("id")
        .single();
      if (error || !data) throw new Error("L’avis n’a pas pu être supprimé.");
    },
    onSuccess: async () => {
      setEditing(false);
      setDraft("");
      setRating(0);
      await refresh();
      toast.success("Avis supprimé.");
    },
    onError: (error) => toast.error(error.message),
  });
  const report = useMutation({
    mutationFn: async (id: string) => {
      if (!user) throw new Error("Connectez-vous pour signaler un avis.");
      const { error } = await supabase
        .from("new_car_review_reports")
        .insert({ review_id: id, user_id: user.id });
      if (error && error.code !== "23505")
        throw new Error("Le signalement n’a pas pu être envoyé.");
      return id;
    },
    onSuccess: (id) => {
      setReported((previous) => [...previous, id]);
      toast.success("Avis signalé à l’administrateur.");
    },
    onError: (error) => toast.error(error.message),
  });
  const items = reviews.data.pages.flat();
  return (
    <section
      aria-label="Avis des membres"
      className="mt-10 max-w-3xl rounded-2xl border border-border bg-card p-4 sm:p-6"
    >
      <h2 className="text-2xl font-bold">Avis des membres</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {name} · {target.versionId ? "Avis sur cette version uniquement" : "Avis sur ce modèle"}
      </p>
      <p className="mt-4 flex items-center gap-2 font-semibold">
        <Star className="size-5 fill-primary text-primary" aria-hidden="true" />
        {summary.total
          ? `${summary.average} / 5 · ${summary.total} avis`
          : "Aucun avis pour le moment"}
      </p>
      {!hydrated || loading ? (
        <p className="mt-5 text-sm text-muted-foreground">Chargement du formulaire…</p>
      ) : !user ? (
        <Button asChild className="mt-5">
          <Link to="/auth">Se connecter pour donner son avis</Link>
        </Button>
      ) : own.isPending ? (
        <p className="mt-5">Chargement de votre avis…</p>
      ) : own.isError ? (
        <div className="mt-5">
          <p>{own.error.message}</p>
          <Button variant="outline" onClick={() => void own.refetch()}>
            Réessayer
          </Button>
        </div>
      ) : own.data && !editing ? (
        <div className="mt-5 rounded-xl bg-muted p-4">
          <p className="font-semibold">Vous avez déjà donné votre avis sur cette page.</p>
          <Button
            className="mt-3"
            variant="outline"
            onClick={() => {
              setRating(own.data?.rating ?? 0);
              setDraft(own.data?.body ?? "");
              setEditing(true);
            }}
          >
            Modifier mon avis
          </Button>
        </div>
      ) : (
        <form
          className="mt-5 space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate();
          }}
        >
          <h3 className="font-semibold">{editing ? "Modifier mon avis" : "Donner mon avis"}</h3>
          <fieldset disabled={save.isPending}>
            <legend className="text-sm font-medium">Votre note sur 5 étoiles</legend>
            <div className="mt-2 flex gap-2">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-label={`${value} étoile${value > 1 ? "s" : ""}`}
                  aria-pressed={rating === value}
                  onClick={() => setRating(value)}
                  className="rounded-lg p-2 text-primary focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <Star
                    aria-hidden="true"
                    className={`size-7 ${rating >= value ? "fill-primary" : ""}`}
                  />
                </button>
              ))}
            </div>
          </fieldset>
          <div>
            <Label htmlFor="review-comment">Votre commentaire</Label>
            <Textarea
              id="review-comment"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={2000}
              required
              rows={4}
              disabled={save.isPending}
              className="mt-2"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Restez courtois, pas de publicité. Les liens et numéros de téléphone ne sont pas
            autorisés. Votre avis sera publié directement.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={save.isPending}>
              {save.isPending
                ? "Publication…"
                : editing
                  ? "Enregistrer mon avis"
                  : "Publier mon avis"}
            </Button>
            {editing ? (
              <Button
                type="button"
                variant="outline"
                disabled={save.isPending}
                onClick={() => setEditing(false)}
              >
                Annuler
              </Button>
            ) : null}
          </div>
        </form>
      )}
      <div className="mt-6 space-y-4">
        {items.map((review) => (
          <article key={review.id} className="border-t border-border pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold [overflow-wrap:anywhere]">{review.author_name}</h3>
              {review.author_type !== "particulier" ? (
                <span className="rounded-full bg-muted px-2 py-1 text-xs">Professionnel</span>
              ) : null}
              <span className="text-xs text-muted-foreground">{formatDate(review.created_at)}</span>
            </div>
            <p className="mt-1 text-sm font-semibold text-primary">{review.rating} / 5 étoiles</p>
            <p className="mt-2 whitespace-pre-line [overflow-wrap:anywhere]">{review.body}</p>
            {hydrated && user ? (
              <div className="mt-3 flex gap-2">
                {review.user_id === user.id ? (
                  <DeleteButton
                    label="mon avis"
                    onConfirm={() => {
                      if (!remove.isPending) remove.mutate(review.id);
                    }}
                  />
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={report.isPending || reported.includes(review.id)}
                    onClick={() => report.mutate(review.id)}
                  >
                    {reported.includes(review.id) ? "Signalé" : "Signaler"}
                  </Button>
                )}
              </div>
            ) : null}
          </article>
        ))}
      </div>
      {items.length < summary.total && reviews.hasNextPage ? (
        <Button
          className="mt-5"
          variant="outline"
          disabled={reviews.isFetchingNextPage}
          onClick={() => void reviews.fetchNextPage()}
        >
          {reviews.isFetchingNextPage ? "Chargement…" : "Voir plus d’avis"}
        </Button>
      ) : null}
      {reviews.isFetchNextPageError ? (
        <p className="mt-3 text-sm text-destructive">
          Impossible de charger les avis suivants. Réessayez.
        </p>
      ) : null}
    </section>
  );
}
