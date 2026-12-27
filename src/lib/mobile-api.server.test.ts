import { describe, expect, it } from "vitest";

import { absoluteImage, absoluteImages, isActive } from "./mobile-api.server";

describe("images sent to the phone app", () => {
  it("gives site-relative images a full https address and keeps full ones", () => {
    expect(absoluteImage("/__l5e/assets-v1/abc/a3.webp")).toMatch(/^https:\/\/.+\/__l5e\/assets-v1\/abc\/a3\.webp$/);
    expect(absoluteImage("https://x.example/p.jpg")).toBe("https://x.example/p.jpg");
  });

  it("drops empty, non-https and repeated images", () => {
    expect(absoluteImage("")).toBeNull();
    expect(absoluteImage("javascript:alert(1)")).toBeNull();
    expect(absoluteImages(["https://x.example/p.jpg", "", "https://x.example/p.jpg"])).toEqual(["https://x.example/p.jpg"]);
  });

  it("shows a promotion only until its end date", () => {
    expect(isActive(null)).toBe(false);
    expect(isActive("2000-01-01T00:00:00Z")).toBe(false);
    expect(isActive("2999-01-01T00:00:00Z")).toBe(true);
  });
});
