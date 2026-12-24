import { describe, expect, it, vi } from "vitest";

const { calls, chain } = vi.hoisted(() => {
  const calls: unknown[][] = [];
  const chain: Record<string, unknown> = {};
  for (const method of ["select", "eq", "neq", "gte", "lte", "ilike", "order", "or"]) {
    chain[method] = (...args: unknown[]) => {
      calls.push([method, ...args]);
      return chain;
    };
  }
  chain["range"] = async () => ({ data: [], error: null, count: 0 });
  return { calls, chain };
});
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => chain } }));
import { listingsQueryOptions } from "./listings";

describe("filtres envoyés au catalogue d’occasion", () => {
  it("combine ville et délégation avant pagination sans appliquer une délégation isolée", async () => {
    calls.length = 0;
    let fn = listingsQueryOptions({ ville: "Tunis", delegation: "La Marsa" }).queryFn;
    if (typeof fn !== "function") throw new Error("Recherche absente");
    await fn({} as Parameters<typeof fn>[0]);
    expect(calls).toContainEqual(["ilike", "city", "Tunis"]);
    expect(calls).toContainEqual(["eq", "delegation", "La Marsa"]);
    calls.length = 0;
    fn = listingsQueryOptions({ delegation: "La Marsa" }).queryFn;
    if (typeof fn !== "function") throw new Error("Recherche absente");
    await fn({} as Parameters<typeof fn>[0]);
    expect(calls.some((call) => call[1] === "delegation")).toBe(false);
  });
  it("combine batterie et recharge avec une recherche littérale avant pagination", async () => {
    calls.length = 0;
    const fn = listingsQueryOptions({
      carburant: "electrique",
      batterie: "60 kWh",
      recharge_ac: "7 h",
      recharge_dc: "30 min (10 à 80 %)",
    }).queryFn;
    if (typeof fn !== "function") throw new Error("Recherche absente");
    await fn({} as Parameters<typeof fn>[0]);
    expect(calls).toContainEqual(["eq", "fuel", "electrique"]);
    expect(calls).toContainEqual(["ilike", "battery", "%60 kWh%"]);
    expect(calls).toContainEqual(["ilike", "recharge_ac", "%7 h%"]);
    expect(calls).toContainEqual(["ilike", "recharge_dc", "%30 min (10 à 80 \\%)%"]);
  });
  it("ignore les filtres électriques sur une autre énergie même si le code les reçoit", async () => {
    calls.length = 0;
    const fn = listingsQueryOptions({ carburant: "essence", batterie: "60 kWh" }).queryFn;
    if (typeof fn !== "function") throw new Error("Recherche absente");
    await fn({} as Parameters<typeof fn>[0]);
    expect(calls.some((call) => call[1] === "battery")).toBe(false);
  });
  it("applique tous les critères à la recherche", async () => {
    calls.length = 0;
    const options = listingsQueryOptions({
      marque: "Peugeot",
      modele: "208",
      couleur: "Bleu",
      boite: "manuelle",
      anneeMin: 2018,
      anneeMax: 2024,
      kmMin: 10000,
      kmMax: 80000,
      cylindreeMin: 1000,
      cylindreeMax: 2000,
      puissanceMin: 4,
      puissanceMax: 8,
      carrosserie: "citadine",
      carburant: "essence",
    });
    const fn = options.queryFn;
    if (typeof fn !== "function") throw new Error("Recherche absente");
    await fn({} as Parameters<typeof fn>[0]);
    for (const filter of [
      ["eq", "status", "active"],
      // Export cars have their own section.
      ["neq", "seller_type", "export"],
      ["eq", "brand", "Peugeot"],
      ["ilike", "model", "208"],
      ["eq", "color", "Bleu"],
      ["eq", "gearbox", "manuelle"],
      ["eq", "body_type", "citadine"],
      ["eq", "fuel", "essence"],
      ["gte", "year", 2018],
      ["lte", "year", 2024],
      ["gte", "mileage", 10000],
      ["lte", "mileage", 80000],
      ["gte", "engine_cc", 1000],
      ["lte", "engine_cc", 2000],
      ["gte", "fiscal_hp", 4],
      ["lte", "fiscal_hp", 8],
    ])
      expect(calls).toContainEqual(filter);
  });
});
