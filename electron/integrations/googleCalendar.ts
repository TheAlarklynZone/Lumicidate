import type { GoogleCalendarSettings, RoutineCompletion } from "../../shared/types.js";

/**
 * Google Calendar sync. Routines appear as events; completions and status sync back to
 * Google Calendar. This stub shapes the contract the real integration (Google Calendar API,
 * OAuth2) will fill in.
 */
export async function pushCompletionsToGoogleCalendar(
  settings: GoogleCalendarSettings,
  completions: RoutineCompletion[]
): Promise<{ syncedCount: number }> {
  if (!settings.connected || !settings.calendarId) {
    return { syncedCount: 0 };
  }

  const unsynced = completions.filter((c) => !c.syncedToGoogleCalendar);
  if (unsynced.length === 0) {
    return { syncedCount: 0 };
  }

  // TODO: call the real Google Calendar API (events.insert / events.patch) using an
  // authenticated OAuth2 client. Left unimplemented pending credentials.
  return { syncedCount: 0 };
}
