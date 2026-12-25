import { beforeEach, describe, expect, it, vi } from "vitest";

const { calls, state } = vi.hoisted(() => ({
  calls: [] as unknown[][],
  state: { batches: [] as { car_id: string; specs: Record<string, string> }[][], choices: [] as { brand: string; model: string }[][] },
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
        return { data: table === "new_car_versions" ? state.batches.shift() ?? [] : state.choices.shift() ?? [], error: null, count: 0 };
      };
      return chain;
    },
  },
}));
import { BATTERY_CAPACITIES, electricNewCarChoicesQueryOptions, featuredNewCarsQueryOptions, newCarChoicesQueryOptions, meetsBatteryCapacity, newCarsQueryOptions, parseNewCarSearch } from "./catalog";

describe("recherche du neuf par autonomie WLTP", () => {
  beforeEach(() => { calls.length = 0; state.batches = []; state.choices = []; });
  it("alimente la sélection de l’accueil depuis toutes les pages du catalogue", async () => {
    state.choices = [[{ brand: "Audi", model: "A3" }], [{ brand: "Isuzu", model: "DMAX" }]];
    const fn = featuredNewCarsQueryOptions.queryFn;
    if (typeof fn !== "function") throw new Error("Sélection absente");
    expect(await fn({} as Parameters<typeof fn>[0])).toEqual([{ brand: "Audi", model: "A3" }, { brand: "Isuzu", model: "DMAX" }]);
    expect(calls).toContainEqual(["new_cars", "order", "id"]);
    expect(calls).toContainEqual(["new_cars", "range", 1, 500]);
    expect(calls).toContainEqual(["new_cars", "range", 2, 501]);
  });
  it("lit toutes les marques enregistrées sans limiter au carburant électrique ni à la première page", async () => {
    state.choices = [[{ brand: "Isuzu", model: "DMAX" }], [{ brand: "Audi", model: "A3" }]];
    const fn = newCarChoicesQueryOptions.queryFn;
    if (typeof fn !== "function") throw new Error("Choix absents");
    expect(await fn({} as Parameters<typeof fn>[0])).toEqual([{ brand: "Isuzu", model: "DMAX" }, { brand: "Audi", model: "A3" }]);
    expect(calls).not.toContainEqual(["new_cars", "eq", "fuel", "electrique"]);
    expect(calls).toContainEqual(["new_cars", "range", 1, 500]);
    expect(calls).toContainEqual(["new_cars", "range", 2, 501]);
  });
  it("alimente les marques et modèles avec tous les modèles électriques enregistrés", async () => {
    state.choices = [[{ brand: "Kia", model: "EV3" }], [{ brand: "Kia", model: "EV9" }]];
    const fn = electricNewCarChoicesQueryOptions.queryFn;
    if (typeof fn !== "function") throw new Error("Choix absents");
    expect(await fn({} as Parameters<typeof fn>[0])).toEqual([{ brand: "Kia", model: "EV3" }, { brand: "Kia", model: "EV9" }]);
    expect(calls).toContainEqual(["new_cars", "eq", "fuel", "electrique"]);
    expect(calls).toContainEqual(["new_cars", "range", 1, 500]);
    expect(calls).toContainEqual(["new_cars", "range", 2, 501]);
  });
  it("conserve le modèle choisi et combine marque, modèle et énergie", async () => {
    const search = parseNewCarSearch({ marque: "Kia", modele: "EV3", carburant: "electrique" });
    expect(search).toEqual({ marque: "Kia", modele: "EV3", carburant: "electrique" });
    const fn = newCarsQueryOptions(search).queryFn;
    if (typeof fn !== "function") throw new Error("Recherche absente");
    await fn({} as Parameters<typeof fn>[0]);
    expect(calls).toContainEqual(["new_cars", "eq", "brand", "Kia"]);
    expect(calls).toContainEqual(["new_cars", "eq", "model", "EV3"]);
    expect(calls).toContainEqual(["new_cars", "eq", "fuel", "electrique"]);
    expect(parseNewCarSearch({ modele: "tous" })).toEqual({});
  });
  it.each([
    ["jusqua-40", "40", "40.1"],
    ["40-60", "60", "40"],
    ["60-80", "80", "60"],
    ["80-100", "100", "80"],
    ["plus-100", "100.1", "100"],
  ])("filtre la plage %s avec ses bornes", (range, included, excluded) => {
    expect(meetsBatteryCapacity({ batterie: included }, range)).toBe(true);
    expect(meetsBatteryCapacity({ batterie: excluded }, range)).toBe(false);
  });
  it("accepte les décimales et exclut les capacités absentes ou invalides", () => {
    expect(meetsBatteryCapacity({ batterie: "60,2 kWh" }, "60-80")).toBe(true);
    for (const batterie of ["", "0", "Non renseigné", "-", "60 ou 80"])
      expect(meetsBatteryCapacity({ batterie }, "60-80")).toBe(false);
    expect(meetsBatteryCapacity(null, "jusqua-40")).toBe(false);
  });
  it("valide les cinq plages uniquement pour la recherche électrique", () => {
    for (const { value } of BATTERY_CAPACITIES)
      expect(parseNewCarSearch({ carburant: "electrique", capaciteBatterie: value }))
        .toEqual({ carburant: "electrique", capaciteBatterie: value });
    expect(parseNewCarSearch({ carburant: "electrique", capaciteBatterie: "inconnu" })).toEqual({ carburant: "electrique" });
    expect(parseNewCarSearch({ carburant: "essence", capaciteBatterie: "40-60" })).toEqual({ carburant: "essence" });
  });
  it("filtre la capacité sans autre critère électrique", async () => {
    state.batches = [[
      { car_id: "petite", specs: { batterie: "38,88" } },
      { car_id: "grande", specs: { batterie: "60.2" } },
      { car_id: "absente", specs: {} },
    ]];
    const fn = newCarsQueryOptions({ carburant: "electrique", capaciteBatterie: "jusqua-40" }).queryFn;
    if (typeof fn !== "function") throw new Error("Recherche absente");
    await fn({} as Parameters<typeof fn>[0]);
    expect(calls).toContainEqual(["new_cars", "in", "id", ["petite"]]);
  });
  it("combine batterie, autonomie et recharge sur une même version", async () => {
    state.batches = [[
      { car_id: "croise", specs: { batterie: "60", autonomie_electrique: "300", recharge_dc: "30 min" } },
      { car_id: "croise", specs: { batterie: "80", autonomie_electrique: "600", recharge_dc: "30 min" } },
      { car_id: "valide", specs: { batterie: "60", autonomie_electrique: "600", recharge_dc: "30 min" } },
    ]];
    const fn = newCarsQueryOptions({ carburant: "electrique", capaciteBatterie: "40-60", autonomieMin: 500, typeRecharge: "dc" }).queryFn;
    if (typeof fn !== "function") throw new Error("Recherche absente");
    await fn({} as Parameters<typeof fn>[0]);
    expect(calls).toContainEqual(["new_cars", "in", "id", ["valide"]]);
  });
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