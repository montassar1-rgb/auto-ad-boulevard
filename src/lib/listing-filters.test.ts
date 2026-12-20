import { describe, expect, it, vi } from "vitest";

const { calls, chain } = vi.hoisted(() => {
  const calls: unknown[][] = [];
  const chain: Record<string, unknown> = {};
  for (const method of ["select", "eq", "gte", "lte", "ilike", "order", "or"]) {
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
