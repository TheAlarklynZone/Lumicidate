import { useState } from "react";
import { useAppStore } from "../state/appStore";
import type { CalendarConfig, CustomMonth, NamedUnit } from "../../shared/types";

const DEFAULT_DAYS: NamedUnit[] = [
  { name: "Solmen" },
  { name: "Lunei" },
  { name: "Starrow" },
  { name: "Duskwane" },
  { name: "Emberdays" },
];

const DEFAULT_MONTHS: CustomMonth[] = [
  { name: "Frostmoor", daysInMonth: 30 },
  { name: "Verdance", daysInMonth: 30 },
  { name: "Suncrest", daysInMonth: 30 },
];

export default function Onboarding() {
  const { setCalendar } = useAppStore();
  const [step, setStep] = useState(0);
  const [worldName, setWorldName] = useState("");
  const [days, setDays] = useState<NamedUnit[]>(DEFAULT_DAYS);
  const [months, setMonths] = useState<CustomMonth[]>(DEFAULT_MONTHS);
  const [hoursPerDay, setHoursPerDay] = useState(24);

  const updateDay = (index: number, name: string) => {
    setDays((prev) => prev.map((d, i) => (i === index ? { ...d, name } : d)));
  };

  const updateMonth = (index: number, patch: Partial<CustomMonth>) => {
    setMonths((prev) => prev.map((m, i) => (i === index ? { ...m, ...patch } : m)));
  };

  const finish = async () => {
    const config: CalendarConfig = {
      worldName: worldName || "My World",
      daysOfWeek: days,
      months,
      epoch: { realWorldDate: new Date().toISOString(), customYear: 1 },
      hoursPerDay,
    };
    await setCalendar(config);
  };

  return (
    <div className="onboarding-shell">
      <p className="page-title">Welcome to Lumicidate ✨</p>
      <p className="page-subtitle">
        Let's build your world's calendar. This is the foundation everything else lives on.
      </p>

      <div className="card">
        {step === 0 && (
          <>
            <div className="field">
              <label>What's your world called?</label>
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
                onChange={(e) => setHoursPerDay(Number(e.target.value) || 24)}
              />
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <p style={{ marginTop: 0, fontWeight: 500 }}>Name your days of the week</p>
            {days.map((day, i) => (
              <div className="field" key={i}>
                <label>Day {i + 1}</label>
                <input type="text" value={day.name} onChange={(e) => updateDay(i, e.target.value)} />
              </div>
            ))}
            <button
              className="btn btn-ghost"
              onClick={() => setDays((prev) => [...prev, { name: `Day ${prev.length + 1}` }])}
            >
              + Add day
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <p style={{ marginTop: 0, fontWeight: 500 }}>Name your months and their length</p>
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
                    onChange={(e) => updateMonth(i, { daysInMonth: Number(e.target.value) || 1 })}
                  />
                </div>
              </div>
            ))}
            <button
              className="btn btn-ghost"
              onClick={() =>
                setMonths((prev) => [...prev, { name: `Month ${prev.length + 1}`, daysInMonth: 30 }])
              }
            >
              + Add month
            </button>
          </>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1.5rem" }}>
          <button
            className="btn btn-secondary"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
          >
            Back
          </button>
          {step < 2 ? (
            <button className="btn btn-primary" onClick={() => setStep((s) => s + 1)}>
              Next
            </button>
          ) : (
            <button className="btn btn-primary" onClick={() => void finish()}>
              Create my calendar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
