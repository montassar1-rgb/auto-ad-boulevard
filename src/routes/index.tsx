import { seoHead, websiteJsonLd } from "@/lib/seo";
import { Advertisement } from "@/components/advertisement";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Smartphone, User, Wrench } from "lucide-react";
import { AppStoreLogo } from "@/components/app-store-logo";
import heroAsset from "@/assets/cars/hero.jpg.asset.json";
import { ListingCard } from "@/components/listing-card";
import { NewCarCard } from "@/components/new-car-card";
import { PostCard } from "@/components/post-card";
import { Button } from "@/components/ui/button";
import { VehicleSearchForm } from "@/components/vehicle-search-form";
import {
  blogCategoriesQueryOptions,
  categoryName,
  featuredNewCarsQueryOptions,
  latestPostsQueryOptions,
} from "@/lib/catalog";
import { latestListingsQueryOptions, parseListingSearch } from "@/lib/listings";
import { mobileAppLinksQueryOptions } from "@/lib/mobile-app-links";

const TITLE = "Sayara — Used and new cars in Tunisia";
const DESCRIPTION =
  "Used car listings in Tunisia, new car prices, specifications and electric cars. Post your listing for free.";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(latestListingsQueryOptions),
      context.queryClient.ensureQueryData(featuredNewCarsQueryOptions),
      context.queryClient.ensureQueryData(latestPostsQueryOptions),
      context.queryClient.ensureQueryData(blogCategoriesQueryOptions),
      context.queryClient.ensureQueryData(mobileAppLinksQueryOptions),
    ]),
  head: () => seoHead({ title: TITLE, description: DESCRIPTION, path: "/", jsonLd: websiteJsonLd() }),
  component: Index,
  errorComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">
      Listings could not be loaded. Reload the page to try again.
    </p>
  ),
  notFoundComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">Page not found.</p>
  ),
});

