import { createServerFn } from "@tanstack/react-start";
import { comparisonInputSchema } from "@/lib/electric-comparison";

export const summarizeElectricComparison = createServerFn({ method: "POST" })
  .inputValidator((data) => comparisonInputSchema.parse(data))
  .handler(async ({ data }) => {
    const { summarizeSelectedElectricVersions } = await import("@/lib/electric-comparison.server");
    return summarizeSelectedElectricVersions(data.versionIds);
  });
