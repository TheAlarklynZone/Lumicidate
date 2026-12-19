import { describe, expect, it } from "vitest";
import { createDefaultCalendar } from "./defaultCalendar.js";
import { customDateToRealDate, realDateToCustomDate } from "./calendarEngine.js";

describe("createDefaultCalendar", () => {
  it("makes the moment it was created the first day of year 1", () => {
    const now = new Date(2026, 11, 18, 15, 42);
    const config = createDefaultCalendar(now);
    expect(realDateToCustomDate(config, now)).toEqual({ year: 1, monthIndex: 0, day: 1 });
  });

  it("starts the custom day at local midnight so 09:00 means 9 AM", () => {
    const now = new Date(2026, 11, 18, 15, 42);
    const config = createDefaultCalendar(now);
    const nineAm = customDateToRealDate(config, { year: 1, monthIndex: 0, day: 1 }, "09:00");
    expect(nineAm.getTime()).toBe(new Date(2026, 11, 18, 9, 0).getTime());
  });

  it("moves on to the next custom day after 24 real hours", () => {
    const now = new Date(2026, 11, 18, 15, 42);
    const config = createDefaultCalendar(now);
    const tomorrow = new Date(2026, 11, 19, 8, 0);
    expect(realDateToCustomDate(config, tomorrow)).toEqual({ year: 1, monthIndex: 0, day: 2 });
  });
});
