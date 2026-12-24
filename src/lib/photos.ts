import { supabase } from "@/integrations/supabase/client";

const TEN_YEARS = 60 * 60 * 24 * 365 * 10;
const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const ACCEPTED_PHOTO_TYPES = Object.keys(EXT);

// Shrinks a photo in the browser before it is sent: phone photos of several Mo become a few hundred Ko.
// Falls back to the original file when the browser cannot produce a smaller WebP.
export async function compressPhoto(file: File, maxSide = 1600): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.82),
    );
    if (!blob || blob.type !== "image/webp" || blob.size >= file.size) return file;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.webp`, { type: "image/webp" });
  } catch {
    return file;
  }
}

// Photos live in a private bucket; each listing stores long-lived signed links so visitors can see them.
export async function uploadListingPhotos(userId: string, files: File[]): Promise<string[]> {
  const urls: string[] = [];
  const paths: string[] = [];
  try {
    for (const original of files) {
      if (!EXT[original.type]) throw new Error("Format de photo non accepté (JPG, PNG ou WebP)");
      const file = await compressPhoto(original);
      const ext = EXT[file.type];
      const path = `${userId}/${crypto.randomUUID()}.${ext}`;
      const upload = await supabase.storage
        .from("listing-photos")
        .upload(path, file, { contentType: file.type });
      if (upload.error) throw new Error("L'envoi d'une photo a échoué");
      paths.push(path);
      const signed = await supabase.storage.from("listing-photos").createSignedUrl(path, TEN_YEARS);
      if (signed.error) throw new Error("L'envoi d'une photo a échoué");
      urls.push(signed.data.signedUrl);
    }
  } catch (error) {
    // A batch that fails partway leaves no file behind.
    if (paths.length > 0) await supabase.storage.from("listing-photos").remove(paths);
    throw error;
  }
  return urls;
}

const STORED_PHOTO = /\/object\/sign\/(listing-photos|new-car-photos)\/([^?#]+)/;

// Groups the photos this site stores by bucket; links to anything else (official or bundled images) are ignored.
export function storedPhotoPaths(urls: string[]): Record<string, string[]> {
  const byBucket: Record<string, string[]> = {};
  for (const url of urls) {
    const match = STORED_PHOTO.exec(url);
    const bucket = match?.[1];
    const path = match?.[2];
    if (!bucket || !path) continue;
    (byBucket[bucket] ??= []).push(decodeURIComponent(path));
  }
  return byBucket;
}

// Deleting the file is what withdraws a photo: its long-lived link stops working at once.
export async function removeStoredPhotos(urls: string[]) {
  for (const [bucket, paths] of Object.entries(storedPhotoPaths(urls))) {
    const { error } = await supabase.storage.from(bucket).remove(paths);
    if (error) throw new Error("Les photos n'ont pas pu être supprimées. Réessayez.");
  }
}
