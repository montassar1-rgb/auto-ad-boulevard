import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { versionImportSchema } from "./version-import";

export const importAutomobileVersion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => versionImportSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { data: admin, error } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (error || !admin) throw new Error("Cet import est réservé à l’administrateur.");
    try {
      const { fetchAutomobileVersion, parseAutomobileVersion } =
        await import("./version-import.server");
      const pasted = data.text.trim();
      const content = pasted || (await fetchAutomobileVersion(data.url));
      return {
        version: parseAutomobileVersion(content, data.url, data.brand, data.model, !pasted),
        error: null,
      };
    } catch (error) {
      return {
        version: null,
        error:
          error instanceof Error
            ? error.message
            : "Automobile.tn n’a pas pu être lu. Utilisez le texte collé en secours.",
      };
    }
  });
