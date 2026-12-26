import { describe, expect, it } from "vitest";
import {
  SERVICE_CATEGORIES,
  parseServiceSearch,
  serviceCategoryFormSchema,
  serviceCategoryLabel,
  serviceFormSchema,
  whatsappLink,
} from "@/lib/services";

const valid = {
  category: "lavage-entretien",
  title: "Lavage complet à domicile",
  description: "Nettoyage intérieur et extérieur de votre voiture.",
  city: "Tunis",
  delegation: "Carthage",
  address: "",
  phone: "22 333 444",
};

describe("services auto", () => {
  it("propose les neuf catégories de la rubrique", () => {
    expect(SERVICE_CATEGORIES.map((c) => c.label)).toEqual([
      "Diagnostic & Inspection Automobile",
      "Pièces de rechange",
      "Import Voiture",
      "Lavage & Entretien",
      "Carrosserie & Peinture",
      "Pneus et jantes",
      "Assurance et leasing",
      "Mécanique & Électrique",
      "Location de voitures",
    ]);
  });

  it("filtre par catégorie, ville et délégation", () => {
    expect(
      parseServiceSearch({ categorie: "pneus-jantes", ville: "Tunis", delegation: "Carthage", page: "2" }),
    ).toEqual({ categorie: "pneus-jantes", ville: "Tunis", delegation: "Carthage", page: 2 });
  });

  it("ignore une délégation sans ville ou d'une autre ville, et les valeurs inconnues", () => {
    expect(parseServiceSearch({ delegation: "Carthage" })).toEqual({});
    expect(parseServiceSearch({ ville: "Sfax", delegation: "Carthage" })).toEqual({ ville: "Sfax" });
    expect(parseServiceSearch({ categorie: "Catégorie invalide!", ville: "Paris", page: "0" })).toEqual({});
  });

  it("accepte une nouvelle catégorie dont l'identifiant est valide", () => {
    expect(parseServiceSearch({ categorie: "depannage-urgence" })).toEqual({
      categorie: "depannage-urgence",
    });
  });

  it("accepte une annonce de service complète et rend la délégation facultative", () => {
    expect(serviceFormSchema.parse(valid).delegation).toBe("Carthage");
    expect(serviceFormSchema.parse({ ...valid, delegation: "" }).delegation).toBeNull();
  });

  it("refuse une catégorie inconnue, une délégation d'une autre ville et un téléphone invalide", () => {
    expect(serviceFormSchema.safeParse({ ...valid, category: "Catégorie inconnue!" }).success).toBe(false);
    expect(serviceFormSchema.safeParse({ ...valid, city: "Sfax" }).success).toBe(false);
    expect(serviceFormSchema.safeParse({ ...valid, phone: "abc" }).success).toBe(false);
    expect(serviceFormSchema.safeParse({ ...valid, description: "Trop court" }).success).toBe(false);
  });

  it("valide l'ajout d'une catégorie et affiche son nom enregistré", () => {
    expect(
      serviceCategoryFormSchema.parse({ label: "Dépannage", description: "", position: "10" }),
    ).toEqual({ label: "Dépannage", description: "", position: 10 });
    expect(
      serviceCategoryLabel("depannage", [
        { value: "depannage", label: "Dépannage", description: "", position: 10 },
      ]),
    ).toBe("Dépannage");
  });

  it("construit le lien WhatsApp avec l'indicatif tunisien", () => {
    expect(whatsappLink("22 333 444")).toBe("https://wa.me/21622333444");
    expect(whatsappLink("+216 22 333 444")).toBe("https://wa.me/21622333444");
  });
});
