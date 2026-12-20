import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Pager } from "@/components/pager";
import { PostCard } from "@/components/post-card";
import { cn } from "@/lib/utils";
import {
  BLOG_CATEGORIES,
  BLOG_PAGE_SIZE,
  blogPostsQueryOptions,
  parseBlogSearch,
} from "@/lib/catalog";

const TITLE = "Blog auto : actualités, essais et conseils — Karhba";
const DESCRIPTION =
  "Actualités automobiles, nouveautés, essais et conseils pour bien acheter ou vendre votre voiture.";

export const Route = createFileRoute("/blog/")({
  validateSearch: parseBlogSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(blogPostsQueryOptions(deps)),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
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
      <h1 className="text-3xl font-extrabold sm:text-4xl">Le blog auto</h1>
      <p className="mt-2 text-muted-foreground">
        Actualités, nouveautés, essais et conseils pour acheter ou vendre votre voiture.
      </p>

      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Rubriques">
        <Link to="/blog" className={cn(chip, search.rubrique ? chipOff : chipOn)}>
          Tout
        </Link>
        {BLOG_CATEGORIES.map((c) => (
          <Link
            key={c.value}
            to="/blog"
            search={{ rubrique: c.value }}
            className={cn(chip, search.rubrique === c.value ? chipOn : chipOff)}
          >
            {c.label}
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
            <PostCard key={post.id} post={post} eager={i < 3} />
          ))}
        </div>
      )}

      <Pager page={page} pageCount={pageCount} onPage={setPage} />
    </div>
  );
}
