import { describe, expect, it } from "vitest";
import { mobileAppLinksSchema } from "./mobile-app-links";

describe("liens des applications", () => {
  it("accepte les champs vides pour les plateformes à venir", () => {
    expect(mobileAppLinksSchema.parse({ android_url: " ", ios_url: "" })).toEqual({
      android_url: "",
      ios_url: "",
    });
  });
  it("accepte les fiches HTTPS des deux magasins", () => {
    expect(
      mobileAppLinksSchema.safeParse({
        android_url: "https://play.google.com/store/apps/details?id=tn.sayara",
        ios_url: "https://apps.apple.com/tn/app/sayara/id123456789",
      }).success,
    ).toBe(true);
  });
  it("refuse les autres destinations et les fiches sans identifiant", () => {
    for (const android_url of [
      "javascript:alert(1)",
      "http://play.google.com/store/apps/details?id=x",
      "https://play.google.com.evil.test/store/apps/details?id=x",
      "https://play.google.com/store/apps/details",
      "https://user@play.google.com/store/apps/details?id=x",
    ]) {
      expect(mobileAppLinksSchema.safeParse({ android_url, ios_url: "" }).success).toBe(false);
    }
    for (const ios_url of [
      "https://example.com/id123",
      "https://apps.apple.com/tn/app/sayara",
      "https://apps.apple.com/tn/app/sayara/idabc",
    ]) {
      expect(mobileAppLinksSchema.safeParse({ android_url: "", ios_url }).success).toBe(false);
    }
  });
});
