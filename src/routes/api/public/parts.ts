import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { nextOffset, PAGE_SIZE, PageInput, PartCard, PartFamilies, searchTerm } from "@/lib/api-schemas/mobile";
import { PART_CARD_COLUMNS, partCategories, toPartCard } from "@/lib/mobile-parts.server";
import { isVin, normalizeVin, partFamilies, VIN_TYPE_LENGTH } from "@/lib/parts";

export const Route = createFileRoute("/api/public/parts")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listParts",
        public: true,
        input: PageInput.extend({
          category: z.string().max(80).optional(),
          subcategory: z.string().max(80).optional(),
          /** `neuf` or `occasion`. */
          condition: z.string().max(20).optional(),
          brand: z.string().trim().max(60).optional(),
          model: z.string().trim().max(60).optional(),
          city: z.string().trim().max(60).optional(),
          delegation: z.string().trim().max(100).optional(),
          /** A full VIN: parts of vehicles of the same type are listed. Anything else is ignored. */
          vin: z.string().max(30).optional(),
        }),
        output: z.object({ parts: z.array(PartCard), families: PartFamilies, nextOffset: z.number().nullable() }),
        handler: async ({ input, supabase }) => {
          const offset = input.offset ?? 0;
          const term = searchTerm(input.q);
          const vin = normalizeVin(input.vin ?? "");
          const categories = await partCategories(supabase);
          let query = supabase.from("part_listings").select(PART_CARD_COLUMNS).eq("status", "active");
          if (input.category) query = query.eq("category", input.category);
          if (input.subcategory) query = query.eq("subcategory", input.subcategory);
          if (input.condition) query = query.eq("condition", input.condition);
          if (input.brand) query = query.eq("brand", input.brand);
          if (input.model) query = query.eq("model", input.model);
          if (input.city) query = query.eq("city", input.city);
          if (input.delegation) query = query.eq("delegation", input.delegation);
          // Vehicles of the same type share the first characters of their VIN.
          if (isVin(vin)) query = query.like("vin", `${vin.slice(0, VIN_TYPE_LENGTH)}%`);
          if (term) query = query.or(`title.ilike."%${term}%",reference.ilike."%${term}%"`);
          const { data, error } = await query
            .order("created_at", { ascending: false })
            .order("id")
            .range(offset, offset + PAGE_SIZE - 1);
          if (error) throw error;
          return {
            parts: data.map((row) => toPartCard(row, categories)),
            families: partFamilies(categories).map((family) => ({
              value: family.value,
              label: family.label,
              children: family.children.map((child) => ({ value: child.value, label: child.label })),
            })),
            nextOffset: nextOffset(offset, data.length),
          };
        },
      }),
    ),
  },
});
