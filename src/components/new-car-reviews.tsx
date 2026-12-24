import { useState } from "react";
import { Link, useHydrated } from "@tanstack/react-router";
import {
  useMutation,
  useQuery,
  useQueryClient,
  useInfiniteQuery,
  useSuspenseInfiniteQuery,
  useSuspenseQuery,
} from "@tanstack/react-query";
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
  repliesQueryOptions,
  replyParentId,
} from "@/lib/new-car-reviews";
import type { Tables } from "@/integrations/supabase/types";
import { formatDate } from "@/lib/listings";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { DeleteButton } from "@/components/delete-button";

type Comment = Tables<"new_car_reviews">;
function CommentForm({
  target,
  existing,
  parentId,
  onDone,
}: {
  target: ReviewTarget;
  existing?: Comment;
  parentId?: string;
  onDone: () => void;
}) {
  const { user } = useAuth();
  const client = useQueryClient();
  const [draft, setDraft] = useState(existing?.body ?? "");
  const save = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sign in to comment.");
      const parsed = reviewSchema.safeParse({ body: draft });
      if (!parsed.success)
        throw new Error(parsed.error.issues[0]?.message ?? "Check your comment.");
      const result = existing
        ? await supabase
            .from("new_car_reviews")
            .update(parsed.data)
            .eq("id", existing.id)
            .eq("user_id", user.id)
            .select("id")
            .single()
        : await supabase
            .from("new_car_reviews")
            .insert({
              car_id: target.carId,
              version_id: target.versionId ?? null,
              user_id: user.id,
              parent_id: parentId ?? null,
              ...parsed.data,
            })
            .select("id")
            .single();
      if (result.error) throw new Error(reviewSaveError(result.error.code));
    },
    onSuccess: async () => {
      setDraft("");
      await client.invalidateQueries({ queryKey: reviewKey(target) });
      await client.invalidateQueries({ queryKey: ["admin", "reviews"] });
      onDone();
      toast.success(parentId ? "Your reply has been posted." : "Your comment has been posted.");
    },
    onError: (error) => toast.error(error.message),
  });
  const id = `comment-${existing?.id ?? parentId ?? "nouveau"}`;
  return (
    <form
      className="mt-4 space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
    >
      <Label htmlFor={id}>
        {existing ? "Edit my comment" : parentId ? "Your reply" : "Your comment"}
      </Label>
      <Textarea
        id={id}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        maxLength={2000}
        required
        rows={3}
        disabled={save.isPending}
      />
      <p className="text-xs text-muted-foreground">
        Be respectful and do not advertise. Links and phone numbers are not allowed. Comments are published immediately.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending
            ? "Publishing…"
            : existing
              ? "Save my comment"
              : parentId
                ? "Post my reply"
                : "Post my comment"}
        </Button>
        {existing || parentId ? (
          <Button type="button" variant="outline" disabled={save.isPending} onClick={onDone}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
function CommentEntry({
  comment,
  target,
  onReply,
}: {
  comment: Comment;
  target: ReviewTarget;
  onReply: (parentId: string) => void;
}) {
  const { user } = useAuth();
  const hydrated = useHydrated();
  const client = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [reported, setReported] = useState(false);
  const remove = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase
        .from("new_car_reviews")
        .delete()
        .eq("id", comment.id)
        .select("id")
        .single();
      if (error || !data) throw new Error("The comment could not be deleted.");
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: reviewKey(target) });
      await client.invalidateQueries({ queryKey: ["admin", "reviews"] });
      toast.success("Comment deleted.");
    },
    onError: (error) => toast.error(error.message),
  });
  const report = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sign in to report a comment.");
      const { error } = await supabase
        .from("new_car_review_reports")
        .insert({ review_id: comment.id, user_id: user.id });
      if (error && error.code !== "23505")
        throw new Error("The report could not be sent.");
    },
    onSuccess: () => {
      setReported(true);
      toast.success("Comment reported to the administrator.");
    },
    onError: (error) => toast.error(error.message),
  });
  return (
    <article aria-label={`Comment by ${comment.author_name}`} className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-semibold [overflow-wrap:anywhere]">{comment.author_name}</h3>
        {comment.author_type !== "particulier" ? (
          <span className="rounded-full bg-muted px-2 py-1 text-xs">Professional</span>
        ) : null}
        <span className="text-xs text-muted-foreground">{formatDate(comment.created_at)}</span>
      </div>
      <p className="mt-2 whitespace-pre-line [overflow-wrap:anywhere]">{comment.body}</p>
      {hydrated && user ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => onReply(replyParentId(comment))}>
            Reply
          </Button>
          {comment.user_id === user.id ? (
            <>
              <Button size="sm" variant="ghost" onClick={() => setEditing(!editing)}>
                Edit
              </Button>
              <DeleteButton
                label={comment.parent_id ? "my reply" : "my comment and its replies"}
                onConfirm={() => {
                  if (!remove.isPending) remove.mutate();
                }}
              />
            </>
          ) : (
            <Button
              size="sm"
              variant="ghost"
              disabled={reported || report.isPending}
              onClick={() => report.mutate()}
            >
              {reported ? "Reported" : "Report"}
            </Button>
          )}
        </div>
      ) : null}
      {editing ? (
        <CommentForm target={target} existing={comment} onDone={() => setEditing(false)} />
      ) : null}
    </article>
  );
}
function CommentThread({ comment, target }: { comment: Comment; target: ReviewTarget }) {
  const replies = useInfiniteQuery(repliesQueryOptions(target, comment.id));
  const [replying, setReplying] = useState(false);
  return (
    <div className="border-t border-border pt-4">
      <CommentEntry comment={comment} target={target} onReply={() => setReplying(true)} />
      <div className="mt-4 ml-3 space-y-4 border-l-2 border-border pl-3 sm:ml-6 sm:pl-4">
        {replies.data?.pages.flat().map((reply) => (
          <CommentEntry
            key={reply.id}
            comment={reply}
            target={target}
            onReply={() => setReplying(true)}
          />
        ))}
        {replies.isPending ? (
          <p className="text-sm text-muted-foreground">Loading replies…</p>
        ) : null}
        {replies.isError ? (
          <Button variant="outline" onClick={() => void replies.refetch()}>
            Retry loading replies
          </Button>
        ) : null}
        {replies.hasNextPage ? (
          <Button
            size="sm"
            variant="ghost"
            disabled={replies.isFetchingNextPage}
            onClick={() => void replies.fetchNextPage()}
          >
            Load more replies
          </Button>
        ) : null}
        {replying ? (
          <CommentForm target={target} parentId={comment.id} onDone={() => setReplying(false)} />
        ) : null}
      </div>
    </div>
  );
}
export function NewCarReviews({ target, name }: { target: ReviewTarget; name: string }) {
  const { user, loading } = useAuth();
  const hydrated = useHydrated();
  const reviews = useSuspenseInfiniteQuery(reviewsQueryOptions(target));
  const { data: summary } = useSuspenseQuery(reviewSummaryQueryOptions(target));
  const own = useQuery(ownReviewQueryOptions(target, hydrated ? (user?.id ?? "") : ""));
  const items = reviews.data.pages.flat();
  return (
    <section
      aria-label="Member comments"
      className="mt-10 max-w-3xl rounded-2xl border border-border bg-card p-4 sm:p-6"
    >
      <h2 className="text-2xl font-bold">Member comments</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {name} ·{" "}
        {target.versionId
          ? "Comments on this trim only"
          : "Comments on this model"}
      </p>
      <p className="mt-4 font-semibold">
        {summary.total
          ? `${summary.total} comment${summary.total > 1 ? "s" : ""}`
          : "No comments yet"}
      </p>
      {!hydrated || loading ? (
        <p className="mt-5 text-sm text-muted-foreground">Loading form…</p>
      ) : !user ? (
        <Button asChild className="mt-5">
          <Link to="/auth">Sign in to comment</Link>
        </Button>
      ) : own.isPending ? (
        <p className="mt-5">Loading your comment…</p>
      ) : own.isError ? (
        <Button className="mt-5" variant="outline" onClick={() => void own.refetch()}>
          Retry loading form
        </Button>
      ) : own.data ? (
        <p className="mt-5 text-sm text-muted-foreground">
          You can edit your comment below and reply to other members.
        </p>
      ) : (
        <CommentForm target={target} onDone={() => {}} />
      )}
      <div className="mt-6 space-y-4">
        {items.map((comment) => (
          <CommentThread key={comment.id} comment={comment} target={target} />
        ))}
      </div>
      {items.length < summary.total && reviews.hasNextPage ? (
        <Button
          className="mt-5"
          variant="outline"
          disabled={reviews.isFetchingNextPage}
          onClick={() => void reviews.fetchNextPage()}
        >
          Load more comments
        </Button>
      ) : null}
      {reviews.isFetchNextPageError ? (
        <p className="mt-3 text-sm text-destructive">
          Unable to load more comments. Try again.
        </p>
      ) : null}
    </section>
  );
}
