import { describe, expect, it } from "vitest";
import { blogFormSchema, newCarFormSchema, parseVersionLines, slugify } from "./catalog";

describe("voitures neuves et blog", () => {
  it("fabrique une adresse lisible à partir d'un nom", () => {
    expect(slugify("Citroën C3 Aircross")).toBe("citroen-c3-aircross");
    expect(slugify("  Neuf ou occasion : comment choisir ?")).toBe("neuf-ou-occasion-comment-choisir");
  });

  it("lit les versions écrites « Nom ; prix »", () => {
    expect(parseVersionLines("1.0 L Style ; 53500\n\n1.2 L GT Line BVA ; 61 900")).toEqual([
      { name: "1.0 L Style", price: 53500 },
      { name: "1.2 L GT Line BVA", price: 61900 },
    ]);
    expect(() => parseVersionLines("1.0 L Style")).toThrow();
    expect(() => parseVersionLines("1.0 L Style ; gratuit")).toThrow();
  });

  it("refuse une voiture neuve sans prix ou de marque inconnue", () => {
    const car = {
      brand: "Kia",
      model: "Picanto",
      body_type: "citadine",
      fuel: "essence",
      gearbox: "manuelle",
      price_from: "53500",
      engine: "1.0 L",
      power_hp: "",
      description: "",
      versions: "",
    };
    expect(newCarFormSchema.safeParse(car).success).toBe(true);
    expect(newCarFormSchema.safeParse({ ...car, price_from: "0" }).success).toBe(false);
    expect(newCarFormSchema.safeParse({ ...car, brand: "Inconnue" }).success).toBe(false);
  });

  it("refuse un article sans rubrique connue", () => {
    const post = {
      title: "Bien acheter une voiture",
      category: "conseils",
      excerpt: "Les points à vérifier avant de signer.",
      content: "Un texte d'article suffisamment long pour être publié.",
    };
    expect(blogFormSchema.safeParse(post).success).toBe(true);
    expect(blogFormSchema.safeParse({ ...post, category: "sport" }).success).toBe(false);
  });
});
