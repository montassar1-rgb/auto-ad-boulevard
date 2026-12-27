import { describe, expect, it } from "vitest";
import { applicationsLinksSchema, mobileAppLinksSchema } from "./mobile-app-links";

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

describe("liens des réseaux sociaux", () => {
  const blank = { android_url: "", ios_url: "", facebook_url: "", instagram_url: "", tiktok_url: "" };
  it("autorise de laisser les trois réseaux non renseignés", () => {
    expect(applicationsLinksSchema.safeParse(blank).success).toBe(true);
  });
  it("accepte les pages HTTPS des trois réseaux et retire les espaces", () => {
    const links = { ...blank, facebook_url: " https://www.facebook.com/sayara.tn ", instagram_url: "https://instagram.com/sayara.tn/", tiktok_url: "https://www.tiktok.com/@sayara.tn" };
    expect(applicationsLinksSchema.parse(links).facebook_url).toBe("https://www.facebook.com/sayara.tn");
  });
  it.each(["facebook_url", "instagram_url", "tiktok_url"] as const)("refuse les destinations dangereuses pour %s", (field) => {
    for (const value of ["javascript:alert(1)", "https://evil.test/profile", "https://facebook.com.evil.test/page", "http://www.facebook.com/page", "https://user@www.instagram.com/page", "https://www.tiktok.com/"]) {
      expect(applicationsLinksSchema.safeParse({ ...blank, [field]: value }).success).toBe(false);
    }
  });
});
