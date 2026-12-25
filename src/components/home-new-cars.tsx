import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { NewCarCard } from "@/components/new-car-card";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import type { NewCarSummary } from "@/lib/catalog";
import { randomSelection } from "@/lib/random-selection";

const SELECTION_SIZE = 12;

export function HomeNewCars({ cars }: { cars: NewCarSummary[] }) {
  // Keep the first render identical to SSR, then pick a fresh selection on each visit.
  const [selection, setSelection] = useState(() => cars.slice(0, SELECTION_SIZE));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setSelection(randomSelection(cars, SELECTION_SIZE));
    setReady(true);
  }, [cars]);

  return (
    <section className="mx-auto max-w-6xl px-4 pt-16" aria-labelledby="home-new-cars-title">
      <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h2 id="home-new-cars-title" className="text-2xl font-bold sm:text-3xl">Voitures neuves</h2>
        <Link to="/neuf" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary hover:underline">
          Tous les modèles <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
      <p className="text-sm text-muted-foreground">Une sélection à découvrir parmi les modèles du catalogue.</p>
      <Carousel
        opts={{ align: "start", slidesToScroll: 1, loop: selection.length > 4 }}
        aria-label="Carrousel des voitures neuves"
        className="mt-4 pt-12"
        data-testid={ready ? "home-new-cars-ready" : "home-new-cars-loading"}
      >
        <CarouselContent className="-ml-5">
          {selection.map((car, index) => (
            <CarouselItem key={car.id} className="basis-[85%] pl-5 sm:basis-1/2 lg:basis-1/4" aria-label={`Modèle ${index + 1} sur ${selection.length}`}>
              <NewCarCard car={car} compact />
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious aria-label="Voiture neuve précédente" className="top-4 right-12 left-auto size-10 translate-y-0" />
        <CarouselNext aria-label="Voiture neuve suivante" className="top-4 right-0 size-10 translate-y-0" />
      </Carousel>
    </section>
  );
}