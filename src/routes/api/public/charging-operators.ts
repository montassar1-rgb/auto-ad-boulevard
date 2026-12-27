import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/charging-operators")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listChargingOperators",
        public: true,
        /** The operators that have at least one station, as offered by the site's « Opérateur » filter. */
        output: z.object({ operators: z.array(z.string()) }),
        handler: async ({ supabase }) => {
          const names = new Set<string>();
          let offset = 0;
          while (offset < 10000) {
            const { data, error } = await supabase
              .from("charging_stations")
              .select("id,operator_name")
              .neq("operator_name", "")
              .order("id")
              .range(offset, offset + 499);
            if (error) throw error;
            if (data.length === 0) break;
            for (const row of data) if (row.operator_name) names.add(row.operator_name);
            offset += data.length;
          }
          return { operators: [...names].sort((a, b) => a.localeCompare(b, "fr")) };
        },
      }),
    ),
  },
});
