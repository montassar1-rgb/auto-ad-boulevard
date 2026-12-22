import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

export type ReviewTarget = { carId: string; versionId?: string };
export const reviewSchema = z.object({
  rating: z.number().int().min(1, "Choisissez une note sur 5 étoiles.").max(5),
  body: z
    .string()
    .trim()
    .min(1, "Écrivez votre commentaire.")
    .max(2000, "Votre avis est limité à 2 000 caractères.")
    .refine(
      (body) =>
        !/(https?:\/\/|www\.|[\w-]+\.(com|fr|tn|net|org)([^a-z]|$))/i.test(body) &&
        !/(\+?\d[ .()-]*){8,}/.test(body),
      "Les liens et numéros de téléphone ne sont pas autorisés dans les avis.",
    ),
});
export const reviewKey = (target: ReviewTarget) => [
  "new-car-reviews",
  target.carId,
  target.versionId ?? "modele",
];
export const reviewsQueryOptions = (target: ReviewTarget) =>
  infiniteQueryOptions({
    queryKey: [...reviewKey(target), "list"],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      let query = supabase
        .from("new_car_reviews")
        .select("*")
        .eq("car_id", target.carId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(pageParam, pageParam + 9);
      query = target.versionId
        ? query.eq("version_id", target.versionId)
        : query.is("version_id", null);
      const { data, error } = await query;
      if (error) throw new Error("Les avis n’ont pas pu être chargés.");
      return data;
    },
    getNextPageParam: (last, all) =>
      last.length ? all.reduce((sum, page) => sum + page.length, 0) : undefined,
  });
export const reviewSummaryQueryOptions = (target: ReviewTarget) =>
  queryOptions({
    queryKey: [...reviewKey(target), "summary"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("new_car_review_summary", {
        _car_id: target.carId,
        ...(target.versionId ? { _version_id: target.versionId } : {}),
      });
      if (error) throw new Error("La note moyenne n’a pas pu être chargée.");
      return data[0] ?? { total: 0, average: 0 };
    },
  });
export const ownReviewQueryOptions = (target: ReviewTarget, userId: string) =>
  queryOptions({
    queryKey: [...reviewKey(target), "own", userId],
    enabled: !!userId,
    queryFn: async () => {
      let query = supabase
        .from("new_car_reviews")
        .select("*")
        .eq("car_id", target.carId)
        .eq("user_id", userId);
      query = target.versionId
        ? query.eq("version_id", target.versionId)
        : query.is("version_id", null);
      const { data, error } = await query.maybeSingle();
      if (error) throw new Error("Votre avis n’a pas pu être chargé.");
      return data;
    },
  });
export function reviewSaveError(code: string) {
  return code === "23505"
    ? "Vous avez déjà publié un avis sur cette page. Rechargez pour le modifier."
    : "Impossible d’enregistrer l’avis. Vérifiez que votre profil est complété et que votre compte n’est pas suspendu.";
}
