export const REPORT_REASONS = [
  { value: "arnaque", label: "Arnaque ou annonce frauduleuse" },
  { value: "prix", label: "Prix faux ou trompeur" },
  { value: "vendu", label: "Véhicule déjà vendu" },
  { value: "doublon", label: "Annonce en double" },
  { value: "contenu", label: "Photos ou texte inappropriés" },
  { value: "autre", label: "Autre problème" },
];

// Only another member's online listing can be reported.
export function canReportListing(userId: string | null, sellerId: string, status: string) {
  return status === "active" && userId !== sellerId;
}
