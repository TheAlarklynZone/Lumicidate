import type { Routine } from "../../shared/types";

interface RoutineRowProps {
  routine: Routine;
  isDoneToday: boolean;
  onToggleComplete: (routine: Routine) => void;
}

const MODE_BADGE_CLASS: Record<Routine["mode"], string> = {
  quick: "badge badge-quick",
  regular: "badge badge-regular",
  max: "badge badge-max",
};

export default function RoutineRow({ routine, isDoneToday, onToggleComplete }: RoutineRowProps) {
  return (
    <div className="routine-row">
      <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
        <button
          className={`checkbox-circle${isDoneToday ? " done" : ""}`}
          aria-label={isDoneToday ? "Mark incomplete" : "Mark complete"}
          onClick={() => onToggleComplete(routine)}
        />
        <div>
          <p style={{ margin: 0, fontWeight: 500 }}>{routine.title}</p>
          <p style={{ margin: 0, fontSize: 12, color: "var(--text-secondary)" }}>
            {routine.timeOfDay ?? "Anytime"}
          </p>
        </div>
      </div>
      <span className={MODE_BADGE_CLASS[routine.mode]}>{routine.mode}</span>
    </div>
  );
}
