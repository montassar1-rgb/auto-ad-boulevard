import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPut } from "@/lib/api-route";

const Saved = z.object({ favorite: z.boolean() });

export const Route = createFileRoute("/api/public/favorites/$id")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getFavorite",
        input: z.object({ id: z.uuid() }),
        output: Saved,
        handler: async ({ input, supabase }) => {
          // Row-level security limits the read to the caller's own favourites.
          const { data, error } = await supabase.from("favorites").select("listing_id").eq("listing_id", input.id).limit(1);
          if (error) throw error;
          return { favorite: data.length > 0 };
        },
      }),
      apiPut({
        name: "setFavorite",
        input: z.object({ id: z.uuid(), favorite: z.boolean() }),
        output: Saved,
        handler: async ({ input, supabase, userId }) => {
          // The owner is the caller, never a value from the request.
          const { error } = input.favorite
            ? await supabase
                .from("favorites")
                .upsert({ user_id: userId, listing_id: input.id }, { onConflict: "user_id,listing_id", ignoreDuplicates: true })
            : await supabase.from("favorites").delete().eq("user_id", userId).eq("listing_id", input.id);
          if (error) throw error;
          return { favorite: input.favorite };
        },
      }),
    ),
  },
});
