import { describe, expect, it } from "vitest";
import { searchChargingStations } from "./charging-stations";

describe("recherche des bornes", () => {
  it("filtre par région sans inclure les autres régions", () => {
    const stations = searchChargingStations("", "Ben Arous");
    expect(stations.map((station) => station.name)).toEqual([
      "Station Shell A1 (El Mourouj)", "Showroom BYD (Bir El Kassaa)",
    ]);
  });

  it("combine région et mots recherchés sans distinguer les accents", () => {
    expect(searchChargingStations("movenpick sfax", "Sfax").map((station) => station.name))
      .toEqual(["Mövenpick Hotel (Sfax)"]);
    expect(searchChargingStations("movenpick", "Ben Arous")).toEqual([]);
  });
});