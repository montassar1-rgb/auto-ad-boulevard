import { describe, expect, it } from "vitest";
import {
  LISTING_DEFAULTS,
  MAX_LISTING_YEAR,
  formatPrice,
  listingFormSchema,
  parseListingSearch,
  profileFormSchema,
  signupProfileFormSchema,
  isServiceAccount,
  sellerNeedsProfessionalApproval,
  rankSimilarListings,
  sellerCanToggleSold,
  type Listing,
} from "./listings";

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
  it("conserve seulement une délégation appartenant à la ville sélectionnée", () => {
    expect(parseListingSearch({ ville: "Tunis", delegation: "La Marsa" })).toEqual({
      ville: "Tunis",
      delegation: "La Marsa",
    });
    expect(parseListingSearch({ ville: "Ariana", delegation: "La Marsa" })).toEqual({
      ville: "Ariana",
    });
    expect(parseListingSearch({ delegation: "La Marsa" })).toEqual({});
  });
  it("enregistre la délégation facultative et refuse une autre ville", () => {
    expect(listingFormSchema.parse({ ...valid, delegation: "La Marsa" }).delegation).toBe(
      "La Marsa",
    );
    expect(listingFormSchema.parse(valid).delegation).toBeNull();
    expect(
      listingFormSchema.safeParse({ ...valid, city: "Ariana", delegation: "La Marsa" }).success,
    ).toBe(false);
  });
  it("saisit batterie et recharge uniquement sur une occasion électrique", () => {
    const details = {
      battery: " 60 kWh ",
      recharge_ac: "7 h 30",
      recharge_dc: "30 min (10 à 80 %)",
    };
    expect(listingFormSchema.parse({ ...valid, ...details, fuel: "electrique" })).toMatchObject({
      ...details,
      battery: "60 kWh",
    });
    expect(listingFormSchema.parse({ ...valid, ...details })).toMatchObject({
      battery: null,
      recharge_ac: null,
      recharge_dc: null,
    });
    expect(listingFormSchema.parse({ ...valid, fuel: "electrique" })).toMatchObject({
      battery: null,
      recharge_ac: null,
      recharge_dc: null,
    });
  });
  it("conserve les filtres électriques dans l’adresse sans les appliquer aux autres carburants", () => {
    const details = { batterie: " 60 kWh ", recharge_ac: "7 h", recharge_dc: "30 min" };
    expect(parseListingSearch({ ...details, carburant: "electrique", marque: "Renault" })).toEqual({
      ...details,
      batterie: "60 kWh",
      carburant: "electrique",
      marque: "Renault",
    });
    expect(parseListingSearch({ ...details, carburant: "essence" })).toEqual({
      carburant: "essence",
    });
    expect(parseListingSearch({ carburant: "electrique", batterie: " ", recharge_ac: 30 })).toEqual(
      { carburant: "electrique" },
    );
  });
  it("laisse le vendeur basculer seulement une annonce validée entre en ligne et vendue", () => {
    expect(sellerCanToggleSold("active")).toBe(true);
    expect(sellerCanToggleSold("sold")).toBe(true);
    expect(sellerCanToggleSold("pending")).toBe(false);
    expect(sellerCanToggleSold("rejected")).toBe(false);
    expect(sellerCanToggleSold("suspended")).toBe(false);
  });

  it("accepte une annonce complète", () => {
    expect(listingFormSchema.safeParse(valid).success).toBe(true);
  });

  it("affiche le téléphone par défaut et permet de le masquer sur une annonce", () => {
    expect(listingFormSchema.parse(valid).phone_visible).toBe(true);
    expect(listingFormSchema.parse({ ...valid, phone_visible: "true" }).phone_visible).toBe(true);
    expect(listingFormSchema.parse({ ...valid, phone_visible: "false" }).phone_visible).toBe(false);
  });

  it("applique les valeurs par défaut sans accepter une année trop future", () => {
    expect(
      listingFormSchema.parse({
        ...valid,
        fuel: undefined,
        gearbox: undefined,
        year: String(MAX_LISTING_YEAR),
      }),
    ).toMatchObject({ ...LISTING_DEFAULTS, year: MAX_LISTING_YEAR });
    expect(
      listingFormSchema.safeParse({ ...valid, year: String(MAX_LISTING_YEAR + 1) }).success,
    ).toBe(false);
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
    // Service accounts are their own family, chosen at sign-up as individual or professional.
    expect(profileFormSchema.safeParse({ ...base, account_type: "service_particulier" }).success).toBe(true);
    expect(profileFormSchema.safeParse({ ...base, account_type: "service_pro" }).success).toBe(true);
    expect(isServiceAccount("service_pro")).toBe(true);
    expect(isServiceAccount("garage")).toBe(false);
  });

  it("ignore les filtres inconnus dans l'adresse", () => {
    expect(parseListingSearch({ vendeur: "garage", marque: "Xyz", page: "abc" })).toEqual({
      vendeur: "garage",
    });
  });

  it("autorise la demande professionnelle à l’inscription", () => {
    const base = { display_name: "Vendeur Test", phone: "71000000", city: "Sfax" };
    expect(signupProfileFormSchema.safeParse({ ...base, account_type: "garage" }).success).toBe(true);
    expect(signupProfileFormSchema.safeParse({ ...base, account_type: "particulier" }).success).toBe(true);
    expect(signupProfileFormSchema.safeParse({ ...base, account_type: "export", country: "France" }).success).toBe(true);
    expect(profileFormSchema.safeParse({ ...base, account_type: "garage" }).success).toBe(true);
  });

  it("exige l’approbation avant le dépôt des professionnels et des vendeurs export", () => {
    expect(sellerNeedsProfessionalApproval("garage", false)).toBe(true);
    expect(sellerNeedsProfessionalApproval("garage", true)).toBe(false);
    expect(sellerNeedsProfessionalApproval("particulier", false)).toBe(false);
    expect(sellerNeedsProfessionalApproval("export", false)).toBe(true);
    expect(sellerNeedsProfessionalApproval("export", true)).toBe(false);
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

describe("critères d’occasion", () => {
  it("accepte Compact à la saisie et dans la recherche de carrosserie", () => {
    expect(listingFormSchema.parse({ ...valid, body_type: "compact" }).body_type).toBe("compact");
    expect(parseListingSearch({ carrosserie: "compact" })).toEqual({ carrosserie: "compact" });
  });
  it("enregistre les nouveaux critères sans inventer les valeurs absentes", () => {
    const parsed = listingFormSchema.parse({
      ...valid,
      color: "Bleu",
      body_type: "berline",
      engine_cc: "1598",
      fiscal_hp: "7",
    });
    expect(parsed).toMatchObject({
      color: "Bleu",
      body_type: "berline",
      engine_cc: 1598,
      fiscal_hp: 7,
    });
    expect(listingFormSchema.parse(valid)).toMatchObject({
      color: null,
      body_type: null,
      engine_cc: null,
      fiscal_hp: null,
    });
  });
  it("refuse les valeurs mécaniques invalides et les options inconnues", () => {
    for (const values of [
      { engine_cc: "-1" },
      { engine_cc: "1.5" },
      { fiscal_hp: "201" },
      { color: "inconnue" },
      { body_type: "inconnue" },
    ]) {
      expect(listingFormSchema.safeParse({ ...valid, ...values }).success).toBe(false);
    }
  });
  it("conserve modèle, couleur, carrosserie et intervalles dans l’adresse", () => {
    expect(
      parseListingSearch({
        modele: " 208 ",
        couleur: "Bleu",
        carrosserie: "berline",
        anneeMax: "2024",
        kmMin: "20000",
        cylindreeMin: "1000",
        cylindreeMax: "2000",
        puissanceMin: "4",
        puissanceMax: "8",
      }),
    ).toEqual({
      modele: "208",
      couleur: "Bleu",
      carrosserie: "berline",
      anneeMax: 2024,
      kmMin: 20000,
      cylindreeMin: 1000,
      cylindreeMax: 2000,
      puissanceMin: 4,
      puissanceMax: 8,
    });
    expect(
      parseListingSearch({
        couleur: "inconnue",
        carrosserie: "inconnue",
        cylindreeMin: -1,
        puissanceMax: "abc",
      }),
    ).toEqual({});
  });
});

describe("annonces similaires", () => {
  const base: Listing = {
    id: "current",
    ref: 1,
    featured_until: null,
    urgent_until: null,
    user_id: "seller",
    condition: "occasion",
    currency: "TND",
    origin_country: null,
    seller_type: "particulier",
    seller_name: "Test",
    phone: "71000000",
    phone_visible: true,
    city: "Tunis",
    delegation: null,
    title: "Peugeot 208",
    brand: "Peugeot",
    model: "208",
    year: 2020,
    mileage: 50000,
    fuel: "essence",
    gearbox: "manuelle",
    price: 40000,
    description: "",
    images: [],
    status: "active",
    created_at: "2026-01-01",
    color: null,
    body_type: "citadine",
    engine_cc: null,
    fiscal_hp: null,
    battery: null,
    recharge_ac: null,
    recharge_dc: null,
  };
  it("privilégie le même modèle puis les voitures proches sans doublons ni annonces vendues", () => {
    const same = { ...base, id: "same", price: 45000 };
    const brand = { ...base, id: "brand", model: "308", body_type: "berline" };
    const nearby = { ...base, id: "nearby", brand: "Renault", model: "Clio" };
    const unrelated = {
      ...base,
      id: "unrelated",
      brand: "BMW",
      model: "X5",
      body_type: "suv",
      price: 100000,
    };
    expect(
      rankSimilarListings(base, [
        base,
        nearby,
        brand,
        same,
        same,
        unrelated,
        { ...same, id: "sold", status: "sold" },
      ]).map((i) => i.id),
    ).toEqual(["same", "brand", "nearby"]);
  });
  it("limite le carrousel à huit résultats et accepte l’absence de correspondance", () => {
    expect(
      rankSimilarListings(
        base,
        Array.from({ length: 12 }, (_, i) => ({ ...base, id: String(i) })),
      ),
    ).toHaveLength(8);
    expect(rankSimilarListings(base, [])).toEqual([]);
  });
});

describe("marques et modèles", () => {
  it("propose les modèles de la marque choisie, et seulement ceux-là", async () => {
    const { BRANDS, modelsForBrand } = await import("./vehicle-models");
    expect(modelsForBrand("Peugeot")).toContain("208");
    expect(modelsForBrand("Peugeot")).not.toContain("Clio");
    expect(modelsForBrand("Renault")).toContain("Clio");
    expect(modelsForBrand("Autre")).toEqual([]);
    expect(modelsForBrand(undefined)).toEqual([]);
    for (const brand of BRANDS.filter((b) => b !== "Autre"))
      expect(modelsForBrand(brand).length, brand).toBeGreaterThan(0);
  });
  it("inclut les modèles tunisiens ajoutés et leurs marques", async () => {
    const { modelsForBrand } = await import("./vehicle-models");
    expect(modelsForBrand("Peugeot")).toContain("Traveller");
    expect(modelsForBrand("Toyota")).toContain("bZ4X");
    expect(modelsForBrand("Volkswagen")).toContain("Golf 8");
    expect(modelsForBrand("Chery")).toContain("Tiggo 9 PHEV");
    expect(modelsForBrand("Xpeng")).toContain("P7+");
    expect(modelsForBrand("Abarth")).toEqual(["500"]);
    expect(modelsForBrand("Hummer")).toEqual(["H3"]);
    expect(modelsForBrand("Soueast")).toEqual(["DX3"]);
  });
  it("ne filtre pas sur le modèle quand « Tous » est choisi", () => {
    expect(parseListingSearch({ marque: "Peugeot", modele: "tous" })).toEqual({
      marque: "Peugeot",
    });
    expect(parseListingSearch({ marque: "Peugeot", modele: 208 })).toEqual({
      marque: "Peugeot",
      modele: "208",
    });
    expect(parseListingSearch({ marque: "Peugeot", modele: "208" })).toEqual({
      marque: "Peugeot",
      modele: "208",
    });
  });
});
