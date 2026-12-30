import { describe, expect, it } from "vitest";
import {
  idFromParam,
  listingKeyFromParam,
  listingParam,
  pathWithSearch,
  seoHead,
  slugParam,
  vehicleJsonLd,
} from "@/lib/seo";

const ID = "e7358e40-77ff-4dba-af7f-cf8417db885b";

describe("adresses des annonces", () => {
  it("termine l'adresse par le numéro court de l'annonce", () => {
    const param = listingParam({ title: "Volkswagen Passat 1.6 TDI Bluemotion année 2010", ref: 1042 });
    expect(param).toBe("volkswagen-passat-1-6-tdi-bluemotion-annee-2010-1042");
    expect(listingKeyFromParam(param)).toBe("1042");
    expect(listingKeyFromParam("1042")).toBe("1042");
  });
  it("retrouve l'annonce d'un ancien lien à identifiant long", () => {
    expect(listingKeyFromParam(`volkswagen-passat-annee-2010-${ID}`)).toBe(ID);
    expect(listingKeyFromParam(ID)).toBe(ID);
  });
});

describe("adresses lisibles", () => {
  it("place le titre avant l'identifiant et retrouve l'identifiant", () => {
    const param = slugParam("Renault Clio 4 — Très bon état !", ID);
    expect(param).toBe(`renault-clio-4-tres-bon-etat-${ID}`);
    expect(idFromParam(param)).toBe(ID);
  });
  it("garde les anciens liens sans titre", () => {
    expect(idFromParam(ID)).toBe(ID);
    expect(slugParam("!!!", ID)).toBe(ID);
  });
});

describe("balises de page", () => {
  it("utilise sayara.tn pour l'adresse canonique et og:url", () => {
    const head = seoHead({ title: "T", description: "D", path: pathWithSearch("/neuf", { marque: "Audi" }) });
    expect(head.links).toEqual([{ rel: "canonical", href: "https://sayara.tn/neuf?marque=Audi" }]);
    expect(head.meta).toContainEqual({ property: "og:url", content: "https://sayara.tn/neuf?marque=Audi" });
  });
  it("donne l'image de partage Sayara aux pages sans photo et garde la photo des autres", () => {
    const og = (image?: string) =>
      seoHead({ title: "T", description: "D", path: "/", image }).meta.find(
        (m) => "property" in m && m.property === "og:image",
      );
    expect(og()).toMatchObject({ content: expect.stringMatching(/^https:\/\/sayara\.tn\/.+sayara-partage\.jpg$/) });
    expect(og("https://exemple.tn/clio.jpg")).toMatchObject({ content: "https://exemple.tn/clio.jpg" });
    expect(og("/__l5e/couverture.webp")).toMatchObject({ content: "https://sayara.tn/__l5e/couverture.webp" });
  });
  it("ne laisse pas un texte de vendeur fermer la balise de données", () => {
    const head = seoHead({ title: "T", description: "D", path: "/", jsonLd: [{ name: "</script><script>x" }] });
    expect(head.scripts[0]?.children).not.toContain("</script>");
  });
});

describe("données véhicule", () => {
  it("publie le prix, la monnaie et le kilométrage d'une occasion", () => {
    const data = vehicleJsonLd({
      name: "Clio", path: "/annonces/x", brand: "Renault", model: "Clio", price: 35000, currency: "TND",
      images: [], year: 2019, mileage: 80000, used: true,
    }) as { offers: Record<string, unknown>; mileageFromOdometer: { value: number }; image?: unknown };
    expect(data.offers["price"]).toBe(35000);
    expect(data.offers["priceCurrency"]).toBe("TND");
    expect(data.mileageFromOdometer.value).toBe(80000);
    expect(data.image).toBeUndefined();
  });
});
