import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { PageInput, Showroom } from "@/lib/api-schemas/mobile";
import { signedLogo } from "@/lib/mobile-services.server";

export const Route = createFileRoute("/api/public/showrooms")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listShowrooms",
        public: true,
        input: PageInput.extend({ city: z.string().trim().max(60).optional() }),
        output: z.object({ showrooms: z.array(Showroom), nextOffset: z.number().nullable() }),
        handler: async ({ input, supabase }) => {
          const offset = input.offset ?? 0;
          // The directory function returns only approved, non-suspended professionals, one page at a time.
          const { data, error } = await supabase.rpc("public_professionals", {
            _search: input.q ?? "",
            _city: input.city ?? "",
            _offset: offset,
          });
          if (error) throw error;
          const total = data[0]?.total_count ?? 0;
          return {
            showrooms: await Promise.all(
              data.map(async (row) => ({
                id: row.id,
                name: row.display_name,
                city: row.city,
                address: row.full_address,
                phone: row.phone,
                logo: await signedLogo(supabase, row.logo_path),
                listingsCount: row.listings_count,
              })),
            ),
            nextOffset: data.length > 0 && offset + data.length < total ? offset + data.length : null,
          };
        },
      }),
    ),
  },
});
