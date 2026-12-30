import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPut } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/part-favorites/$id")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPut({
        name: "setPartFavorite",
        input: z.object({ id: z.uuid(), favorite: z.boolean() }),
        output: z.object({ favorite: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          // The owner is the caller, never a value from the request.
          const { error } = input.favorite
            ? await supabase
                .from("part_favorites")
                .upsert({ user_id: userId, part_id: input.id }, { onConflict: "user_id,part_id", ignoreDuplicates: true })
            : await supabase.from("part_favorites").delete().eq("user_id", userId).eq("part_id", input.id);
          if (error) throw error;
          return { favorite: input.favorite };
        },
      }),
    ),
  },
});
