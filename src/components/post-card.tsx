import { Link } from "@tanstack/react-router";
import { Newspaper } from "lucide-react";
import type { BlogPostSummary } from "@/lib/catalog";
import { formatDate, optionLabel } from "@/lib/listings";

export function PostCard({
  post,
  categoryName,
  eager = false,
}: {
  post: BlogPostSummary;
  categoryName: string;
  eager?: boolean;
}) {
  return (
    <Link
      to="/blog/$slug"
      params={{ slug: post.slug }}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
    >
      <div className="aspect-[16/9] overflow-hidden bg-muted">
        {post.cover_url ? (
          <img
            src={post.cover_url}
            alt=""
            width={640}
            height={360}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <Newspaper className="size-10" aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-xs font-semibold tracking-wide text-primary uppercase">
          {categoryName}
        </p>
        <h3 className="line-clamp-2 text-lg leading-snug font-bold">{post.title}</h3>
        <p className="line-clamp-3 text-sm text-muted-foreground">{post.excerpt}</p>
        <p className="mt-auto pt-2 text-xs text-muted-foreground">{formatDate(post.published_at)}</p>
      </div>
    </Link>
  );
}
