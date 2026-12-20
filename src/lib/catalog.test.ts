import { describe, expect, it } from "vitest";
import {
  blogFormSchema,
  filledSpecSections,
  newCarFormSchema,
  parseNewCarSearch,
  parseVersionForm,
  parseVersionLines,
  slugify,
} from "./catalog";

describe("voitures neuves et blog", () => {
  it("conserve le concessionnaire avec les autres filtres", () => {
    expect(
      parseNewCarSearch({ concessionnaire: "City Car", marque: "Kia", carburant: "essence" }),
    ).toEqual({ concessionnaire: "City Car", marque: "Kia", carburant: "essence" });
    expect(parseNewCarSearch({ concessionnaire: "Inconnu" })).toEqual({});
  });
  it("conserve les filtres du neuf sans les critères d’occasion", () => {
    expect(
      parseNewCarSearch({
        marque: "Kia",
        categorie: "citadine",
        carburant: "essence",
        boite: "manuelle",
        prixMin: "50000",
        prixMax: "70000",
        tri: "prix-decroissant",
        ville: "Tunis",
      }),
    ).toEqual({
      marque: "Kia",
      categorie: "citadine",
      carburant: "essence",
      boite: "manuelle",
      prixMin: 50000,
      prixMax: 70000,
      tri: "prix-decroissant",
    });
    expect(parseNewCarSearch({ categorie: "inconnue", prixMax: "-1" })).toEqual({});
  });
  it("fabrique une adresse lisible à partir d'un nom", () => {
    expect(slugify("Citroën C3 Aircross")).toBe("citroen-c3-aircross");
    expect(slugify("  Neuf ou occasion : comment choisir ?")).toBe(
      "neuf-ou-occasion-comment-choisir",
    );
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
      dealer_name: "City Car",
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
    expect(newCarFormSchema.safeParse({ ...car, dealer_name: "" }).success).toBe(false);
    expect(newCarFormSchema.safeParse({ ...car, dealer_name: "Inconnu" }).success).toBe(false);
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

  it("lit la fiche complète d'une version", () => {
    const version = parseVersionForm({
      name: " 1.0 L Style ",
      price: "53 500",
      spec_puissance: "67",
      spec_boite: " Manuelle ",
      spec_couple: "",
      equip_securite: "ABS\n\n  Airbags frontaux \n",
      equip_confort: "",
    });
    expect(version).toEqual({
      name: "1.0 L Style",
      slug: "1-0-l-style",
      price: 53500,
      specs: { puissance: "67", boite: "Manuelle" },
      equipment: { securite: ["ABS", "Airbags frontaux"] },
    });
    expect(() => parseVersionForm({ name: "", price: "53500" })).toThrow();
    expect(() => parseVersionForm({ name: "Style", price: "0" })).toThrow();
    expect(() => parseVersionForm({ name: "Style", price: "gratuit" })).toThrow();
  });

  it("n'affiche que les lignes renseignées, avec leur unité", () => {
    expect(filledSpecSections({ puissance: "67", boite: "Manuelle", inconnu: "x" })).toEqual([
      { title: "Motorisation", rows: [{ key: "puissance", label: "Puissance", value: "67 ch" }] },
      {
        title: "Transmission",
        rows: [{ key: "boite", label: "Boîte de vitesses", value: "Manuelle" }],
      },
    ]);
    expect(filledSpecSections(null)).toEqual([]);
  });
});
