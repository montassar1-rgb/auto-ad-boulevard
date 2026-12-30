/** The reasons offered on the site's « Signaler cette annonce »; the server refuses any other value. */
export const REPORT_REASONS = [
  { value: "arnaque", label: "Arnaque ou annonce frauduleuse" },
  { value: "prix", label: "Prix faux ou trompeur" },
  { value: "vendu", label: "Véhicule déjà vendu" },
  { value: "doublon", label: "Annonce en double" },
  { value: "contenu", label: "Photos ou texte inappropriés" },
  { value: "autre", label: "Autre problème" },
] as const;
