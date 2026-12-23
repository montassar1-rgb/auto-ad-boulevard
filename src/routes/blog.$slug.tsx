import { articleJsonLd, breadcrumbJsonLd, noindexHead, seoHead } from "@/lib/seo";
import { Fragment } from "react";
import { blogAdvertisementPosition } from "@/lib/advertising";
import { Advertisement } from "@/components/advertisement";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BLOG_CATEGORIES, blogPostQueryOptions } from "@/lib/catalog";
import { formatDate, optionLabel } from "@/lib/listings";

export const Route = createFileRoute("/blog/$slug")({
  staticData: { sitemap: true },
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(blogPostQueryOptions(params.slug)),
  head: ({ loaderData }) => {
    if (!loaderData) return noindexHead("Article — Sayara");
    const post = loaderData;
    const path = `/blog/${post.slug}`;
    return seoHead({
      title: `${post.title} | Sayara`,
      description: post.excerpt,
      path,
      type: "article",
      image: post.cover_url,
      jsonLd: [
        articleJsonLd({
          title: post.title,
          description: post.excerpt,
          path,
          image: post.cover_url,
          publishedAt: post.published_at,
        }),
        breadcrumbJsonLd([
          { name: "Accueil", path: "/" },
          { name: "Blog", path: "/blog" },
          { name: post.title, path },
        ]),
      ],
    });
  },
  component: PostPage,
  errorComponent: () => (
    <Missing text="Cet article n'a pas pu être chargé. Rechargez la page pour réessayer." />
  ),
  notFoundComponent: () => <Missing text="Cet article n'existe pas ou a été retiré." />,
});

function Missing({ text }: { text: string }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">Article introuvable</h1>
      <p className="mt-2 text-muted-foreground">{text}</p>
      <Button asChild className="mt-6">
        <Link to="/blog">Voir tous les articles</Link>
      </Button>
    </div>
  );
}

function PostPage() {
  const { slug } = Route.useParams();
  const { data: post } = useSuspenseQuery(blogPostQueryOptions(slug));
  // Blank lines separate paragraphs; a paragraph starting with "## " is a subheading.
  const blocks = post.content
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  const adPosition = blogAdvertisementPosition(post.content);

  return (
    <article className="mx-auto max-w-3xl px-4 py-6">
      <Link
        to="/blog"
        className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Tous les articles
      </Link>
      <p className="mt-6 text-xs font-semibold tracking-wide text-primary uppercase">
        {optionLabel(BLOG_CATEGORIES, post.category)}
      </p>
      <h1 className="mt-2 text-3xl leading-tight font-extrabold text-balance sm:text-4xl">
        {post.title}
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Publié le {formatDate(post.published_at)}
      </p>
      {post.cover_url ? (
        <img
          src={post.cover_url}
          alt=""
          fetchPriority="high"
          className="mt-6 aspect-[16/9] w-full rounded-2xl object-cover"
        />
      ) : null}
      <p className="mt-6 text-lg font-medium">{post.excerpt}</p>
      <div className="mt-6 space-y-5 text-[1.05rem] leading-relaxed">
        {blocks.map((block, i) => <Fragment key={i}>
          {block.startsWith("## ") ? (
            <h2 key={i} className="pt-3 text-2xl font-bold">
              {block.slice(3)}
            </h2>
          ) : (
            <p key={i} className="whitespace-pre-line text-foreground/85">
              {block}
            </p>
          )}
          {i === adPosition ? <Advertisement placement="blog_middle" /> : null}
        </Fragment>)}
      </div>
      <Advertisement placement="blog" />
    </article>
  );
}
