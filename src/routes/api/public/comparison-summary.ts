import { createFileRoute } from "@tanstack/react-router";

// Called by the site hosted on sayara.tn, not by the phone app.
export const Route = createFileRoute("/api/public/comparison-summary")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      OPTIONS: async ({ request }) => {
        const { handleComparisonSummaryRequest } = await import("@/lib/comparison-summary-api.server");
        return handleComparisonSummaryRequest(request);
      },
      POST: async ({ request }) => {
        const { handleComparisonSummaryRequest } = await import("@/lib/comparison-summary-api.server");
        return handleComparisonSummaryRequest(request);
      },
    },
  },
});
