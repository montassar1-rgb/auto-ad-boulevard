import { describe, expect, it } from "vitest";
import { whatsappNumber } from "./share";
import { canReportListing } from "./reports";
import { listingOrder, parseListingSearch } from "./listings";

describe("contact WhatsApp", () => {
  it("ajoute l’indicatif tunisien aux numéros à 8 chiffres et garde les numéros internationaux", () => {
    expect(whatsappNumber("20 123 456")).toBe("21620123456");
    expect(whatsappNumber("+33 6 12 34 56 78")).toBe("33612345678");
    expect(whatsappNumber("00216 20 123 456")).toBe("21620123456");
    expect(whatsappNumber("12345")).toBeNull();
  });
});

describe("signalement d’annonce", () => {
  it("n’autorise que les annonces en ligne d’un autre vendeur", () => {
    expect(canReportListing("a", "b", "active")).toBe(true);
    expect(canReportListing(null, "b", "active")).toBe(true);
    expect(canReportListing("a", "a", "active")).toBe(false);
    expect(canReportListing("a", "b", "pending")).toBe(false);
  });
});

describe("tri des annonces", () => {
  it("trie par année décroissante et kilométrage croissant", () => {
    expect(listingOrder("annee-recent")).toEqual({ column: "year", ascending: false });
    expect(listingOrder("km-croissant")).toEqual({ column: "mileage", ascending: true });
    expect(listingOrder("prix-croissant")).toEqual({ column: "price", ascending: true });
    expect(listingOrder(undefined)).toEqual({ column: "created_at", ascending: false });
    expect(parseListingSearch({ tri: "km-croissant" }).tri).toBe("km-croissant");
    expect(parseListingSearch({ tri: "inconnu" }).tri).toBeUndefined();
  });
});
