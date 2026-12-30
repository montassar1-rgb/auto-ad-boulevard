import { describe, expect, it } from "vitest";
import {
  cleanKeyword,
  mergeEngines,
  formatPartPrice,
  isVin,
  normalizeVin,
  parsePartSearch,
  partFamilies,
  partFormSchema,
} from "@/lib/parts";

const valid = {
  category: "freinage",
  subcategory: "disque-de-frein",
  title: "Disques de frein avant",
  description: "Paire de disques ventilés, jamais montés.",
  condition: "neuf",
  reference: "DF4183",
  brand: "Peugeot",
  model: "208",
  year: "2019",
  vin: "vf3 ccyhz-pkt000123",
  price: "180",
  city: "Tunis",
  delegation: "",
  phone: "22 333 444",
};

describe("pièces détachées", () => {
  it("propose les versions du neuf dans leur ordre de création, puis les motorisations des annonces, sans doublon", () => {
    expect(mergeEngines(["1.2 PureTech  Active", "Allure"], ["Allure", "1.6 HDi 92 ch", ""])).toEqual([
      "1.2 PureTech Active",
      "Allure",
      "1.6 HDi 92 ch",
    ]);
  });

  it("accepte un VIN de 17 caractères sans I, O ni Q, quelle que soit la casse", () => {
    expect(normalizeVin("vf3 ccyhz-pkt000123")).toBe("VF3CCYHZPKT000123");
    expect(isVin("VF3CCYHZPKT000123")).toBe(true);
    expect(isVin("VF3CCYHZPKT00012")).toBe(false);
    expect(isVin("VF3CCYHZPKT00012O")).toBe(false);
  });

  it("enregistre les pièces neuves et d'occasion, avec un prix et un VIN facultatifs", () => {
    const part = partFormSchema.parse(valid);
    expect(part.vin).toBe("VF3CCYHZPKT000123");
    expect(part.price).toBe(180);
    expect(part.year).toBe(2019);
    const used = partFormSchema.parse({ ...valid, condition: "occasion", vin: "", price: "", year: "" });
    expect(used).toMatchObject({ condition: "occasion", vin: "", price: null, year: null });
    expect(partFormSchema.safeParse({ ...valid, condition: "reconditionne" }).success).toBe(false);
    expect(partFormSchema.safeParse({ ...valid, vin: "ABC" }).success).toBe(false);
  });

  it("ne garde pas un modèle sans marque", () => {
    expect(partFormSchema.parse({ ...valid, brand: "", model: "208" }).model).toBe("");
  });

  it("ne retient dans la recherche que les valeurs reconnues", () => {
    expect(
      parsePartSearch({
        categorie: "freinage",
        sous: "disque-de-frein",
        etat: "occasion",
        marque: "Peugeot",
        modele: "208",
        annee: "2019",
        ville: "Tunis",
        vin: "vf3ccyhzpkt000123",
        q: "DF4183",
        page: "2",
      }),
    ).toEqual({
      categorie: "freinage",
      sous: "disque-de-frein",
      etat: "occasion",
      marque: "Peugeot",
      modele: "208",
      annee: 2019,
      ville: "Tunis",
      vin: "VF3CCYHZPKT000123",
      q: "DF4183",
      page: 2,
    });
    expect(parsePartSearch({ sous: "disque-de-frein", modele: "208", etat: "x", vin: "123", delegation: "Carthage" })).toEqual({});
  });

  it("retire d'un mot-clé les caractères qui changeraient la recherche", () => {
    expect(cleanKeyword('  frein,(avant)"%*  ')).toBe("frein avant");
  });

  it("range les sous-catégories sous leur famille, dans l'ordre", () => {
    const families = partFamilies([
      { value: "disque-de-frein", label: "Disque de frein", parent: "freinage", position: 2 },
      { value: "freinage", label: "Freinage", parent: null, position: 2 },
      { value: "filtres", label: "Filtres", parent: null, position: 1 },
      { value: "etrier-de-frein", label: "Étrier de frein", parent: "freinage", position: 1 },
    ]);
    expect(families.map((f) => f.value)).toEqual(["filtres", "freinage"]);
    expect(families[1]?.children.map((c) => c.value)).toEqual(["etrier-de-frein", "disque-de-frein"]);
  });

  it("affiche « Prix sur demande » quand aucun prix n'est donné", () => {
    expect(formatPartPrice(null)).toBe("Prix sur demande");
    expect(formatPartPrice(1250)).toBe("1 250 DT");
  });

  it("ne garde une motorisation que pour un modèle précis", () => {
    expect(partFormSchema.parse({ ...valid, engine: "  1.2   PureTech 82 ch " }).engine).toBe("1.2 PureTech 82 ch");
    expect(partFormSchema.parse({ ...valid, model: "", engine: "1.2 PureTech" }).engine).toBe("");
    expect(partFormSchema.parse(valid).engine).toBe("");
  });

  it("cherche par marque et modèle des voitures d'occasion, sans motorisation", () => {
    expect(parsePartSearch({ marque: "Peugeot", modele: "208", moteur: "1.2 PureTech 82 ch" })).toEqual({
      marque: "Peugeot",
      modele: "208",
    });
    expect(parsePartSearch({ marque: "Peugeot", modele: "Golf" })).toEqual({ marque: "Peugeot" });
  });
});
