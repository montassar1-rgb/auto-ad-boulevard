import { describe, expect, it } from "vitest";
import { DEALERS, searchDealers } from "./dealers";

describe("recherche par concessionnaires", () => {
  it("retrouve Syllectum Cars & Trucks pour les modèles Sinotruk importés", () => {
    expect(searchDealers("Sinotruk").map((d) => d.name)).toEqual(["Syllectum Cars & Trucks"]);
  });

  it("retrouve TransVet pour les modèles BAIC importés", () => {
    expect(searchDealers("BAIC").map((d) => d.name)).toEqual(["TransVet"]);
  });
  it("retrouve Alpha Hyundai Motor pour Genesis", () => {
    expect(searchDealers("Genesis").map((d) => d.name)).toEqual(["Alpha Hyundai Motor"]);
  });
  it("retrouve Automobiles Zouari pour les modèles Maxus importés", () => {
    expect(searchDealers("Maxus").map((d) => d.name)).toEqual(["Automobiles Zouari"]);
  });
  it("retrouve les concessionnaires par leur nom sans distinguer accents et casse", () => {
    expect(searchDealers("BEN JEMAA").map((d) => d.name)).toEqual(["Ben Jemâa Motors S.A."]);
  });
  it("retrouve le concessionnaire de la marque choisie dans la source", () => {
    expect(searchDealers("kia").map((d) => d.name)).toEqual(["City Car"]);
    expect(searchDealers("renault").map((d) => d.name)).toEqual(["ARTES RENAULT Tunisie"]);
  });
  it("affiche tous les concessionnaires sans recherche et aucun pour une recherche inconnue", () => {
    expect(searchDealers("")).toHaveLength(DEALERS.length);
    expect(searchDealers("introuvable-xyz")).toEqual([]);
  });
});
