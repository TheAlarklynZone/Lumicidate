import { useState } from "react";
import { useAppStore } from "../state/appStore";
import type { CalendarConfig, CustomMonth, NamedUnit } from "../../shared/types";

interface MonthDraft {
  name: string;
  abbreviation?: string;
  daysInMonth: string;
}

function toMonthDrafts(months: CustomMonth[]): MonthDraft[] {
  return months.map((m) => ({ ...m, daysInMonth: String(m.daysInMonth) }));
}

/** Builds the calendar to save from the form, or explains what needs fixing. */
function buildCalendar(
  base: CalendarConfig,
  worldName: string,
  hoursPerDay: string,
  days: NamedUnit[],
  months: MonthDraft[]
): { config: CalendarConfig } | { error: string } {
  const hours = Number(hoursPerDay);
  if (!Number.isFinite(hours) || hours <= 0 || hours > 48) {
    return { error: "Hours in a day must be between 1 and 48." };
  }
  if (days.length === 0) return { error: "Keep at least one day of the week." };
  if (months.length === 0) return { error: "Keep at least one month." };

  const builtMonths: CustomMonth[] = [];
  for (const [i, month] of months.entries()) {
    const length = Number(month.daysInMonth);
    if (!Number.isInteger(length) || length < 1) {
      return { error: `Month ${i + 1} needs a whole number of days (1 or more).` };
    }
    builtMonths.push({ ...month, name: month.name.trim() || `Month ${i + 1}`, daysInMonth: length });
  }

  return {
    config: {
      // The start date stays put, so editing never silently moves what "today" counts from.
      ...base,
      worldName: worldName.trim() || "My World",
      hoursPerDay: hours,
      daysOfWeek: days.map((d, i) => ({ ...d, name: d.name.trim() || `Day ${i + 1}` })),
      months: builtMonths,
    },
  };
}

export default function CalendarEditor() {
  const { state, setCalendar } = useAppStore();
  const saved = state!.calendar!;

  const [worldName, setWorldName] = useState(saved.worldName);
  const [hoursPerDay, setHoursPerDay] = useState(String(saved.hoursPerDay));
  const [days, setDays] = useState<NamedUnit[]>(saved.daysOfWeek);
  const [months, setMonths] = useState<MonthDraft[]>(toMonthDrafts(saved.months));
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const updateDay = (index: number, name: string) =>
    setDays((prev) => prev.map((d, i) => (i === index ? { ...d, name } : d)));

  const updateMonth = (index: number, patch: Partial<MonthDraft>) =>
    setMonths((prev) => prev.map((m, i) => (i === index ? { ...m, ...patch } : m)));

  const reset = () => {
    setWorldName(saved.worldName);
    setHoursPerDay(String(saved.hoursPerDay));
    setDays(saved.daysOfWeek);
    setMonths(toMonthDrafts(saved.months));
    setMessage(null);
  };

  const save = async () => {
    const result = buildCalendar(saved, worldName, hoursPerDay, days, months);
    if ("error" in result) {
      setMessage({ text: result.error, isError: true });
      return;
    }
    await setCalendar(result.config);
    setDays(result.config.daysOfWeek);
    setMonths(toMonthDrafts(result.config.months));
    setMessage({ text: "Calendar saved.", isError: false });
  };

  return (
    <div className="card">
      <p style={{ marginTop: 0, fontWeight: 500 }}>Your calendar</p>
      <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
        The foundation everything else lives on. Renaming is always safe. Adding, removing, or
        resizing days and months changes which date today falls on, and weekly routines point at
        days by position, so give your routines a look afterwards.
      </p>

      <div className="repeat-row">
        <div className="field">
          <label>World name</label>
          <input
            type="text"
            value={worldName}
            placeholder="e.g. Aetherfall"
            onChange={(e) => setWorldName(e.target.value)}
          />
        </div>
        <div className="field">
          <label>Real-world hours in one custom day</label>
          <input
            type="number"
            min={1}
            max={48}
            value={hoursPerDay}
            onChange={(e) => setHoursPerDay(e.target.value)}
          />
        </div>
      </div>

      <p style={{ fontWeight: 500, marginBottom: "0.5rem" }}>Days of the week</p>
      {days.map((day, i) => (
        <div className="repeat-row" key={i}>
          <div className="field">
            <label>Day {i + 1}</label>
            <input type="text" value={day.name} onChange={(e) => updateDay(i, e.target.value)} />
          </div>
          <button
            className="btn btn-ghost"
            disabled={days.length <= 1}
            aria-label={`Remove day ${i + 1}`}
            onClick={() => setDays((prev) => prev.filter((_, j) => j !== i))}
          >
            Remove
          </button>
        </div>
      ))}
      <button
        className="btn btn-ghost"
        onClick={() => setDays((prev) => [...prev, { name: `Day ${prev.length + 1}` }])}
      >
        + Add day
      </button>

      <p style={{ fontWeight: 500, margin: "1.25rem 0 0.5rem" }}>Months</p>
      {months.map((month, i) => (
        <div className="repeat-row" key={i}>
          <div className="field">
            <label>Month {i + 1} name</label>
            <input
              type="text"
              value={month.name}
              onChange={(e) => updateMonth(i, { name: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Days in month</label>
            <input
              type="number"
              min={1}
              value={month.daysInMonth}
              onChange={(e) => updateMonth(i, { daysInMonth: e.target.value })}
            />
          </div>
          <button
            className="btn btn-ghost"
            disabled={months.length <= 1}
            aria-label={`Remove month ${i + 1}`}
            onClick={() => setMonths((prev) => prev.filter((_, j) => j !== i))}
          >
            Remove
          </button>
        </div>
      ))}
      <button
        className="btn btn-ghost"
        onClick={() =>
          setMonths((prev) => [...prev, { name: `Month ${prev.length + 1}`, daysInMonth: "30" }])
        }
      >
        + Add month
      </button>

      <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", marginTop: "1.5rem" }}>
        <button className="btn btn-primary" onClick={() => void save()}>
          Save calendar
        </button>
        <button className="btn btn-secondary" onClick={reset}>
          Discard changes
        </button>
        {message && (
          <span
            role="status"
            style={{ fontSize: 13, color: message.isError ? "var(--danger)" : "var(--success)" }}
          >
            {message.text}
          </span>
        )}
      </div>
    </div>
  );
}
