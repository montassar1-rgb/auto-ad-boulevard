import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("@/lib/consent", () => ({ canTrack: vi.fn(), onConsentChange: vi.fn(() => () => {}) }));
import { canTrack } from "@/lib/consent";
import { installGoogleAnalytics, isAnalyticsHost, isAnalyticsPage } from "./google-analytics";

beforeEach(() => { document.getElementById("sayara-google-analytics")?.remove(); vi.mocked(canTrack).mockResolvedValue(true); });
const flush = async () => { await Promise.resolve(); await Promise.resolve(); };
describe("Google Analytics", () => {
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