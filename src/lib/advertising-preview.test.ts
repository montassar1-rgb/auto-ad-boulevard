import { describe, expect, it } from "vitest";
import { baseAdvertisementPlacement, advertisementPreviewSchema, advertisementPreviewUrl, previewMessageMatches } from "./advertising-preview";
const draft = { kind: "sayara-ad-preview", placement: "home", provider: "partner", image_url: "", alt_text: "" };
describe("aperçu publicitaire sans enregistrement", () => {
  it("conserve le filtre électrique et remplace un ancien emplacement d’aperçu", () => {
    expect(advertisementPreviewUrl("/neuf?carburant=electrique", "new_list")).toBe("/neuf?carburant=electrique&apercu-publicite=new_list");
    expect(advertisementPreviewUrl("/neuf/bako-bee/wave?apercu-publicite=model", "version")).toBe("/neuf/bako-bee/wave?apercu-publicite=version");
    expect(advertisementPreviewUrl("/", "home")).toBe("/?apercu-publicite=home");
  });
  it("permet de voir la zone sans image, code ou activation", () => {
    expect(advertisementPreviewSchema.safeParse(draft).success).toBe(true);
    expect(previewMessageMatches(draft, "home")).toEqual(draft);
  });
  it("affiche uniquement le brouillon correspondant à l’emplacement demandé", () => {
    expect(previewMessageMatches(draft, "version")).toBeNull();
    expect(previewMessageMatches({ ...draft, placement: "autre" }, "autre")).toBeNull();
    expect(previewMessageMatches(null, "home")).toBeNull();
  });
  it("neutralise les images non HTTPS, y compris pendant la saisie", () => {
    for (const image_url of ["javascript:alert(1)", "data:image/svg+xml,test", "http://example.com/banner.png", "image incomplète"]) {
      expect(previewMessageMatches({ ...draft, image_url }, "home")?.image_url).toBe("");
    }
    expect(previewMessageMatches({ ...draft, image_url: "https://example.com/banner.png" }, "home")?.image_url).toBe("https://example.com/banner.png");
  });
  it("ne transporte ni code exécutable ni lien de clic dans le brouillon", () => {
    expect(previewMessageMatches({ ...draft, script: "alert(1)", target_url: "javascript:alert(1)" }, "home")).toEqual(draft);
    expect(previewMessageMatches({ ...draft, alt_text: "x".repeat(161) }, "home")).toBeNull();
  });
});

describe("emplacements supplémentaires", () => {
  it("conserve chaque nouvel emplacement sur sa vraie page", () => {
    for (const [placement, base] of [["home_bottom", "home"], ["used_list_bottom", "used_list"], ["new_list_bottom", "new_list"], ["export_list_bottom", "export_list"], ["model_middle", "model"], ["version_middle", "version"], ["blog_middle", "blog"]] as const) {
      expect(baseAdvertisementPlacement(placement)).toBe(base);
      expect(previewMessageMatches({ ...draft, placement }, placement)?.placement).toBe(placement);
    }
  });
});
