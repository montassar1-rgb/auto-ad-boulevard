import { describe, expect, it } from "vitest";
import { replyParentId, reviewKey, reviewSchema } from "./new-car-reviews";

describe("avis sur les voitures neuves", () => {
  it("publie un commentaire sans note ni étoiles", () => {
    expect(reviewSchema.parse({ body: " Bon modèle " })).toEqual({ body: "Bon modèle" });
    expect(reviewSchema.parse({ rating: 5, body: "Bon modèle" })).toEqual({ body: "Bon modèle" });
  });
  it("rattache les réponses au commentaire initial", () => {
    expect(replyParentId({ id: "original", parent_id: null })).toBe("original");
    expect(replyParentId({ id: "reponse", parent_id: "original" })).toBe("original");
  });
  it("refuse les commentaires vides et trop longs", () => {
    expect(reviewSchema.safeParse({ body: " " }).success).toBe(false);
    expect(reviewSchema.safeParse({ body: "a".repeat(2001) }).success).toBe(false);
  });
  it("refuse les liens et numéros de téléphone", () => {
    for (const body of [
      "Voir https://exemple.tn",
      "Voir www.exemple.fr",
      "Consultez exemple.com",
      "Appelez +216 50 22 28 20",
      "71 806 100",
    ])
      expect(reviewSchema.safeParse({ body }).success).toBe(false);
    expect(
      reviewSchema.safeParse({ body: "Autonomie annoncée de 300 km et 4 places." }).success,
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
