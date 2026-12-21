import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import {
  carGalleryImages,
  discardUploadedCarPhotos,
  uploadCarGalleryPhotos,
  validateGalleryFiles,
} from "@/lib/car-gallery";
import { ACCEPTED_PHOTO_TYPES, removeStoredPhotos } from "@/lib/photos";

export function CarGalleryEditor({
  car,
  versionName,
}: {
  car: { id: string; image_url: string; gallery_images: string[] };
  versionName?: string;
}) {
  const isVersion = versionName !== undefined;
  const title = isVersion ? `Album photo — ${versionName}` : "Galerie photo du modèle";
  const inputId = `gallery-photos-${car.id}`;
  const queryClient = useQueryClient();
  const [files, setFiles] = useState<File[]>([]);
  const [inputKey, setInputKey] = useState(0);
  const images = carGalleryImages(car.image_url, car.gallery_images);
  const save = useMutation({
    mutationFn: async ({ next, add = false }: { next: string[]; add?: boolean }) => {
      const selected = add ? files : [];
      validateGalleryFiles(selected, next.length);
      // A removed photo's file is deleted first, so its link stops working even if the save fails.
      await removeStoredPhotos(images.filter((url) => !next.includes(url)));
      const uploaded = await uploadCarGalleryPhotos(selected);
      const gallery = [...next, ...uploaded];
      const { data, error } = await supabase
        .from(isVersion ? "new_car_versions" : "new_cars")
        .update({ gallery_images: gallery, image_url: gallery[0] ?? "" })
        .eq("id", car.id)
        .select("id");
      if (error || data.length === 0) {
        await discardUploadedCarPhotos(uploaded);
        throw new Error("La galerie n’a pas pu être enregistrée. Réessayez.");
      }
    },
    onSuccess: async (_, { add }) => {
      if (add) {
        setFiles([]);
        setInputKey((k) => k + 1);
      }
      toast.success("Galerie enregistrée.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["new-cars"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "new-car", car.id] }),
      ]);
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <section aria-label={title} className="grid gap-4 rounded-2xl border border-border bg-card p-5">
      <div>
        <h2 className="text-xl font-bold">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {isVersion
            ? "Ces photos apparaissent uniquement sur cette version, indépendamment du modèle et des autres versions."
            : "Ces photos apparaissent uniquement sur la page du modèle. Chaque version possède son propre album."}{" "}
          La première est la photo principale.
        </p>
      </div>
      {images.length ? (
        <ul className="grid gap-3 sm:grid-cols-3">
          {images.map((url, i) => (
            <li key={url} className="overflow-hidden rounded-xl border border-border">
              <img
                src={url}
                alt={`Photo ${i + 1} ${isVersion ? `de ${versionName}` : "du modèle"}`}
                width={400}
                height={300}
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="grid gap-2 p-3">
                <p className="text-sm font-semibold">
                  {i === 0 ? "Photo principale" : `Photo ${i + 1}`}
                </p>
                {i > 0 ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={save.isPending}
                    onClick={() => save.mutate({ next: [url, ...images.filter((x) => x !== url)] })}
                    aria-label={`Définir la photo ${i + 1} comme principale`}
                  >
                    Définir comme principale
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={save.isPending}
                  onClick={() => save.mutate({ next: images.filter((x) => x !== url) })}
                  aria-label={`Retirer la photo ${i + 1}`}
                >
                  Retirer
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Aucune photo ajoutée.</p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate({ next: images, add: true });
        }}
        className="grid gap-3"
      >
        <Label htmlFor={inputId}>Ajouter des photos à la galerie</Label>
        <Input
          key={inputKey}
          id={inputId}
          type="file"
          multiple
          accept={ACCEPTED_PHOTO_TYPES.join(",")}
          disabled={save.isPending}
          onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
        />
        <p className="text-sm text-muted-foreground">
          JPG, PNG ou WebP · 5 Mo par photo · 12 photos maximum. Publiez uniquement des photos que
          vous avez le droit d’utiliser.
        </p>
        {files.length ? <p className="text-sm">{files.length} photo(s) sélectionnée(s)</p> : null}
        <Button
          type="submit"
          disabled={save.isPending || files.length === 0}
          className="justify-self-start"
        >
          {save.isPending ? "Enregistrement…" : "Ajouter les photos"}
        </Button>
      </form>
    </section>
  );
}
