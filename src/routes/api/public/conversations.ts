import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { nextOffset, PAGE_SIZE } from "@/lib/api-schemas/mobile";
import { Conversation, toConversation } from "@/lib/api-schemas/mobile-messages";

export const Route = createFileRoute("/api/public/conversations")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listConversations",
        input: z.object({ offset: z.number().int().min(0).max(5000).optional() }),
        output: z.object({ conversations: z.array(Conversation), nextOffset: z.number().nullable() }),
        handler: async ({ input, supabase, userId }) => {
          const offset = input.offset ?? 0;
          // Row-level security returns only the conversations the caller takes part in.
          const { data, error } = await supabase
            .from("conversations")
            .select("id,listing_id,listing_title,buyer_id,seller_id,buyer_name,seller_name,updated_at")
            .order("updated_at", { ascending: false })
            .order("id")
            .range(offset, offset + PAGE_SIZE - 1);
          if (error) throw error;
          return {
            conversations: data.map((row) => toConversation(row, userId)),
            nextOffset: nextOffset(offset, data.length),
          };
        },
      }),
      apiPost({
        name: "startConversation",
        input: z.object({ listingId: z.uuid() }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase }) => {
          // The database derives the seller from the active listing and refuses incomplete or suspended accounts.
          const { data, error } = await supabase.rpc("start_listing_conversation", { _listing_id: input.listingId });
          if (error || !data) throw apiError(403, "Contact impossible");
          await supabase.rpc("record_listing_interaction", { _listing_id: input.listingId, _kind: "message" });
          return { id: data };
        },
      }),
    ),
  },
});
