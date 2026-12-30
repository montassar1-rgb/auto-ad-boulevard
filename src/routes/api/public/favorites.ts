import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { ListingCard } from "@/lib/api-schemas/mobile";
import { LISTING_CARD_SELECT, toListingCard } from "@/lib/mobile-api.server";

/** As on the site's « Mes favoris » page. */
const MAX_FAVORITES = 200;

export const Route = createFileRoute("/api/public/favorites")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listFavorites",
        output: z.object({ listings: z.array(ListingCard) }),
        handler: async ({ supabase }) => {
          // Row-level security returns only the caller's own favourites.
          const { data: rows, error: idsError } = await supabase
            .from("favorites")
            .select("listing_id")
            .order("created_at", { ascending: false })
            .order("listing_id")
            .limit(MAX_FAVORITES);
          if (idsError) throw idsError;
          const ids = rows.map((row) => row.listing_id);
          if (ids.length === 0) return { listings: [] };
          // An ad that left the site stays saved but is not shown.
          const { data, error } = await supabase.from("listings").select(LISTING_CARD_SELECT).in("id", ids).eq("status", "active");
          if (error) throw error;
          return { listings: [...data].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)).map(toListingCard) };
        },
      }),
    ),
  },
});
