import { describe, expect, it } from "vitest";
import { inlineParts, plainText } from "@/lib/blog-content";
import { articleJsonLd } from "@/lib/seo";

describe("liens dans le texte d'un article", () => {
  it("transforme [texte](/chemin) en lien vers une page du site", () => {
    expect(inlineParts("Voir la [rubrique Électrique](/neuf?carburant=electrique) de Sayara.")).toEqual([
      { text: "Voir la " },
      { text: "rubrique Électrique", href: "/neuf?carburant=electrique" },
      { text: " de Sayara." },
    ]);
  });
  it("laisse en texte simple les liens vers un autre site", () => {
    for (const text of ["[ici](https://exemple.com)", "[ici](//exemple.com)", "[ici](javascript:alert(1))"])
      expect(inlineParts(text).some((part) => part.href)).toBe(false);
  });
  it("retire le balisage pour le texte brut", () => {
    expect(plainText("Les [annonces](/annonces) du jour")).toBe("Les annonces du jour");
  });
});

describe("données structurées d'un article", () => {
  const base = { title: "T", description: "D", path: "/blog/t", publishedAt: "2026-12-29T00:00:00Z" };
  it("déclare la photo de couverture stockée sur le site avec une adresse complète", () => {
    const data = articleJsonLd({ ...base, image: "/__l5e/assets-v1/x/photo.webp" });
    expect(data["image"]).toEqual(["https://sayara.tn/__l5e/assets-v1/x/photo.webp"]);
    expect(data["dateModified"]).toBe(base.publishedAt);
  });
  it("n'invente pas de photo quand l'article n'en a pas", () => {
    expect(articleJsonLd({ ...base, image: "" })["image"]).toBeUndefined();
  });
});
