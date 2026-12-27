import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { groupModels, SearchChoices } from "@/lib/api-schemas/mobile";
import { GOVERNORATES } from "@/lib/governorates";
import { BRANDS, modelsForBrand } from "@/lib/vehicle-models";

const REGIONS = Object.entries(GOVERNORATES).map(([name, delegations]) => ({ name, delegations: [...delegations] }));
const USED_BRANDS = BRANDS.map((name) => ({ name, models: modelsForBrand(name) }));

export const Route = createFileRoute("/api/public/search-choices")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getSearchChoices",
        public: true,
        /** `neuf` and `electrique` list the brands and models of the new-car catalogue; otherwise those offered to sellers. */
        input: z.object({ catalog: z.enum(["occasion", "neuf", "electrique"]).optional() }),
        output: SearchChoices,
        handler: async ({ input, supabase }) => {
          if (input.catalog !== "neuf" && input.catalog !== "electrique") return { brands: USED_BRANDS, regions: REGIONS };
          const rows: { brand: string; model: string }[] = [];
          while (true) {
            let query = supabase.from("new_cars").select("brand,model");
            if (input.catalog === "electrique") query = query.eq("fuel", "electrique");
            const { data, error } = await query.order("id").range(rows.length, rows.length + 499);
            if (error) throw error;
            rows.push(...data);
            if (data.length === 0 || rows.length >= 5000) break;
          }
          return { brands: groupModels(rows), regions: REGIONS };
        },
      }),
    ),
  },
});
