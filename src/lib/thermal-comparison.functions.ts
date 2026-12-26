import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { comparisonInputSchema } from "@/lib/thermal-comparison";

export const summarizeThermalComparison = createServerFn({ method: "POST" })
  // Sign-in required: each call spends paid AI credits.
  .middleware([requireSupabaseAuth])
  .validator((data) => comparisonInputSchema.parse(data))
  .handler(async ({ data }) => {
    const { summarizeSelectedThermalVersions } = await import("@/lib/thermal-comparison.server");
    return summarizeSelectedThermalVersions(data.versionIds);
  });
