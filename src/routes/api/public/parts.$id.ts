import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { PartDetail } from "@/lib/api-schemas/mobile";
import { absoluteImages } from "@/lib/mobile-api.server";
import { PART_CARD_COLUMNS, partCategories, toPartCard } from "@/lib/mobile-parts.server";
import { partCategoryLabel } from "@/lib/parts";

export const Route = createFileRoute("/api/public/parts/$id")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getPart",
        public: true,
        input: z.object({ id: z.uuid() }),
        output: PartDetail,
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("part_listings")
            .select(`${PART_CARD_COLUMNS},category,description,engine,vin,phone`)
            .eq("id", input.id)
            .eq("status", "active")
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Pièce introuvable");
          const categories = await partCategories(supabase);
          return {
            ...toPartCard(data, categories),
            familyLabel: partCategoryLabel(data.category, categories),
            description: data.description,
            engine: data.engine,
            vin: data.vin,
            phone: data.phone,
            images: absoluteImages(data.images),
          };
        },
      }),
    ),
  },
});
