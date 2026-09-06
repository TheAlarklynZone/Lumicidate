import { useEffect, useState } from "react";
import { useAppStore } from "./state/appStore";
import Sidebar from "./components/Sidebar";
import Onboarding from "./pages/Onboarding";
import Dashboard from "./pages/Dashboard";
import Routines from "./pages/Routines";
import Settings from "./pages/Settings";

export type Page = "dashboard" | "routines" | "settings";

export default function App() {
  const { state, isLoading, refresh } = useAppStore();
  const [page, setPage] = useState<Page>("dashboard");

  useEffect(() => {
    void refresh();
  }, [refresh]);

  if (isLoading || !state) {
    return (
      <div className="empty-state" style={{ paddingTop: "4rem" }}>
        Loading Lumicidate…
      </div>
    );
  }

  if (!state.calendar) {
    return <Onboarding />;
  }

  return (
    <div className="app-shell">
      <Sidebar page={page} onNavigate={setPage} worldName={state.calendar.worldName} />
      <div className="main-content">
        {page === "dashboard" && <Dashboard />}
        {page === "routines" && <Routines />}
        {page === "settings" && <Settings />}
      </div>
    </div>
  );
}
