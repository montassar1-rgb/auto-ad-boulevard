import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { ListingCard } from "@/components/listing-card";
import { featuredListingsQueryOptions } from "@/lib/promotions";

/** Listings currently « À la une »; nothing is shown while there are none. */
export function FeaturedListings({ section, className }: { section: "local" | "export"; className?: string }) {
  const { data } = useQuery(featuredListingsQueryOptions(section));
  if (!data?.length) return null;
  return (
    <section className={className} aria-labelledby={`featured-${section}`}>
      <h2 id={`featured-${section}`} className="flex items-center gap-2 text-2xl font-bold">
        <Star className="size-5 text-primary" aria-hidden="true" /> Annonces à la une
      </h2>
      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {data.map((listing) => (
          <ListingCard key={listing.id} listing={listing} />
        ))}
      </div>
    </section>
  );
}
