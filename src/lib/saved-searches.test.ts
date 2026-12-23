import { describe, expect, it } from "vitest";
import { savedSearchCriteria, savedSearchName } from "./saved-searches";
describe("recherches enregistrées", () => {
  it("conserve les critères de recherche sans pagination ni tri", () => {
    expect(savedSearchCriteria({ marque: "Kia", ville: "Tunis", prixMax: 50000, page: 3, tri: "prix-croissant" })).toEqual({ marque: "Kia", ville: "Tunis", prixMax: 50000 });
  });
  it("conserve les critères électriques seulement pour une recherche électrique", () => {
    expect(savedSearchCriteria({ carburant: "diesel", batterie: "50" })).toEqual({ carburant: "diesel" });
    expect(savedSearchCriteria({ carburant: "electrique", batterie: "50" })).toEqual({ carburant: "electrique", batterie: "50" });
  });
  it("refuse un nom vide", () => { expect(savedSearchName.safeParse("   ").success).toBe(false); });
});
