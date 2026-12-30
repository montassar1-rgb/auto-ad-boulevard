import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { REPORT_REASONS } from "@/lib/reports";

export const Route = createFileRoute("/api/public/listing-reports")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "reportListing",
        input: z.object({
          listingId: z.uuid(),
          reason: z.string().max(40),
          details: z.string().trim().max(1000).optional(),
        }),
        output: z.object({ reported: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          if (!REPORT_REASONS.some((item) => item.value === input.reason))
            throw apiError(400, "Motif inconnu");
          // The reporter is the caller; row-level security refuses one's own ad and an ad that is not online.
          const { error } = await supabase.from("listing_reports").insert({
            listing_id: input.listingId,
            user_id: userId,
            reason: input.reason,
            details: input.details ?? "",
          });
          if (error?.code === "23505") throw apiError(409, "Annonce déjà signalée");
          if (error) throw error;
          return { reported: true };
        },
      }),
    ),
  },
});
