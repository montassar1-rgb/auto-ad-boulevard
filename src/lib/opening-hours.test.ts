import { describe, expect, it } from "vitest";
import {
  groupOpeningHours,
  openingStatus,
  parseOpeningHours,
  validateOpeningHours,
  type OpeningDay,
} from "./opening-hours";

// Monday to Saturday 08:30 - 18:30, closed on Sunday.
const week: OpeningDay[] = [0, 1, 2, 3, 4, 5].map((day) => ({ day, open: "08:30", close: "18:30" }));

describe("opening hours", () => {
  it("groups consecutive days with the same hours", () => {
    expect(groupOpeningHours(week)).toEqual([
      { label: "Lun - Sam", time: "08:30 - 18:30", days: [0, 1, 2, 3, 4, 5] },
      { label: "Dim", time: "Fermé", days: [6] },
    ]);
  });

  it("is open during the day, in Tunisia time", () => {
    // Wednesday 30 December 2026, 10:00 in Tunis (UTC+1).
    expect(openingStatus(week, new Date("2026-12-30T09:00:00Z"))).toEqual({
      open: true,
      label: "Ouvert · Ferme à 18h30",
      today: 2,
    });
  });

  it("announces the next opening when closed", () => {
    // Saturday 26 December 2026, 22:32 in Tunis: Sunday is closed, so Monday.
    expect(openingStatus(week, new Date("2026-12-26T21:32:00Z"))?.label).toBe(
      "Fermé actuellement · Ouvre lundi à 08h30",
    );
    // Monday 07:00 in Tunis: opens later the same day.
    expect(openingStatus(week, new Date("2026-12-28T06:00:00Z"))?.label).toBe(
      "Fermé actuellement · Ouvre à 08h30",
    );
    // Monday 19:00 in Tunis: opens the next day.
    expect(openingStatus(week, new Date("2026-12-28T18:00:00Z"))?.label).toBe(
      "Fermé actuellement · Ouvre demain à 08h30",
    );
  });

  it("shows no status without hours", () => {
    expect(openingStatus([], new Date("2026-12-30T09:00:00Z"))).toBeNull();
  });

  it("refuses a closing time before the opening time", () => {
    expect(() => validateOpeningHours([{ day: 0, open: "18:00", close: "08:00" }])).toThrow(/Lundi/);
    expect(validateOpeningHours(week)).toEqual(week);
  });

  it("drops stored entries that are not valid open days", () => {
    expect(
      parseOpeningHours([{ day: 9, open: "08:00", close: "12:00" }, "x", { day: 1, open: "08:00", close: "12:00" }]),
    ).toEqual([{ day: 1, open: "08:00", close: "12:00" }]);
  });
});
