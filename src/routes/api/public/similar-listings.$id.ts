import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { ListingCard } from "@/lib/api-schemas/mobile";
import { rankSimilarListings } from "@/lib/listings";
import { toListingCard } from "@/lib/mobile-api.server";

/** The card columns plus what the ranking compares. */
const SIMILAR_SELECT =
  "id,images,seller_type,title,price,currency,year,mileage,fuel,city,seller_name,featured_until,urgent_until,brand,model,body_type,status" as const;

export const Route = createFileRoute("/api/public/similar-listings/$id")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listSimilarListings",
        public: true,
        input: z.object({ id: z.uuid() }),
        output: z.object({ listings: z.array(ListingCard) }),
        handler: async ({ input, supabase }) => {
          const { data: current, error: currentError } = await supabase
            .from("listings")
            .select(SIMILAR_SELECT)
            .eq("id", input.id)
            .eq("status", "active")
            .maybeSingle();
          if (currentError) throw currentError;
          if (!current) throw apiError(404, "Annonce introuvable");

          // Same candidate pools as « Annonces similaires » on the site; suggestions stay in the ad's own section.
          const base = () => {
            const q = supabase
              .from("listings")
              .select(SIMILAR_SELECT)
              .eq("status", "active")
              .neq("id", current.id);
            return current.seller_type === "export"
              ? q.eq("seller_type", "export")
              : q.neq("seller_type", "export");
          };
          const recent = (q: ReturnType<typeof base>) =>
            q.order("created_at", { ascending: false }).order("id").limit(8);
          const queries = [
            recent(base().eq("brand", current.brand).eq("model", current.model)),
            recent(base().eq("brand", current.brand)),
            base()
              .gte("price", Math.ceil(current.price * 0.75))
              .lte("price", Math.floor(current.price * 1.25))
              .order("price")
              .order("id")
              .limit(8),
          ];
          if (current.body_type) queries.push(recent(base().eq("body_type", current.body_type)));
          const results = await Promise.all(queries);
          for (const result of results) if (result.error) throw result.error;
          return {
            listings: rankSimilarListings(
              current,
              results.flatMap((result) => result.data ?? []),
            ).map(toListingCard),
          };
        },
      }),
    ),
  },
});
