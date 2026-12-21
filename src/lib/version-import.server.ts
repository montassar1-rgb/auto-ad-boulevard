import { parseHTML } from "linkedom";
import { automobileVersionUrl, type ImportedVersion } from "./version-import";

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const fields: Record<string, string[]> = {
  disponibilite: ["Disponibilité"],
  carrosserie: ["Carrosserie"],
  places: ["Nombre de places"],
  portes: ["Nombre de portes"],
  garantie: ["Garantie"],
  garantie_batterie: ["Garantie batterie"],
  energie: ["Energie"],
  moteurs_electriques: ["Nombre de moteurs électriques"],
  batterie: ["Batterie"],
  type_batterie: ["Type de batterie"],
  moteur: ["Moteur"],
  cylindree: ["Cylindrée"],
  cylindres: ["Nombre de cylindres"],
  puissance: ["Puissance (ch.din)", "Puissance"],
  puissance_fiscale: ["Puissance fiscale"],
  couple: ["Couple"],
  boite: ["Boîte", "Boîte de vitesses"],
  rapports: ["Nombre de rapports", "Rapports"],
  transmission: ["Transmission"],
  longueur: ["Longueur"],
  largeur: ["Largeur"],
  hauteur: ["Hauteur"],
  empattement: ["Empattement"],
  coffre: ["Volume du coffre"],
  coffre_max: ["Volume du coffre maximal"],
  reservoir: ["Réservoir"],
  poids: ["Poids à vide"],
  acceleration: ["0-100 km/h", "0 à 100 km/h"],
  vitesse_max: ["Vitesse maxi", "Vitesse maximale"],
  autonomie_electrique: ["Autonomie électrique (WLTP)"],
  conso_urbaine: ["Consommation urbaine", "En ville"],
  conso_extra_urbaine: ["Consommation extra-urbaine", "Sur route"],
  conso_mixte: ["Consommation mixte", "Mixte"],
  co2: ["Emission CO2", "Émissions de CO₂", "Émissions CO2"],
  borne_recharge: ["Borne de recharge"],
  conso_electrique: ["Consommation électrique (WLTP)"],
  recharge_max_ac: ["Capacité de recharge maximale (AC)"],
  recharge_ac: ["Temps de recharge normale (AC)"],
  recharge_dc: ["Temps de recharge rapide (DC)"],
};
const groups: Record<string, string> = {
  [norm("Équipements de sécurité")]: "securite",
  [norm("Aides à la conduite")]: "conduite",
  [norm("Équipements extérieurs")]: "exterieur",
  [norm("Audio et communication")]: "multimedia",
  [norm("Équipements intérieurs")]: "confort",
  [norm("Équipements fonctionnels")]: "fonctionnels",
};
const technical = new Set(
  [
    "Caractéristiques",
    "Motorisation",
    "Transmission",
    "Dimensions",
    "Performances",
    "Consommation",
  ].map(norm),
);
const units: Record<string, RegExp> = {
  cylindree: /\s*cm[³3]$/i,
  puissance: /\s*ch$/i,
  puissance_fiscale: /\s*CV$/i,
  longueur: /\s*mm$/i,
  largeur: /\s*mm$/i,
  hauteur: /\s*mm$/i,
  empattement: /\s*mm$/i,
  coffre: /\s*l$/i,
  coffre_max: /\s*l$/i,
  reservoir: /\s*l$/i,
  poids: /\s*kg$/i,
  acceleration: /\s*s$/i,
  vitesse_max: /\s*km\/h$/i,
  autonomie_electrique: /\s*km$/i,
  conso_electrique: /\s*kWh\/100\s*km$/i,
  recharge_max_ac: /\s*kW$/i,
  couple: /\s*Nm\b/i,
  conso_urbaine: /\s*l\/100\s*km$/i,
  conso_extra_urbaine: /\s*l\/100\s*km$/i,
  conso_mixte: /\s*l\/100\s*km$/i,
  co2: /\s*g\/km$/i,
};
const keyFor = (label: string) =>
  Object.entries(fields).find(([, labels]) => labels.some((l) => norm(l) === norm(label)))?.[0];

