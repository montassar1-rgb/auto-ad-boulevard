import { delegationsOf, GOVERNORATE_NAMES } from "./governorates";
import { describe, expect, it } from "vitest";
import { chargingSearchWords, chargingStationSchema } from "./charging-stations";

describe("bornes modifiables", () => {
  it("recherche sans distinguer les accents et combine les mots", () => {
    expect(chargingSearchWords("Mövenpick Sfax")).toEqual(["movenpick", "sfax"]);
  });
  it("exige un nom, un gouvernorat, une délégation et un lien HTTPS pour une borne", () => {
    const station = { name: "Borne Tunis", region: "Tunis", delegation: "La Marsa", maps_url: "https://maps.app.goo.gl/exemple" };
    expect(chargingStationSchema.safeParse(station).success).toBe(true);
    expect(chargingStationSchema.safeParse({ ...station, source_url: "" }).success).toBe(true);
    expect(chargingStationSchema.safeParse({ ...station, name: " " }).success).toBe(false);
    expect(chargingStationSchema.safeParse({ ...station, region: "" }).success).toBe(false);
    expect(chargingStationSchema.safeParse({ ...station, region: "Autres" }).success).toBe(false);
    expect(chargingStationSchema.safeParse({ ...station, delegation: "" }).success).toBe(false);
    expect(chargingStationSchema.safeParse({ ...station, maps_url: "javascript:alert(1)" }).success).toBe(false);
    expect(chargingStationSchema.safeParse({ ...station, source_url: "http://example.com" }).success).toBe(false);
  });
  it("rattache chaque délégation à un seul des 24 gouvernorats", () => {
    expect(GOVERNORATE_NAMES).toHaveLength(24);
    expect(delegationsOf("Tunis")).toContain("La Marsa");
    expect(delegationsOf("Ben Arous")).not.toContain("La Marsa");
    expect(delegationsOf("")).toEqual([]);
    const station = { name: "Borne", region: "Ben Arous", delegation: "La Marsa", maps_url: "https://maps.app.goo.gl/exemple" };
    expect(chargingStationSchema.safeParse(station).success).toBe(false);
    expect(chargingStationSchema.safeParse({ ...station, delegation: "El Mourouj" }).success).toBe(true);
  });
  it("conserve les informations absentes sans inventer une délégation ni une puissance", () => {
    const result = chargingStationSchema.parse({ name: "Borne", region: "Sfax", delegation: "Non renseignée", maps_url: "https://www.google.com/maps" });
    expect(result.charging_details).toBe("");
    expect(result.tariff).toBe("");
    expect(result.delegation).toBe("Non renseignée");
  });
  it("enregistre les puissances, prises, opérateur et tarif sans en altérer le contenu", () => {
    const details = { charging_details: "2 × CCS · 60 kW\nType 2 · 22 kW", operator_name: "TotalEnergies", tariff: "0,5 DT/kWh" };
    const result = chargingStationSchema.parse({ name: "Borne", region: "Tunis", delegation: "La Marsa", maps_url: "https://www.google.com/maps", ...details });
    expect(result).toMatchObject(details);
  });
});
