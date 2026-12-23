import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { AD_PLACEMENTS, blogAdvertisementPosition, safeAdvertisingUrl, type AdPlacementId } from "@/lib/advertising";

export const AD_PREVIEW_PARAMETER = "apercu-publicite";
export const advertisementPreviewSchema = z.object({
  kind: z.literal("sayara-ad-preview"),
  placement: z.enum(AD_PLACEMENTS.map((item) => item.id)),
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
  placement = baseAdvertisementPlacement(placement);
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

export const PREVIEW_PAGE_SIZE = 12;
export type AdvertisementPreviewPage = { path: string; label: string };
export function advertisementPreviewUrl(path: string, placement: AdPlacementId) {
  const url = new URL(path, "https://preview.invalid");
  url.searchParams.set(AD_PREVIEW_PARAMETER, placement);
  return `${url.pathname}${url.search}`;
}
export async function advertisementPreviewPages(placement: AdPlacementId, page = 0): Promise<AdvertisementPreviewPage[]> {
  const longArticle = placement === "blog_middle";
  placement = baseAdvertisementPlacement(placement);
  const start = page * PREVIEW_PAGE_SIZE;
  if (placement === "blog") {
    const { data, error } = await supabase.from("blog_posts").select("slug,title,content").lte("published_at", new Date().toISOString()).order("published_at", { ascending: false }).order("id").range(start, start + PREVIEW_PAGE_SIZE - 1);
    if (error) throw new Error("Les articles d’aperçu n’ont pas pu être chargés.");
    return data.filter((item) => !longArticle || blogAdvertisementPosition(item.content) !== null).map((item) => ({ path: `/blog/${encodeURIComponent(item.slug)}`, label: item.title }));
  }
  if (placement === "version") {
    const { data, error } = await supabase.from("new_car_versions").select("slug,name,new_cars!inner(slug,brand,model)").order("id").range(start, start + PREVIEW_PAGE_SIZE - 1);
    if (error) throw new Error("Les fiches d’aperçu n’ont pas pu être chargées.");
    return data.map((item) => ({ path: `/neuf/${encodeURIComponent(item.new_cars.slug)}/${encodeURIComponent(item.slug)}`, label: `${item.new_cars.brand} ${item.new_cars.model} — ${item.name}` }));
  }
  if (placement === "model") {
    const { data, error } = await supabase.from("new_cars").select("slug,brand,model").order("brand").order("id").range(start, start + PREVIEW_PAGE_SIZE - 1);
    if (error) throw new Error("Les modèles d’aperçu n’ont pas pu être chargés.");
    return data.map((item) => ({ path: `/neuf/${encodeURIComponent(item.slug)}`, label: `${item.brand} ${item.model}` }));
  }
  const path = await advertisementPreviewPath(placement);
  return placement === "new_list" ? [{ path, label: "Toutes les voitures neuves" }, { path: "/neuf?carburant=electrique", label: "Voitures neuves électriques" }] : [{ path, label: "Page réelle de cet emplacement" }];
}

export function baseAdvertisementPlacement(placement: AdPlacementId): AdPlacementId {
  const aliases: Partial<Record<AdPlacementId, AdPlacementId>> = {
    home_bottom: "home", used_list_bottom: "used_list", new_list_bottom: "new_list", export_list_bottom: "export_list",
    model_middle: "model", version_middle: "version", blog_middle: "blog",
  };
  return aliases[placement] ?? placement;
}

export async function hasMoreBlogPreviewPages(page: number): Promise<boolean> {
  const { count, error } = await supabase.from("blog_posts").select("id", { count: "exact", head: true }).lte("published_at", new Date().toISOString());
  if (error) throw new Error("Le nombre d’articles n’a pas pu être chargé.");
  return (count ?? 0) > (page + 1) * PREVIEW_PAGE_SIZE;
}