function Index() {
  const { data: listings } = useSuspenseQuery(latestListingsQueryOptions);
  const { data: newCars } = useSuspenseQuery(featuredNewCarsQueryOptions);
  const { data: posts } = useSuspenseQuery(latestPostsQueryOptions);
  const { data: categories } = useSuspenseQuery(blogCategoriesQueryOptions);
  const { data: appLinks } = useSuspenseQuery(mobileAppLinksQueryOptions);
  const navigate = useNavigate();

  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-10 pb-14 lg:grid-cols-[1.05fr_1fr] lg:pt-16">
        <div>
          <p className="mb-4 inline-flex rounded-full bg-accent px-3 py-1 text-sm font-medium text-accent-foreground">
            Private sellers &amp; professionals, all in one place
          </p>
          <h1 className="text-4xl leading-[1.05] font-extrabold text-balance sm:text-5xl lg:text-6xl">
            The right car, <span className="text-primary">from the right seller.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            Browse used cars from private sellers and professionals, or post your own listing in minutes.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="outline">
              <Link to="/neuf">Explore new cars</Link>
            </Button>
            <Button asChild variant="ghost">
              <Link to="/annonces">
                Find a used car <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="relative">
          <img
            src={heroAsset.url}
            alt="Blue city car parked in a sunny seaside street"
            width={1200}
            height={900}
            fetchPriority="high"
            className="aspect-[4/3] w-full rounded-3xl object-cover shadow-card"
          />
          <div className="absolute -bottom-5 left-5 rounded-2xl bg-highlight px-5 py-3 text-highlight-foreground shadow-card">
            <p className="font-display text-2xl leading-none font-extrabold">Free</p>
            <p className="text-sm font-medium">to post a listing</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-10" aria-label="Find your car">
        <h2 className="text-2xl font-bold">Find the used car that suits you</h2>
        <VehicleSearchForm
          primaryFilter="ville"
          onSearch={(values) =>
            void navigate({ to: "/annonces", search: parseListingSearch(values) })
          }
        />
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-4 sm:grid-cols-2">
        <SellerIntro
          icon={<User className="size-5" aria-hidden="true" />}
          title="Selling your own car?"
          text="Sell directly to a buyer: add photos, a price, a description and your contact details."
          vendeur="particulier"
          cta="Browse private seller listings"
        />
        <SellerIntro
          icon={<Wrench className="size-5" aria-hidden="true" />}
          title="Are you a professional seller?"
          text="Showcase your stock under your business name. Your listings carry a “Professional” badge to reassure buyers."
          vendeur="garage"
          cta="Browse professional listings"
        />
      </section>

      {newCars.length > 0 ? (
        <section className="mx-auto max-w-6xl px-4 pt-16">
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="text-2xl font-bold sm:text-3xl">New cars</h2>
            <Link
              to="/neuf"
              className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              All models <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {newCars.map((car) => (
              <NewCarCard key={car.id} car={car} compact />
            ))}
          </div>
        </section>
      ) : null}

      <div className="mx-auto max-w-6xl px-4"><Advertisement placement="home" /></div>

      <section className="mx-auto max-w-6xl px-4 pt-16">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold sm:text-3xl">Latest listings</h2>
          <Link
            to="/annonces"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            View all <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        {listings.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
            No listings yet. Be the first to post one.
          </p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {listings.map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-16">
        <h2 className="text-2xl font-bold sm:text-3xl">Your next journey starts here</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <Link
            to="/neuf"
            className="rounded-2xl border border-border bg-accent p-6 transition-shadow hover:shadow-card"
          >
            <span className="text-sm font-semibold text-primary">01 · Choose</span>
            <h3 className="mt-3 text-xl font-bold">New cars, prices and trims</h3>
            <p className="mt-2 text-muted-foreground">
              Explore models and view the specifications for each trim.
            </p>
          </Link>
          <Link
            to="/annonces"
            search={{ vendeur: "garage" }}
            className="rounded-2xl border border-border bg-card p-6 transition-shadow hover:shadow-card"
          >
            <span className="text-sm font-semibold text-primary">02 · Find</span>
            <h3 className="mt-3 text-xl font-bold">Professional sellers’ offers</h3>
            <p className="mt-2 text-muted-foreground">
              Discover their cars and contact the seller directly.
            </p>
          </Link>
          <Link
            to="/blog"
            search={categories.some((category) => category.slug === "conseils") ? { rubrique: "conseils" } : {}}
            className="rounded-2xl border border-border bg-secondary p-6 transition-shadow hover:shadow-card"
          >
            <span className="text-sm font-semibold text-primary">03 · Learn</span>
            <h3 className="mt-3 text-xl font-bold">Car buying advice</h3>
            <p className="mt-2 text-muted-foreground">
              Prepare to buy or sell with articles from our blog.
            </p>
          </Link>
        </div>
      </section>

      {posts.length > 0 ? (
        <section className="mx-auto max-w-6xl px-4 pt-16">
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="text-2xl font-bold sm:text-3xl">The car blog</h2>
            <Link
              to="/blog"
              className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              All articles <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                categoryName={categoryName(categories, post.category)}
              />
            ))}
          </div>
        </section>
      ) : null}

      <section className="mx-auto max-w-6xl px-4 pt-16" aria-label="Download our app">
        <div className="grid items-center gap-6 rounded-3xl border border-primary/15 bg-accent p-6 sm:p-10 lg:grid-cols-[1fr_auto]">
          <div className="min-w-0">
            <Smartphone className="mb-4 size-9 text-primary" aria-hidden="true" />
            <h2 className="text-2xl font-bold sm:text-3xl">Download our app</h2>
            <p className="mt-3 max-w-xl text-muted-foreground">
              Sayara on your phone, for Android and iOS.
            </p>
            {!appLinks.android_url && !appLinks.ios_url ? (
              <p className="mt-2 text-sm text-muted-foreground">
                Download links will be available soon.
              </p>
            ) : null}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {[
              { name: "Android", store: "Google Play" as const, url: appLinks.android_url },
              { name: "iOS", store: "App Store" as const, url: appLinks.ios_url },
            ].map((platform) =>
              platform.url ? (
                <Button
                  key={platform.name}
                  asChild
                  size="lg"
                  className="h-auto justify-start gap-3 px-5 py-3"
                >
                  <a
                    href={platform.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Download for ${platform.name} on ${platform.store}`}
                  >
                    <AppStoreLogo store={platform.store} />
                    <span className="text-left">
                      <span className="block text-xs font-normal">
                        Download for {platform.name}
                      </span>
                      <span className="block text-base font-bold">{platform.store}</span>
                    </span>
                  </a>
                </Button>
              ) : (
                <div
                  key={platform.name}
                  className="flex items-center gap-3 rounded-xl border border-border bg-card px-5 py-3"
                >
                  <AppStoreLogo store={platform.store} />
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {platform.name} · {platform.store}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">Coming soon</p>
                  </div>
                </div>
              ),
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-16">
        <div className="flex flex-col items-start gap-5 rounded-3xl bg-brand-ink p-8 text-brand-ink-foreground sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">Have a car to sell?</h2>
            <p className="mt-2 max-w-lg text-brand-ink-foreground/75">
              Create your private or professional seller account and post your listing for free.
            </p>
          </div>
          <Button asChild variant="highlight" size="lg">
            <Link to="/deposer">Post a listing</Link>
          </Button>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4"><Advertisement placement="home_bottom" /></div>
    </>
  );
}

function SellerIntro(props: {
  icon: React.ReactNode;
  title: string;
  text: string;
  vendeur: string;
  cta: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="mb-3 inline-flex size-10 items-center justify-center rounded-full bg-accent text-accent-foreground">
        {props.icon}
      </div>
      <h2 className="text-xl font-bold">{props.title}</h2>
      <p className="mt-2 text-muted-foreground">{props.text}</p>
      <Link
        to="/annonces"
        search={{ vendeur: props.vendeur }}
        className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
      >
        {props.cta} <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
