import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { BRANDS, FUELS, GEARBOXES } from "@/lib/listings";

export type NewCar = Tables<"new_cars">;
export type BlogPost = Tables<"blog_posts">;
export type NewCarSummary = Pick<
  NewCar,
  "id" | "slug" | "brand" | "model" | "body_type" | "fuel" | "gearbox" | "price_from" | "image_url"
>;
export type BlogPostSummary = Pick<
  BlogPost,
  "id" | "slug" | "title" | "excerpt" | "category" | "cover_url" | "published_at"
>;
export type CarVersion = { name: string; price: number };

type Option = { value: string; label: string };

export const BODY_TYPES: Option[] = [
  { value: "citadine", label: "Citadine" },
  { value: "berline", label: "Berline" },
  { value: "suv", label: "SUV" },
  { value: "pickup", label: "Pick-up" },
  { value: "utilitaire", label: "Utilitaire" },
  { value: "monospace", label: "Monospace" },
];

export const BLOG_CATEGORIES: Option[] = [
  { value: "actualites", label: "Actualités" },
  { value: "nouveautes", label: "Nouveautés" },
  { value: "essais", label: "Essais" },
  { value: "conseils", label: "Conseils" },
];

const CAR_COLUMNS = "id,slug,brand,model,body_type,fuel,gearbox,price_from,image_url";
const POST_COLUMNS = "id,slug,title,excerpt,category,cover_url,published_at";
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const NEW_CARS_PAGE_SIZE = 24;
export const BLOG_PAGE_SIZE = 9;

// Turns a title into the last part of a page address: "Citroën C3" becomes "citroen-c3".
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

const versionsSchema = z.array(z.object({ name: z.string(), price: z.number() }));

export function readVersions(value: unknown): CarVersion[] {
  const parsed = versionsSchema.safeParse(value);
  return parsed.success ? parsed.data : [];
}

// One version per line, written "Nom de la version ; prix".
export function parseVersionLines(text: string): CarVersion[] {
  const versions: CarVersion[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const cut = line.lastIndexOf(";");
    const name = cut > 0 ? line.slice(0, cut).trim() : "";
    const price = cut > 0 ? Number(line.slice(cut + 1).replace(/\s/g, "")) : NaN;
    if (!name || name.length > 80 || !Number.isInteger(price) || price <= 0 || price > 99_999_999) {
      throw new Error(`Version illisible : « ${line} ». Écrivez « Nom ; prix ».`);
    }
    versions.push({ name, price });
  }
  if (versions.length > 30) throw new Error("30 versions maximum.");
  return versions;
}

export type NewCarSearch = { marque?: string; page?: number };
export type BlogSearch = { rubrique?: string; page?: number };

function readPage(value: unknown): number | undefined {
  const page = Number(value);
  return Number.isInteger(page) && page > 1 ? page : undefined;
}

export function parseNewCarSearch(s: Record<string, unknown>): NewCarSearch {
  const out: NewCarSearch = {};
  const marque = s["marque"];
  if (typeof marque === "string" && BRANDS.includes(marque)) out.marque = marque;
  const page = readPage(s["page"]);
  if (page) out.page = page;
  return out;
}

export function parseBlogSearch(s: Record<string, unknown>): BlogSearch {
  const out: BlogSearch = {};
  const rubrique = s["rubrique"];
  if (typeof rubrique === "string" && BLOG_CATEGORIES.some((o) => o.value === rubrique))
    out.rubrique = rubrique;
  const page = readPage(s["page"]);
  if (page) out.page = page;
  return out;
}

export function newCarsQueryOptions(search: NewCarSearch) {
  return queryOptions({
    queryKey: ["new-cars", "list", search],
    queryFn: async (): Promise<{ items: NewCarSummary[]; count: number }> => {
      const page = search.page ?? 1;
      let query = supabase.from("new_cars").select(CAR_COLUMNS, { count: "exact" });
      if (search.marque) query = query.eq("brand", search.marque);
      const { data, error, count } = await query
        .order("price_from")
        .order("id")
        .range((page - 1) * NEW_CARS_PAGE_SIZE, page * NEW_CARS_PAGE_SIZE - 1);
      if (error) {
        if (error.code === "PGRST103") return { items: [], count: 0 };
        throw new Error(error.message);
      }
      return { items: data, count: count ?? data.length };
    },
  });
}

