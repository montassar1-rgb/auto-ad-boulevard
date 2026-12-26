import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { LISTING_CARD_COLUMNS } from "@/lib/listings";
import { compressPhoto } from "@/lib/photos";

export type Professional =
  Database["public"]["Functions"]["public_professionals"]["Returns"][number] & { logo_url: string };
export type ProfessionalSearch = { q?: string; ville?: string; page?: number };
export function parseProfessionalSearch(raw: Record<string, unknown>): ProfessionalSearch {
  const out: ProfessionalSearch = {};
  for (const key of ["q", "ville"] as const) {
    const value = raw[key];
    if (typeof value === "string" && value.trim())
      out[key] = value.trim().slice(0, key === "q" ? 80 : 60);
  }
  const page = Number(raw["page"]);
  if (Number.isInteger(page) && page > 1) out.page = Math.min(page, 8334);
  return out;
}
export const professionalDetailsSchema = z.object({
  full_address: z
    .string()
    .trim()
    .min(5, "Indiquez votre adresse complète.")
    .max(300, "Adresse trop longue"),
});
export function validateProfessionalLogo(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw new Error("Choisissez un logo JPG, PNG ou WebP.");
  if (file.size > 2 * 1024 * 1024) throw new Error("Le logo doit peser au maximum 2 Mo.");
}
/** Sends a logo into the member's own folder and returns its storage path. */
export async function uploadProfessionalLogo(userId: string, file: File): Promise<string> {
  validateProfessionalLogo(file);
  const logo = await compressPhoto(file, 512);
  const ext = logo.type === "image/png" ? "png" : logo.type === "image/webp" ? "webp" : "jpg";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("professional-logos")
    .upload(path, logo, { contentType: logo.type });
  if (error) throw new Error("Le logo n’a pas pu être envoyé. Réessayez.");
  return path;
}
export async function logoUrl(path: string): Promise<string> {
  if (!path) return "";
  const { data, error } = await supabase.storage
    .from("professional-logos")
    .createSignedUrl(path, 600);
  if (error) return "";
  return data.signedUrl;
}
async function fetchProfessionals(
  search: ProfessionalSearch,
  id?: string,
): Promise<{ items: Professional[]; count: number }> {
  const { data, error } = await supabase.rpc("public_professionals", {
    ...(id ? { _id: id } : {}),
    _search: search.q ?? "",
    _city: search.ville ?? "",
    _offset: ((search.page ?? 1) - 1) * 12,
  });
  if (error) throw new Error("Les professionnels n’ont pas pu être chargés.");
  let count = data[0]?.total_count ?? 0;
  if (!data.length && (search.page ?? 1) > 1) {
    const firstPage = await supabase.rpc("public_professionals", {
      ...(id ? { _id: id } : {}),
      _search: search.q ?? "",
      _city: search.ville ?? "",
      _offset: 0,
    });
    if (firstPage.error) throw new Error("Les professionnels n’ont pas pu être chargés.");
    count = firstPage.data[0]?.total_count ?? 0;
  }
  return {
    items: await Promise.all(
      data.map(async (p) => ({ ...p, logo_url: await logoUrl(p.logo_path) })),
    ),
    count,
  };
}
export function professionalsQueryOptions(search: ProfessionalSearch) {
  return queryOptions({
    queryKey: ["professionals", "list", search],
    queryFn: () => fetchProfessionals(search),
    staleTime: 60_000,
  });
}
export function professionalQueryOptions(id: string) {
  return queryOptions({
    queryKey: ["professionals", "detail", id],
    queryFn: async () => {
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))
        throw notFound();
      const { items } = await fetchProfessionals({}, id);
      const item = items[0];
      if (!item) throw notFound();
      return item;
    },
    staleTime: 60_000,
  });
}
export function professionalListingsQueryOptions(id: string, page: number) {
  return queryOptions({
    queryKey: ["listings", "professional", id, page],
    queryFn: async () => {
      const { data, error, count } = await supabase
        .from("listings")
        .select(LISTING_CARD_COLUMNS, { count: "exact" })
        .eq("user_id", id)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .order("id")
        .range((page - 1) * 12, page * 12 - 1);
      if (error && error.code !== "PGRST103")
        throw new Error("Les annonces n’ont pas pu être chargées.");
      return { items: data ?? [], count: count ?? 0 };
    },
  });
}
