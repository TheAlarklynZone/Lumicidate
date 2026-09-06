import { useState } from "react";
import { useAppStore } from "../state/appStore";
import type { Routine, RoutineMode, ScheduleType } from "../../shared/types";

function blankRoutine(): Routine {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title: "",
    instructions: "",
    mode: "regular",
    schedule: { kind: "daily" },
    timeOfDay: null,
    source: { type: "manual" },
    autoPause: { enabled: true, afterMissedCount: 3 },
    isPaused: false,
    createdAt: now,
    updatedAt: now,
  };
}

const MODES: RoutineMode[] = ["quick", "regular", "max"];

export default function Routines() {
  const { state, saveRoutine, deleteRoutine } = useAppStore();
  const calendar = state!.calendar!;
  const routines = state!.routines;
  const [draft, setDraft] = useState<Routine | null>(null);

  const startNew = () => setDraft(blankRoutine());

  const updateScheduleKind = (kind: ScheduleType["kind"]) => {
    if (!draft) return;
    let schedule: ScheduleType;
    switch (kind) {
      case "daily":
        schedule = { kind: "daily" };
        break;
      case "weekly":
        schedule = { kind: "weekly", daysOfWeek: [0] };
        break;
      case "custom-interval":
        schedule = { kind: "custom-interval", everyNDays: 2, startDate: { year: 1, monthIndex: 0, day: 1 } };
        break;
      case "one-off":
        schedule = { kind: "one-off", date: { year: 1, monthIndex: 0, day: 1 } };
        break;
    }
    setDraft({ ...draft, schedule });
  };

  const save = async () => {
    if (!draft || !draft.title.trim()) return;
    await saveRoutine({ ...draft, updatedAt: new Date().toISOString() });
    setDraft(null);
  };

  const togglePause = async (routine: Routine) => {
    await saveRoutine({ ...routine, isPaused: !routine.isPaused, updatedAt: new Date().toISOString() });
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <p className="page-title">Routines</p>
          <p className="page-subtitle">Create, schedule, and manage your recurring routines.</p>
        </div>
        {!draft && (
          <button className="btn btn-primary" onClick={startNew}>
            + New routine
          </button>
        )}
      </div>

      {draft && (
        <div className="card" style={{ marginBottom: "1.5rem" }}>
          <div className="field">
            <label>Title</label>
            <input
              type="text"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Custom instructions</label>
            <textarea
              rows={3}
              value={draft.instructions}
              onChange={(e) => setDraft({ ...draft, instructions: e.target.value })}
            />
          </div>
          <div className="repeat-row">
            <div className="field">
              <label>Mode</label>
              <select
                value={draft.mode}
                onChange={(e) => setDraft({ ...draft, mode: e.target.value as RoutineMode })}
              >
                {MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {mode[0].toUpperCase() + mode.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Time of day (optional)</label>
              <input
                type="time"
                value={draft.timeOfDay ?? ""}
                onChange={(e) => setDraft({ ...draft, timeOfDay: e.target.value || null })}
              />
            </div>
          </div>

          <div className="field">
            <label>Schedule type</label>
            <select
              value={draft.schedule.kind}
              onChange={(e) => updateScheduleKind(e.target.value as ScheduleType["kind"])}
            >
              <option value="daily">Every day</option>
              <option value="weekly">Specific weekdays</option>
              <option value="custom-interval">Every N days</option>
              <option value="one-off">One-off date</option>
            </select>
          </div>

          {draft.schedule.kind === "weekly" && (
            <div className="field">
              <label>Days of the week</label>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                {calendar.daysOfWeek.map((day, i) => {
                  const schedule = draft.schedule as Extract<ScheduleType, { kind: "weekly" }>;
                  const selected = schedule.daysOfWeek.includes(i);
                  return (
                    <button
                      key={i}
                      type="button"
                      className={selected ? "btn btn-primary" : "btn btn-secondary"}
                      onClick={() => {
                        const daysOfWeek = selected
                          ? schedule.daysOfWeek.filter((d) => d !== i)
                          : [...schedule.daysOfWeek, i];
                        setDraft({ ...draft, schedule: { kind: "weekly", daysOfWeek } });
                      }}
                    >
                      {day.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {draft.schedule.kind === "custom-interval" && (
            <div className="field">
              <label>Repeat every N days</label>
              <input
                type="number"
                min={1}
                value={draft.schedule.everyNDays}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    schedule: {
                      kind: "custom-interval",
                      everyNDays: Number(e.target.value) || 1,
                      startDate: (draft.schedule as Extract<ScheduleType, { kind: "custom-interval" }>).startDate,
                    },
                  })
                }
              />
            </div>
          )}

          <div className="field">
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <input
                type="checkbox"
                checked={draft.autoPause.enabled}
                onChange={(e) =>
                  setDraft({ ...draft, autoPause: { ...draft.autoPause, enabled: e.target.checked } })
                }
              />
              Auto-pause after repeated misses
            </label>
          </div>

          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button className="btn btn-primary" onClick={() => void save()}>
              Save routine
            </button>
            <button className="btn btn-ghost" onClick={() => setDraft(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="card">
        {routines.length === 0 ? (
          <div className="empty-state">No routines yet. Create your first one above.</div>
        ) : (
          routines.map((routine) => (
            <div className="routine-row" key={routine.id}>
              <div>
                <p style={{ margin: 0, fontWeight: 500 }}>
                  {routine.title} {routine.isPaused && <span style={{ color: "var(--text-secondary)" }}>(paused)</span>}
                </p>
                <p style={{ margin: 0, fontSize: 12, color: "var(--text-secondary)" }}>
                  {routine.schedule.kind} · {routine.mode}
                </p>
              </div>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button className="btn btn-secondary" onClick={() => void togglePause(routine)}>
                  {routine.isPaused ? "Resume" : "Pause"}
                </button>
                <button className="btn btn-ghost" onClick={() => setDraft(routine)}>
                  Edit
                </button>
                <button className="btn btn-danger" onClick={() => void deleteRoutine(routine.id)}>
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
