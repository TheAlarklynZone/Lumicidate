//! External integrations. Both are still stubs that shape the contract the real clients will
//! fill in once API credentials exist (same status as the Electron build).

use crate::types::{GoogleCalendarSettings, NotionSettings, Routine, RoutineCompletion};

/// Read-only Notion client. Lumicidate never writes back to Notion; the app itself is the
/// primary editor for routines. Given API credentials, this returns routine templates found in
/// the configured database.
pub async fn fetch_routine_templates_from_notion(settings: &NotionSettings) -> Vec<Routine> {
    if settings.api_key.is_none() || settings.database_id.is_none() {
        return Vec::new();
    }

    // TODO: call the real Notion API and map database rows to `Routine`s once credentials exist.
    Vec::new()
}

/// Google Calendar sync: routines appear as events, completions sync back. Returns how many
/// completions were pushed.
pub async fn push_completions_to_google_calendar(
    settings: &GoogleCalendarSettings,
    completions: &[RoutineCompletion],
) -> usize {
    if !settings.connected || settings.calendar_id.is_none() {
        return 0;
    }
    if completions.iter().all(|c| c.synced_to_google_calendar) {
        return 0;
    }

    // TODO: call events.insert / events.patch with an authenticated OAuth2 client once
    // credentials exist.
    0
}
