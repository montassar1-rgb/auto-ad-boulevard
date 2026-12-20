import { useState } from "react";
import { Car } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { carGalleryImages } from "@/lib/car-gallery";

export function CarGallery({
  name,
  cover,
  photos,
}: {
  name: string;
  cover: string;
  photos: string[];
}) {
  const images = carGalleryImages(cover, photos);
  const [selected, setSelected] = useState<string | null>(null);
  const [enlarged, setEnlarged] = useState(false);
  const active = selected && images.includes(selected) ? selected : images[0];
  if (!active)
    return (
      <div className="flex aspect-[4/3] flex-col items-center justify-center gap-3 rounded-2xl bg-muted text-muted-foreground">
        <Car className="size-14" aria-hidden="true" />
        <p className="text-sm">Aucune photo pour le moment</p>
      </div>
    );
  const index = images.indexOf(active);
  return (
    <section aria-label={`Galerie photo de ${name}`} className="min-w-0">
      <button
        type="button"
        aria-label="Agrandir la photo"
        onClick={() => setEnlarged(true)}
        className="block aspect-[4/3] w-full overflow-hidden rounded-2xl bg-muted focus-visible:ring-2 focus-visible:ring-ring"
      >
        <img
          src={active}
          alt={`${name} — photo ${index + 1}`}
          width={1200}
          height={900}
          fetchPriority="high"
          className="size-full object-contain"
        />
      </button>
      <p className="mt-2 text-sm text-muted-foreground">
        {index + 1} / {images.length} photos · Cliquez pour agrandir
      </p>
      {images.length > 1 ? (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
          {images.map((url, i) => (
            <button
              type="button"
              key={url}
              aria-label={`Voir la photo ${i + 1}`}
              aria-pressed={active === url}
              onClick={() => setSelected(url)}
              className={`w-24 shrink-0 overflow-hidden rounded-lg border-2 ${active === url ? "border-primary" : "border-transparent"}`}
            >
              <img
                src={url}
                alt=""
                width={120}
                height={90}
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}
      <Dialog open={enlarged} onOpenChange={setEnlarged}>
        <DialogContent className="max-w-5xl">
          <DialogTitle>{name}</DialogTitle>
          <DialogDescription>
            Photo {index + 1} sur {images.length}
          </DialogDescription>
          <img
            src={active}
            alt={`${name} — photo ${index + 1}`}
            width={1200}
            height={900}
            className="max-h-[65vh] w-full object-contain"
          />
          <div className="flex justify-between gap-2">
            <Button
              variant="outline"
              disabled={index === 0}
              onClick={() => setSelected(images[index - 1] ?? null)}
            >
              Photo précédente
            </Button>
            <Button
              variant="outline"
              disabled={index === images.length - 1}
              onClick={() => setSelected(images[index + 1] ?? null)}
            >
              Photo suivante
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
