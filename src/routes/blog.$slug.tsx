import { articleJsonLd, breadcrumbJsonLd, noindexHead, pathWithSearch, seoHead } from "@/lib/seo";
import { Fragment } from "react";
import { blogAdvertisementPosition } from "@/lib/advertising";
import { Advertisement } from "@/components/advertisement";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  blogCategoriesQueryOptions,
  blogPostQueryOptions,
  categoryName,
  relatedPostsQueryOptions,
} from "@/lib/catalog";
import { inlineParts, plainText } from "@/lib/blog-content";
import { PostCard } from "@/components/post-card";
import { formatDate, optionLabel } from "@/lib/listings";

export const Route = createFileRoute("/blog/$slug")({
  staticData: { sitemap: true },
  loader: async ({ context, params }) => {
    const [post, categories] = await Promise.all([
      context.queryClient.ensureQueryData(blogPostQueryOptions(params.slug)),
      context.queryClient.ensureQueryData(blogCategoriesQueryOptions),
    ]);
    await context.queryClient.ensureQueryData(relatedPostsQueryOptions(post.category, post.slug));
    return { post, section: categoryName(categories, post.category) };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return noindexHead("Article — Sayara");
    const { post, section } = loaderData;
    const path = `/blog/${post.slug}`;
    // The administrator's own title and description for Google win over the generated ones.
    const description = post.meta_description || post.excerpt;
    return seoHead({
      title: post.meta_title || `${post.title} | Sayara`,
      description,
      path,
      type: "article",
      image: post.cover_url,
      jsonLd: [
        articleJsonLd({
          title: post.title,
          description,
          path,
          image: post.cover_url,
          publishedAt: post.published_at,
          modifiedAt: post.updated_at,
          section,
          wordCount: plainText(post.content).split(/\s+/).filter(Boolean).length,
        }),
        breadcrumbJsonLd([
          { name: "Accueil", path: "/" },
          { name: "Blog", path: "/blog" },
          { name: section, path: pathWithSearch("/blog", { rubrique: post.category }) },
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
  const { data: categories } = useSuspenseQuery(blogCategoriesQueryOptions);
  // Blank lines separate paragraphs; a paragraph starting with "## " is a subheading.
  const blocks = post.content
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  const { data: related } = useSuspenseQuery(relatedPostsQueryOptions(post.category, post.slug));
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
        <Link to="/blog" search={{ rubrique: post.category }} className="hover:underline">
          {categoryName(categories, post.category)}
        </Link>
      </p>
      <h1 className="mt-2 text-3xl leading-tight font-extrabold text-balance sm:text-4xl">
        {post.title}
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Publié le <time dateTime={post.published_at}>{formatDate(post.published_at)}</time>
        {post.updated_at ? (
          <>
            {" "}
            · mis à jour le <time dateTime={post.updated_at}>{formatDate(post.updated_at)}</time>
          </>
        ) : null}
      </p>
      {post.cover_url ? (
        <img
          src={post.cover_url}
          alt={post.cover_alt || post.title}
          width={1200}
          height={675}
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
              {inlineParts(block).map((part, n) =>
                part.href ? (
                  // The address comes from the article text, so it cannot be a typed route link.
                  <a
                    key={n}
                    href={part.href}
                    className="font-medium text-primary underline underline-offset-2 hover:no-underline"
                  >
                    {part.text}
                  </a>
                ) : (
                  part.text
                ),
              )}
            </p>
          )}
          {i === adPosition ? <Advertisement placement="blog_middle" /> : null}
        </Fragment>)}
      </div>
      <Advertisement placement="blog" />
      {related.length > 0 ? (
        <aside aria-labelledby="related-posts" className="mt-10 border-t border-border pt-8">
          <h2 id="related-posts" className="text-2xl font-bold">
            À lire aussi
          </h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            {related.map((item) => (
              <PostCard
                key={item.id}
                post={item}
                categoryName={categoryName(categories, item.category)}
              />
            ))}
          </div>
          <p className="mt-6">
            <Link
              to="/blog"
              search={{ rubrique: post.category }}
              className="text-sm font-semibold text-primary hover:underline"
            >
              Tous les articles de la rubrique {categoryName(categories, post.category)}
            </Link>
          </p>
        </aside>
      ) : null}
    </article>
  );
}
