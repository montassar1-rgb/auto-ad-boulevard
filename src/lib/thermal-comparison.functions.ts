import { createServerFn } from "@tanstack/react-start";
import { comparisonInputSchema } from "@/lib/thermal-comparison";

export const summarizeThermalComparison = createServerFn({ method: "POST" })
  .inputValidator((data) => comparisonInputSchema.parse(data))
  .handler(async ({ data }) => {
    const { summarizeSelectedThermalVersions } = await import("@/lib/thermal-comparison.server");
    return summarizeSelectedThermalVersions(data.versionIds);
  });
