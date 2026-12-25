import { describe, expect, it } from "vitest";
import { randomSelection } from "./random-selection";

describe("sélection aléatoire de l’accueil", () => {
  it("sélectionne sans doublons et sans modifier les modèles du catalogue", () => {
    const cars = Array.from({ length: 20 }, (_, index) => index);
    const result = randomSelection(cars, 12, () => 0);
    expect(result).toHaveLength(12);
    expect(new Set(result).size).toBe(12);
    expect(cars).toEqual(Array.from({ length: 20 }, (_, index) => index));
    expect(result).not.toEqual(cars.slice(0, 12));
  });
  it("permet à un modèle situé en fin de catalogue d’être sélectionné", () => {
    expect(randomSelection(["Audi", "Isuzu", "Volvo"], 1, () => 0.4)).toEqual(["Volvo"]);
    expect(randomSelection(["Audi", "Isuzu", "Volvo"], 1, () => 0)).toEqual(["Isuzu"]);
  });
  it("accepte les petits catalogues et les catalogues vides", () => {
    expect(randomSelection(["Isuzu"], 12)).toEqual(["Isuzu"]);
    expect(randomSelection([], 12)).toEqual([]);
  });
});