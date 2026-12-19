import { useState } from "react";
import { useAppStore } from "../state/appStore";
import UpdateCard from "../components/UpdateCard";
import CalendarEditor from "../components/CalendarEditor";

export default function Settings() {
  const { state, updateSettings } = useAppStore();
  const settings = state!.settings;
  const [notionKey, setNotionKey] = useState(settings.notion.apiKey ?? "");
  const [notionDb, setNotionDb] = useState(settings.notion.databaseId ?? "");
  const [syncStatus, setSyncStatus] = useState<string | null>(null);

  const saveNotion = async () => {
    await updateSettings({
      notion: { ...settings.notion, apiKey: notionKey || null, databaseId: notionDb || null },
    });
  };

  const syncNotion = async () => {
    setSyncStatus("Syncing…");
    const result = await window.lumicidate.syncNotionTemplates();
    setSyncStatus(`Imported ${result.importedCount} routine template(s).`);
  };

  const connectGoogle = async () => {
    // Real OAuth flow lands here once Google Calendar API credentials are wired up.
    await updateSettings({ googleCalendar: { ...settings.googleCalendar, connected: true } });
  };

  const syncGoogle = async () => {
    setSyncStatus("Syncing…");
    const result = await window.lumicidate.syncGoogleCalendar();
    setSyncStatus(`Synced ${result.syncedCount} completion(s) to Google Calendar.`);
  };

  return (
    <div>
      <p className="page-title">Settings</p>
      <p className="page-subtitle">Shape your calendar, connect Notion (read-only), and set up Google Calendar sync.</p>

      <CalendarEditor />

      <div className="card">
        <p style={{ marginTop: 0, fontWeight: 500 }}>Display</p>
        <label style={{ display: "flex", gap: "0.6rem", alignItems: "center", cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={settings.display.showMonth}
            onChange={(e) =>
              void updateSettings({ display: { ...settings.display, showMonth: e.target.checked } })
            }
          />
          Show the month
        </label>
        <label
          style={{ display: "flex", gap: "0.6rem", alignItems: "center", cursor: "pointer", marginTop: "0.5rem" }}
        >
          <input
            type="checkbox"
            checked={settings.display.showWeekday}
            onChange={(e) =>
              void updateSettings({ display: { ...settings.display, showWeekday: e.target.checked } })
            }
          />
          Show the weekday
        </label>
      </div>

      <div className="card">
        <p style={{ marginTop: 0, fontWeight: 500 }}>Notifications</p>
        <label style={{ display: "flex", gap: "0.6rem", alignItems: "center", cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={settings.notifications.enabled}
            onChange={(e) => void updateSettings({ notifications: { enabled: e.target.checked } })}
          />
          Desktop notifications when a routine is due
        </label>
        <div style={{ marginTop: "0.75rem" }}>
          <button
            className="btn btn-secondary"
            onClick={() => void window.lumicidate.notifyNow("Lumicidate", "Notifications are working.")}
          >
            Send test notification
          </button>
        </div>
      </div>

      <div className="card">
        <p style={{ marginTop: 0, fontWeight: 500 }}>Notion (read-only)</p>
        <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
          Notion is the source of truth for routine templates. Lumicidate never writes back —
          the app is your primary editor.
        </p>
        <div className="field">
          <label>API key</label>
          <input type="password" value={notionKey} onChange={(e) => setNotionKey(e.target.value)} />
        </div>
        <div className="field">
          <label>Database ID</label>
          <input type="text" value={notionDb} onChange={(e) => setNotionDb(e.target.value)} />
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button className="btn btn-primary" onClick={() => void saveNotion()}>
            Save
          </button>
          <button className="btn btn-secondary" onClick={() => void syncNotion()}>
            Sync now
          </button>
        </div>
        {settings.notion.lastSyncedAt && (
          <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>
            Last synced {new Date(settings.notion.lastSyncedAt).toLocaleString()}
          </p>
        )}
      </div>

      <div className="card">
        <p style={{ marginTop: 0, fontWeight: 500 }}>Google Calendar</p>
        <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
          Routines appear as events; completions sync back to Google Calendar automatically.
        </p>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button className="btn btn-primary" onClick={() => void connectGoogle()}>
            {settings.googleCalendar.connected ? "Reconnect" : "Connect Google Calendar"}
          </button>
          <button className="btn btn-secondary" onClick={() => void syncGoogle()}>
            Sync now
          </button>
        </div>
        {settings.googleCalendar.lastSyncedAt && (
          <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>
            Last synced {new Date(settings.googleCalendar.lastSyncedAt).toLocaleString()}
          </p>
        )}
      </div>

      {syncStatus && (
        <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>{syncStatus}</p>
      )}

      <UpdateCard />
    </div>
  );
}
