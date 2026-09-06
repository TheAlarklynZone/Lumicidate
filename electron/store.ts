import Store from "electron-store";
import type { AppState } from "../shared/types.js";

const defaults: AppState = {
  calendar: null,
  routines: [],
  completions: [],
  settings: {
    notion: { apiKey: null, databaseId: null, lastSyncedAt: null },
    googleCalendar: { connected: false, calendarId: null, lastSyncedAt: null },
    updates: { channel: "stable" },
  },
};

export const store = new Store<AppState>({
  name: "lumicidate-data",
  defaults,
});
