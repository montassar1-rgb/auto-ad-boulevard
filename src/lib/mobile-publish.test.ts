import { describe, expect, it } from "vitest";

import { listingFormSchema } from "@/lib/listings";
import { carSections, decodePhoto, partSections, photoExtension, profileTypes, publishBlock, serviceSections } from "@/lib/mobile-publish";
import { ownPhotoPaths } from "@/lib/mobile-publish.server";
import { partFormSchema } from "@/lib/parts";
import { serviceFormSchema } from "@/lib/services";

const member = { accountType: "particulier", suspended: false, approved: false, admin: false };
// The object behind a schema's refinements and transforms.
const keys = (schema: unknown): string[] => {
  let s = schema as { shape?: object; in?: unknown };
  while (!s.shape && s.in) s = s.in as typeof s;
  return Object.keys(s.shape ?? {}).sort();
};
const names = (sections: { fields: { name: string }[] }[]) => sections.flatMap((s) => s.fields.map((f) => f.name)).sort();

describe("who may publish from the phone app", () => {
  it("lets a private seller publish cars, parts and services", () => {
    expect(publishBlock("voiture", member)).toBeNull();
    expect(publishBlock("piece", member)).toBeNull();
    expect(publishBlock("service", member)).toBeNull();
  });
  it("keeps showroom accounts, even approved, and export accounts out of service ads", () => {
    const pro = { ...member, accountType: "garage" };
    expect(publishBlock("service", pro)?.title).toBe("Compte Services auto requis");
    expect(publishBlock("service", { ...pro, approved: true })?.title).toBe("Compte Services auto requis");
    expect(publishBlock("service", { ...pro, admin: true })).toBeNull();
    expect(publishBlock("service", { ...member, accountType: "export", approved: true })?.title).toBe("Dépôt de service indisponible");
  });
  it("keeps a professional waiting for the administrator's approval", () => {
    const pro = { ...member, accountType: "garage" };
    expect(publishBlock("voiture", pro)?.title).toBe("Compte professionnel en attente de validation");
    expect(publishBlock("piece", pro)?.title).toBe("Compte professionnel en attente de validation");
    expect(publishBlock("voiture", { ...pro, approved: true })).toBeNull();
  });
  it("keeps service accounts out of car ads and suspended accounts out of everything", () => {
    const service = { ...member, accountType: "service_pro" };
    expect(publishBlock("service", service)).toBeNull();
    expect(publishBlock("voiture", service)?.title).toBe("Compte Services auto");
    for (const kind of ["voiture", "piece", "service"] as const)
      expect(publishBlock(kind, { ...service, suspended: true })?.title).toBe("Compte suspendu");
  });
  it("offers each kind of ad its own account types, never export", () => {
    expect(profileTypes("voiture").map((t) => t.value)).toEqual(["particulier", "garage"]);
    expect(profileTypes("service").map((t) => t.value)).toEqual(["service_particulier", "service_pro"]);
  });
});

describe("the forms sent to the phone", () => {
  const defaults = { city: "Tunis", phone: "22 333 444" };
  it("carry exactly the fields the site validates", () => {
    expect(names(carSections(defaults))).toEqual(
      keys(listingFormSchema).filter((key) => key !== "condition" && key !== "currency"),
    );
    expect(names(partSections(defaults, []))).toEqual(keys(partFormSchema));
    expect(names(serviceSections(defaults, []))).toEqual(keys(serviceFormSchema));
  });
  it("propose the member's city and phone", () => {
    const fields = carSections(defaults).flatMap((s) => s.fields);
    expect(fields.find((f) => f.name === "city")?.value).toBe("Tunis");
    expect(fields.find((f) => f.name === "phone")?.value).toBe("22 333 444");
  });
});

describe("photos sent by the phone", () => {
  it("accepts JPEG, PNG and WebP by their first bytes only", () => {
    expect(photoExtension(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("jpg");
    expect(photoExtension(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("png");
    expect(photoExtension(new TextEncoder().encode("RIFF0000WEBP"))).toBe("webp");
    expect(photoExtension(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(decodePhoto("not base64 !")).toBeNull();
    expect(decodePhoto("data:image/jpeg;base64,/9j/")?.[0]).toBe(0xff);
  });
  it("puts on an ad only photos stored in the member's own folder", () => {
    const link = (path: string) => `https://x.example/storage/v1/object/sign/listing-photos/${path}?token=t`;
    expect(ownPhotoPaths("me", [link("me/a.jpg")])).toEqual(["me/a.jpg"]);
    expect(ownPhotoPaths("me", [link("other/a.jpg")])).toBeNull();
    expect(ownPhotoPaths("me", [link("me/../other/a.jpg")])).toBeNull();
    expect(ownPhotoPaths("me", ["https://evil.example/a.jpg"])).toBeNull();
  });
});
