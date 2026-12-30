import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import { absoluteImage } from "@/lib/mobile-api.server";
import { type PartCategory, partCategoryLabel, partConditionLabel, partVehicle } from "@/lib/parts";

export const PART_CARD_COLUMNS =
  "id,title,subcategory,condition,reference,brand,model,year,price,seller_name,seller_type,city,delegation,images" as const;

type PartCardRow = Pick<
  Database["public"]["Tables"]["part_listings"]["Row"],
  | "id"
  | "title"
  | "subcategory"
  | "condition"
  | "reference"
  | "brand"
  | "model"
  | "year"
  | "price"
  | "seller_name"
  | "seller_type"
  | "city"
  | "delegation"
  | "images"
>;

/** Every part category, families and sub-categories alike. */
export async function partCategories(supabase: SupabaseClient<Database>): Promise<PartCategory[]> {
  const { data, error } = await supabase
    .from("part_categories")
    .select("value,label,parent,position")
    .order("position")
    .order("value")
    .limit(1000);
  if (error) throw error;
  return data;
}

/** A part ad as the phone lists it. */
export function toPartCard(row: PartCardRow, categories: readonly PartCategory[]) {
  return {
    id: row.id,
    title: row.title,
    categoryLabel: partCategoryLabel(row.subcategory, categories),
    conditionLabel: partConditionLabel(row.condition),
    vehicle: partVehicle(row),
    reference: row.reference,
    price: row.price,
    sellerName: row.seller_name,
    professional: row.seller_type === "professionnel",
    city: row.city,
    delegation: row.delegation,
    image: absoluteImage(row.images[0]),
  };
}
