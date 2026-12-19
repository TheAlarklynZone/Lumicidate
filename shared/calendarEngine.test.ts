import { describe, expect, it } from "vitest";
import type { CalendarConfig } from "./types.js";
import {
  addDays,
  customDateToDayIndex,
  customDateToRealDate,
  dayIndexToCustomDate,
  formatCustomDate,
  getWeekdayIndex,
  realDateToCustomDate,
} from "./calendarEngine.js";

const config: CalendarConfig = {
  worldName: "Aetherfall",
  daysOfWeek: [
    { name: "Solmen" },
    { name: "Lunei" },
    { name: "Starrow" },
    { name: "Duskwane" },
    { name: "Emberdays" },
  ],
  months: [
    { name: "Frostmoor", daysInMonth: 30 },
    { name: "Verdance", daysInMonth: 30 },
    { name: "Suncrest", daysInMonth: 30 },
  ],
  epoch: { realWorldDate: "2026-01-01T00:00:00.000Z", customYear: 1 },
  hoursPerDay: 24,
};

describe("calendarEngine", () => {
  it("round-trips custom date <-> day index", () => {
    const date = { year: 1, monthIndex: 1, day: 15 };
    const index = customDateToDayIndex(config, date);
    expect(dayIndexToCustomDate(config, index)).toEqual(date);
  });

  it("rolls over into the next month", () => {
    const date = { year: 1, monthIndex: 0, day: 30 };
    expect(addDays(config, date, 1)).toEqual({ year: 1, monthIndex: 1, day: 1 });
  });

  it("rolls over into the next year", () => {
    const date = { year: 1, monthIndex: 2, day: 30 };
    expect(addDays(config, date, 1)).toEqual({ year: 2, monthIndex: 0, day: 1 });
  });

  it("computes weekday index cyclically", () => {
    const day1 = { year: 1, monthIndex: 0, day: 1 };
    const day6 = { year: 1, monthIndex: 0, day: 6 };
    expect(getWeekdayIndex(config, day1)).toBe(getWeekdayIndex(config, day6));
  });

  it("formats a custom date", () => {
    expect(formatCustomDate(config, { year: 1, monthIndex: 0, day: 5 })).toBe(
      "Frostmoor 5, Year 1"
    );
  });

  it("formats a custom date without the month name", () => {
    expect(formatCustomDate(config, { year: 1, monthIndex: 2, day: 9 }, { showMonth: false })).toBe(
      "Day 9, Year 1"
    );
  });

  it("converts real dates to custom dates at the epoch", () => {
    const epochDate = { year: 1, monthIndex: 0, day: 1 };
    expect(realDateToCustomDate(config, new Date(config.epoch.realWorldDate))).toEqual(
      epochDate
    );
  });

  it("round-trips custom date -> real date -> custom date", () => {
    const date = { year: 2, monthIndex: 1, day: 10 };
    const realDate = customDateToRealDate(config, date);
    expect(realDateToCustomDate(config, realDate)).toEqual(date);
  });
});
