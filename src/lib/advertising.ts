import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export const AD_PLACEMENTS = [
  { id: "home", label: "Accueil", description: "Entre les voitures neuves et les dernières annonces." },
  { id: "used_list", label: "Liste des occasions", description: "Après les quatre premières annonces, séparée des filtres." },
  { id: "new_list", label: "Liste des voitures neuves et électriques", description: "Après les quatre premiers modèles." },
  { id: "export_list", label: "Liste Voiture Export", description: "Après les quatre premières annonces réelles." },
  { id: "model", label: "Page modèle neuf", description: "Après les versions et avant les commentaires." },
  { id: "version", label: "Fiche technique", description: "Après les caractéristiques et avant les commentaires." },
  { id: "blog", label: "Article du blog", description: "À la fin du texte de chaque article." },
  { id: "home_bottom", label: "Accueil — bas de page", description: "À la fin de l’accueil, après les sections de contenu." },
  { id: "used_list_bottom", label: "Liste des occasions — bas de liste", description: "Après la pagination, uniquement au-delà de quatre annonces pour espacer les publicités." },
  { id: "new_list_bottom", label: "Liste des voitures neuves — bas de liste", description: "Après la pagination, uniquement au-delà de quatre modèles, électriques compris." },
  { id: "export_list_bottom", label: "Liste Voiture Export — bas de liste", description: "Après la pagination, uniquement au-delà de quatre annonces réelles." },
  { id: "model_middle", label: "Page modèle neuf — entre les informations", description: "Entre la présentation et les versions, loin des coordonnées et du bouton Comparer." },
  { id: "version_middle", label: "Fiche technique — entre les rubriques", description: "Entre les caractéristiques et les équipements, lorsque les deux sont renseignés." },
  { id: "blog_middle", label: "Article du blog — milieu du texte", description: "Au milieu des articles d’au moins 600 mots et six paragraphes de texte." },
] as const;
export type AdPlacementId = (typeof AD_PLACEMENTS)[number]["id"];
export type Advertisement = Tables<"advertising_placements">;
export type AdvertisingSettings = Tables<"advertising_settings">;

export const analyticsSettingsSchema = z.object({
  google_analytics_id: z.string().trim().regex(/^(?:G-[A-Z0-9]+)?$/, "Indiquez un identifiant Google Analytics au format G-… ou laissez le champ vide pour désactiver le suivi."),
});

export function safeAdvertisingUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password;
  } catch { return false; }
}
const optionalUrl = z.string().trim().max(2000).refine(
  (value) => !value || safeAdvertisingUrl(value), "Indiquez un lien HTTPS valide, sans identifiants de connexion.",
);
export const advertisingSettingsSchema = z.object({
  publisher_id: z.string().trim().regex(/^(?:ca-pub-\d{16})?$/, "Indiquez l’identifiant ca-pub- suivi de 16 chiffres."),
  consent_published: z.boolean(),
}).refine((value) => !value.consent_published || Boolean(value.publisher_id), "Renseignez d’abord votre identifiant éditeur.");
export const advertisementSchema = z.object({
  enabled: z.boolean(),
  provider: z.enum(["partner", "adsense"]),
  ad_slot: z.string().trim().regex(/^(?:\d{1,20})?$/, "Le numéro du bloc AdSense doit contenir uniquement des chiffres."),
  image_url: optionalUrl,
  target_url: optionalUrl,
  alt_text: z.string().trim().max(160),
}).superRefine((value, ctx) => {
  if (!value.enabled) return;
  const valid = value.provider === "adsense" ? Boolean(value.ad_slot) : Boolean(value.image_url && value.target_url && value.alt_text);
  if (!valid) ctx.addIssue({ code: "custom", message: value.provider === "adsense" ? "Renseignez le numéro du bloc avant de l’activer." : "Renseignez l’image, le lien et le texte alternatif avant d’activer la bannière." });
});

// Imported snippets are data, never HTML or JavaScript to execute.
export function extractAdSenseCode(code: string) {
  if (code.length > 20000) throw new Error("Le code dépasse 20 000 caractères.");
  const publishers = [...new Set(code.match(/ca-pub-\d{16}(?!\d)/g) ?? [])];
  const slots = [...new Set([...code.matchAll(/data-ad-slot\s*=\s*["'](\d{1,20})["']/g)].map((match) => match[1]))];
  if (publishers.length !== 1 || slots.length > 1) throw new Error("Collez le code d’un seul bloc Google AdSense, avec son identifiant éditeur.");
  const publisher = publishers[0];
  if (!publisher) throw new Error("Identifiant AdSense introuvable.");
  return { publisher_id: publisher, ad_slot: slots[0] ?? "" };
}

export const advertisingSettingsQueryOptions = queryOptions({
  queryKey: ["advertising", "settings"],
  queryFn: async () => {
    const { data, error } = await supabase.from("advertising_settings").select("*").eq("id", true).single();
    if (error) throw new Error("Les réglages publicitaires n’ont pas pu être chargés.");
    return data;
  },
  staleTime: 60_000,
});
export function advertisementsQueryOptions(admin = false) {
  return queryOptions({
    queryKey: ["advertising", admin ? "admin-placements" : "public-placements"],
    queryFn: async () => {
      let query = supabase.from("advertising_placements").select("*").order("placement").limit(AD_PLACEMENTS.length);
      if (!admin) query = query.eq("enabled", true);
      const { data, error } = await query;
      if (error) throw new Error("Les emplacements publicitaires n’ont pas pu être chargés.");
      return data;
    },
    staleTime: 60_000,
  });
}

export type TcfConsent = {
  gdprApplies?: boolean;
  eventStatus?: string;
  cmpStatus?: string;
  tcString?: string;
  listenerId?: number;
  purpose?: { consents?: Record<string, boolean> };
  vendor?: { consents?: Record<string, boolean> };
};
export function permitsGoogleAds(consent: TcfConsent, success: boolean, gpc = false) {
  if (!success || gpc || consent.cmpStatus !== "loaded") return false;
  if (consent.gdprApplies === false) return true;
  return consent.gdprApplies === true && Boolean(consent.tcString) &&
    ["tcloaded", "useractioncomplete"].includes(consent.eventStatus ?? "") &&
    ["1", "3", "4"].every((purpose) => consent.purpose?.consents?.[purpose] === true) &&
    consent.vendor?.consents?.["755"] === true;
}

// An allowlist deliberately prevents live Google requests in every editor preview.
export function isLiveAdvertisingHost(host: string) {
  return ["sayara.tn", "www.sayara.tn", "auto-ad-boulevard.lovable.app"].includes(host.toLowerCase());
}

export function isAdvertisingPage(pathname: string) {
  return pathname === "/" || /^\/(annonces|neuf|export|blog)(?:\/|$)/.test(pathname);
}

export function blogAdvertisementPosition(content: string): number | null {
  const blocks = content.split(/\n\s*\n/).map((block) => block.trim()).filter(Boolean);
  const paragraphs = blocks.map((block, index) => ({ block, index })).filter(({ block }) => !block.startsWith("## "));
  if (content.trim().split(/\s+/).filter(Boolean).length < 600 || paragraphs.length < 6) return null;
  return paragraphs[Math.floor(paragraphs.length / 2) - 1]?.index ?? null;
}
