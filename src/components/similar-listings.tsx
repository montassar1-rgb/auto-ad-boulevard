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
        Autres annonces similaires
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Des voitures de même marque, de même carrosserie ou dans un budget proche.
      </p>
      {query.isPending ? (
        <p className="mt-6 text-muted-foreground">Recherche d’annonces similaires…</p>
      ) : query.isError ? (
        <div className="mt-6">
          <p className="text-muted-foreground">
            Les annonces similaires n’ont pas pu être chargées.
          </p>
          <Button variant="outline" className="mt-3" onClick={() => void query.refetch()}>
            Réessayer
          </Button>
        </div>
      ) : query.data.length === 0 ? (
        <p className="mt-6 text-muted-foreground">Aucune autre annonce similaire pour le moment.</p>
      ) : (
        <Carousel
          opts={{ align: "start", slidesToScroll: 1 }}
          aria-label="Carrousel des annonces similaires"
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
            aria-label="Annonce précédente"
            className="top-4 right-12 left-auto translate-y-0"
          />
          <CarouselNext aria-label="Annonce suivante" className="top-4 right-0 translate-y-0" />
        </Carousel>
      )}
    </section>
  );
}
