import { describe, expect, it } from "vitest";
import {
  professionalDetailsSchema,
  parseProfessionalSearch,
  validateProfessionalLogo,
} from "./professionals";
describe("fiche professionnelle", () => {
  it("exige une adresse complète lors de l’enregistrement de la fiche", () => {
    expect(professionalDetailsSchema.safeParse({ full_address: "" }).success).toBe(false);
    expect(
      professionalDetailsSchema.parse({ full_address: " 12 rue de Tunis, 1000 Tunis " }),
    ).toEqual({ full_address: "12 rue de Tunis, 1000 Tunis" });
  });
  it("limite les logos à 2 Mo et aux formats images acceptés", () => {
    expect(() =>
      validateProfessionalLogo(new File(["ok"], "logo.png", { type: "image/png" })),
    ).not.toThrow();
    expect(() =>
      validateProfessionalLogo(new File(["ok"], "logo.svg", { type: "image/svg+xml" })),
    ).toThrow();
    expect(() =>
      validateProfessionalLogo(
        new File([new Uint8Array(2 * 1024 * 1024 + 1)], "logo.jpg", { type: "image/jpeg" }),
      ),
    ).toThrow();
  });
  it("conserve les recherches par nom et ville dans l’adresse de la page", () => {
    expect(parseProfessionalSearch({ q: " Auto ", ville: " Tunis ", page: "2" })).toEqual({
      q: "Auto",
      ville: "Tunis",
      page: 2,
    });
    expect(parseProfessionalSearch({ page: -1 })).toEqual({});
  });
});
