import { createFileRoute } from "@tanstack/react-router";

// Called by the site hosted on sayara.tn, not by the phone app.
export const Route = createFileRoute("/api/public/contact-message-email")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      OPTIONS: async ({ request }) => {
        const { handleContactEmailRequest } = await import("@/lib/contact-message-email-api.server");
        return handleContactEmailRequest(request);
      },
      POST: async ({ request }) => {
        const { handleContactEmailRequest } = await import("@/lib/contact-message-email-api.server");
        return handleContactEmailRequest(request);
      },
    },
  },
});
