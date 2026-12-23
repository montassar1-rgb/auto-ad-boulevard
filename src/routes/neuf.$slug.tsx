import { breadcrumbJsonLd, noindexHead, seoHead, vehicleJsonLd } from "@/lib/seo";
import { Advertisement } from "@/components/advertisement";
import { NewCarReviews } from "@/components/new-car-reviews";
import { reviewsQueryOptions, reviewSummaryQueryOptions } from "@/lib/new-car-reviews";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, ChevronRight } from "lucide-react";
import { CarGallery } from "@/components/car-gallery";
import { Button } from "@/components/ui/button";
import { CatalogSource } from "@/components/catalog-source";
import { NewCarCompareButton } from "@/components/new-car-compare-button";
import { BODY_TYPES, carVersionsQueryOptions, newCarQueryOptions } from "@/lib/catalog";
import { BRANDS, FUELS, GEARBOXES, formatPrice, optionLabel } from "@/lib/listings";

export const Route = createFileRoute("/neuf/$slug")({
  staticData: { sitemap: true },
  loader: async ({ context, params }) => {
    const car = await context.queryClient.ensureQueryData(newCarQueryOptions(params.slug));
    await context.queryClient.ensureQueryData(carVersionsQueryOptions(car.id));
    await Promise.all([
      context.queryClient.ensureInfiniteQueryData(reviewsQueryOptions({ carId: car.id })),
      context.queryClient.ensureQueryData(reviewSummaryQueryOptions({ carId: car.id })),
    ]);
    return car;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return noindexHead("Voiture neuve — Sayara");
    const car = loaderData;
    const name = `${car.brand} ${car.model}`;
    const path = `/neuf/${car.slug}`;
    return seoHead({
      title: `Prix ${name} neuve en Tunisie : à partir de ${formatPrice(car.price_from)} | Sayara`,
      description: `Prix, versions et fiches techniques de la ${name} neuve en Tunisie, à partir de ${formatPrice(car.price_from)}.`,
      path,
      type: "article",
      image: car.image_url,
      jsonLd: [
        vehicleJsonLd({
          name,
          path,
          brand: car.brand,
          model: car.model,
          price: car.price_from,
          currency: "TND",
          images: [car.image_url],
          used: false,
          fromPrice: true,
        }),
        breadcrumbJsonLd([
          { name: "Accueil", path: "/" },
          { name: "Voitures neuves", path: "/neuf" },
          { name, path },
        ]),
      ],
    });
  },
  component: NewCarPage,
  errorComponent: () => (
    <Missing text="Cette fiche n'a pas pu être chargée. Rechargez la page pour réessayer." />
  ),
  notFoundComponent: () => <Missing text="Ce modèle n'est pas ou plus au catalogue." />,
});

function Missing({ text }: { text: string }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">Modèle introuvable</h1>
      <p className="mt-2 text-muted-foreground">{text}</p>
      <Button asChild className="mt-6">
        <Link to="/neuf">Voir les voitures neuves</Link>
      </Button>
    </div>
  );
}

function NewCarPage() {
  const { slug } = Route.useParams();
  const { data: car } = useSuspenseQuery(newCarQueryOptions(slug));
  const name = `${car.brand} ${car.model}`;
  const { data: versions } = useSuspenseQuery(carVersionsQueryOptions(car.id));

  const specs = [
    { label: "Catégorie", value: optionLabel(BODY_TYPES, car.body_type) },
    ...(car.fuel ? [{ label: "Carburant", value: optionLabel(FUELS, car.fuel) }] : []),
    ...(car.gearbox ? [{ label: "Boîte", value: optionLabel(GEARBOXES, car.gearbox) }] : []),
    ...(car.engine ? [{ label: "Moteur", value: car.engine }] : []),
    ...(car.power_hp ? [{ label: "Puissance", value: `${car.power_hp} ch` }] : []),
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Link
        to="/neuf"
        className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Toutes les voitures neuves
      </Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <CarGallery name={name} cover={car.image_url} photos={car.gallery_images} />

        <div className="min-w-0">
          <span className="inline-flex rounded-full bg-highlight px-2.5 py-1 text-xs font-semibold text-highlight-foreground">
            Neuf
          </span>
          <h1 className="mt-3 [overflow-wrap:anywhere] text-2xl font-extrabold sm:text-4xl">{name}</h1>
          {car.dealer_name ? (
            <Link
              to="/neuf"
              search={{ concessionnaire: car.dealer_name }}
              className="mt-3 inline-block text-sm font-semibold text-primary hover:underline"
            >
              Concessionnaire : {car.dealer_name}
            </Link>
          ) : null}
          <p className="mt-3 text-muted-foreground">
            à partir de{" "}
            <span className="font-display text-3xl font-extrabold text-price">
              {formatPrice(car.price_from)}
            </span>
          </p>

          <div className="mt-5">
            <NewCarCompareButton fuel={car.fuel} />
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-3">
            {specs.map((s) => (
              <div key={s.label} className="rounded-xl border border-border bg-card p-3">
                <dt className="text-xs text-muted-foreground">{s.label}</dt>
                <dd className="font-semibold">{s.value}</dd>
              </div>
            ))}
          </dl>

          {BRANDS.includes(car.brand) ? (
            <Link
              to="/annonces"
              search={{ marque: car.brand }}
              className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              Voir les {car.brand} d'occasion <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>

      {car.description ? (
        <section className="mt-10 max-w-3xl">
          <h2 className="text-xl font-bold">Présentation</h2>
          <p className="mt-3 leading-relaxed whitespace-pre-line text-muted-foreground">
            {car.description}
          </p>
        </section>
      ) : null}

      <Advertisement placement="model_middle" />

      {versions.length > 0 ? (
        <section className="mt-10 max-w-3xl">
          <h2 className="text-xl font-bold">Versions et prix</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Choisissez une version pour voir les caractéristiques disponibles.
          </p>
          <ul className="mt-3 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {versions.map((v) => (
              <li key={v.id}>
                <Link
                  to="/neuf/$slug/$version"
                  params={{ slug: car.slug, version: v.slug }}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 py-3 hover:bg-muted focus-visible:bg-muted focus-visible:outline-hidden sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-3"
                >
                  <span className="min-w-0">
                    <span className="block [overflow-wrap:anywhere] font-medium">{v.name}</span>
                    <span className="block text-sm text-primary">Voir la fiche technique</span>
                  </span>
                  <span className="col-start-1 row-start-2 font-display font-bold text-price sm:col-start-auto sm:row-start-auto">{formatPrice(v.price)}</span>
                  <ChevronRight
                    className="col-start-2 row-span-2 row-start-1 size-4 shrink-0 text-muted-foreground sm:col-start-auto sm:row-span-1 sm:row-start-auto"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="mt-8 text-sm text-muted-foreground">
          Les tarifs détaillés par version restent à confirmer auprès du concessionnaire.
        </p>
      )}

      <CatalogSource url={car.source_url} checkedAt={car.source_checked_at} />
      <p className="mt-8 text-sm text-muted-foreground">
        Prix indicatifs, à confirmer auprès du concessionnaire.
      </p>
      <Advertisement placement="model" />
      <NewCarReviews key={car.id} target={{ carId: car.id }} name={name} />
    </div>
  );
}
