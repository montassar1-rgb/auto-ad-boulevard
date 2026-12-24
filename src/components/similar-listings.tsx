import { useQuery } from "@tanstack/react-query";
import { ListingCard } from "@/components/listing-card";
import { Button } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { similarListingsQueryOptions, type Listing } from "@/lib/listings";

export function SimilarListings({ listing }: { listing: Listing }) {
  const query = useQuery(similarListingsQueryOptions(listing));
  return (
    <section className="mt-12 border-t border-border pt-8" aria-labelledby="similar-title">
      <h2 id="similar-title" className="text-2xl font-bold">
        Similar listings
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Cars with the same brand, a similar body type or a similar price.
      </p>
      {query.isPending ? (
        <p className="mt-6 text-muted-foreground">Searching for similar listings…</p>
      ) : query.isError ? (
        <div className="mt-6">
          <p className="text-muted-foreground">
            Similar listings could not be loaded.
          </p>
          <Button variant="outline" className="mt-3" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      ) : query.data.length === 0 ? (
        <p className="mt-6 text-muted-foreground">No similar listings yet.</p>
      ) : (
        <Carousel
          opts={{ align: "start", slidesToScroll: 1 }}
          aria-label="Similar listings carousel"
          className="mt-5 pt-12"
        >
          <CarouselContent>
            {query.data.map((item) => (
              <CarouselItem key={item.id} className="basis-[85%] sm:basis-1/2 lg:basis-1/3">
                <ListingCard listing={item} />
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious
            aria-label="Previous listing"
            className="top-4 right-12 left-auto translate-y-0"
          />
          <CarouselNext aria-label="Next listing" className="top-4 right-0 translate-y-0" />
        </Carousel>
      )}
    </section>
  );
}
