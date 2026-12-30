import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { PartCard } from "@/lib/api-schemas/mobile";
import { PART_CARD_COLUMNS, partCategories, toPartCard } from "@/lib/mobile-parts.server";

/** As for the favourite cars. */
const MAX_FAVORITES = 200;

export const Route = createFileRoute("/api/public/part-favorites")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listPartFavorites",
        output: z.object({ parts: z.array(PartCard) }),
        handler: async ({ supabase }) => {
          // Row-level security returns only the caller's own favourites.
          const { data: rows, error: idsError } = await supabase
            .from("part_favorites")
            .select("part_id")
            .order("created_at", { ascending: false })
            .order("part_id")
            .limit(MAX_FAVORITES);
          if (idsError) throw idsError;
          const ids = rows.map((row) => row.part_id);
          if (ids.length === 0) return { parts: [] };
          const categories = await partCategories(supabase);
          // An ad that left the site stays saved but is not shown.
          const { data, error } = await supabase.from("part_listings").select(PART_CARD_COLUMNS).in("id", ids).eq("status", "active");
          if (error) throw error;
          return { parts: [...data].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)).map((row) => toPartCard(row, categories)) };
        },
      }),
    ),
  },
});
