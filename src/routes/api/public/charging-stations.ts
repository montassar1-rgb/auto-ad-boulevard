import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { ChargingStation, nextOffset, PAGE_SIZE, PageInput } from "@/lib/api-schemas/mobile";
import { chargingSearchWords } from "@/lib/charging-search";

export const Route = createFileRoute("/api/public/charging-stations")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listChargingStations",
        public: true,
        input: PageInput.extend({ region: z.string().trim().max(60).optional(), delegation: z.string().trim().max(100).optional(),
          operator: z.string().trim().max(200).optional(),
        }),
        output: z.object({ stations: z.array(ChargingStation), nextOffset: z.number().nullable() }),
        handler: async ({ input, supabase }) => {
          const offset = input.offset ?? 0;
          let query = supabase
            .from("charging_stations")
            .select("id,name,region,delegation,address,charging_details,operator_name,maps_url");
          if (input.region) query = query.eq("region", input.region);
          if (input.delegation) query = query.eq("delegation", input.delegation);
          if (input.operator) query = query.eq("operator_name", input.operator);
          for (const word of chargingSearchWords(input.q ?? "")) query = query.like("search_text", `%${word}%`);
          const { data, error } = await query
            .order("name")
            .order("id")
            .range(offset, offset + PAGE_SIZE - 1);
          if (error) throw error;
          return {
            stations: data.map((row) => ({
              id: row.id,
              name: row.name,
              region: row.region,
              delegation: row.delegation,
              address: row.address,
              details: row.charging_details,
              operator: row.operator_name,
              mapsUrl: row.maps_url,
            })),
            nextOffset: nextOffset(offset, data.length),
          };
        },
      }),
    ),
  },
});
