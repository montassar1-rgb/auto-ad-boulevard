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

export const WLTP_MINIMUMS = [70, 150, 250, 300, 400, 500, 600, 700];
export const BATTERY_CAPACITIES: Option[] = [
  { value: "jusqua-40", label: "jusqu'à 40 kWh" },
  { value: "40-60", label: "40 - 60 kWh" },
  { value: "60-80", label: "60 - 80 kWh" },
  { value: "80-100", label: "80 - 100 kWh" },
  { value: "plus-100", label: "plus de 100 kWh" },
];
export const CHARGING_TYPES: Option[] = [
  { value: "ac", label: "AC" },
  { value: "dc", label: "DC" },
  { value: "ac-dc", label: "AC+DC" },
  { value: "rapide", label: "Recharge rapide" },
];

export const BODY_TYPES: Option[] = [
  { value: "citadine", label: "Citadine" },
  { value: "compact", label: "Compact" },
  { value: "berline", label: "Berline" },
  { value: "suv", label: "SUV" },
  { value: "pickup", label: "Pick-up" },
  { value: "utilitaire", label: "Utilitaire" },
  { value: "monospace", label: "Monospace" },
  { value: "cabriolet", label: "Cabriolet" },
  { value: "coupe", label: "Coupé" },
];

// Blog categories are managed by the administrator and stored in Lovable Cloud.
export type BlogCategory = Pick<
  Tables<"blog_categories">,
  "slug" | "name" | "description" | "meta_title" | "position"
>;

export function categoryName(categories: BlogCategory[], slug: string): string {
  return categories.find((c) => c.slug === slug)?.name ?? slug;
}

type SpecField = {
  key: string;
  label: string;
  unit?: string;
  // Shown for electric cars, and for hybrids since they also carry a battery.
  electricOnly?: boolean;
  hybridOnly?: boolean;
};

// The lines of a version's spec sheet, in display order. Values are stored without their unit.
export const SPEC_SECTIONS: { title: string; fields: SpecField[] }[] = [
  {
    title: "Caractéristiques",
    fields: [
      { key: "disponibilite", label: "Disponibilité" },
      { key: "carrosserie", label: "Carrosserie" },
      { key: "places", label: "Nombre de places" },
      { key: "portes", label: "Nombre de portes" },
      { key: "garantie", label: "Garantie" },
      { key: "garantie_batterie", label: "Garantie batterie", electricOnly: true },
    ],
  },
  {
    title: "Motorisation",
    fields: [
      { key: "energie", label: "Énergie" },
      { key: "moteurs_electriques", label: "Nombre de moteurs électriques", electricOnly: true },
      { key: "batterie", label: "Batterie", electricOnly: true },
      { key: "type_batterie", label: "Type de batterie", electricOnly: true },
      { key: "moteur", label: "Moteur" },
      { key: "cylindree", label: "Cylindrée", unit: "cm³" },
      { key: "cylindres", label: "Nombre de cylindres" },
      { key: "puissance", label: "Puissance", unit: "ch" },
      { key: "puissance_thermique", label: "Puissance thermique", unit: "ch", hybridOnly: true },
      { key: "puissance_electrique", label: "Puissance électrique", unit: "ch", hybridOnly: true },
      { key: "puissance_fiscale", label: "Puissance fiscale", unit: "CV" },
      { key: "couple", label: "Couple", unit: "Nm" },
      { key: "couple_electrique", label: "Couple électrique", unit: "Nm", hybridOnly: true },
    ],
  },
  {
    title: "Transmission",
    fields: [
      { key: "boite", label: "Boîte de vitesses" },
      { key: "rapports", label: "Rapports" },
      { key: "transmission", label: "Transmission" },
    ],
  },
  {
    title: "Dimensions",
    fields: [
      { key: "longueur", label: "Longueur", unit: "mm" },
      { key: "largeur", label: "Largeur", unit: "mm" },
      { key: "hauteur", label: "Hauteur", unit: "mm" },
      { key: "empattement", label: "Empattement", unit: "mm" },
      { key: "coffre", label: "Volume du coffre", unit: "l" },
      { key: "coffre_max", label: "Volume du coffre maximal", unit: "l" },
      { key: "reservoir", label: "Réservoir", unit: "l" },
      { key: "poids", label: "Poids à vide", unit: "kg" },
    ],
  },
  {
    title: "Performances",
    fields: [
      { key: "acceleration", label: "0 à 100 km/h", unit: "s" },
      { key: "vitesse_max", label: "Vitesse maximale", unit: "km/h" },
      {
        key: "autonomie_electrique",
        label: "Autonomie électrique (WLTP)",
        unit: "km",
        electricOnly: true,
      },
      {
        key: "autonomie_electrique_nedc",
        label: "Autonomie électrique (NEDC)",
        unit: "km",
        electricOnly: true,
      },
    ],
  },
  {
    title: "Consommation",
    fields: [
      { key: "conso_urbaine", label: "En ville", unit: "l/100 km" },
      { key: "conso_extra_urbaine", label: "Sur route", unit: "l/100 km" },
      { key: "conso_mixte", label: "Mixte", unit: "l/100 km" },
      { key: "co2", label: "Émissions de CO₂", unit: "g/km" },
    ],
  },
];

