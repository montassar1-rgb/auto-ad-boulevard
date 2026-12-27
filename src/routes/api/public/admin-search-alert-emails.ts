import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/admin-search-alert-emails")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      OPTIONS: async ({ request }) => {
        const { handleSearchAlertRequest } = await import("@/lib/search-alert-emails-api.server");
        return handleSearchAlertRequest(request);
      },
      POST: async ({ request }) => {
        const { handleSearchAlertRequest } = await import("@/lib/search-alert-emails-api.server");
        return handleSearchAlertRequest(request);
      },
    },
  },
});
