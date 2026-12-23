import { breadcrumbJsonLd, noindexHead, seoHead, vehicleJsonLd } from "@/lib/seo";
import { Advertisement } from "@/components/advertisement";
import { NewCarReviews } from "@/components/new-car-reviews";
import { reviewsQueryOptions, reviewSummaryQueryOptions } from "@/lib/new-car-reviews";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Check, SlidersHorizontal, ShieldCheck } from "lucide-react";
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
    if (!loaderData) return noindexHead("Fiche technique — Sayara");
    const { car, version } = loaderData;
    const name = `${car.brand} ${car.model} ${version.name}`;
    const path = `/neuf/${car.slug}/${version.slug}`;
    const image = version.image_url || car.image_url;
    return seoHead({
      title: `${name} : prix et fiche technique en Tunisie | Sayara`,
      description: `Fiche technique, équipements et prix de la ${name} neuve en Tunisie : ${formatPrice(version.price)}.`,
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
          { name: "Accueil", path: "/" },
          { name: "Voitures neuves", path: "/neuf" },
          { name: `${car.brand} ${car.model}`, path: `/neuf/${car.slug}` },
          { name: version.name, path },
        ]),
      ],
    });
  },
  component: VersionPage,
  errorComponent: () => (
    <Missing text="Cette fiche n'a pas pu être chargée. Rechargez la page pour réessayer." />
  ),
  notFoundComponent: () => <Missing text="Cette version n'est pas ou plus au catalogue." />,
});

function Missing({ text }: { text: string }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">Version introuvable</h1>
      <p className="mt-2 text-muted-foreground">{text}</p>
      <Button asChild className="mt-6">
        <Link to="/neuf">Voir les voitures neuves</Link>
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

      <header className="mt-5 grid items-center gap-6 rounded-3xl border border-border/70 bg-card p-4 shadow-sm sm:gap-8 sm:p-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-2 rounded-full bg-primary/5 px-3 py-1.5 text-xs font-semibold tracking-wide text-primary">
            <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" /> Voiture neuve
          </span>
          <h1 className="mt-4 [overflow-wrap:anywhere] text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl">
            {carName}
          </h1>
          <p className="mt-2 [overflow-wrap:anywhere] text-base leading-relaxed text-muted-foreground sm:text-lg">{version.name}</p>
          <div className="mt-5 border-y border-border/70 py-4">
          <p className="text-xs font-medium tracking-wide text-muted-foreground">Prix de cette version</p>
          <p className="mt-1 font-display text-3xl font-extrabold tracking-tight text-price">
            {formatPrice(version.price)}
          </p>
          </div>
          {car.dealer_name ? (
            <Link
              to="/neuf"
              search={{ concessionnaire: car.dealer_name }}
              className="mt-5 inline-block text-sm font-semibold text-foreground hover:text-primary hover:underline"
            >
              Concessionnaire : {car.dealer_name}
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
          La fiche technique de cette version n'est pas encore renseignée.
        </p>
      ) : null}

      {sections.length > 0 || equipment.length > 0 ? (
        <div className="mt-10">
          <div className="mb-6 flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/5 text-primary"><SlidersHorizontal className="size-5" aria-hidden="true" /></span>
            <div className="min-w-0">
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">Fiche technique</h2>
              <p className="mt-1 text-sm text-muted-foreground">Caractéristiques et équipements de cette version</p>
            </div>
          </div>
          <div className="grid items-start gap-y-5 md:grid-cols-2 md:gap-x-6">
          {sections.map((section) => (
            <section
              key={section.title}
              aria-label={section.title}
              className="min-w-0 overflow-hidden rounded-2xl border border-border/70 bg-card shadow-xs"
            >
              <h3 className="flex items-center gap-3 border-b border-border/70 bg-muted/50 px-4 py-4 text-base font-bold"><span className="h-4 w-1 shrink-0 rounded-full bg-primary" aria-hidden="true" />{section.title}</h3>
              <dl className="divide-y divide-border">
                {section.rows.map((r) => (
                  <div
                    key={r.key}
                    className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 px-4 py-3 text-sm leading-relaxed even:bg-muted/20 sm:gap-4 sm:px-5"
                  >
                    <dt className="[overflow-wrap:anywhere] font-semibold text-foreground">{r.label}</dt>
                    <dd className="[overflow-wrap:anywhere] whitespace-pre-line font-semibold">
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
              className="min-w-0 overflow-hidden rounded-2xl border border-border/70 bg-card shadow-xs"
            >
              <h3 className="flex items-center gap-3 border-b border-border/70 bg-muted/50 px-4 py-4 text-base font-bold"><ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden="true" />{group.label}</h3>
              <ul className="divide-y divide-border text-sm">
                {group.items.map((item, index) => {
                  const [label, ...details] = item.split("\t");
                  const value = details.join(" ").trim();
                  return (
                  <li
                    key={`${index}-${item}`}
                    className={`grid items-start gap-3 px-4 py-3 leading-relaxed even:bg-muted/20 sm:px-5 ${value ? "grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" : "grid-cols-[minmax(0,1fr)_auto]"}`}
                  >
                    <span className="[overflow-wrap:anywhere] font-semibold">{label}</span>
                    {value ? <span className="[overflow-wrap:anywhere] whitespace-pre-line font-semibold">{value}</span> : <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />}
                  </li>
                  );
                })}
              </ul>
            </section>
          ))}
          </div>
        </div>
      ) : null}

      {sections.length === 0 && equipment.length === 0 ? <Advertisement placement="version_middle" previewOnly /> : null}

      {others.length > 0 ? (
        <section className="mt-10 max-w-3xl">
          <h2 className="text-xl font-bold">Autres versions</h2>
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
        Prix et caractéristiques indicatifs, à confirmer auprès du concessionnaire.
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