export const EQUIPMENT_GROUPS: Option[] = [
  { value: "securite", label: "Équipements de sécurité" },
  { value: "conduite", label: "Aides à la conduite" },
  { value: "exterieur", label: "Équipements extérieurs" },
  { value: "multimedia", label: "Audio et communication" },
  { value: "confort", label: "Équipements intérieurs" },
  { value: "fonctionnels", label: "Équipements fonctionnels" },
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
      throw new Error(`Version illisible : « ${line} ». Écrivez « Nom ; prix ».`);
    }
    versions.push({ name, price });
  }
  if (versions.length > 30) throw new Error("30 versions maximum.");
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

const CHARGING_FIELDS: SpecField[] = [
  { key: "borne_recharge", label: "Borne de recharge", electricOnly: true },
  {
    key: "conso_electrique",
    label: "Consommation électrique (WLTP)",
    unit: "kWh/100 km",
    electricOnly: true,
  },
  {
    key: "recharge_max_ac",
    label: "Capacité de recharge maximale (AC)",
    unit: "kW",
    electricOnly: true,
  },
  { key: "recharge_ac", label: "Temps de recharge normale (AC)", electricOnly: true },
  { key: "recharge_dc", label: "Temps de recharge rapide (DC)", electricOnly: true },
];

// The lines offered for a version's energy: battery and charging lines for electric cars and
// hybrids, fuel consumption for everything but fully electric cars.
export function specSectionsForEnergy(energy: string | undefined, fuel?: string | null) {
  const normalized = (energy?.trim() || fuel || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  const electric = ["electrique", "electric"].includes(normalized);
  const hybrid = normalized.includes("hybrid");
  return SPEC_SECTIONS.map((section) => {
    const fields = section.fields.filter(
      (field) => (!field.electricOnly || electric || hybrid) && (!field.hybridOnly || hybrid),
    );
    if (section.title !== "Consommation" || (!electric && !hybrid)) return { ...section, fields };
    return { ...section, fields: electric ? CHARGING_FIELDS : [...fields, ...CHARGING_FIELDS] };
  });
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
  if (!name) throw new Error("Indiquez le nom de la version.");
  const slug = slugify(name);
  if (!slug) throw new Error("Le nom doit contenir des lettres ou des chiffres.");
  const price = Number(text("price").replace(/\s/g, ""));
  if (!Number.isInteger(price) || price <= 0 || price > 99_999_999)
    throw new Error("Indiquez un prix valide, en nombre entier.");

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
    if (items.length > 40) throw new Error(`« ${group.label} » : 40 équipements maximum.`);
    equipment[group.value] = items;
  }
  return { name, slug, price, specs, equipment };
}

