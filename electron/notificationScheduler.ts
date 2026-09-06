import { Notification } from "electron";
import type { AppState, Routine } from "../shared/types.js";
import { customDateToRealDate, today } from "../shared/calendarEngine.js";
import { isRoutineDueOn } from "../shared/routineSchedule.js";

const CHECK_INTERVAL_MS = 60 * 1000;
const notifiedRoutineKeys = new Set<string>();

function keyFor(routine: Routine, dateKey: string): string {
  return `${routine.id}::${dateKey}`;
}

/** Polls once a minute; fires a desktop notification the minute a due, unpaused routine's
 * scheduled time arrives, using the custom calendar's own time math. No email, desktop only. */
export function startNotificationScheduler(getState: () => AppState): () => void {
  const timer = setInterval(() => {
    const state = getState();
    if (!state.calendar) return;

    const calendar = state.calendar;
    const currentDate = today(calendar);
    const dateKey = `${currentDate.year}-${currentDate.monthIndex}-${currentDate.day}`;
    const now = new Date();

    for (const routine of state.routines) {
      if (routine.isPaused) continue;
      if (!isRoutineDueOn(calendar, routine, currentDate)) continue;
      if (!routine.timeOfDay) continue;

      const dueKey = keyFor(routine, dateKey);
      if (notifiedRoutineKeys.has(dueKey)) continue;

      const dueAt = customDateToRealDate(calendar, currentDate, routine.timeOfDay);
      const minutesUntilDue = (dueAt.getTime() - now.getTime()) / (60 * 1000);

      if (minutesUntilDue <= 0 && minutesUntilDue > -5) {
        new Notification({
          title: "Lumicidate",
          body: `${routine.title} is due now.`,
          silent: false,
        }).show();
        notifiedRoutineKeys.add(dueKey);
      }
    }

    if (notifiedRoutineKeys.size > 10_000) {
      notifiedRoutineKeys.clear();
    }
  }, CHECK_INTERVAL_MS);

  return () => clearInterval(timer);
}
