import { useMemo } from "react";
import { useAppStore } from "../state/appStore";
import { addDays, formatCustomDate, getWeekdayName, today } from "../../shared/calendarEngine";
import { getRoutinesDueOn } from "../../shared/routineSchedule";
import type { CustomDate, Routine, RoutineCompletion } from "../../shared/types";
import RoutineRow from "../components/RoutineRow";

function isSameCustomDate(a: CustomDate, b: CustomDate): boolean {
  return a.year === b.year && a.monthIndex === b.monthIndex && a.day === b.day;
}

export default function Dashboard() {
  const { state, recordCompletion } = useAppStore();
  const calendar = state!.calendar!;
  const routines = state!.routines;
  const completions = state!.completions;
  const { showMonth, showWeekday } = state!.settings.display;

  const currentDate = useMemo(() => today(calendar), [calendar]);
  const dueToday = useMemo(
    () => getRoutinesDueOn(calendar, routines, currentDate),
    [calendar, routines, currentDate]
  );

  const completedToday = useMemo(
    () => new Set(
      completions
        .filter((c) => isSameCustomDate(c.customDate, currentDate))
        .map((c) => c.routineId)
    ),
    [completions, currentDate]
  );

  const upcoming = useMemo(() => {
    const results: { date: CustomDate; routines: Routine[] }[] = [];
    for (let offset = 1; offset <= 3; offset++) {
      const date = addDays(calendar, currentDate, offset);
      const due = getRoutinesDueOn(calendar, routines, date);
      if (due.length > 0) results.push({ date, routines: due });
    }
    return results;
  }, [calendar, routines, currentDate]);

  const handleToggle = (routine: Routine) => {
    if (completedToday.has(routine.id)) return;
    const completion: RoutineCompletion = {
      id: `${routine.id}-${Date.now()}`,
      routineId: routine.id,
      completedAt: new Date().toISOString(),
      customDate: currentDate,
      syncedToGoogleCalendar: false,
    };
    void recordCompletion(completion);
  };

  return (
    <div>
      <p className="page-title">
        {showWeekday ? `Today, ${getWeekdayName(calendar, currentDate)}` : "Today"}
      </p>
      <p className="page-subtitle">{formatCustomDate(calendar, currentDate, { showMonth })}</p>

      <div className="grid" style={{ gridTemplateColumns: "2fr 1fr" }}>
        <div className="card">
          <p style={{ marginTop: 0, fontWeight: 500 }}>Today's routines</p>
          {dueToday.length === 0 ? (
            <div className="empty-state">Nothing scheduled today. Enjoy the breathing room 🌙</div>
          ) : (
            dueToday.map((routine) => (
              <RoutineRow
                key={routine.id}
                routine={routine}
                isDoneToday={completedToday.has(routine.id)}
                onToggleComplete={handleToggle}
              />
            ))
          )}
        </div>

        <div className="card">
          <p style={{ marginTop: 0, fontWeight: 500 }}>Upcoming</p>
          {upcoming.length === 0 ? (
            <p style={{ color: "var(--text-secondary)", fontSize: 13 }}>Nothing else on the horizon.</p>
          ) : (
            upcoming.map(({ date, routines: due }) => (
              <div key={`${date.year}-${date.monthIndex}-${date.day}`} style={{ marginBottom: "0.75rem" }}>
                <p style={{ margin: "0 0 0.35rem", fontSize: 12, color: "var(--text-secondary)" }}>
                  {formatCustomDate(calendar, date, { showMonth })}
                </p>
                {due.map((routine) => (
                  <p key={routine.id} style={{ margin: "0 0 0.25rem", fontSize: 13 }}>
                    {routine.title}
                  </p>
                ))}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
