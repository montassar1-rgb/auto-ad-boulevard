import { GooglePrivacySettings } from "@/components/advertising-provider";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { blogCategoriesQueryOptions, categoryName } from "@/lib/catalog";
import logoDark from "@/assets/brand/sayara-logo-on-dark.png.asset.json";

const link =
  "text-sm text-brand-ink-foreground/65 transition-colors hover:text-brand-ink-foreground";
export function SiteFooter() {
  const { data: categories = [] } = useQuery(blogCategoriesQueryOptions);
  return (
    <footer className="mt-16 bg-brand-ink text-brand-ink-foreground">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Link to="/" className="block w-fit" aria-label="Sayara, home">
            <img
              src={logoDark.url}
              alt=""
              width={886}
              height={160}
              className="h-auto w-64 max-w-full"
            />
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-brand-ink-foreground/65">
            Your next car, all in one place. New cars, used listings and advice, from private sellers and professionals.
          </p>
        </div>
        <nav aria-label="Buy a car" className="flex flex-col gap-3">
          <h2 className="font-bold">Buy a car</h2>
          <Link to="/neuf" className={link}>
            New cars
          </Link>
          <Link to="/annonces" className={link}>
            Used cars
          </Link>
          <Link to="/annonces" search={{ vendeur: "particulier" }} className={link}>
            Private seller listings
          </Link>
          <Link to="/professionnels" search={{}} className={link}>
            Professional directory
          </Link>
          <Link to="/annonces" search={{ vendeur: "garage" }} className={link}>
            Professional listings
          </Link>
        </nav>
        <nav aria-label="The car magazine" className="flex flex-col gap-3">
          <h2 className="font-bold">The car magazine</h2>
          <Link to="/blog" className={link}>
            All articles
          </Link>
          {categories.map((category) => (
            <Link
              key={category.slug}
              to="/blog"
              search={{ rubrique: category.slug }}
              className={link}
            >
              {categoryName(categories, category.slug)}
            </Link>
          ))}
        </nav>
        <nav aria-label="Sell on Sayara" className="flex flex-col gap-3">
          <h2 className="font-bold">Sell on Sayara</h2>
          <Link to="/deposer" className={link}>
            Post a listing
          </Link>
          <Link to="/mes-annonces" className={link}>
            Manage my listings
          </Link>
          <Link to="/auth" className={link}>
            Sign in / Sign up
          </Link>
          <Link to="/" className={link}>
            Home
          </Link>
        </nav>
      </div>
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 border-t border-brand-ink-foreground/15 px-4 py-5 text-xs text-brand-ink-foreground/60">
        <p>© Sayara — Your automotive destination.</p>
        <GooglePrivacySettings />
        <p>Private sellers &amp; professionals</p>
      </div>
    </footer>
  );
}
