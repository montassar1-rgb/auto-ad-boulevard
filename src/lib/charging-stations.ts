import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { delegationsOf, GOVERNORATE_NAMES } from "@/lib/governorates";


export type ChargingStation = Database["public"]["Tables"]["charging_stations"]["Row"];
const httpsUrl = z.string().trim().url("Enter a valid URL.").refine((url) => url.startsWith("https://"), "The URL must start with https://.");
export const chargingStationSchema = z.object({
  name: z.string().trim().min(1, "Enter the location name.").max(200),
  region: z.string().trim().refine((value) => GOVERNORATE_NAMES.includes(value), "Choose a governorate."),
  delegation: z.string().trim().min(1, "Choose a district.").max(100),
  address: z.string().trim().max(1000).default(""),
  maps_url: httpsUrl,
  note: z.string().trim().max(2000).default(""),
  source_url: z.union([httpsUrl, z.literal("")]).default(""),
}).refine((station) => delegationsOf(station.region).includes(station.delegation), {
  message: "This district does not belong to the selected governorate.",
  path: ["delegation"],
});
export function chargingSearchWords(query: string) {
  return query.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr")
    .replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean).slice(0, 10);
}
export function chargingStationsQueryOptions(q = "", region = "", delegation = "", page = 1) {
  return queryOptions({
    queryKey: ["charging-stations", q, region, delegation, page],
    queryFn: async () => {
      let query = supabase.from("charging_stations")
        .select("id,name,region,delegation,address,maps_url,note,source_url,created_at,search_text", { count: "exact" });
      if (region) query = query.eq("region", region);
      if (delegation) query = query.eq("delegation", delegation);
      for (const word of chargingSearchWords(q)) query = query.like("search_text", `%${word}%`);
      const size = 12;
      const start = (Math.max(1, page) - 1) * size;
      const rows: ChargingStation[] = [];
      let total = 0;
      while (rows.length < size) {
        const { data, error, count } = await query.order("name").order("id").range(start + rows.length, start + size - 1);
        if (error) throw new Error("Charging stations could not be loaded.");
        total = count ?? 0;
        if (!data.length) break;
        rows.push(...data);
        if (start + rows.length >= total) break;
      }
      return { rows, total };
    },
    staleTime: 0,
  });
}
