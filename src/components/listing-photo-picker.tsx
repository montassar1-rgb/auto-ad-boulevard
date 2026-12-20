import { useEffect, useMemo } from "react";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { MAX_PHOTOS, MAX_PHOTO_BYTES } from "@/lib/listings";
import { ACCEPTED_PHOTO_TYPES } from "@/lib/photos";

type Props = {
  /** Photos the listing already has; omitted when a new listing is written. */
  kept?: string[];
  onKeptChange?: (kept: string[]) => void;
  files: File[];
  onFilesChange: (files: File[]) => void;
};

/** The photos of a listing form: those already online plus the files waiting to be sent. */
export function ListingPhotoPicker({ kept = [], onKeptChange, files, onFilesChange }: Props) {
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);
  const total = kept.length + files.length;

  function addFiles(list: FileList | null) {
    if (!list) return;
    const next = [...files];
    for (const file of Array.from(list)) {
      if (!ACCEPTED_PHOTO_TYPES.includes(file.type)) {
        toast.error(`${file.name} : format non accepté (JPG, PNG ou WebP).`);
      } else if (file.size > MAX_PHOTO_BYTES) {
        toast.error(`${file.name} dépasse 5 Mo.`);
      } else if (kept.length + next.length >= MAX_PHOTOS) {
        toast.error(`${MAX_PHOTOS} photos maximum.`);
        break;
      } else {
        next.push(file);
      }
    }
    onFilesChange(next);
  }

  const tiles = [
    ...kept.map((src) => ({
      src,
      remove: () => onKeptChange?.(kept.filter((url) => url !== src)),
    })),
    ...previews.map((src, i) => ({
      src,
      remove: () => onFilesChange(files.filter((_, j) => j !== i)),
    })),
  ];

  return (
    <section className="grid gap-4 rounded-2xl border border-border bg-card p-6">
      <div>
        <h2 className="text-lg font-bold">Photos</h2>
        <p className="text-sm text-muted-foreground">
          Jusqu'à {MAX_PHOTOS} photos (JPG, PNG ou WebP, 5 Mo max chacune). La première sert de
          photo principale.
        </p>
      </div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {tiles.map((tile, i) => (
          <div
            key={tile.src}
            className="relative aspect-square overflow-hidden rounded-lg bg-muted"
          >
            <img src={tile.src} alt={`Photo ${i + 1}`} className="size-full object-cover" />
            <button
              type="button"
              aria-label={`Retirer la photo ${i + 1}`}
              onClick={tile.remove}
              className="absolute top-1 right-1 cursor-pointer rounded-full bg-foreground/80 p-1 text-background"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))}
        {total < MAX_PHOTOS ? (
          <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-border text-sm text-muted-foreground hover:border-primary hover:text-primary">
            <ImagePlus className="size-6" aria-hidden="true" />
            Ajouter
            <input
              type="file"
              multiple
              accept={ACCEPTED_PHOTO_TYPES.join(",")}
              className="sr-only"
              onChange={(e) => {
                addFiles(e.currentTarget.files);
                e.currentTarget.value = "";
              }}
            />
          </label>
        ) : null}
      </div>
    </section>
  );
}
