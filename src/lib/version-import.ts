import { z } from "zod";

export function automobileVersionUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error("Indiquez un lien de version automobile.tn valide.");
  }
  if (
    url.protocol !== "https:" ||
    url.hostname !== "www.automobile.tn" ||
    url.port ||
    url.username ||
    url.password ||
    !/^\/fr\/neuf\/[a-z0-9-]+\/[a-z0-9.-]+\/[a-z0-9.-]+\/?$/.test(url.pathname)
  ) {
    throw new Error(
      "Collez le lien d’une version sur https://www.automobile.tn/fr/neuf, et non la page du catalogue.",
    );
  }
  url.search = "";
  url.hash = "";
  return url.href;
}

export const versionImportSchema = z.object({
  url: z.string().transform(automobileVersionUrl),
  brand: z.string().min(1).max(80),
  model: z.string().min(1).max(100),
  text: z.string().max(100_000, "Le texte est trop volumineux.").default(""),
});
export type ImportedVersion = {
  name: string;
  price: string;
  specs: Record<string, string>;
  equipment: Record<string, string[]>;
  sourceUrl: string;
  checkedAt: string;
  warnings: string[];
};
