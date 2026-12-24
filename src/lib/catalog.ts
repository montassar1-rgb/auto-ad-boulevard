import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { BRANDS, FUELS, GEARBOXES, parseListingSearch } from "@/lib/listings";
import { DEALERS } from "@/lib/dealers";

export type NewCar = Tables<"new_cars">;
export type BlogPost = Omit<Tables<"blog_posts">, "author_id">;
export type NewCarSummary = Pick<
  NewCar,
  "id" | "slug" | "brand" | "model" | "body_type" | "fuel" | "gearbox" | "price_from" | "image_url"
>;
export type BlogPostSummary = Pick<
  BlogPost,
  "id" | "slug" | "title" | "excerpt" | "category" | "cover_url" | "published_at"
>;
export type CarVersion = { name: string; price: number };
export type CarVersionRow = Tables<"new_car_versions">;

type Option = { value: string; label: string };

export const BODY_TYPES: Option[] = [
  { value: "citadine", label: "City car" },
  { value: "compact", label: "Compact" },
  { value: "berline", label: "Sedan" },
  { value: "suv", label: "SUV" },
  { value: "pickup", label: "Pick-up" },
  { value: "utilitaire", label: "Commercial vehicle" },
  { value: "monospace", label: "MPV" },
];

// Blog categories are managed by the administrator and stored in Lovable Cloud.
export type BlogCategory = Pick<
  Tables<"blog_categories">,
  "slug" | "name" | "description" | "meta_title" | "position"
>;

export function categoryName(categories: BlogCategory[], slug: string): string {
  const name = categories.find((c) => c.slug === slug)?.name ?? slug;
  // Translate standard category labels without renaming records or changing their URLs.
  const standardLabels: Record<string, string> = {
    "Actualités": "News", "Nouveautés": "New releases", Essais: "Reviews", Conseils: "Advice",
  };
  return standardLabels[name] ?? name;
}

type SpecField = { key: string; label: string; unit?: string; electricOnly?: boolean };

// The lines of a version's spec sheet, in display order. Values are stored without their unit.
export const SPEC_SECTIONS: { title: string; fields: SpecField[] }[] = [
  {
    title: "Specifications",
    fields: [
      { key: "disponibilite", label: "Availability" },
      { key: "carrosserie", label: "Body type" },
      { key: "places", label: "Seats" },
      { key: "portes", label: "Doors" },
      { key: "garantie", label: "Warranty" },
      { key: "garantie_batterie", label: "Battery warranty", electricOnly: true },
    ],
  },
  {
    title: "Powertrain",
    fields: [
      { key: "energie", label: "Energy" },
      { key: "moteurs_electriques", label: "Number of electric motors", electricOnly: true },
      { key: "batterie", label: "Battery", electricOnly: true },
      { key: "type_batterie", label: "Battery type", electricOnly: true },
      { key: "moteur", label: "Engine" },
      { key: "cylindree", label: "Engine capacity", unit: "cm³" },
      { key: "cylindres", label: "Number of cylinders" },
      { key: "puissance", label: "Power", unit: "ch" },
      { key: "puissance_fiscale", label: "Tax horsepower", unit: "CV" },
      { key: "couple", label: "Torque", unit: "Nm" },
    ],
  },
  {
    title: "Transmission",
    fields: [
      { key: "boite", label: "Transmission" },
      { key: "rapports", label: "Gears" },
      { key: "transmission", label: "Transmission" },
    ],
  },
  {
    title: "Dimensions",
    fields: [
      { key: "longueur", label: "Length", unit: "mm" },
      { key: "largeur", label: "Width", unit: "mm" },
      { key: "hauteur", label: "Height", unit: "mm" },
      { key: "empattement", label: "Wheelbase", unit: "mm" },
      { key: "coffre", label: "Boot capacity", unit: "l" },
      { key: "coffre_max", label: "Maximum boot capacity", unit: "l" },
      { key: "reservoir", label: "Fuel tank", unit: "l" },
      { key: "poids", label: "Kerb weight", unit: "kg" },
    ],
  },
  {
    title: "Performance",
    fields: [
      { key: "acceleration", label: "0 to 100 km/h", unit: "s" },
      { key: "vitesse_max", label: "Top speed", unit: "km/h" },
      {
        key: "autonomie_electrique",
        label: "Electric range (WLTP)",
        unit: "km",
        electricOnly: true,
      },
      {
        key: "autonomie_electrique_nedc",
        label: "Electric range (NEDC)",
        unit: "km",
        electricOnly: true,
      },
    ],
  },
  {
    title: "Consumption",
    fields: [
      { key: "conso_urbaine", label: "City", unit: "l/100 km" },
      { key: "conso_extra_urbaine", label: "Highway", unit: "l/100 km" },
      { key: "conso_mixte", label: "Combined", unit: "l/100 km" },
      { key: "co2", label: "CO₂ emissions", unit: "g/km" },
    ],
  },
];

