import { supabase } from "@/integrations/supabase/client";
import { MAX_PHOTO_BYTES } from "@/lib/listings";
import { ACCEPTED_PHOTO_TYPES } from "@/lib/photos";

export const MAX_GALLERY_PHOTOS = 12;

export function validateGalleryFiles(files: { type: string; size: number }[], existing = 0) {
  if (files.length + existing > MAX_GALLERY_PHOTOS)
    throw new Error("12 photos maximum par voiture.");
  for (const file of files) {
    if (!ACCEPTED_PHOTO_TYPES.includes(file.type))
      throw new Error("Format de photo non accepté (JPG, PNG ou WebP).");
    if (file.size > MAX_PHOTO_BYTES) throw new Error("Chaque photo doit faire 5 Mo maximum.");
  }
}

export function carGalleryImages(cover: string, photos: string[]): string[] {
  return [...new Set([cover, ...photos].filter(Boolean))];
}

export async function discardUploadedCarPhotos(urls: string[]) {
  const paths = urls.flatMap((url) => {
    const path = new URL(url).pathname.split("/object/sign/new-car-photos/")[1];
    return path ? [decodeURIComponent(path)] : [];
  });
  if (paths.length) await supabase.storage.from("new-car-photos").remove(paths);
}

export async function uploadCarGalleryPhotos(files: File[]): Promise<string[]> {
  validateGalleryFiles(files);
  const urls: string[] = [];
  const paths: string[] = [];
  try {
    for (const file of files) {
      const ext = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
      const path = `${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("new-car-photos").upload(path, file);
      if (error) throw new Error("L’envoi des photos a échoué. Réessayez.");
      paths.push(path);
      const signed = await supabase.storage.from("new-car-photos").createSignedUrl(path, 315360000);
      if (signed.error) throw new Error("Les photos n’ont pas pu être publiées.");
      urls.push(signed.data.signedUrl);
    }
    return urls;
  } catch (error) {
    if (paths.length) await supabase.storage.from("new-car-photos").remove(paths);
    throw error;
  }
}
