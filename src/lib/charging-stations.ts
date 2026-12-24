import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { delegationsOf, GOVERNORATE_NAMES } from "@/lib/governorates";


export type ChargingStation = Database["public"]["Tables"]["charging_stations"]["Row"];
const httpsUrl = z.string().trim().url("Indiquez un lien valide.").refine((url) => url.startsWith("https://"), "Le lien doit commencer par https://.");
export const chargingStationSchema = z.object({
  name: z.string().trim().min(1, "Indiquez le nom du lieu.").max(200),
  region: z.string().trim().refine((value) => GOVERNORATE_NAMES.includes(value), "Choisissez un gouvernorat."),
  delegation: z.string().trim().min(1, "Choisissez une délégation.").max(100),
  address: z.string().trim().max(1000).default(""),
  maps_url: httpsUrl,
  note: z.string().trim().max(2000).default(""),
  source_url: z.union([httpsUrl, z.literal("")]).default(""),
  charging_details: z.string().trim().max(2000).default(""),
  operator_name: z.string().trim().max(200).default(""),
  tariff: z.string().trim().max(500).default(""),
}).refine((station) => station.delegation === "Non renseignée" || delegationsOf(station.region).includes(station.delegation), {
  message: "Cette délégation n’appartient pas au gouvernorat choisi.",
  path: ["delegation"],
});
export function chargingSearchWords(query: string) {
  return query.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr")
    .replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean).slice(0, 10);
}
export function chargingOperatorsQueryOptions() {
  return queryOptions({
    queryKey: ["charging-stations", "operators"],
    queryFn: async () => {
      const names = new Set<string>();
      let offset = 0;
      while (true) {
        const { data, error } = await supabase.from("charging_stations")
          .select("id,operator_name").neq("operator_name", "")
          .order("id").range(offset, offset + 199);
        if (error) throw new Error("Les opérateurs n’ont pas pu être chargés.");
        if (!data.length) break;
        for (const station of data) if (station.operator_name) names.add(station.operator_name);
        offset += data.length;
      }
      return [...names].sort((a, b) => a.localeCompare(b, "fr"));
    },
    staleTime: 60_000,
  });
}

export function chargingStationsQueryOptions(q = "", region = "", delegation = "", page = 1, operator = "") {
  return queryOptions({
    queryKey: ["charging-stations", q, region, delegation, page, operator],
    queryFn: async () => {
      let query = supabase.from("charging_stations")
        .select("id,name,region,delegation,address,maps_url,note,source_url,created_at,search_text,charging_details,operator_name,tariff,source_id", { count: "exact" });
      if (region) query = query.eq("region", region);
      if (delegation) query = query.eq("delegation", delegation);
      if (operator) query = query.eq("operator_name", operator);
      for (const word of chargingSearchWords(q)) query = query.like("search_text", `%${word}%`);
      const size = 12;
      const start = (Math.max(1, page) - 1) * size;
      const rows: ChargingStation[] = [];
      let total = 0;
      while (rows.length < size) {
        const { data, error, count } = await query.order("name").order("id").range(start + rows.length, start + size - 1);
        if (error) throw new Error("La liste des bornes n’a pas pu être chargée.");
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
