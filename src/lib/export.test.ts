import { describe, expect, it } from "vitest";
import { parseExportSearch } from "./export";
import { EXPORT_COUNTRIES, countriesOfRegion } from "./export-countries";
import { formatPrice, listingFormSchema, profileFormSchema } from "./listings";

const profile = { display_name: "Euro Cars", phone: "+49 30 000 000", city: "Berlin" };
const listing = {
  title: "BYD Dolphin neuve",
  brand: "BYD",
  model: "Dolphin",
  year: "2026",
  mileage: "0",
  fuel: "electrique",
  gearbox: "automatique",
  price: "18000",
  city: "Shenzhen",
  phone: "+86 755 000 000",
  description: "",
};

describe("voiture export", () => {
  it("couvre l’Europe, la Chine et les pays du Golfe", () => {
    expect(countriesOfRegion("europe")).toContain("Allemagne");
    expect(countriesOfRegion("chine")).toEqual(["Chine"]);
    expect(countriesOfRegion("golfe")).toContain("Émirats arabes unis");
    expect(EXPORT_COUNTRIES).not.toContain("Tunisie");
  });

  it("exige un pays autorisé pour un compte professionnel export", () => {
    const type = { ...profile, account_type: "export" };
    expect(profileFormSchema.safeParse(type).success).toBe(false);
    expect(profileFormSchema.safeParse({ ...type, country: "Tunisie" }).success).toBe(false);
    expect(profileFormSchema.parse({ ...type, country: "Allemagne" }).country).toBe("Allemagne");
  });

  it("autorise la Corée du Sud pour les professionnels export et la recherche", () => {
    expect(EXPORT_COUNTRIES).toContain("Corée du Sud");
    expect(countriesOfRegion("coree")).toEqual(["Corée du Sud"]);
    expect(profileFormSchema.parse({ ...profile, account_type: "export", country: "Corée du Sud" }).country).toBe("Corée du Sud");
    expect(parseExportSearch({ region: "coree", pays: "Corée du Sud" })).toEqual({
      region: "coree",
      pays: "Corée du Sud",
    });
    expect(parseExportSearch({ pays: "Corée du Sud" })).toEqual({ pays: "Corée du Sud" });
    expect(parseExportSearch({ region: "europe", pays: "Corée du Sud" })).toEqual({ region: "europe" });
  });

  it("n’enregistre aucun pays pour un particulier ou un professionnel tunisien", () => {
    const parsed = profileFormSchema.parse({
      ...profile,
      account_type: "garage",
      country: "Allemagne",
    });
    expect(parsed.country).toBeNull();
  });

  it("accepte neuf ou occasion et les trois monnaies, occasion en dinars par défaut", () => {
    expect(listingFormSchema.parse(listing)).toMatchObject({
      condition: "occasion",
      currency: "TND",
    });
    expect(
      listingFormSchema.parse({ ...listing, condition: "neuf", currency: "EUR" }),
    ).toMatchObject({ condition: "neuf", currency: "EUR" });
    expect(listingFormSchema.safeParse({ ...listing, condition: "accidente" }).success).toBe(false);
    expect(listingFormSchema.safeParse({ ...listing, currency: "GBP" }).success).toBe(false);
  });

  it("affiche le prix dans la monnaie de l’annonce", () => {
    expect(formatPrice(18000)).toBe("18 000 DT");
    expect(formatPrice(18000, "EUR")).toBe("18 000 €");
    expect(formatPrice(18000, "USD")).toBe("18 000 $");
  });

  it("écarte un pays hors région et un budget sans monnaie", () => {
    expect(parseExportSearch({ region: "golfe", pays: "France" })).toEqual({ region: "golfe" });
    expect(parseExportSearch({ pays: "Chine", etat: "neuf", prixMax: "20000" })).toEqual({
      pays: "Chine",
      etat: "neuf",
    });
    expect(parseExportSearch({ devise: "EUR", prixMax: "20000" })).toEqual({
      devise: "EUR",
      prixMax: 20000,
    });
  });
});
