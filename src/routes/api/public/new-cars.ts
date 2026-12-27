import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { NewCarCard, nextOffset, PAGE_SIZE, PageInput, searchTerm } from "@/lib/api-schemas/mobile";
import { absoluteImage } from "@/lib/mobile-api.server";

export const Route = createFileRoute("/api/public/new-cars")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listNewCars",
        public: true,
        input: PageInput.extend({
          fuel: z.string().trim().max(20).optional(),
          brand: z.string().trim().max(60).optional(),
          model: z.string().trim().max(80).optional(),
        }),
        output: z.object({ cars: z.array(NewCarCard), nextOffset: z.number().nullable() }),
        handler: async ({ input, supabase }) => {
          const offset = input.offset ?? 0;
          const term = searchTerm(input.q);
          let query = supabase.from("new_cars").select("id,brand,model,price_from,fuel,body_type,image_url");
          if (input.fuel) query = query.eq("fuel", input.fuel);
          if (input.brand) query = query.eq("brand", input.brand);
          if (input.model) query = query.eq("model", input.model);
          if (term) query = query.or(`brand.ilike.%${term}%,model.ilike.%${term}%`);
          const { data, error } = await query
            .order("brand")
            .order("model")
            .order("id")
            .range(offset, offset + PAGE_SIZE - 1);
          if (error) throw error;
          return {
            cars: data.map((row) => ({
              id: row.id,
              brand: row.brand,
              model: row.model,
              priceFrom: row.price_from,
              fuel: row.fuel,
              bodyType: row.body_type,
              image: absoluteImage(row.image_url),
            })),
            nextOffset: nextOffset(offset, data.length),
          };
        },
      }),
    ),
  },
});
