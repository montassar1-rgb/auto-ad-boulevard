import { Link } from "@tanstack/react-router";
import { Car, Leaf, PlugZap } from "lucide-react";
import { BODY_TYPES, type NewCarSummary } from "@/lib/catalog";
import { FUELS, GEARBOXES, formatPrice, optionLabel } from "@/lib/listings";
import { NewCarCompareButton } from "@/components/new-car-compare-button";

export function NewCarCard({
  car,
  eager = false,
  compact = false,
}: {
  car: NewCarSummary;
  eager?: boolean;
  compact?: boolean;
}) {
  const name = `${car.brand} ${car.model}`;
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-card">
      <Link
        to="/neuf/$slug"
        params={{ slug: car.slug }}
        className="flex flex-1 flex-col focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          {car.image_url ? (
            <img
              src={car.image_url}
              alt={name}
              width={640}
              height={480}
              loading={eager ? "eager" : "lazy"}
              decoding="async"
              className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground">
              <Car className="size-10" aria-hidden="true" />
              <span className="text-xs">Photo officielle à venir</span>
            </div>
          )}
          <span className="absolute top-3 left-3 rounded-full bg-highlight px-2.5 py-1 text-xs font-semibold text-highlight-foreground shadow-sm">
            Neuf
          </span>
          {car.fuel === "electrique" || car.fuel === "hybride" ? (
            <span
              role="img"
              aria-label={car.fuel === "hybride" ? "Voiture hybride" : "Voiture électrique"}
              title={car.fuel === "hybride" ? "Voiture hybride" : "Voiture électrique"}
              className="absolute top-3 right-3 flex size-8 items-center justify-center rounded-full border border-current bg-card text-price shadow-sm"
            >
              {car.fuel === "hybride" ? (
                <Leaf className="size-5" aria-hidden="true" />
              ) : (
                <PlugZap className="size-5" aria-hidden="true" />
              )}
            </span>
          ) : null}
        </div>
        <div className="flex flex-1 flex-col gap-1.5 p-4">
          <h3 className="text-base leading-snug font-semibold">{name}</h3>
          {!compact ? (
            <p className="text-sm text-muted-foreground">
              {[
                optionLabel(BODY_TYPES, car.body_type),
                car.fuel ? optionLabel(FUELS, car.fuel) : "",
                car.gearbox ? optionLabel(GEARBOXES, car.gearbox) : "",
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          ) : null}
          <p className="mt-auto pt-2 text-sm text-muted-foreground">
            à partir de{" "}
            <span className="font-display text-xl font-bold text-price">
              {formatPrice(car.price_from)}
            </span>
          </p>
        </div>
      </Link>
      {!compact ? (
        <div className="px-4 pb-4">
          <NewCarCompareButton fuel={car.fuel} />
        </div>
      ) : null}
    </article>
  );
}
