import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/account")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "deleteMyAccount",
        output: z.object({ deleted: z.boolean() }),
        handler: async ({ userId }) => {
          // The account removed is the verified caller's own; nothing in the request names another one.
          const { deleteOwnAccount } = await import("@/lib/account-deletion.server");
          const result = await deleteOwnAccount({
            userId,
            getAdmin: async () => (await import("@/integrations/supabase/client.server")).supabaseAdmin,
          });
          if (!result.ok) {
            throw apiError(result.error.startsWith("Un compte administrateur") ? 403 : 503, result.error);
          }
          return { deleted: true };
        },
      }),
    ),
  },
});