export function parseAutomobileVersion(
  content: string,
  url: string,
  brand: string,
  model: string,
  html: boolean,
): ImportedVersion {
  const sourceUrl = automobileVersionUrl(url);
  const path = new URL(sourceUrl).pathname.split("/");
  if (norm(path[3] ?? "") !== norm(brand) || norm(path[4] ?? "") !== norm(model))
    throw new Error(
      "Ce lien appartient à un autre modèle. Ouvrez d’abord les fiches du modèle correspondant.",
    );
  const result: ImportedVersion = {
    name: "",
    price: "",
    specs: {},
    equipment: {},
    sourceUrl,
    checkedAt: new Date().toISOString(),
    warnings: [],
  };
  const assign = (section: string, label: string, value: string) => {
    const group = groups[norm(section)];
    if (group) {
      if (label) (result.equipment[group] ??= []).push(value ? `${label} : ${value}` : label);
    } else {
      const key = keyFor(label);
      if (key && value && technical.has(norm(section)))
        result.specs[key] = value.replace(units[key] ?? /$^/, "").trim();
    }
  };
  let priceText = content;
  if (html) {
    const { document } = parseHTML(content);
    const title = document.querySelector(".page-title");
    result.name = clean(title?.querySelector("span")?.textContent ?? "");
    const mainTitle = clean(title?.textContent ?? "");
    if (mainTitle && !norm(mainTitle).startsWith(norm(`${brand} ${model}`)))
      throw new Error("La page reçue ne correspond pas au modèle choisi.");
    priceText = document.querySelector("title")?.textContent ?? "";
    for (const table of document.querySelectorAll("table")) {
      const section = clean(table.querySelector("thead th")?.textContent ?? "");
      for (const row of table.querySelectorAll("tbody tr"))
        assign(
          section,
          clean(row.querySelector("th")?.textContent ?? ""),
          clean(row.querySelector("td")?.textContent ?? ""),
        );
    }
  } else {
    const lines = content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    let section = "";
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i] ?? "";
      const cells = raw
        .replace(/^\|/, "")
        .replace(/\|$/, "")
        .split(/(?<!\\)\||\t/)
        .map((s) => clean(s.replace(/\\\|/g, "|")));
      const first = (cells[0] ?? "").replace(/^#+\s*/, "");
      if (technical.has(norm(first)) || groups[norm(first)]) {
        section = first;
        continue;
      }
      if (cells.every((cell) => /^[:\s-]*$/.test(cell))) continue;
      if (
        section &&
        (/^#+\s/.test(raw) ||
          /^(Modèles similaires|Vos commentaires|Derniers commentaires|Contacter|Agences)/i.test(
            first,
          ))
      )
        break;
      if (cells.length >= 2) {
        assign(section, first, cells.slice(1).join(" | "));
        continue;
      }
      if (!section) {
        const fullTitle = first.replace(/^Fiche technique\s*/i, "");
        if (norm(fullTitle).startsWith(norm(`${brand} ${model}`)))
          result.name = fullTitle
            .replace(
              new RegExp(
                `^${brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s+${model.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*`,
                "i",
              ),
              "",
            )
            .trim();
        continue;
      }
      const next = lines[i + 1] ?? "";
      if (keyFor(first) && !groups[norm(section)]) {
        if (next && !keyFor(next) && !technical.has(norm(next)) && !groups[norm(next)]) {
          assign(section, first, clean(next));
          i++;
        }
      } else if (groups[norm(section)]) assign(section, first, "");
    }
  }
  const price = priceText.match(/([\d][\d\s\u00a0\u202f]*)\s*DT/i)?.[1];
  result.price = price?.replace(/\s/g, "") ?? "";
  if (Object.keys(result.specs).length < 2)
    throw new Error(
      "La fiche technique n’a pas pu être lue. Copiez son texte complet dans le champ de secours.",
    );
  if (!result.name) {
    result.name = (path[5] ?? "").replace(/-/g, " ");
    result.warnings.push("Nom déduit du lien : vérifiez l’intitulé exact de la version.");
  }
  if (!result.price) result.warnings.push("Prix introuvable : renseignez-le avant d’enregistrer.");
  result.warnings.push(
    "Vérifiez les valeurs et équipements avant d’enregistrer. Les photos ne sont pas importées.",
  );
  return result;
}

export async function fetchAutomobileVersion(url: string): Promise<string> {
  const validated = automobileVersionUrl(url);
  let response: Response;
  try {
    response = await fetch(validated, { redirect: "error", headers: { Accept: "text/html" } });
  } catch {
    throw new Error("Automobile.tn n’a pas pu être consulté. Utilisez le texte collé en secours.");
  }
  if (!response.ok)
    throw new Error(
      `Automobile.tn n’a pas fourni la fiche (code ${response.status}). Utilisez le texte collé en secours.`,
    );
  if (!response.headers.get("content-type")?.includes("text/html"))
    throw new Error("Automobile.tn n’a pas fourni une page lisible. Utilisez le texte collé.");
  const reader = response.body?.getReader();
  if (!reader) throw new Error("La page automobile.tn est vide.");
  const decoder = new TextDecoder();
  let text = "",
    size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 1_000_000)
        throw new Error("La page est trop volumineuse. Utilisez le texte de la fiche uniquement.");
      text += decoder.decode(value, { stream: true });
    }
    return text + decoder.decode();
  } finally {
    await reader.cancel();
  }
}
