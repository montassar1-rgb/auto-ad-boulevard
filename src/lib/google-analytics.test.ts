import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("@/lib/consent", () => ({ canTrack: vi.fn(), onConsentChange: vi.fn(() => () => {}) }));
import { canTrack } from "@/lib/consent";
import { installGoogleAnalytics, isAnalyticsHost, isAnalyticsPage, resolveGoogleAnalyticsId } from "./google-analytics";
import { analyticsSettingsSchema } from "./advertising";

beforeEach(() => {
  document.getElementById("sayara-google-analytics")?.remove();
  const google = window as unknown as { dataLayer: unknown[]; gtag?: unknown; sayaraAnalyticsConfigured?: unknown };
  google.dataLayer = []; delete google.gtag; delete google.sayaraAnalyticsConfigured;
  vi.mocked(canTrack).mockResolvedValue(true);
});
const flush = async () => { await Promise.resolve(); await Promise.resolve(); };
describe("Google Analytics", () => {
  it("valide le format de l’identifiant sans accepter de code", () => {
    expect(analyticsSettingsSchema.parse({ google_analytics_id: " G-ABC123 " }).google_analytics_id).toBe("G-ABC123");
    expect(analyticsSettingsSchema.safeParse({ google_analytics_id: "ca-pub-1234567890123456" }).success).toBe(false);
    expect(analyticsSettingsSchema.safeParse({ google_analytics_id: "<script>alert(1)</script>" }).success).toBe(false);
  });
  it("préserve l’identifiant connecté jusqu’à modification et permet une désactivation explicite", () => {
    expect(resolveGoogleAnalyticsId(null, "G-INITIAL")).toBe("G-INITIAL");
    expect(resolveGoogleAnalyticsId("G-NEW123", "G-INITIAL")).toBe("G-NEW123");
    expect(resolveGoogleAnalyticsId("", "G-INITIAL")).toBe("");
    expect(analyticsSettingsSchema.parse({ google_analytics_id: "" }).google_analytics_id).toBe("");
  });
  it("active le nouvel identifiant et désactive l’ancien sans doubler le chargement", async () => {
    const previous = installGoogleAnalytics("G-OLD123", "sayara.tn");
    await flush();
    previous.dispose();
    const next = installGoogleAnalytics("G-NEW123", "sayara.tn");
    await flush();
    expect(document.querySelectorAll("#sayara-google-analytics")).toHaveLength(1);
    const google = window as unknown as Record<string, unknown>;
    expect(google["ga-disable-G-OLD123"]).toBe(true);
    expect(google["ga-disable-G-NEW123"]).toBe(false);
    expect((google["dataLayer"] as IArguments[]).filter((item) => item[0] === "config").map((item) => item[1])).toEqual(["G-OLD123", "G-NEW123"]);
    next.dispose();
  });
  it("exclut l’aperçu et les pages privées", () => {
    expect(isAnalyticsHost("localhost")).toBe(false);
    expect(isAnalyticsHost("id-preview--example.lovable.app")).toBe(false);
    expect(isAnalyticsHost("www.sayara.tn")).toBe(true);
    expect(isAnalyticsPage("/mes-messages")).toBe(false);
    expect(isAnalyticsPage("/auth")).toBe(false);
    expect(isAnalyticsPage("/admin")).toBe(false);
    expect(isAnalyticsPage("/bornes-de-recharge")).toBe(true);
  });
  it("ne charge rien si le visiteur refuse", async () => {
    vi.mocked(canTrack).mockResolvedValue(false);
    const tracking = installGoogleAnalytics("G-TEST123", "sayara.tn");
    await flush();
    expect(document.getElementById("sayara-google-analytics")).toBeNull();
    tracking.dispose();
  });
  it("charge une seule fois après accord et bloque les pages privées", async () => {
    const tracking = installGoogleAnalytics("G-TEST123", "sayara.tn");
    tracking.update("/annonces");
    await flush();
    tracking.update("/neuf");
    await flush();
    expect(document.querySelectorAll("#sayara-google-analytics")).toHaveLength(1);
    tracking.update("/auth");
    await flush();
    expect((window as unknown as Record<string, unknown>)["ga-disable-G-TEST123"]).toBe(true);
    tracking.dispose();
  });
});