export const featuredNewCarsQueryOptions = queryOptions({
  queryKey: ["new-cars", "featured"],
  queryFn: async (): Promise<NewCarSummary[]> => {
    const { data, error } = await supabase
      .from("new_cars")
      .select(CAR_COLUMNS)
      .order("created_at", { ascending: false })
      .order("id")
      .limit(4);
    if (error) throw new Error(error.message);
    return data;
  },
});

export function newCarQueryOptions(slug: string) {
  return queryOptions({
    queryKey: ["new-cars", "detail", slug],
    queryFn: async (): Promise<NewCar> => {
      if (!SLUG.test(slug)) throw notFound();
      const { data, error } = await supabase
        .from("new_cars")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) throw notFound();
      return data;
    },
  });
}

export function blogPostsQueryOptions(search: BlogSearch) {
  return queryOptions({
    queryKey: ["blog", "list", search],
    queryFn: async (): Promise<{ items: BlogPostSummary[]; count: number }> => {
      const page = search.page ?? 1;
      let query = supabase.from("blog_posts").select(POST_COLUMNS, { count: "exact" });
      if (search.rubrique) query = query.eq("category", search.rubrique);
      const { data, error, count } = await query
        .order("published_at", { ascending: false })
        .order("id")
        .range((page - 1) * BLOG_PAGE_SIZE, page * BLOG_PAGE_SIZE - 1);
      if (error) {
        if (error.code === "PGRST103") return { items: [], count: 0 };
        throw new Error(error.message);
      }
      return { items: data, count: count ?? data.length };
    },
  });
}

export const latestPostsQueryOptions = queryOptions({
  queryKey: ["blog", "latest"],
  queryFn: async (): Promise<BlogPostSummary[]> => {
    const { data, error } = await supabase
      .from("blog_posts")
      .select(POST_COLUMNS)
      .order("published_at", { ascending: false })
      .order("id")
      .limit(3);
    if (error) throw new Error(error.message);
    return data;
  },
});

export function blogPostQueryOptions(slug: string) {
  return queryOptions({
    queryKey: ["blog", "detail", slug],
    queryFn: async (): Promise<BlogPost> => {
      if (!SLUG.test(slug)) throw notFound();
      const { data, error } = await supabase
        .from("blog_posts")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) throw notFound();
      return data;
    },
  });
}

// Shows or hides the management screens; the database decides who may actually publish.
export function isAdminQueryOptions(userId: string) {
  return queryOptions({
    queryKey: ["is-admin", userId],
    queryFn: async (): Promise<boolean> => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .eq("role", "admin")
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data !== null;
    },
  });
}

export const newCarFormSchema = z.object({
  brand: z.string().refine((b) => BRANDS.includes(b), "Choisissez une marque"),
  model: z.string().trim().min(1, "Indiquez le modèle").max(60, "Modèle trop long"),
  body_type: z
    .string()
    .refine((b) => BODY_TYPES.some((o) => o.value === b), "Choisissez la catégorie"),
  fuel: z.string().refine((f) => FUELS.some((o) => o.value === f), "Choisissez le carburant"),
  gearbox: z
    .string()
    .refine((g) => GEARBOXES.some((o) => o.value === g), "Choisissez la boîte de vitesses"),
  price_from: z.coerce
    .number("Prix invalide")
    .int("Le prix doit être un nombre entier")
    .positive("Le prix doit être supérieur à 0")
    .max(99_999_999, "Prix trop élevé"),
  engine: z.string().trim().max(80, "Motorisation trop longue"),
  power_hp: z
    .string()
    .trim()
    .regex(/^([1-9]\d{0,2}|1\d{3}|2000)?$/, "Puissance invalide"),
  description: z.string().trim().max(3000, "Description trop longue (3000 caractères max)"),
  versions: z.string().max(4000, "Liste de versions trop longue"),
});

export const blogFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Le titre doit faire au moins 5 caractères")
    .max(140, "Le titre est trop long"),
  category: z
    .string()
    .refine((c) => BLOG_CATEGORIES.some((o) => o.value === c), "Choisissez une rubrique"),
  excerpt: z
    .string()
    .trim()
    .min(10, "Le résumé doit faire au moins 10 caractères")
    .max(300, "Résumé trop long (300 caractères max)"),
  content: z
    .string()
    .trim()
    .min(20, "Le texte de l'article est trop court")
    .max(20000, "Article trop long (20 000 caractères max)"),
});
