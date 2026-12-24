import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

export type ReviewTarget = { carId: string; versionId?: string };
export const reviewSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Write your comment.")
    .max(2000, "Your comment is limited to 2,000 characters.")
    .refine(
      (body) =>
        !/(https?:\/\/|www\.|[\w-]+\.(com|fr|tn|net|org)([^a-z]|$))/i.test(body) &&
        !/(\+?\d[ .()-]*){8,}/.test(body),
      "Links and phone numbers are not allowed in comments.",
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
        .is("parent_id", null)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(pageParam, pageParam + 9);
      query = target.versionId
        ? query.eq("version_id", target.versionId)
        : query.is("version_id", null);
      const { data, error } = await query;
      if (error) throw new Error("Comments could not be loaded.");
      return data;
    },
    getNextPageParam: (last, all) =>
      last.length ? all.reduce((sum, page) => sum + page.length, 0) : undefined,
  });
export const reviewSummaryQueryOptions = (target: ReviewTarget) =>
  queryOptions({
    queryKey: [...reviewKey(target), "summary"],
    queryFn: async () => {
      let query = supabase
        .from("new_car_reviews")
        .select("id", { count: "exact", head: true })
        .eq("car_id", target.carId)
        .is("parent_id", null);
      query = target.versionId
        ? query.eq("version_id", target.versionId)
        : query.is("version_id", null);
      const { count, error } = await query;
      if (error) throw new Error("Comments could not be counted.");
      return { total: count ?? 0 };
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
        .is("parent_id", null)
        .eq("user_id", userId);
      query = target.versionId
        ? query.eq("version_id", target.versionId)
        : query.is("version_id", null);
      const { data, error } = await query.maybeSingle();
      if (error) throw new Error("Your comment could not be loaded.");
      return data;
    },
  });
export function reviewSaveError(code: string) {
  return code === "23505"
    ? "You have already posted a comment on this page. Reload to edit it."
    : "Unable to save the comment. Check that your profile is complete and your account is not suspended.";
}

export const repliesQueryOptions = (target: ReviewTarget, parentId: string) =>
  infiniteQueryOptions({
    queryKey: [...reviewKey(target), "replies", parentId],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await supabase
        .from("new_car_reviews")
        .select("*")
        .eq("parent_id", parentId)
        .eq("car_id", target.carId)
        .order("created_at")
        .order("id")
        .range(pageParam, pageParam + 9);
      if (error) throw new Error("Replies could not be loaded.");
      return data;
    },
    getNextPageParam: (last, all) =>
      last.length ? all.reduce((sum, page) => sum + page.length, 0) : undefined,
  });
export function replyParentId(comment: { id: string; parent_id: string | null }) {
  return comment.parent_id ?? comment.id;
}
