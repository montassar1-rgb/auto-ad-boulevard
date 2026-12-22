import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { safeAdvertisingUrl, type AdPlacementId } from "@/lib/advertising";

export const AD_PREVIEW_PARAMETER = "apercu-publicite";
export const advertisementPreviewSchema = z.object({
  kind: z.literal("sayara-ad-preview"),
  placement: z.enum(["home", "used_list", "new_list", "export_list", "model", "version", "blog"]),
  provider: z.enum(["partner", "adsense"]),
  image_url: z.string().max(2000),
  alt_text: z.string().max(160),
});
export type AdvertisementPreviewDraft = z.infer<typeof advertisementPreviewSchema>;
export function sanitizeAdvertisementPreview(input: AdvertisementPreviewDraft): AdvertisementPreviewDraft {
  return { ...input, image_url: safeAdvertisingUrl(input.image_url) ? input.image_url : "" };
}
export function previewMessageMatches(data: unknown, placement: string | null) {
  const parsed = advertisementPreviewSchema.safeParse(data);
  return parsed.success && parsed.data.placement === placement ? sanitizeAdvertisementPreview(parsed.data) : null;
}

export async function advertisementPreviewPath(placement: AdPlacementId): Promise<string> {
  const fixed: Partial<Record<AdPlacementId, string>> = { home: "/", used_list: "/annonces", new_list: "/neuf", export_list: "/export" };
  const path = fixed[placement];
  if (path) return path;
  if (placement === "blog") {
    const { data, error } = await supabase.from("blog_posts").select("slug").lte("published_at", new Date().toISOString()).order("published_at", { ascending: false }).order("id").limit(1);
    if (error) throw new Error("L’article d’aperçu n’a pas pu être chargé.");
    if (!data[0]) throw new Error("Publiez un article pour voir cet emplacement sur une vraie page.");
    return `/blog/${encodeURIComponent(data[0].slug)}`;
  }
  if (placement === "version") {
    const { data, error } = await supabase.from("new_car_versions").select("slug,new_cars!inner(slug)").order("id").limit(1);
    if (error) throw new Error("La fiche d’aperçu n’a pas pu être chargée.");
    const version = data[0];
    if (!version) throw new Error("Ajoutez une version pour voir cet emplacement sur une vraie fiche.");
    return `/neuf/${encodeURIComponent(version.new_cars.slug)}/${encodeURIComponent(version.slug)}`;
  }
  const { data, error } = await supabase.from("new_cars").select("slug").order("brand").order("id").limit(1);
  if (error) throw new Error("Le modèle d’aperçu n’a pas pu être chargé.");
  if (!data[0]) throw new Error("Ajoutez un modèle pour voir cet emplacement sur une vraie page.");
  return `/neuf/${encodeURIComponent(data[0].slug)}`;
}
