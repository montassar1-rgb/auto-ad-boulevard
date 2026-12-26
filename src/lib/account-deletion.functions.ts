import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const deleteAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data) => z.object({ userId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const { deleteAccountAsAdmin } = await import("@/lib/account-deletion.server");
    return deleteAccountAsAdmin({
      caller: context.supabase,
      callerId: context.userId,
      targetId: data.userId,
      getAdmin: async () =>
        (await import("@/integrations/supabase/client.server")).supabaseAdmin,
    });
  });
