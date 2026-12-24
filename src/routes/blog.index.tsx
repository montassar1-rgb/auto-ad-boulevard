import { breadcrumbJsonLd, pathWithSearch, seoHead } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Pager } from "@/components/pager";
import { PostCard } from "@/components/post-card";
import { cn } from "@/lib/utils";
import {
  blogCategoriesQueryOptions,
  categoryName,
  BLOG_PAGE_SIZE,
  blogPostsQueryOptions,
  parseBlogSearch,
} from "@/lib/catalog";

const TITLE = "Blog auto en Tunisie : actualités, essais et conseils | Sayara";
const DESCRIPTION =
  "Actualités automobiles, nouveautés, essais et conseils pour bien acheter ou vendre votre voiture.";

export const Route = createFileRoute("/blog/")({
  staticData: { sitemap: true },
  validateSearch: parseBlogSearch,
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) => {
    const [, categories] = await Promise.all([
      context.queryClient.ensureQueryData(blogPostsQueryOptions(deps)),
      context.queryClient.ensureQueryData(blogCategoriesQueryOptions),
    ]);
    return categories;
  },
  head: ({ loaderData, match }) => {
    const { rubrique, page } = match.search;
    const category = loaderData?.find((c) => c.slug === rubrique);
    // Each page of a list is its own address, with its own title.
    const suffix = page ? ` — page ${page}` : "";
    const pageParam = page ? String(page) : undefined;
    if (rubrique && !category)
      return seoHead({ title: TITLE, description: DESCRIPTION, path: "/blog", noindex: true });
    if (category) {
      const path = pathWithSearch("/blog", { rubrique: category.slug, page: pageParam });
      return seoHead({
        title: `${category.meta_title || `${category.name} — Blog auto en Tunisie | Sayara`}${suffix}`,
        description:
          category.description ||
          `Tous les articles de la rubrique ${category.name} du blog auto Sayara.`,
        path,
        jsonLd: [
          breadcrumbJsonLd([
            { name: "Accueil", path: "/" },
            { name: "Blog", path: "/blog" },
            { name: category.name, path: pathWithSearch("/blog", { rubrique: category.slug }) },
          ]),
        ],
      });
    }
    return seoHead({
      title: `${TITLE}${suffix}`,
      description: DESCRIPTION,
      path: pathWithSearch("/blog", { page: pageParam }),
    });
  },
  component: BlogPage,
  errorComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">
      Les articles n'ont pas pu être chargés. Rechargez la page pour réessayer.
    </p>
  ),
  notFoundComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">Page introuvable.</p>
  ),
});

const chip =
  "rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden";
const chipOn = "border-primary bg-primary text-primary-foreground";
const chipOff = "border-border bg-card text-muted-foreground hover:text-foreground";

function BlogPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(blogPostsQueryOptions(search));
  const { data: categories } = useSuspenseQuery(blogCategoriesQueryOptions);
  const category = categories.find((c) => c.slug === search.rubrique);
  const page = search.page ?? 1;
  const pageCount = Math.max(1, Math.ceil(data.count / BLOG_PAGE_SIZE));

  function setPage(p: number) {
    void navigate({
      to: ".",
      search: {
        ...(search.rubrique ? { rubrique: search.rubrique } : {}),
        ...(p > 1 ? { page: p } : {}),
      },
    });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-extrabold sm:text-4xl">
        {category ? category.name : "Le blog auto"}
      </h1>
      <p className="mt-2 max-w-3xl text-muted-foreground">
        {category?.description ||
          "Actualités, nouveautés, essais et conseils pour acheter ou vendre votre voiture."}
      </p>

      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Rubriques">
        <Link to="/blog" className={cn(chip, search.rubrique ? chipOff : chipOn)}>
          Tout
        </Link>
        {categories.map((c) => (
          <Link
            key={c.slug}
            to="/blog"
            search={{ rubrique: c.slug }}
            className={cn(chip, search.rubrique === c.slug ? chipOn : chipOff)}
            {...(search.rubrique === c.slug ? { "aria-current": "page" as const } : {})}
          >
            {c.name}
          </Link>
        ))}
      </nav>

      {data.items.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-border p-12 text-center text-muted-foreground">
          Aucun article dans cette rubrique pour le moment.
        </p>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((post, i) => (
            <PostCard
              key={post.id}
              post={post}
              categoryName={categoryName(categories, post.category)}
              eager={i < 3}
            />
          ))}
        </div>
      )}

      <Pager page={page} pageCount={pageCount} onPage={setPage} />
    </div>
  );
}
