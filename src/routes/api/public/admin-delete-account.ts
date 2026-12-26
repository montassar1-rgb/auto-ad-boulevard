import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/admin-delete-account")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      OPTIONS: async ({ request }) => {
        const { handleAccountDeletionRequest } = await import("@/lib/account-deletion-api.server");
        return handleAccountDeletionRequest(request);
      },
      POST: async ({ request }) => {
        const { handleAccountDeletionRequest } = await import("@/lib/account-deletion-api.server");
        return handleAccountDeletionRequest(request);
      },
    },
  },
});