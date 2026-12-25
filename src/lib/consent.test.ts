import { beforeEach, expect, it, vi } from "vitest";
import { canTrack, readChoice, saveChoices } from "./consent";

beforeEach(() => {
  localStorage.clear();
  (window as unknown as Record<string, unknown>)["consentAskEverywhere"] = true;
  Object.defineProperty(navigator, "globalPrivacyControl", { configurable: true, value: false });
});
it("attend l’accord du visiteur puis respecte son retrait", async () => {
  expect(await canTrack("analytics")).toBe(false);
  saveChoices({ analytics: "granted" });
  expect(await canTrack("analytics")).toBe(true);
  saveChoices({ analytics: "denied" });
  expect(await canTrack("analytics")).toBe(false);
});
it("un accord statistique ne vaut pas accord publicitaire", () => {
  saveChoices({ analytics: "granted" });
  expect(readChoice("advertising")).toBeNull();
});
it("le signal de confidentialité prime sur un accord enregistré", async () => {
  saveChoices({ analytics: "granted" });
  Object.defineProperty(navigator, "globalPrivacyControl", { configurable: true, value: true });
  expect(await canTrack("analytics")).toBe(false);
  vi.restoreAllMocks();
});