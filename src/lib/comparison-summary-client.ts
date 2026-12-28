import { z } from "zod";
import type { ComparisonSummaryResult } from "./electric-comparison";

// Immutable Cloud deployment address: the Hostinger host holds no AI credentials.
const endpoint =
  "https://project--df6324a8-a1dd-4d7a-ac42-06fcd7cd6812.lovable.app/api/public/comparison-summary";
const resultSchema = z.union([
  z.object({ summary: z.string(), error: z.null() }),
  z.object({ summary: z.null(), error: z.string() }),
]);

export async function requestCloudComparisonSummary(
  kind: "electric" | "thermal",
  versionIds: string[],
  token: string,
  fetcher = fetch,
): Promise<ComparisonSummaryResult> {
  const response = await fetcher(endpoint, {
    method: "POST",
    credentials: "omit",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ kind, versionIds }),
  });
  return resultSchema.parse(await response.json());
}
