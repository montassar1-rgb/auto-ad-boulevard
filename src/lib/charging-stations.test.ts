import { describe, expect, it } from "vitest";
import { chargingSearchWords, chargingStationSchema } from "./charging-stations";

describe("bornes modifiables", () => {
  it("recherche sans distinguer les accents et combine les mots", () => {
    expect(chargingSearchWords("Mövenpick Sfax")).toEqual(["movenpick", "sfax"]);
  });
  it("exige un nom, une région et un lien HTTPS pour une borne", () => {
    const station = { name: "Borne Tunis", region: "Tunis", maps_url: "https://maps.app.goo.gl/exemple" };
    expect(chargingStationSchema.safeParse(station).success).toBe(true);
    expect(chargingStationSchema.safeParse({ ...station, source_url: "" }).success).toBe(true);
    expect(chargingStationSchema.safeParse({ ...station, name: " " }).success).toBe(false);
    expect(chargingStationSchema.safeParse({ ...station, region: "" }).success).toBe(false);
    expect(chargingStationSchema.safeParse({ ...station, maps_url: "javascript:alert(1)" }).success).toBe(false);
    expect(chargingStationSchema.safeParse({ ...station, source_url: "http://example.com" }).success).toBe(false);
  });
});
