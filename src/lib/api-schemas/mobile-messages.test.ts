import { describe, expect, it } from "vitest";

import { MessageBody, toConversation, toMessage } from "./mobile-messages";

const row = {
  id: "c1",
  listing_id: "l1",
  listing_title: "Golf 7",
  buyer_id: "buyer",
  seller_id: "seller",
  buyer_name: "Amal",
  seller_name: "Garage Sami",
  updated_at: "2026-12-27T01:00:00+00:00",
};

describe("messagerie de l’application", () => {
  it("montre à l’acheteur le nom du vendeur", () => {
    expect(toConversation(row, "buyer")).toMatchObject({ otherName: "Garage Sami", selling: false });
  });
  it("montre au vendeur le nom de l’acheteur", () => {
    expect(toConversation(row, "seller")).toMatchObject({ otherName: "Amal", selling: true });
  });
  it("marque uniquement les messages de l’appelant comme les siens", () => {
    const message = { id: "m1", body: "Bonjour", sender_id: "buyer", created_at: "2026-12-27T01:00:00+00:00" };
    expect(toMessage(message, "buyer").mine).toBe(true);
    expect(toMessage(message, "seller").mine).toBe(false);
  });
  it("refuse un message vide ou de plus de 3 000 caractères", () => {
    expect(MessageBody.safeParse("   ").success).toBe(false);
    expect(MessageBody.safeParse("a".repeat(3001)).success).toBe(false);
    expect(MessageBody.parse("  Bonjour  ")).toBe("Bonjour");
  });
});
