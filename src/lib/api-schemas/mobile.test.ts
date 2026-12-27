import { describe, expect, it } from "vitest";

import { groupModels, ListingDetail, nextOffset, PAGE_SIZE, searchTerm } from "./mobile";

describe("phone app list helpers", () => {
  it("accepts legacy seller identifiers without changing them", () => {
    const legacyId = "00000000-0000-0000-0000-0000000000a1";
    expect(ListingDetail.shape.sellerId.parse(legacyId)).toBe(legacyId);
    expect(ListingDetail.shape.sellerId.safeParse("not-an-identifier").success).toBe(false);
  });

  it("strips filter syntax from the search text", () => {
    expect(searchTerm("  Golf,7%(tdi)  ")).toBe("Golf 7 tdi");
    expect(searchTerm(undefined)).toBe("");
    expect(searchTerm("Citroën C3")).toBe("Citroën C3");
  });

  it("stops paging after a short page", () => {
    expect(nextOffset(0, PAGE_SIZE)).toBe(PAGE_SIZE);
    expect(nextOffset(40, 3)).toBeNull();
  });

  it("lists each model once inside its own brand", () => {
    expect(
      groupModels([
        { brand: "Kia", model: "Rio" },
        { brand: "Audi", model: "Q3" },
        { brand: "Kia", model: "Picanto" },
        { brand: "Kia", model: "Rio" },
      ]),
    ).toEqual([
      { name: "Audi", models: ["Q3"] },
      { name: "Kia", models: ["Picanto", "Rio"] },
    ]);
  });
});
