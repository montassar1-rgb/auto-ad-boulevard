import { describe, expect, it } from "vitest";
import { reviewKey, reviewSchema } from "./new-car-reviews";

describe("avis sur les voitures neuves", () => {
  it("accepte une note entière de 1 à 5 avec un commentaire", () => {
    for (const rating of [1, 2, 3, 4, 5])
      expect(reviewSchema.parse({ rating, body: " Bon modèle " })).toEqual({
        rating,
        body: "Bon modèle",
      });
    for (const rating of [0, 6, 2.5])
      expect(reviewSchema.safeParse({ rating, body: "Bon modèle" }).success).toBe(false);
  });
  it("refuse les commentaires vides et trop longs", () => {
    expect(reviewSchema.safeParse({ rating: 4, body: " " }).success).toBe(false);
    expect(reviewSchema.safeParse({ rating: 4, body: "a".repeat(2001) }).success).toBe(false);
  });
  it("refuse les liens et numéros de téléphone", () => {
    for (const body of [
      "Voir https://exemple.tn",
      "Voir www.exemple.fr",
      "Consultez exemple.com",
      "Appelez +216 50 22 28 20",
      "71 806 100",
    ])
      expect(reviewSchema.safeParse({ rating: 4, body }).success).toBe(false);
    expect(
      reviewSchema.safeParse({ rating: 4, body: "Autonomie annoncée de 300 km et 4 places." })
        .success,
    ).toBe(true);
  });
  it("sépare les avis du modèle de ceux de chaque version", () => {
    expect(reviewKey({ carId: "bako" })).not.toEqual(
      reviewKey({ carId: "bako", versionId: "wave" }),
    );
    expect(reviewKey({ carId: "bako", versionId: "wave" })).not.toEqual(
      reviewKey({ carId: "bako", versionId: "autre" }),
    );
  });
});
