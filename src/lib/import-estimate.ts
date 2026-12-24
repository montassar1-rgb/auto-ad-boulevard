// Simplified estimate of the taxes on a car imported into Tunisia. The visitor supplies the rates that
// depend on the exact vehicle; the customs office alone gives the amount really due.

export const IMPORT_ENERGIES = [
  { value: "essence", label: "Essence" },
  { value: "diesel", label: "Diesel" },
  { value: "hybride", label: "Hybride" },
  { value: "hybride-rechargeable", label: "Hybride rechargeable" },
  { value: "electrique", label: "Électrique" },
];

export const IMPORT_REGIMES = [
  { value: "commun", label: "Droit commun (totalité des taxes)" },
  { value: "fcr", label: "Retour définitif d’un Tunisien résidant à l’étranger (FCR)" },
];

/** VAT of 7 % for electric and plug-in hybrid cars, 19 % for the others. */
export function importVatRate(energy: string): number {
  return energy === "electrique" || energy === "hybride-rechargeable" ? 7 : 19;
}

/** Share of the taxes paid under the FCR partial exemption: 25 %, or 30 % above 2000 cm³ (2500 cm³ diesel). */
export function fcrShare(energy: string, engineCc: number): number {
  return engineCc > (energy === "diesel" ? 2500 : 2000) ? 0.3 : 0.25;
}

export type ImportInput = {
  price: number;
  /** Dinars for one unit of the price currency; 1 when the price is already in dinars. */
  exchangeRate: number;
  /** Transport and insurance to Tunisia, in dinars. */
  shipping: number;
  energy: string;
  engineCc: number;
  customsDutyRate: number;
  consumptionRate: number;
  regime: string;
};

export type ImportResult = {
  customsValue: number;
  customsDuty: number;
  consumptionDuty: number;
  vatRate: number;
  vat: number;
  fullTaxes: number;
  share: number;
  taxes: number;
  total: number;
};

export function estimateImport(input: ImportInput): ImportResult | null {
  const { price, exchangeRate, shipping, customsDutyRate, consumptionRate } = input;
  if (
    !(price > 0) ||
    !(exchangeRate > 0) ||
    !(shipping >= 0) ||
    !(customsDutyRate >= 0) ||
    !(consumptionRate >= 0) ||
    !(input.engineCc >= 0)
  )
    return null;
  const customsValue = price * exchangeRate + shipping;
  const customsDuty = (customsValue * customsDutyRate) / 100;
  const consumptionDuty = ((customsValue + customsDuty) * consumptionRate) / 100;
  const vatRate = importVatRate(input.energy);
  const vat = ((customsValue + customsDuty + consumptionDuty) * vatRate) / 100;
  const fullTaxes = customsDuty + consumptionDuty + vat;
  const share = input.regime === "fcr" ? fcrShare(input.energy, input.engineCc) : 1;
  const taxes = fullTaxes * share;
  return {
    customsValue,
    customsDuty,
    consumptionDuty,
    vatRate,
    vat,
    fullTaxes,
    share,
    taxes,
    total: customsValue + taxes,
  };
}
