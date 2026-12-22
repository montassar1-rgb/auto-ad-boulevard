import { describe, it, expect } from "vitest";
import { canContactSeller, messageSchema } from "./messaging";

describe("messagerie interne", () => {
  it("permet à un acheteur de contacter le vendeur d’une annonce en ligne", () => {
    expect(canContactSeller("acheteur", "vendeur", "active")).toBe(true);
    expect(canContactSeller(null, "vendeur", "active")).toBe(true);
  });
  it("ne propose pas de se contacter soi-même ou de contacter une annonce hors ligne", () => {
    expect(canContactSeller("vendeur", "vendeur", "active")).toBe(false);
    expect(canContactSeller("acheteur", "vendeur", "pending")).toBe(false);
    expect(canContactSeller("acheteur", "vendeur", "sold")).toBe(false);
  });
  it("refuse un message vide et conserve le texte saisi", () => {
    expect(messageSchema.safeParse("   ").success).toBe(false);
    expect(messageSchema.parse(" Bonjour, votre voiture est-elle disponible ? ")).toBe("Bonjour, votre voiture est-elle disponible ?");
    expect(messageSchema.safeParse("a".repeat(3001)).success).toBe(false);
  });
});