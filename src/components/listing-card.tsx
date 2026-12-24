import { slugParam } from "@/lib/seo";
import { Link } from "@tanstack/react-router";
import { Car, MapPin } from "lucide-react";
import { CompareButton } from "@/components/compare-button";
import { FavoriteButton } from "@/components/favorite-button";
import { PromotionBadges } from "@/components/promotion-badges";
import { SellerBadge } from "@/components/seller-badge";
import { FUELS, formatKm, formatPrice, optionLabel, type ListingCardData } from "@/lib/listings";

export type { ListingCardData };

export function ListingCard({ listing, eager = false, demonstration = false }: {
  listing: ListingCardData;
  eager?: boolean;
  demonstration?: boolean;
}) {
  const image = listing.images[0];
  const content = (
    <>
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {image ? (
          <img
            src={image}
            alt={listing.title}
            width={640}
            height={480}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <Car className="size-10" aria-hidden="true" />
          </div>
        )}
        <SellerBadge type={listing.seller_type} className="absolute top-3 left-3 shadow-sm" />
        <PromotionBadges
          featuredUntil={listing.featured_until}
          urgentUntil={listing.urgent_until}
          className="absolute bottom-3 left-3"
        />
        {demonstration ? (
          <span className="absolute right-3 bottom-3 rounded-full bg-card px-2.5 py-1 text-xs font-semibold text-foreground shadow-sm">
            Exemple fictif
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-2 text-base leading-snug font-semibold">{listing.title}</h3>
        <p className="font-display text-xl font-bold text-price">{formatPrice(listing.price, listing.currency)}</p>
        <p className="text-sm text-muted-foreground">
          {listing.year} · {listing.condition === "neuf" ? "Neuf" : formatKm(listing.mileage)} ·{" "}
          {optionLabel(FUELS, listing.fuel)}
        </p>
        <p className="mt-auto flex min-w-0 items-center gap-1 pt-1 text-sm text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {listing.city}
            {listing.origin_country ? `, ${listing.origin_country}` : ""} · {listing.seller_name}
          </span>
        </p>
      </div>
    </>
  );
  const className = "group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden";
  return demonstration ? (
    <article className={className} aria-label={`${listing.title} — exemple fictif`}>{content}</article>
  ) : (
    <div className="relative">
      <Link to="/annonces/$id" params={{ id: slugParam(listing.title, listing.id) }} className={`${className} h-full`}>{content}</Link>
      <FavoriteButton listingId={listing.id} className="absolute top-2 right-2" />
      {listing.seller_type === "export" ? null : (
        <CompareButton listingId={listing.id} className="absolute top-14 right-2" />
      )}
    </div>
  );
}
