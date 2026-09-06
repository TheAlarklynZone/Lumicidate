import { describe, expect, it } from "vitest";
import type { CalendarConfig, Routine } from "./types.js";
import { countRecentMisses, getRoutinesDueOn, isRoutineDueOn } from "./routineSchedule.js";

const config: CalendarConfig = {
  worldName: "Aetherfall",
  daysOfWeek: [{ name: "Solmen" }, { name: "Lunei" }, { name: "Starrow" }],
  months: [{ name: "Frostmoor", daysInMonth: 30 }],
  epoch: { realWorldDate: "2026-01-01T00:00:00.000Z", customYear: 1 },
  hoursPerDay: 24,
};

function makeRoutine(overrides: Partial<Routine>): Routine {
  return {
    id: "r1",
    title: "Test routine",
    instructions: "",
    mode: "regular",
    schedule: { kind: "daily" },
    timeOfDay: null,
    source: { type: "manual" },
    autoPause: { enabled: false, afterMissedCount: 3 },
    isPaused: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

describe("routineSchedule", () => {
  it("daily routines are due every day", () => {
    const routine = makeRoutine({ schedule: { kind: "daily" } });
    expect(isRoutineDueOn(config, routine, { year: 1, monthIndex: 0, day: 1 })).toBe(true);
    expect(isRoutineDueOn(config, routine, { year: 1, monthIndex: 0, day: 15 })).toBe(true);
  });

  it("weekly routines only fire on the configured weekdays", () => {
    const routine = makeRoutine({ schedule: { kind: "weekly", daysOfWeek: [0] } });
    const day1 = { year: 1, monthIndex: 0, day: 1 }; // weekday index 0
    const day2 = { year: 1, monthIndex: 0, day: 2 }; // weekday index 1
    expect(isRoutineDueOn(config, routine, day1)).toBe(true);
    expect(isRoutineDueOn(config, routine, day2)).toBe(false);
  });

  it("custom-interval routines fire every N days from the start date", () => {
    const routine = makeRoutine({
      schedule: {
        kind: "custom-interval",
        everyNDays: 3,
        startDate: { year: 1, monthIndex: 0, day: 1 },
      },
    });
    expect(isRoutineDueOn(config, routine, { year: 1, monthIndex: 0, day: 1 })).toBe(true);
    expect(isRoutineDueOn(config, routine, { year: 1, monthIndex: 0, day: 4 })).toBe(true);
    expect(isRoutineDueOn(config, routine, { year: 1, monthIndex: 0, day: 2 })).toBe(false);
  });

  it("excludes paused routines from due list", () => {
    const routine = makeRoutine({ schedule: { kind: "daily" }, isPaused: true });
    expect(getRoutinesDueOn(config, [routine], { year: 1, monthIndex: 0, day: 1 })).toEqual([]);
  });

  it("counts recent misses for auto-pause", () => {
    const routine = makeRoutine({ schedule: { kind: "daily" } });
    const beforeDate = { year: 1, monthIndex: 0, day: 5 };
    const completed = [{ year: 1, monthIndex: 0, day: 4 }];
    // Days 1-4 are due (4 occurrences), only day 4 completed -> 3 misses.
    expect(countRecentMisses(config, routine, completed, beforeDate, 4)).toBe(3);
  });
});
