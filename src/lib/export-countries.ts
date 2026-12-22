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
  { value: "chine", label: "Chine", countries: ["Chine"] },
  { value: "coree", label: "Corée du Sud", countries: ["Corée du Sud"] },
  {
    value: "golfe",
    label: "Pays du Golfe",
    countries: ["Arabie saoudite", "Bahreïn", "Émirats arabes unis", "Koweït", "Oman", "Qatar"],
  },
] as const;

export const EXPORT_COUNTRIES: string[] = EXPORT_REGIONS.flatMap((r) => [...r.countries]);

export function countriesOfRegion(region: string): string[] {
  return [...(EXPORT_REGIONS.find((r) => r.value === region)?.countries ?? [])];
}
