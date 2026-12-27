import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import {
  Conversation,
  Message,
  MESSAGE_PAGE,
  MessageBody,
  toConversation,
  toMessage,
} from "@/lib/api-schemas/mobile-messages";

export const Route = createFileRoute("/api/public/conversations/$id")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getConversation",
        input: z.object({ id: z.uuid() }),
        // The most recent messages, oldest first; `hasOlder` says the conversation started earlier.
        output: z.object({ conversation: Conversation, messages: z.array(Message), hasOlder: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { data: conversation, error } = await supabase
            .from("conversations")
            .select("id,listing_id,listing_title,buyer_id,seller_id,buyer_name,seller_name,updated_at")
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!conversation) throw apiError(404, "Conversation introuvable");
          const { data: rows, error: failed } = await supabase
            .from("messages")
            .select("id,body,sender_id,created_at")
            .eq("conversation_id", input.id)
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .range(0, MESSAGE_PAGE);
          if (failed) throw failed;
          return {
            conversation: toConversation(conversation, userId),
            messages: rows
              .slice(0, MESSAGE_PAGE)
              .reverse()
              .map((row) => toMessage(row, userId)),
            hasOlder: rows.length > MESSAGE_PAGE,
          };
        },
      }),
      apiPost({
        name: "sendMessage",
        input: z.object({ id: z.uuid(), body: MessageBody }),
        output: Message,
        handler: async ({ input, supabase, userId }) => {
          // Row-level security and the message trigger refuse a non-participant or a suspended account.
          const { data, error } = await supabase
            .from("messages")
            .insert({ conversation_id: input.id, sender_id: userId, body: input.body })
            .select("id,body,sender_id,created_at")
            .single();
          if (error) throw apiError(403, "Message refusé");
          return toMessage(data, userId);
        },
      }),
    ),
  },
});
