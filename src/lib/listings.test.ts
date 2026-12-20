import { describe, expect, it } from "vitest";
import { formatPrice, listingFormSchema, parseListingSearch, profileFormSchema } from "./listings";

const valid = {
  title: "Peugeot 208 Active",
  brand: "Peugeot",
  model: "208",
  year: "2019",
  mileage: "68000",
  fuel: "essence",
  gearbox: "manuelle",
  price: "42500",
  city: "Tunis",
  phone: "+216 20 000 001",
  description: "",
};

describe("annonces", () => {
  it("accepte une annonce complète", () => {
    expect(listingFormSchema.safeParse(valid).success).toBe(true);
  });

  it("refuse un prix nul ou une marque inconnue", () => {
    expect(listingFormSchema.safeParse({ ...valid, price: "0" }).success).toBe(false);
    expect(listingFormSchema.safeParse({ ...valid, brand: "Inconnue" }).success).toBe(false);
  });

  it("n'accepte que les comptes particulier ou garage", () => {
    const base = { display_name: "Garage Test", phone: "71000000", city: "Sfax" };
    expect(profileFormSchema.safeParse({ ...base, account_type: "garage" }).success).toBe(true);
    expect(profileFormSchema.safeParse({ ...base, account_type: "particulier" }).success).toBe(
      true,
    );
    expect(profileFormSchema.safeParse({ ...base, account_type: "admin" }).success).toBe(false);
  });

  it("ignore les filtres inconnus dans l'adresse", () => {
    expect(parseListingSearch({ vendeur: "garage", marque: "Xyz", page: "abc" })).toEqual({
      vendeur: "garage",
    });
  });

  it("affiche le prix en dinars", () => {
    expect(formatPrice(42500)).toBe("42 500 DT");
  });

  it("conserve les critères de recherche avancée dans l’adresse", () => {
    expect(
      parseListingSearch({
        boite: "automatique",
        ville: " Tunis ",
        anneeMin: "2020",
        kmMax: "80000",
        prixMin: "20000",
        prixMax: "60000",
        tri: "prix-croissant",
      }),
    ).toEqual({
      boite: "automatique",
      ville: "Tunis",
      anneeMin: 2020,
      kmMax: 80000,
      prixMin: 20000,
      prixMax: 60000,
      tri: "prix-croissant",
    });
    expect(
      parseListingSearch({ boite: "inconnue", kmMax: "-2", prixMin: "abc", tri: "inconnu" }),
    ).toEqual({});
  });
});
