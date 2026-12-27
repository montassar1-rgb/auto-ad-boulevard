import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const notifySearchAlerts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data) => z.object({ listingId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const { sendSearchAlertEmails, sendAlertTemplate } = await import(
      "@/lib/search-alert-emails.server"
    );
    return sendSearchAlertEmails({
      caller: context.supabase,
      callerId: context.userId,
      listingId: data.listingId,
      getAdmin: async () =>
        (await import("@/integrations/supabase/client.server")).supabaseAdmin,
      send: sendAlertTemplate,
    });
  });
