import { createFileRoute, redirect } from "@tanstack/react-router";

// Keep previously shared URLs working without retaining the removed simulator.
export const Route = createFileRoute("/simulateur-credit")({
  staticData: { sitemap: false },
  beforeLoad: () => {
    throw redirect({ to: "/annonces", search: {}, statusCode: 301 });
  },
});
