import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: vi.fn() } }));
import { shouldCountInteraction } from "./listing-statistics";

describe("Statistiques vendeur", () => {
  it("compte la consultation d’une annonce active par un visiteur", () => {
    expect(shouldCountInteraction("active", "seller", null)).toBe(true);
    expect(shouldCountInteraction("active", "seller", "buyer")).toBe(true);
  });
  it("ne compte pas le vendeur", () => {
    expect(shouldCountInteraction("active", "seller", "seller")).toBe(false);
  });
  it("ne compte que les annonces en ligne", () => {
    for (const status of ["pending", "sold", "rejected", "suspended"]) {
      expect(shouldCountInteraction(status, "seller", "buyer")).toBe(false);
    }
  });
});