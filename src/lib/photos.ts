import { supabase } from "@/integrations/supabase/client";

const TEN_YEARS = 60 * 60 * 24 * 365 * 10;
const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const ACCEPTED_PHOTO_TYPES = Object.keys(EXT);

// Photos live in a private bucket; each listing stores long-lived signed links so visitors can see them.
export async function uploadListingPhotos(userId: string, files: File[]): Promise<string[]> {
  const urls: string[] = [];
  const paths: string[] = [];
  try {
    for (const file of files) {
      const ext = EXT[file.type];
      if (!ext) throw new Error("Format de photo non accepté (JPG, PNG ou WebP)");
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