export type NewCarSearch = {
  concessionnaire?: string;
  marque?: string;
  modele?: string;
  page?: number;
  carburant?: string;
  boite?: string;
  categorie?: string;
  prixMin?: number;
  prixMax?: number;
  autonomieMin?: number;
  typeRecharge?: string;
  capaciteBatterie?: string;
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
  for (const key of ["marque", "modele", "carburant", "boite", "tri"] as const) {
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
  const autonomieMin = Number(s["autonomieMin"]);
  if (out.carburant === "electrique" && Number.isFinite(autonomieMin) && autonomieMin > 0)
    out.autonomieMin = autonomieMin;
  const typeRecharge = s["typeRecharge"];
  if (out.carburant === "electrique" && typeof typeRecharge === "string" &&
    CHARGING_TYPES.some((type) => type.value === typeRecharge))
    out.typeRecharge = typeRecharge;
  const capaciteBatterie = s["capaciteBatterie"];
  if (out.carburant === "electrique" && typeof capaciteBatterie === "string" &&
    BATTERY_CAPACITIES.some((capacity) => capacity.value === capaciteBatterie))
    out.capaciteBatterie = capaciteBatterie;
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
  catalogBrands: string[],
): string[] {
  return [...new Set(catalogBrands)].filter(
    (brand) => brand !== "Autre",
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
      if (search.modele) query = query.eq("model", search.modele);
      if (search.carburant) query = query.eq("fuel", search.carburant);
      if (search.boite) query = query.eq("gearbox", search.boite);
      if (search.categorie) query = query.eq("body_type", search.categorie);
      if (search.prixMin) query = query.gte("price_from", search.prixMin);
      if (search.prixMax) query = query.lte("price_from", search.prixMax);
      if (search.carburant === "electrique" && (search.autonomieMin || search.typeRecharge || search.capaciteBatterie)) {
        // WLTP, charging and battery belong to versions. Read all ranges, then paginate matching models,
        // never filter just the current model page or compare JSON strings lexically.
        const matchingIds = new Set<string>();
        let offset = 0;
        while (true) {
          let versionsQuery = supabase
            .from("new_car_versions")
            .select("car_id,specs,new_cars!inner(id,fuel,brand,dealer_name,body_type)")
            .eq("new_cars.fuel", "electrique");
          if (search.marque) versionsQuery = versionsQuery.eq("new_cars.brand", search.marque);
          if (search.concessionnaire)
            versionsQuery = versionsQuery.eq("new_cars.dealer_name", search.concessionnaire);
          if (search.categorie)
            versionsQuery = versionsQuery.eq("new_cars.body_type", search.categorie);
          const { data: versions, error: versionsError } = await versionsQuery
            .order("id")
            .range(offset, offset + 499);
          if (versionsError) throw new Error(versionsError.message);
          if (versions.length === 0) break;
          for (const version of versions) {
            if ((!search.autonomieMin || meetsMinimumWltp(version.specs, search.autonomieMin)) &&
              (!search.typeRecharge || meetsChargingType(version.specs, search.typeRecharge)) &&
              (!search.capaciteBatterie || meetsBatteryCapacity(version.specs, search.capaciteBatterie)))
              matchingIds.add(version.car_id);
          }
          offset += versions.length;
        }
        if (matchingIds.size === 0) return { items: [], count: 0 };
        query = query.in("id", [...matchingIds]);
      }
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

export function meetsMinimumWltp(specsValue: unknown, minimum: number): boolean {
  const value = readSpecs(specsValue)["autonomie_electrique"]?.trim().replace(",", ".");
  if (!value || !/^\d+(?:\.\d+)?$/.test(value)) return false;
  return Number(value) >= minimum;
}

export function meetsBatteryCapacity(specsValue: unknown, range: string): boolean {
  const raw = readSpecs(specsValue)["batterie"]?.trim().replace(",", ".");
  if (!raw || !/^\d+(?:\.\d+)?(?:\s*kWh)?$/i.test(raw)) return false;
  const capacity = Number.parseFloat(raw);
  if (capacity <= 0) return false;
  // Each boundary belongs to the lower range, with no gaps or double counting.
  if (range === "jusqua-40") return capacity <= 40;
  if (range === "40-60") return capacity > 40 && capacity <= 60;
  if (range === "60-80") return capacity > 60 && capacity <= 80;
  if (range === "80-100") return capacity > 80 && capacity <= 100;
  if (range === "plus-100") return capacity > 100;
  return false;
}

export function meetsChargingType(specsValue: unknown, type: string): boolean {
  const specs = readSpecs(specsValue);
  const provided = (key: string) => {
    const value = specs[key]?.trim().toLowerCase();
    return Boolean(value && !["-", "—", "0", "non", "non renseigné", "non disponible", "indisponible", "aucune", "n/a"].includes(value));
  };
  const ac = provided("recharge_ac") || provided("recharge_max_ac");
  const dc = provided("recharge_dc");
  if (type === "ac") return ac;
  if (type === "dc" || type === "rapide") return dc;
  if (type === "ac-dc") return ac && dc;
  return false;
}

function catalogChoicesQueryOptions(electricOnly: boolean) {
  return queryOptions({
    queryKey: ["new-cars", "choices", electricOnly ? "electrique" : "all"],
    queryFn: async (): Promise<{ brand: string; model: string }[]> => {
      const choices: { brand: string; model: string }[] = [];
      let offset = 0;
      while (true) {
        let query = supabase
          .from("new_cars")
          .select("brand,model");
        if (electricOnly) query = query.eq("fuel", "electrique");
        const { data, error } = await query
          .order("brand")
          .order("id")
          .range(offset, offset + 499);
        if (error) throw new Error(error.message);
        if (data.length === 0) break;
        choices.push(...data);
        offset += data.length;
      }
      return choices;
    },
});
}

export const newCarChoicesQueryOptions = catalogChoicesQueryOptions(false);
export const electricNewCarChoicesQueryOptions = catalogChoicesQueryOptions(true);

export const featuredNewCarsQueryOptions = queryOptions({
  queryKey: ["new-cars", "featured"],
  queryFn: async (): Promise<NewCarSummary[]> => {
    const cars: NewCarSummary[] = [];
    let offset = 0;
    while (true) {
      const { data, error } = await supabase
        .from("new_cars")
        .select(CAR_COLUMNS)
        .order("id")
        .range(offset, offset + 499);
      if (error) throw new Error(error.message);
      if (data.length === 0) break;
      cars.push(...data);
      offset += data.length;
    }
    return cars;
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

// Other articles of the same section, newest first, shown under an article.
export function relatedPostsQueryOptions(category: string, slug: string) {
  return queryOptions({
    queryKey: ["blog", "related", category, slug],
    queryFn: async (): Promise<BlogPostSummary[]> => {
      const { data, error } = await supabase
        .from("blog_posts")
        .select(POST_COLUMNS)
        .eq("category", category)
        .neq("slug", slug)
        .order("published_at", { ascending: false })
        .order("id")
        .limit(3);
      if (error) throw new Error(error.message);
      return data;
    },
  });
}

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
    .string("Choisissez un concessionnaire")
    .refine((name) => DEALERS.some((d) => d.name === name), "Choisissez un concessionnaire"),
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
  // The database checks that the category exists; the form only checks its shape.
  category: z.string().max(60, "Choisissez une rubrique").regex(SLUG, "Choisissez une rubrique"),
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
  slug: z
    .string()
    .trim()
    .max(120, "Adresse trop longue (120 caractères max)")
    .regex(OPTIONAL_SLUG, "L'adresse ne peut contenir que des minuscules, des chiffres et des tirets")
    .default(""),
  meta_title: z
    .string()
    .trim()
    .max(70, "Titre pour Google trop long (70 caractères max)")
    .default(""),
  meta_description: z
    .string()
    .trim()
    .max(160, "Description pour Google trop longue (160 caractères max)")
    .default(""),
  cover_alt: z
    .string()
    .trim()
    .max(160, "Description de l'image trop longue (160 caractères max)")
    .default(""),
});

export const blogCategoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Le nom doit faire au moins 2 caractères")
    .max(60, "Nom trop long (60 caractères max)"),
  slug: z
    .string()
    .trim()
    .max(60, "Adresse trop longue (60 caractères max)")
    .regex(OPTIONAL_SLUG, "L'adresse ne peut contenir que des minuscules, des chiffres et des tirets")
    .default(""),
  description: z
    .string()
    .trim()
    .max(300, "Description trop longue (300 caractères max)")
    .default(""),
  meta_title: z
    .string()
    .trim()
    .max(70, "Titre pour Google trop long (70 caractères max)")
    .default(""),
  position: z.coerce
    .number("Ordre invalide")
    .int("Ordre invalide")
    .min(0, "Ordre invalide")
    .max(999, "Ordre invalide")
    .default(0),
});

/** Models of one brand with their page address, for the navigation trail. */
export function brandModelsQueryOptions(brand: string) {
  return queryOptions({
    queryKey: ["new-cars", "brand-models", brand],
    queryFn: async (): Promise<{ model: string; slug: string }[]> => {
      const { data, error } = await supabase
        .from("new_cars")
        .select("model,slug")
        .eq("brand", brand)
        .order("model")
        .order("id")
        .limit(200);
      if (error) throw new Error(error.message);
      return data;
    },
  });
}
