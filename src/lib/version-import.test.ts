import { describe, expect, it, vi } from "vitest";
import { automobileVersionUrl } from "./version-import";
import { fetchAutomobileVersion, parseAutomobileVersion } from "./version-import.server";

const URL = "https://www.automobile.tn/fr/neuf/byd/dolphin-surf/38.88-kwh";
const page = `<title>Prix BYD Dolphin Surf 38.88 KWH neuve - 51 900 DT</title><h3 class="page-title">BYD Dolphin Surf<span>38.88 KWH</span></h3>
<table><thead><tr><th>Motorisation</th></tr></thead><tbody><tr><th>Energie</th><td>Electrique</td></tr><tr><th>Batterie</th><td>38.88 kWh</td></tr><tr><th>Puissance (ch.din)</th><td>75 ch</td></tr></tbody></table>
<table><thead><tr><th>Consommation</th></tr></thead><tbody><tr><th>Consommation électrique (WLTP)</th><td>13.5 kWh/100 km</td></tr><tr><th>Temps de recharge rapide (DC)</th><td>30 minutes</td></tr></tbody></table>
<table><thead><tr><th>Équipements de sécurité</th></tr></thead><tbody><tr><th>ABS</th><td></td></tr><tr><th>Airbags</th><td>Frontaux | Rideaux</td></tr></tbody></table><img src="https://example.com/photo.jpg">`;

describe("Import des versions automobile.tn", () => {
  it("accepte uniquement une URL HTTPS de version et retire recherche et ancre", () => {
    expect(automobileVersionUrl(URL + "?x=1#photos")).toBe(URL);
    for (const url of [
      "https://www.automobile.tn/fr/neuf",
      "http://www.automobile.tn/fr/neuf/byd/dolphin-surf/38.88-kwh",
      "https://evil.test/fr/neuf/byd/dolphin-surf/38.88-kwh",
      "https://www.automobile.tn:444/fr/neuf/byd/dolphin-surf/38.88-kwh",
      "https://user@www.automobile.tn/fr/neuf/byd/dolphin-surf/38.88-kwh",
    ])
      expect(() => automobileVersionUrl(url)).toThrow();
  });
  it("importe les champs électriques sans dupliquer les unités ni reprendre les photos", () => {
    const result = parseAutomobileVersion(page, URL, "BYD", "Dolphin Surf", true);
    expect(result.name).toBe("38.88 KWH");
    expect(result.price).toBe("51900");
    expect(result.specs).toMatchObject({
      energie: "Electrique",
      batterie: "38.88 kWh",
      puissance: "75",
      conso_electrique: "13.5",
      recharge_dc: "30 minutes",
    });
    expect(result.equipment["securite"]).toEqual(["ABS", "Airbags : Frontaux | Rideaux"]);
    expect(result).not.toHaveProperty("image_url");
    expect(result.sourceUrl).toBe(URL);
  });
  it("refuse d’affecter une fiche à un autre modèle", () => {
    expect(() => parseAutomobileVersion(page, URL, "Kia", "Picanto", true)).toThrow("autre modèle");
  });
  it("lit le texte collé et laisse le prix absent à compléter", () => {
    const result = parseAutomobileVersion(
      "BYD Dolphin Surf 38.88 KWH\nMotorisation\nEnergie\nElectrique\nBatterie\n38.88 kWh\nConsommation\nTemps de recharge rapide (DC)\n30 minutes",
      URL,
      "BYD",
      "Dolphin Surf",
      false,
    );
    expect(result.name).toBe("38.88 KWH");
    expect(result.price).toBe("");
    expect(result.specs["recharge_dc"]).toBe("30 minutes");
    expect(result.warnings.join(" ")).toContain("Prix introuvable");
  });
  it("lit un tableau Markdown en gardant les détails des équipements", () => {
    const result = parseAutomobileVersion(
      "BYD Dolphin Surf 38.88 KWH\n51 900 DT\n| Motorisation |\n| Energie | Electrique |\n| Batterie | 38.88 kWh |\n| Équipements de sécurité |\n| --- |\n| Airbags | Frontaux \\| Rideaux |\n### Modèles similaires\nVoiture sans rapport",
      URL,
      "BYD",
      "Dolphin Surf",
      false,
    );
    expect(result.equipment["securite"]).toEqual(["Airbags : Frontaux | Rideaux"]);
  });
  it("n’invente pas de fiche pour une page vide ou un blocage", () => {
    expect(() =>
      parseAutomobileVersion("<h1>Access denied</h1>", URL, "BYD", "Dolphin Surf", true),
    ).toThrow("n’a pas pu être lue");
  });
  it("interdit les redirections du site et signale un refus sans relais", async () => {
    const mock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("Forbidden", { status: 403 }));
    try {
      await expect(fetchAutomobileVersion(URL)).rejects.toThrow("code 403");
      expect(mock).toHaveBeenCalledWith(URL, expect.objectContaining({ redirect: "error" }));
    } finally {
      mock.mockRestore();
    }
  });
});