export const EQUIPMENT_GROUPS: Option[] = [
  { value: "securite", label: "Safety equipment" },
  { value: "conduite", label: "Driving assistance" },
  { value: "exterieur", label: "Exterior equipment" },
  { value: "multimedia", label: "Audio and communication" },
  { value: "confort", label: "Interior equipment" },
  { value: "fonctionnels", label: "Convenience equipment" },
];

const CAR_COLUMNS = "id,slug,brand,model,body_type,fuel,gearbox,price_from,image_url";
const POST_COLUMNS = "id,slug,title,excerpt,category,cover_url,published_at";
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const OPTIONAL_SLUG = /^([a-z0-9]+(-[a-z0-9]+)*)?$/;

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

// One version per line, written "Nom de la version ; prix".
export function parseVersionLines(text: string): CarVersion[] {
  const versions: CarVersion[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const cut = line.lastIndexOf(";");
    const name = cut > 0 ? line.slice(0, cut).trim() : "";
    const price = cut > 0 ? Number(line.slice(cut + 1).replace(/\s/g, "")) : NaN;
    if (!name || !Number.isInteger(price) || price <= 0 || price > 99_999_999) {
      throw new Error(`Invalid trim: “ ${line} ”. Enter “Name ; price”.`);
    }
    versions.push({ name, price });
  }
  if (versions.length > 30) throw new Error("30 trims maximum.");
  return versions;
}

const specsSchema = z.record(z.string(), z.string());
const equipmentSchema = z.record(z.string(), z.array(z.string()));

export function readSpecs(value: unknown): Record<string, string> {
  const parsed = specsSchema.safeParse(value);
  return parsed.success ? parsed.data : {};
}

export function readEquipment(value: unknown): Record<string, string[]> {
  const parsed = equipmentSchema.safeParse(value);
  return parsed.success ? parsed.data : {};
}

