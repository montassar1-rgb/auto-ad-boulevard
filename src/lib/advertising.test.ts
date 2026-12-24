import { describe, expect, it } from "vitest";
import { blogAdvertisementPosition, advertisementSchema, advertisingSettingsSchema, extractAdSenseCode, isLiveAdvertisingHost, isAdvertisingPage, permitsGoogleAds, safeAdvertisingUrl, type TcfConsent } from "./advertising";
const empty = { enabled: false, provider: "partner", ad_slot: "", image_url: "", target_url: "", alt_text: "" };
describe("publicités administrables", () => {
  it("conserve les emplacements désactivés sans inventer du contenu", () => {
    expect(advertisementSchema.safeParse(empty).success).toBe(true);
  });
  it("exige une image, un lien et un texte pour activer un partenaire", () => {
    expect(advertisementSchema.safeParse({ ...empty, enabled: true }).success).toBe(false);
    expect(advertisementSchema.safeParse({ ...empty, enabled: true, image_url: "https://example.com/banner.png", target_url: "https://example.com", alt_text: "Partenaire" }).success).toBe(true);
  });
  it("refuse les liens exécutables et les identifiants cachés", () => {
    for (const url of ["javascript:alert(1)", "data:image/svg+xml,x", "http://example.com", "https://user:password@example.com"]) {
      expect(safeAdvertisingUrl(url)).toBe(false);
      expect(advertisementSchema.safeParse({ ...empty, target_url: url }).success).toBe(false);
    }
  });
  it("exige un bloc numérique pour AdSense", () => {
    expect(advertisementSchema.safeParse({ ...empty, enabled: true, provider: "adsense" }).success).toBe(false);
    expect(advertisementSchema.safeParse({ ...empty, enabled: true, provider: "adsense", ad_slot: "1234567890" }).success).toBe(true);
  });
  it("extrait uniquement les identifiants du code sans exécuter le code", () => {
    expect(extractAdSenseCode('<script>throw Error("NE PAS EXECUTER")</script><ins data-ad-client="ca-pub-1234567890123456" data-ad-slot="1234567890"></ins>')).toEqual({ publisher_id: "ca-pub-1234567890123456", ad_slot: "1234567890" });
    expect(() => extractAdSenseCode('<script>alert(1)</script>')).toThrow();
    expect(() => extractAdSenseCode('ca-pub-1234567890123456 ca-pub-9876543210987654')).toThrow();
  });
  it("ne confirme pas Google sans identifiant éditeur", () => {
    expect(advertisingSettingsSchema.safeParse({ publisher_id: "", consent_published: true }).success).toBe(false);
    expect(advertisingSettingsSchema.safeParse({ publisher_id: "ca-pub-1234567890123456", consent_published: true }).success).toBe(true);
  });
  it("ne diffuse jamais Google dans les aperçus, brouillons et localhost", () => {
    for (const host of ["localhost", "id-preview--project.lovable.app", "id-preview-6--project.lovable.app", "preview-abc--project.lovable.app", "live--project.workspace.lovable.app", "auto-ad-boulevard.lovable.app.evil.com"]) expect(isLiveAdvertisingHost(host)).toBe(false);
    expect(isLiveAdvertisingHost("auto-ad-boulevard.lovable.app")).toBe(true);
    expect(isLiveAdvertisingHost("sayara.tn")).toBe(true);
    expect(isLiveAdvertisingHost("sayara.tn.evil.com")).toBe(false);
  });
});
describe("pages publicitaires", () => {
  it("exclut la messagerie et toute l’administration", () => {
    for (const path of ["/messages", "/admin", "/admin/annonces/id", "/auth", "/mon-compte", "/deposer"]) expect(isAdvertisingPage(path)).toBe(false);
    for (const path of ["/", "/annonces", "/annonces/id", "/neuf/bako-bee/wave", "/export", "/blog/article"]) expect(isAdvertisingPage(path)).toBe(true);
  });
});
describe("autorisation du consentement Google", () => {
  const granted: TcfConsent = { cmpStatus: "loaded", gdprApplies: true, eventStatus: "useractioncomplete", tcString: "consent-issued-by-cmp", purpose: { consents: { "1": true, "3": true, "4": true } }, vendor: { consents: { "755": true } } };
  it("bloque Google avant la réponse ou quand la plateforme échoue", () => {
    expect(permitsGoogleAds({}, true)).toBe(false);
    expect(permitsGoogleAds(granted, false)).toBe(false);
    expect(permitsGoogleAds({ ...granted, eventStatus: "cmpuishown" }, true)).toBe(false);
  });
  it("respecte le refus et la révocation", () => {
    expect(permitsGoogleAds({ ...granted, purpose: { consents: { "1": true, "3": false, "4": false } } }, true)).toBe(false);
    expect(permitsGoogleAds({ ...granted, vendor: { consents: { "755": false } } }, true)).toBe(false);
  });
  it("autorise après accord et sans réglementation européenne selon la CMP", () => {
    expect(permitsGoogleAds(granted, true)).toBe(true);
    expect(permitsGoogleAds({ cmpStatus: "loaded", gdprApplies: false }, true)).toBe(true);
  });
  it("respecte le signal de confidentialité du navigateur", () => {
    expect(permitsGoogleAds(granted, true, true)).toBe(false);
    expect(permitsGoogleAds({ cmpStatus: "loaded", gdprApplies: false }, true, true)).toBe(false);
  });
});

describe("espacement des publicités dans les articles", () => {
  it("refuse une publicité centrale dans un article court", () => {
    expect(blogAdvertisementPosition(Array(6).fill("mot ".repeat(99)).join("\n\n"))).toBeNull();
    expect(blogAdvertisementPosition("mot ".repeat(600))).toBeNull();
  });
  it("place la publicité au milieu de six paragraphes et 600 mots", () => {
    expect(blogAdvertisementPosition(Array(6).fill("mot ".repeat(100)).join("\n\n"))).toBe(2);
  });
});
