import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { comparisonInputSchema } from "@/lib/electric-comparison";

export const summarizeElectricComparison = createServerFn({ method: "POST" })
  // Sign-in required: each call spends paid AI credits.
  .middleware([requireSupabaseAuth])
  .validator((data) => comparisonInputSchema.parse(data))
  .handler(async ({ data }) => {
    const { summarizeSelectedElectricVersions } = await import("@/lib/electric-comparison.server");
    return summarizeSelectedElectricVersions(data.versionIds);
  });
