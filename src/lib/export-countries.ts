/** Countries export sellers ship from; the database enforces the same list on profiles. */
export const EXPORT_REGIONS = [
  {
    value: "europe",
    label: "Europe",
    countries: [
      "Allemagne",
      "Autriche",
      "Belgique",
      "Bulgarie",
      "Croatie",
      "Danemark",
      "Espagne",
      "Finlande",
      "France",
      "Grèce",
      "Hongrie",
      "Irlande",
      "Italie",
      "Luxembourg",
      "Norvège",
      "Pays-Bas",
      "Pologne",
      "Portugal",
      "République tchèque",
      "Roumanie",
      "Royaume-Uni",
      "Slovaquie",
      "Slovénie",
      "Suède",
      "Suisse",
    ],
  },
  { value: "chine", label: "China", countries: ["Chine"] },
  { value: "coree", label: "South Korea", countries: ["Corée du Sud"] },
  {
    value: "golfe",
    label: "Gulf countries",
    countries: ["Arabie saoudite", "Bahreïn", "Émirats arabes unis", "Koweït", "Oman", "Qatar"],
  },
] as const;

export const EXPORT_COUNTRIES: string[] = EXPORT_REGIONS.flatMap((r) => [...r.countries]);

// Labels only: the original values must match profile validation and listing filters.
const COUNTRY_LABELS: Record<string, string> = {
  Allemagne: "Germany", Autriche: "Austria", Belgique: "Belgium", Bulgarie: "Bulgaria",
  Croatie: "Croatia", Danemark: "Denmark", Espagne: "Spain", Finlande: "Finland",
  "Grèce": "Greece", Hongrie: "Hungary", Irlande: "Ireland", Italie: "Italy",
  "Norvège": "Norway", "Pays-Bas": "Netherlands", Pologne: "Poland",
  "République tchèque": "Czech Republic", Roumanie: "Romania", "Royaume-Uni": "United Kingdom",
  Slovaquie: "Slovakia", "Slovénie": "Slovenia", "Suède": "Sweden", Suisse: "Switzerland",
  Chine: "China", "Corée du Sud": "South Korea", "Arabie saoudite": "Saudi Arabia",
  "Bahreïn": "Bahrain", "Émirats arabes unis": "United Arab Emirates", "Koweït": "Kuwait",
};

export function countryLabel(country: string): string {
  return COUNTRY_LABELS[country] ?? country;
}

export function countriesOfRegion(region: string): string[] {
  return [...(EXPORT_REGIONS.find((r) => r.value === region)?.countries ?? [])];
}