// The filled-in lines of a spec sheet, with units; empty lines and empty sections are left out.
export function specSectionsForEnergy(energy: string | undefined, fuel?: string | null) {
  const normalized = (energy?.trim() || fuel || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return SPEC_SECTIONS.map((section) => ({
    ...section,
    fields:
      section.title === "Consumption" && ["electrique", "electric"].includes(normalized)
        ? [
            { key: "borne_recharge", label: "Charging station", electricOnly: true },
            {
              key: "conso_electrique",
              label: "Electric consumption (WLTP)",
              unit: "kWh/100 km",
              electricOnly: true,
            },
            {
              key: "recharge_max_ac",
              label: "Maximum charging power (AC)",
              unit: "kW",
              electricOnly: true,
            },
            { key: "recharge_ac", label: "Standard charging time (AC)", electricOnly: true },
            { key: "recharge_dc", label: "Fast charging time (DC)", electricOnly: true },
          ]
        : section.fields.filter((field) => !field.electricOnly || ["electrique", "electric"].includes(normalized)),
  }));
}

export function filledSpecSections(specsValue: unknown, fuel?: string | null) {
  const specs = readSpecs(specsValue);
  return specSectionsForEnergy(specs["energie"], fuel)
    .map((section) => ({
      title: section.title,
      rows: section.fields.flatMap((f) => {
        const value = specs[f.key];
        return value
          ? [{ key: f.key, label: f.label, value: f.unit ? `${value} ${f.unit}` : value }]
          : [];
      }),
    }))
    .filter((section) => section.rows.length > 0);
}

export function filledEquipmentGroups(equipmentValue: unknown) {
  const equipment = readEquipment(equipmentValue);
  return EQUIPMENT_GROUPS.map((g) => ({
    key: g.value,
    label: g.label,
    items: equipment[g.value] ?? [],
  })).filter((g) => g.items.length > 0);
}

// Reads the version form: "name", "price", one "spec_<key>" field per spec line and one
// "equip_<group>" text per equipment group, with one piece of equipment per line.
export function parseVersionForm(form: Record<string, unknown>, fuel?: string | null) {
  const text = (key: string) => {
    const value = form[key];
    return typeof value === "string" ? value.trim() : "";
  };
  const name = text("name");
  if (!name) throw new Error("Enter the trim name.");
  const slug = slugify(name);
  if (!slug) throw new Error("The name must contain letters or numbers.");
  const price = Number(text("price").replace(/\s/g, ""));
  if (!Number.isInteger(price) || price <= 0 || price > 99_999_999)
    throw new Error("Enter a valid price as a whole number.");

  const specs: Record<string, string> = {};
  for (const section of specSectionsForEnergy(text("spec_energie"), fuel)) {
    for (const field of section.fields) {
      const value = text(`spec_${field.key}`);
      if (!value) continue;
      specs[field.key] = value;
    }
  }

  const equipment: Record<string, string[]> = {};
  for (const group of EQUIPMENT_GROUPS) {
    const items = text(`equip_${group.value}`)
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    if (items.length === 0) continue;
    if (items.length > 40) throw new Error(`« ${group.label} ”: 40 equipment items maximum.`);
    equipment[group.value] = items;
  }
  return { name, slug, price, specs, equipment };
}

export type NewCarSearch = {
  concessionnaire?: string;
  marque?: string;
  page?: number;
  carburant?: string;
  boite?: string;
  categorie?: string;
  prixMin?: number;
  prixMax?: number;
  tri?: string;
};
export type BlogSearch = { rubrique?: string; page?: number };

function readPage(value: unknown): number | undefined {
  const page = Number(value);
  return Number.isInteger(page) && page > 1 ? page : undefined;
}

export function parseNewCarSearch(s: Record<string, unknown>): NewCarSearch {
  const parsed = parseListingSearch(s);
  const out: NewCarSearch = {};
  const dealer = s["concessionnaire"];
  if (typeof dealer === "string" && DEALERS.some((d) => d.name === dealer))
    out.concessionnaire = dealer;
  for (const key of ["marque", "carburant", "boite", "tri"] as const) {
    const value = parsed[key];
    if (value) out[key] = value;
  }
  for (const key of ["prixMin", "prixMax", "page"] as const) {
    const value = parsed[key];
    if (value) out[key] = value;
  }
  const categorie = s["categorie"];
  if (typeof categorie === "string" && BODY_TYPES.some((o) => o.value === categorie))
    out.categorie = categorie;
  return out;
}

export function parseBlogSearch(s: Record<string, unknown>): BlogSearch {
  const out: BlogSearch = {};
  const rubrique = s["rubrique"];
  if (typeof rubrique === "string" && rubrique.length <= 60 && SLUG.test(rubrique))
    out.rubrique = rubrique;
  const page = readPage(s["page"]);
  if (page) out.page = page;
  return out;
}

export function newCarBrandChoices(
  allBrands: string[],
  electricBrands: string[],
  electricOnly: boolean,
): string[] {
  return [...new Set(electricOnly ? electricBrands : allBrands)].filter(
    (brand) => brand !== "Other",
  );
}

export function newCarsQueryOptions(search: NewCarSearch) {
  return queryOptions({
    queryKey: ["new-cars", "list", search],
    queryFn: async (): Promise<{ items: NewCarSummary[]; count: number }> => {
      const page = search.page ?? 1;
      let query = supabase.from("new_cars").select(CAR_COLUMNS, { count: "exact" });
      if (search.concessionnaire) query = query.eq("dealer_name", search.concessionnaire);
      if (search.marque) query = query.eq("brand", search.marque);
      if (search.carburant) query = query.eq("fuel", search.carburant);
      if (search.boite) query = query.eq("gearbox", search.boite);
      if (search.categorie) query = query.eq("body_type", search.categorie);
      if (search.prixMin) query = query.gte("price_from", search.prixMin);
      if (search.prixMax) query = query.lte("price_from", search.prixMax);
      const { data, error, count } = await query
        .order("price_from", { ascending: search.tri !== "prix-decroissant" })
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

export const electricNewCarBrandsQueryOptions = queryOptions({
  queryKey: ["new-cars", "brands", "electrique"],
  queryFn: async (): Promise<string[]> => {
    const { data, error } = await supabase
      .from("new_cars")
      .select("brand")
      .eq("fuel", "electrique")
      .order("brand")
      .order("id")
      .limit(1000);
    if (error) throw new Error(error.message);
    return data.map((car) => car.brand);
  },
});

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

export function carVersionsQueryOptions(carId: string) {
  return queryOptions({
    queryKey: ["new-cars", "versions", carId],
    queryFn: async (): Promise<CarVersionRow[]> => {
      const { data, error } = await supabase
        .from("new_car_versions")
        .select("*")
        .eq("car_id", carId)
        .order("price")
        .order("id")
        .limit(50);
      if (error) throw new Error(error.message);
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

export const blogCategoriesQueryOptions = queryOptions({
  queryKey: ["blog", "categories"],
  queryFn: async (): Promise<BlogCategory[]> => {
    const { data, error } = await supabase
      .from("blog_categories")
      .select("slug,name,description,meta_title,position")
      .order("position")
      .order("name")
      .limit(100);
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
        .select(
          "id,slug,title,excerpt,content,category,cover_url,published_at,meta_title,meta_description,cover_alt,updated_at",
        )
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
  dealer_name: z
    .string("Choose a dealership")
    .refine((name) => DEALERS.some((d) => d.name === name), "Choose a dealership"),
  brand: z.string().refine((b) => BRANDS.includes(b), "Choose a brand"),
  model: z.string().trim().min(1, "Enter a model").max(60, "Model name is too long"),
  body_type: z
    .string()
    .refine((b) => BODY_TYPES.some((o) => o.value === b), "Choose a category"),
  fuel: z.string().refine((f) => FUELS.some((o) => o.value === f), "Choose a fuel type"),
  gearbox: z
    .string()
    .refine((g) => GEARBOXES.some((o) => o.value === g), "Choose a transmission"),
  price_from: z.coerce
    .number("Invalid price")
    .int("The price must be a whole number")
    .positive("The price must be greater than 0")
    .max(99_999_999, "Price is too high"),
  engine: z.string().trim().max(80, "Powertrain description is too long"),
  power_hp: z
    .string()
    .trim()
    .regex(/^([1-9]\d{0,2}|1\d{3}|2000)?$/, "Invalid power"),
  description: z.string().trim().max(3000, "Description is too long (3,000 characters max)"),
  versions: z.string().max(4000, "Trim list is too long"),
});

export const blogFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "The title must contain at least 5 characters")
    .max(140, "The title is too long"),
  // The database checks that the category exists; the form only checks its shape.
  category: z.string().max(60, "Choose a category").regex(SLUG, "Choose a category"),
  excerpt: z
    .string()
    .trim()
    .min(10, "The excerpt must contain at least 10 characters")
    .max(300, "Excerpt is too long (300 characters max)"),
  content: z
    .string()
    .trim()
    .min(20, "The article text is too short")
    .max(20000, "Article is too long (20,000 characters max)"),
  slug: z
    .string()
    .trim()
    .max(120, "Address is too long (120 characters max)")
    .regex(OPTIONAL_SLUG, "The URL slug may only contain lowercase letters, numbers and hyphens")
    .default(""),
  meta_title: z
    .string()
    .trim()
    .max(70, "Google title is too long (70 characters max)")
    .default(""),
  meta_description: z
    .string()
    .trim()
    .max(160, "Google description is too long (160 characters max)")
    .default(""),
  cover_alt: z
    .string()
    .trim()
    .max(160, "Image description is too long (160 characters max)")
    .default(""),
});

export const blogCategoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "The name must contain at least 2 characters")
    .max(60, "Name is too long (60 characters max)"),
  slug: z
    .string()
    .trim()
    .max(60, "Address is too long (60 characters max)")
    .regex(OPTIONAL_SLUG, "The URL slug may only contain lowercase letters, numbers and hyphens")
    .default(""),
  description: z
    .string()
    .trim()
    .max(300, "Description is too long (300 characters max)")
    .default(""),
  meta_title: z
    .string()
    .trim()
    .max(70, "Google title is too long (70 characters max)")
    .default(""),
  position: z.coerce
    .number("Invalid order")
    .int("Invalid order")
    .min(0, "Invalid order")
    .max(999, "Invalid order")
    .default(0),
});
