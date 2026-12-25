import { beforeEach, describe, expect, it, vi } from "vitest";

const { calls, state } = vi.hoisted(() => ({
  calls: [] as unknown[][],
  state: { batches: [] as { car_id: string; specs: Record<string, string> }[][] },
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => {
      const chain: Record<string, unknown> = {};
      for (const method of ["select", "eq", "gte", "lte", "in", "order"]) {
        chain[method] = (...args: unknown[]) => {
          calls.push([table, method, ...args]);
          return chain;
        };
      }
      chain["range"] = async (...args: unknown[]) => {
        calls.push([table, "range", ...args]);
        return { data: table === "new_car_versions" ? state.batches.shift() ?? [] : [], error: null, count: 0 };
      };
      return chain;
    },
  },
}));
import { newCarsQueryOptions } from "./catalog";

describe("recherche du neuf par autonomie WLTP", () => {
  beforeEach(() => { calls.length = 0; state.batches = []; });
  it("combine autonomie et recharge sur une même version, sans croiser deux versions", async () => {
    state.batches = [[
      { car_id: "croise", specs: { autonomie_electrique: "600", recharge_ac: "6 heures" } },
      { car_id: "croise", specs: { autonomie_electrique: "300", recharge_dc: "30 minutes" } },
      { car_id: "valide", specs: { autonomie_electrique: "600", recharge_dc: "30 minutes" } },
    ]];
    const fn = newCarsQueryOptions({ carburant: "electrique", autonomieMin: 500, typeRecharge: "dc" }).queryFn;
    if (typeof fn !== "function") throw new Error("Recherche absente");
    await fn({} as Parameters<typeof fn>[0]);
    expect(calls).toContainEqual(["new_cars", "in", "id", ["valide"]]);
  });
  it("filtre la recharge même sans seuil d’autonomie", async () => {
    state.batches = [[
      { car_id: "ac", specs: { recharge_ac: "6 heures" } },
      { car_id: "dc", specs: { recharge_dc: "30 minutes" } },
    ]];
    const fn = newCarsQueryOptions({ carburant: "electrique", typeRecharge: "rapide" }).queryFn;
    if (typeof fn !== "function") throw new Error("Recherche absente");
    await fn({} as Parameters<typeof fn>[0]);
    expect(calls).toContainEqual(["new_cars", "in", "id", ["dc"]]);
  });
  it("lit toutes les versions avant de paginer les modèles et combine les critères", async () => {
    state.batches = [
      [{ car_id: "court", specs: { autonomie_electrique: "70" } }],
      [{ car_id: "long", specs: { autonomie_electrique: "400" } },
       { car_id: "long", specs: { autonomie_electrique: "500" } },
       { car_id: "nedc", specs: { autonomie_electrique_nedc: "600" } }],
    ];
    const fn = newCarsQueryOptions({ carburant: "electrique", autonomieMin: 400, marque: "Kia", prixMax: 150000, page: 2 }).queryFn;
    if (typeof fn !== "function") throw new Error("Recherche absente");
    await fn({} as Parameters<typeof fn>[0]);
    expect(calls).toContainEqual(["new_cars", "in", "id", ["long"]]);
    expect(calls).toContainEqual(["new_cars", "range", 24, 47]);
    expect(calls).toContainEqual(["new_car_versions", "range", 1, 500]);
    expect(calls).toContainEqual(["new_car_versions", "range", 4, 503]);
    expect(calls).toContainEqual(["new_car_versions", "eq", "new_cars.brand", "Kia"]);
    expect(calls).toContainEqual(["new_cars", "lte", "price_from", 150000]);
    expect(calls.findIndex((c) => c[0] === "new_cars" && c[1] === "in"))
      .toBeLessThan(calls.findIndex((c) => c[0] === "new_cars" && c[1] === "range"));
  });
  it("ne renvoie aucun modèle quand aucune version ne renseigne le seuil WLTP", async () => {
    state.batches = [[{ car_id: "nedc", specs: { autonomie_electrique_nedc: "600" } }]];
    const fn = newCarsQueryOptions({ carburant: "electrique", autonomieMin: 400 }).queryFn;
    if (typeof fn !== "function") throw new Error("Recherche absente");
    expect(await fn({} as Parameters<typeof fn>[0])).toEqual({ items: [], count: 0 });
    expect(calls.some((c) => c[0] === "new_cars" && c[1] === "range")).toBe(false);
  });
  it("laisse la recherche thermique inchangée", async () => {
    const fn = newCarsQueryOptions({ carburant: "essence" }).queryFn;
    if (typeof fn !== "function") throw new Error("Recherche absente");
    await fn({} as Parameters<typeof fn>[0]);
    expect(calls.some((c) => c[0] === "new_car_versions")).toBe(false);
  });
});