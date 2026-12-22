import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export const CHARGING_REGIONS = ["Tunis", "Ben Arous", "Ariana", "Nabeul", "Sousse", "Sfax", "Autres"];
export type ChargingStation = Database["public"]["Tables"]["charging_stations"]["Row"];
const httpsUrl = z.string().trim().url("Indiquez un lien valide.").refine((url) => url.startsWith("https://"), "Le lien doit commencer par https://.");
export const chargingStationSchema = z.object({
  name: z.string().trim().min(1, "Indiquez le nom du lieu.").max(200),
  region: z.string().trim().min(1, "Indiquez la région.").max(100),
  delegation: z.string().trim().min(1, "Indiquez la délégation.").max(100),
  address: z.string().trim().max(1000).default(""),
  maps_url: httpsUrl,
  note: z.string().trim().max(2000).default(""),
  source_url: z.union([httpsUrl, z.literal("")]).default(""),
});
export function chargingSearchWords(query: string) {
  return query.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr")
    .replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean).slice(0, 10);
}
export function chargingDelegationChoices(
  rows: Array<Pick<ChargingStation, "region" | "delegation">>,
  region = "",
) {
  return [...new Set(rows
    .filter((row) => (!region || row.region === region) && row.delegation.trim())
    .map((row) => row.delegation))]
    .sort((a, b) => a.localeCompare(b, "fr"));
}
export function chargingDelegationsQueryOptions(region = "") {
  return queryOptions({
    queryKey: ["charging-stations", "delegations", region],
    queryFn: async () => {
      let query = supabase.from("charging_stations")
        .select("region,delegation")
        .neq("delegation", "")
        .order("delegation")
        .limit(1000);
      if (region) query = query.eq("region", region);
      const { data, error } = await query;
      if (error) throw new Error("Les délégations n’ont pas pu être chargées.");
      return chargingDelegationChoices(data, region);
    },
    staleTime: 0,
  });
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
