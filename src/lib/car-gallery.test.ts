import { describe, expect, it } from "vitest";
import { carGalleryImages, validateGalleryFiles } from "./car-gallery";
import { storedPhotoPaths } from "./photos";

describe("galerie des voitures neuves", () => {
  it("garde la photo principale en premier, sans doublons", () => {
    expect(carGalleryImages("a", ["b", "a", "c"])).toEqual(["a", "b", "c"]);
    expect(carGalleryImages("", [])).toEqual([]);
  });
  it("accepte les photos JPG, PNG et WebP jusqu’à 5 Mo", () => {
    expect(() =>
      validateGalleryFiles(
        ["image/jpeg", "image/png", "image/webp"].map((type) => ({ type, size: 5 * 1024 * 1024 })),
      ),
    ).not.toThrow();
    expect(() => validateGalleryFiles([{ type: "image/gif", size: 1 }])).toThrow("Unsupported photo format");
    expect(() => validateGalleryFiles([{ type: "image/jpeg", size: 5 * 1024 * 1024 + 1 }])).toThrow(
      "5 MB",
    );
  });
  it("limite la galerie à 12 photos, existantes comprises", () => {
    expect(() => validateGalleryFiles([{ type: "image/png", size: 1 }], 12)).toThrow("12 photos");
  });
});

describe("retrait des photos", () => {
  it("retrouve les fichiers à supprimer et ignore les images externes", () => {
    expect(
      storedPhotoPaths([
        "https://x.test/storage/v1/object/sign/listing-photos/u1/a%20b.jpg?token=t",
        "https://x.test/storage/v1/object/sign/new-car-photos/c.webp?token=t",
        "/__l5e/assets-v1/abc/clio.jpg",
        "https://www.kia.tn/picanto.jpg",
        "",
      ]),
    ).toEqual({ "listing-photos": ["u1/a b.jpg"], "new-car-photos": ["c.webp"] });
  });
});
