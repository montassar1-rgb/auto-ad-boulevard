import { breadcrumbJsonLd, noindexHead, seoHead, vehicleJsonLd } from "@/lib/seo";
import { Advertisement } from "@/components/advertisement";
import { NewCarReviews } from "@/components/new-car-reviews";
import { reviewsQueryOptions, reviewSummaryQueryOptions } from "@/lib/new-car-reviews";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CatalogSource } from "@/components/catalog-source";
import { CarGallery } from "@/components/car-gallery";
import { DealerContact } from "@/components/dealer-contact";
import { NewCarCompareButton } from "@/components/new-car-compare-button";
import {
  carVersionsQueryOptions,
  filledEquipmentGroups,
  filledSpecSections,
  newCarQueryOptions,
} from "@/lib/catalog";
import { formatPrice } from "@/lib/listings";

export const Route = createFileRoute("/neuf/$slug_/$version")({
  staticData: { sitemap: true },
  loader: async ({ context, params }) => {
    const car = await context.queryClient.ensureQueryData(newCarQueryOptions(params.slug));
    const versions = await context.queryClient.ensureQueryData(carVersionsQueryOptions(car.id));
    const version = versions.find((v) => v.slug === params.version);
    if (!version) throw notFound();
    const target = { carId: car.id, versionId: version.id };
    await Promise.all([
      context.queryClient.ensureInfiniteQueryData(reviewsQueryOptions(target)),
      context.queryClient.ensureQueryData(reviewSummaryQueryOptions(target)),
    ]);
    return { car, version };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return noindexHead("Specifications — Sayara");
    const { car, version } = loaderData;
    const name = `${car.brand} ${car.model} ${version.name}`;
    const path = `/neuf/${car.slug}/${version.slug}`;
    const image = version.image_url || car.image_url;
    return seoHead({
      title: `${name} : price and specifications in Tunisia | Sayara`,
      description: `Specifications, equipment and price for the ${name} new in Tunisia: ${formatPrice(version.price)}.`,
      path,
      type: "article",
      image,
      jsonLd: [
        vehicleJsonLd({
          name,
          path,
          brand: car.brand,
          model: car.model,
          price: version.price,
          currency: "TND",
          images: [image],
          used: false,
        }),
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "New cars", path: "/neuf" },
          { name: `${car.brand} ${car.model}`, path: `/neuf/${car.slug}` },
          { name: version.name, path },
        ]),
      ],
    });
  },
  component: VersionPage,
  errorComponent: () => (
    <Missing text="This page could not be loaded. Reload to try again." />
  ),
  notFoundComponent: () => <Missing text="This trim is not in the catalog." />,
});

function Missing({ text }: { text: string }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">Trim not found</h1>
      <p className="mt-2 text-muted-foreground">{text}</p>
      <Button asChild className="mt-6">
        <Link to="/neuf">View new cars</Link>
      </Button>
    </div>
  );
}

function VersionPage() {
  const { slug, version: versionSlug } = Route.useParams();
  const { data: car } = useSuspenseQuery(newCarQueryOptions(slug));
  const { data: versions } = useSuspenseQuery(carVersionsQueryOptions(car.id));
  const version = versions.find((v) => v.slug === versionSlug);
  if (!version) throw notFound();

  const carName = `${car.brand} ${car.model}`;
  const sections = filledSpecSections(version.specs, car.fuel);
  const equipment = filledEquipmentGroups(version.equipment);
  const others = versions.filter((v) => v.id !== version.id);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Link
        to="/neuf/$slug"
        params={{ slug: car.slug }}
        className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> {carName}
      </Link>

      <header className="mt-4 grid items-center gap-5 sm:gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="min-w-0">
          <span className="inline-flex rounded-full bg-highlight px-2.5 py-1 text-xs font-semibold text-highlight-foreground">
            Specifications
          </span>
          <h1 className="mt-3 [overflow-wrap:anywhere] text-2xl leading-tight font-extrabold sm:text-4xl">
            {carName} <span className="text-primary">{version.name}</span>
          </h1>
          <p className="mt-3 font-display text-3xl font-extrabold text-price">
            {formatPrice(version.price)}
          </p>
          {car.dealer_name ? (
            <Link
              to="/neuf"
              search={{ concessionnaire: car.dealer_name }}
              className="mt-3 inline-block text-sm font-semibold text-primary hover:underline"
            >
              Dealership: {car.dealer_name}
            </Link>
          ) : null}
          <DealerContact dealerName={car.dealer_name} />
          <div className="mt-5">
            <NewCarCompareButton fuel={car.fuel} />
          </div>
        </div>
        <CarGallery
          name={`${carName} ${version.name}`}
          cover={version.image_url}
          photos={version.gallery_images}
        />
      </header>

      {sections.length === 0 && equipment.length === 0 ? (
        <p className="mt-8 rounded-xl border border-border bg-card p-5 text-muted-foreground">
          Specifications have not been added for this trim yet.
        </p>
      ) : null}

      {sections.length > 0 || equipment.length > 0 ? (
        <div className="mt-8 grid items-start gap-4 md:grid-cols-2">
          {sections.map((section) => (
            <section
              key={section.title}
              aria-label={section.title}
              className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card"
            >
              <h2 className="px-4 pt-4 text-lg font-bold">{section.title}</h2>
              <dl className="mt-2 divide-y divide-border">
                {section.rows.map((r) => (
                  <div
                    key={r.key}
                    className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2 px-3 py-2.5 text-sm sm:gap-4 sm:px-4"
                  >
                    <dt className="[overflow-wrap:anywhere] font-medium text-muted-foreground">{r.label}</dt>
                    <dd className="[overflow-wrap:anywhere] whitespace-pre-line font-bold sm:text-right">
                      {r.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
          <Advertisement placement="version_middle" className="md:col-span-2" previewOnly={sections.length === 0 || equipment.length === 0} />
          {equipment.map((group) => (
            <section
              key={group.key}
              aria-label={group.label}
              className="min-w-0 rounded-2xl border border-border bg-card p-4"
            >
              <h2 className="text-lg font-bold">{group.label}</h2>
              <ul className="mt-2 grid gap-1.5 text-sm">
                {group.items.map((item, index) => (
                  <li
                    key={`${index}-${item}`}
                    className="grid grid-cols-[auto_minmax(0,1fr)] gap-2"
                  >
                    <Check className="mt-0.5 size-4 text-primary" aria-hidden="true" />
                    <span className="[overflow-wrap:anywhere] font-medium">{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : null}

      {sections.length === 0 && equipment.length === 0 ? <Advertisement placement="version_middle" previewOnly /> : null}

      {others.length > 0 ? (
        <section className="mt-10 max-w-3xl">
          <h2 className="text-xl font-bold">Other trims</h2>
          <ul className="mt-3 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {others.map((v) => (
              <li key={v.id}>
                <Link
                  to="/neuf/$slug/$version"
                  params={{ slug: car.slug, version: v.slug }}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 hover:bg-muted focus-visible:bg-muted focus-visible:outline-hidden"
                >
                  <span className="min-w-0 [overflow-wrap:anywhere] font-medium">{v.name}</span>
                  <span className="font-display font-bold text-price">{formatPrice(v.price)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <CatalogSource url={version.source_url} checkedAt={version.source_checked_at} />
      <p className="mt-8 text-sm text-muted-foreground">
        Indicative prices and specifications; confirm with the dealership.
      </p>
      <Advertisement placement="version" />
      <NewCarReviews
        key={version.id}
        target={{ carId: car.id, versionId: version.id }}
        name={`${carName} ${version.name}`}
      />
    </div>
  );
}
