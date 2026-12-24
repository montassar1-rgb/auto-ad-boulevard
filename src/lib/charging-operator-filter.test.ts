import { describe, expect, it, vi } from "vitest";

const { calls, chain } = vi.hoisted(() => {
  const calls: unknown[][] = [];
  const chain: Record<string, unknown> = {};
  for (const method of ["select", "eq", "like", "order"]) {
    chain[method] = (...args: unknown[]) => {
      calls.push([method, ...args]);
      return chain;
    };
  }
  chain["range"] = async (...args: unknown[]) => {
    calls.push(["range", ...args]);
    return { data: [], error: null, count: 0 };
  };
  return { calls, chain };
});
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => chain } }));
import { chargingStationsQueryOptions } from "./charging-stations";

describe("filtre des bornes par opérateur", () => {
  it("combine l’opérateur exact avec les autres filtres avant pagination", async () => {
    calls.length = 0;
    const fn = chargingStationsQueryOptions("Goulette", "Tunis", "La Goulette", 2, "BYD").queryFn;
    if (typeof fn !== "function") throw new Error("Recherche absente");
    await fn({} as Parameters<typeof fn>[0]);
    expect(calls).toContainEqual(["eq", "operator_name", "BYD"]);
    expect(calls).toContainEqual(["eq", "region", "Tunis"]);
    expect(calls).toContainEqual(["eq", "delegation", "La Goulette"]);
    expect(calls).toContainEqual(["like", "search_text", "%goulette%"]);
    expect(calls).toContainEqual(["range", 12, 23]);
    expect(calls.findIndex((call) => call[1] === "operator_name")).toBeLessThan(calls.findIndex((call) => call[0] === "range"));
  });
  it("ne restreint pas les lieux lorsque tous les opérateurs sont sélectionnés", async () => {
    calls.length = 0;
    const fn = chargingStationsQueryOptions().queryFn;
    if (typeof fn !== "function") throw new Error("Recherche absente");
    await fn({} as Parameters<typeof fn>[0]);
    expect(calls.some((call) => call[1] === "operator_name")).toBe(false);
  });
});