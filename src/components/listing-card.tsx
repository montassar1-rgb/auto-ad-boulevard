import { Link } from "@tanstack/react-router";
import { Car, MapPin } from "lucide-react";
import { SellerBadge } from "@/components/seller-badge";
import { FUELS, formatKm, formatPrice, optionLabel, type Listing } from "@/lib/listings";

export function ListingCard({ listing, eager = false }: { listing: Listing; eager?: boolean }) {
  const image = listing.images[0];
  return (
    <Link
      to="/annonces/$id"
      params={{ id: listing.id }}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {image ? (
          <img
            src={image}
            alt={listing.title}
            loading={eager ? "eager" : "lazy"}
            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <Car className="size-10" aria-hidden="true" />
          </div>
        )}
        <SellerBadge type={listing.seller_type} className="absolute top-3 left-3 shadow-sm" />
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
    </Link>
  );
}
