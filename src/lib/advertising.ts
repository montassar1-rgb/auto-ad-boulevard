import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export const AD_PLACEMENTS = [
  { id: "home", label: "Home", description: "Between new cars and latest listings." },
  { id: "used_list", label: "Used car listings", description: "After the first four listings, away from the filters." },
  { id: "new_list", label: "New and electric car listings", description: "After the first four models." },
  { id: "export_list", label: "Export car listings", description: "After the first four real listings." },
  { id: "model", label: "New car model page", description: "After trims and before comments." },
  { id: "version", label: "Specifications", description: "After specifications and before comments." },
  { id: "blog", label: "Blog article", description: "At the end of each article." },
  { id: "home_bottom", label: "Home — bottom", description: "At the bottom of the homepage, after the content sections." },
  { id: "used_list_bottom", label: "Used car listings — bottom", description: "After pagination, only when there are more than four listings, to space ads apart." },
  { id: "new_list_bottom", label: "New car listings — bottom", description: "After pagination, only when there are more than four models, including electric cars." },
  { id: "export_list_bottom", label: "Export car listings — bottom", description: "After pagination, only when there are more than four real listings." },
  { id: "model_middle", label: "New car model page — between information sections", description: "Between the introduction and trims, away from contact details and the Compare button." },
  { id: "version_middle", label: "Specifications — between sections", description: "Between specifications and equipment, when both are provided." },
  { id: "blog_middle", label: "Blog article — middle of text", description: "In the middle of articles with at least 600 words and six paragraphs." },
] as const;
export type AdPlacementId = (typeof AD_PLACEMENTS)[number]["id"];
export type Advertisement = Tables<"advertising_placements">;
export type AdvertisingSettings = Tables<"advertising_settings">;

export function safeAdvertisingUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password;
  } catch { return false; }
}
const optionalUrl = z.string().trim().max(2000).refine(
  (value) => !value || safeAdvertisingUrl(value), "Enter a valid HTTPS URL without login credentials.",
);
export const advertisingSettingsSchema = z.object({
  publisher_id: z.string().trim().regex(/^(?:ca-pub-\d{16})?$/, "Enter the ca-pub- ID followed by 16 digits."),
  consent_published: z.boolean(),
}).refine((value) => !value.consent_published || Boolean(value.publisher_id), "Enter your publisher ID first.");
export const advertisementSchema = z.object({
  enabled: z.boolean(),
  provider: z.enum(["partner", "adsense"]),
  ad_slot: z.string().trim().regex(/^(?:\d{1,20})?$/, "The AdSense ad unit ID must contain digits only."),
  image_url: optionalUrl,
  target_url: optionalUrl,
  alt_text: z.string().trim().max(160),
}).superRefine((value, ctx) => {
  if (!value.enabled) return;
  const valid = value.provider === "adsense" ? Boolean(value.ad_slot) : Boolean(value.image_url && value.target_url && value.alt_text);
  if (!valid) ctx.addIssue({ code: "custom", message: value.provider === "adsense" ? "Enter the ad unit ID before enabling it." : "Enter the image, URL and alternative text before enabling the banner." });
});

// Imported snippets are data, never HTML or JavaScript to execute.
export function extractAdSenseCode(code: string) {
  if (code.length > 20000) throw new Error("The code exceeds 20,000 characters.");
  const publishers = [...new Set(code.match(/ca-pub-\d{16}(?!\d)/g) ?? [])];
  const slots = [...new Set([...code.matchAll(/data-ad-slot\s*=\s*["'](\d{1,20})["']/g)].map((match) => match[1]))];
  if (publishers.length !== 1 || slots.length > 1) throw new Error("Paste one Google AdSense ad unit’s code, including its publisher ID.");
  const publisher = publishers[0];
  if (!publisher) throw new Error("AdSense ID not found.");
  return { publisher_id: publisher, ad_slot: slots[0] ?? "" };
}

export const advertisingSettingsQueryOptions = queryOptions({
  queryKey: ["advertising", "settings"],
  queryFn: async () => {
    const { data, error } = await supabase.from("advertising_settings").select("*").eq("id", true).single();
    if (error) throw new Error("Advertising settings could not be loaded.");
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
      if (error) throw new Error("Ad placements could not be loaded.");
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
