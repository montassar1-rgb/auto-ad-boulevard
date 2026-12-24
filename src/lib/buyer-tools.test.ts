import { describe, expect, it } from "vitest";
import { simulateFinance } from "./finance";
import { estimateImport, fcrShare, importVatRate } from "./import-estimate";
import { valuationFromPrices } from "./valuation";
import { canRequestPromotion, isPromoted } from "./promotions";
import { parseCompareIds, toggleCompared } from "./compare";

describe("simulateur de crédit", () => {
  it("calcule la mensualité d’un crédit à mensualités constantes", () => {
    const r = simulateFinance({ price: 40000, deposit: 10000, months: 60, annualRate: 10 });
    expect(r?.financed).toBe(30000);
    expect(r?.monthly).toBeCloseTo(637.41, 2);
    expect(r?.cost).toBeCloseTo(637.41 * 60 - 30000, 0);
  });
  it("répartit simplement le montant sans intérêt et refuse un apport qui couvre le prix", () => {
    expect(simulateFinance({ price: 40000, deposit: 10000, months: 60, annualRate: 0 })?.monthly).toBe(500);
    expect(simulateFinance({ price: 40000, deposit: 40000, months: 60, annualRate: 10 })).toBeNull();
  });
  it("réduit la mensualité d’un leasing avec valeur résiduelle", () => {
    const loan = simulateFinance({ price: 40000, deposit: 10000, months: 60, annualRate: 10 });
    const lease = simulateFinance({ price: 40000, deposit: 10000, months: 60, annualRate: 10, residualPercent: 10 });
    expect(lease?.residual).toBe(4000);
    expect(lease?.monthly ?? 0).toBeLessThan(loan?.monthly ?? 0);
    expect(simulateFinance({ price: 40000, deposit: 10000, months: 60, annualRate: 0, residualPercent: 10 })?.monthly).toBeCloseTo(26000 / 60, 6);
  });
});

describe("frais d’importation", () => {
  const base = { price: 10000, exchangeRate: 3, shipping: 2000, engineCc: 1400, customsDutyRate: 0, regime: "commun" };
  it("applique la TVA à 7 % aux électriques et hybrides rechargeables, 19 % aux autres", () => {
    expect(importVatRate("electrique")).toBe(7);
    expect(importVatRate("hybride-rechargeable")).toBe(7);
    expect(importVatRate("essence")).toBe(19);
  });
  it("cumule droit de consommation puis TVA sur la valeur en douane", () => {
    const r = estimateImport({ ...base, energy: "essence", consumptionRate: 63 });
    expect(r?.customsValue).toBe(32000);
    expect(r?.consumptionDuty).toBeCloseTo(20160, 6);
    expect(r?.vat).toBeCloseTo(52160 * 0.19, 6);
    expect(r?.total).toBeCloseTo(32000 + 20160 + 52160 * 0.19, 6);
  });
  it("ne fait payer que 25 % des taxes en FCR, 30 % au-delà de 2000 cm³ essence ou 2500 cm³ diesel", () => {
    expect(fcrShare("essence", 2000)).toBe(0.25);
    expect(fcrShare("essence", 2001)).toBe(0.3);
    expect(fcrShare("diesel", 2500)).toBe(0.25);
    expect(fcrShare("diesel", 2501)).toBe(0.3);
    const full = estimateImport({ ...base, energy: "essence", consumptionRate: 63 });
    const fcr = estimateImport({ ...base, energy: "essence", consumptionRate: 63, regime: "fcr" });
    expect(fcr?.taxes).toBeCloseTo((full?.taxes ?? 0) / 4, 6);
  });
});

describe("estimation indicative", () => {
  it("donne la médiane et la fourchette des annonces comparables", () => {
    expect(valuationFromPrices([30000, 20000, 40000, 50000, 60000])).toEqual({ count: 5, low: 30000, median: 40000, high: 50000 });
  });
  it("ne donne aucune estimation avec moins de trois annonces", () => {
    expect(valuationFromPrices([30000, 20000])).toBeNull();
  });
});

describe("mise en avant", () => {
  it("s’arrête à sa date de fin", () => {
    const now = Date.parse("2026-12-24T00:00:00Z");
    expect(isPromoted("2026-12-25T00:00:00Z", now)).toBe(true);
    expect(isPromoted("2026-12-23T00:00:00Z", now)).toBe(false);
    expect(isPromoted(null, now)).toBe(false);
  });
  it("est réservée aux annonces en ligne des professionnels", () => {
    expect(canRequestPromotion("garage", "active")).toBe(true);
    expect(canRequestPromotion("export", "active")).toBe(true);
    expect(canRequestPromotion("particulier", "active")).toBe(false);
    expect(canRequestPromotion("garage", "pending")).toBe(false);
  });
});

describe("comparateur d’occasions", () => {
  const a = "11111111-1111-4111-8111-111111111111";
  const b = "22222222-2222-4222-8222-222222222222";
  const c = "33333333-3333-4333-8333-333333333333";
  const d = "44444444-4444-4444-8444-444444444444";
  it("compare au plus trois annonces distinctes", () => {
    expect(parseCompareIds(`${a},${a},x,${b},${c},${d}`)).toEqual([a, b, c]);
    expect(toggleCompared([a, b, c], d)).toBeNull();
    expect(toggleCompared([a, b], c)).toEqual([a, b, c]);
    expect(toggleCompared([a, b], a)).toEqual([b]);
  });
});
