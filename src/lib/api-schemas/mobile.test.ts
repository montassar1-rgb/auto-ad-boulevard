import { describe, expect, it } from "vitest";

import { nextOffset, PAGE_SIZE, searchTerm } from "./mobile";

describe("phone app list helpers", () => {
  it("strips filter syntax from the search text", () => {
    expect(searchTerm("  Golf,7%(tdi)  ")).toBe("Golf 7 tdi");
    expect(searchTerm(undefined)).toBe("");
    expect(searchTerm("Citroën C3")).toBe("Citroën C3");
  });

  it("stops paging after a short page", () => {
    expect(nextOffset(0, PAGE_SIZE)).toBe(PAGE_SIZE);
    expect(nextOffset(40, 3)).toBeNull();
  });
});
