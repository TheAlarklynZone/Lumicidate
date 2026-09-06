import type { CalendarConfig, CustomDate, Routine } from "./types.js";
import {
  customDateToDayIndex,
  dayIndexToCustomDate,
  getWeekdayIndex,
  isSameDate,
} from "./calendarEngine.js";

/** Whether `routine` is scheduled to occur on `date`, ignoring pause state. */
export function isRoutineDueOn(
  config: CalendarConfig,
  routine: Routine,
  date: CustomDate
): boolean {
  const schedule = routine.schedule;

  switch (schedule.kind) {
    case "daily":
      return true;
    case "weekly":
      return schedule.daysOfWeek.includes(getWeekdayIndex(config, date));
    case "custom-interval": {
      const startIndex = customDateToDayIndex(config, schedule.startDate);
      const targetIndex = customDateToDayIndex(config, date);
      if (targetIndex < startIndex) return false;
      return (targetIndex - startIndex) % schedule.everyNDays === 0;
    }
    case "one-off":
      return isSameDate(schedule.date, date);
  }
}

/** Active (non-paused) routines due on the given custom date. */
export function getRoutinesDueOn(
  config: CalendarConfig,
  routines: Routine[],
  date: CustomDate
): Routine[] {
  return routines.filter(
    (routine) => !routine.isPaused && isRoutineDueOn(config, routine, date)
  );
}

/** Number of missed occurrences (due but not completed) counting back from `beforeDate`,
 * exclusive, up to `lookbackDays`. Feeds the auto-pause feature. */
export function countRecentMisses(
  config: CalendarConfig,
  routine: Routine,
  completedDates: CustomDate[],
  beforeDate: CustomDate,
  lookbackDays: number
): number {
  const beforeIndex = customDateToDayIndex(config, beforeDate);
  let misses = 0;

  for (let offset = 1; offset <= lookbackDays; offset++) {
    const checkDate = dayIndexToCustomDate(config, beforeIndex - offset);
    if (!isRoutineDueOn(config, routine, checkDate)) continue;
    const wasCompleted = completedDates.some((d) => isSameDate(d, checkDate));
    if (!wasCompleted) misses += 1;
  }

  return misses;
}
