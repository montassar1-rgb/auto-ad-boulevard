import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { ListingCard, nextOffset, PAGE_SIZE, PageInput, searchTerm } from "@/lib/api-schemas/mobile";
import { absoluteImage, isActive } from "@/lib/mobile-api.server";

export const Route = createFileRoute("/api/public/listings")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listListings",
        public: true,
        input: PageInput.extend({
          section: z.enum(["occasion", "export"]).optional(),
          city: z.string().trim().max(60).optional(),
          maxPrice: z.number().int().min(0).optional(),
        }),
        output: z.object({ listings: z.array(ListingCard), nextOffset: z.number().nullable() }),
        handler: async ({ input, supabase }) => {
          const offset = input.offset ?? 0;
          const term = searchTerm(input.q);
          let query = supabase
            .from("listings")
            .select(
              "id,images,seller_type,title,price,currency,year,mileage,fuel,city,seller_name,featured_until,urgent_until",
            )
            .eq("status", "active");
          query =
            input.section === "export" ? query.eq("seller_type", "export") : query.neq("seller_type", "export");
          if (term) query = query.ilike("title", `%${term}%`);
          if (input.city) query = query.eq("city", input.city);
          if (input.maxPrice !== undefined) query = query.lte("price", input.maxPrice);
          const { data, error } = await query
            .order("created_at", { ascending: false })
            .order("id")
            .range(offset, offset + PAGE_SIZE - 1);
          if (error) throw error;
          return {
            listings: data.map((row) => ({
              id: row.id,
              title: row.title,
              price: row.price,
              currency: row.currency,
              year: row.year,
              mileage: row.mileage,
              fuel: row.fuel,
              city: row.city,
              sellerType: row.seller_type,
              sellerName: row.seller_name,
              image: absoluteImage(row.images[0]),
              urgent: isActive(row.urgent_until),
              featured: isActive(row.featured_until),
            })),
            nextOffset: nextOffset(offset, data.length),
          };
        },
      }),
    ),
  },
});
