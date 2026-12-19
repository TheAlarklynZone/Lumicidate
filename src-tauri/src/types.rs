//! Domain models. The JSON shape is the contract with the React renderer and with data files
//! written by the old Electron build, so field names mirror `shared/types.ts` exactly.

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NamedUnit {
    pub name: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub abbreviation: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CustomMonth {
    pub name: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub abbreviation: Option<String>,
    pub days_in_month: i64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Epoch {
    /// ISO date string (real-world) that anchors the custom calendar.
    pub real_world_date: String,
    pub custom_year: i64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CalendarConfig {
    pub world_name: String,
    pub days_of_week: Vec<NamedUnit>,
    pub months: Vec<CustomMonth>,
    pub epoch: Epoch,
    /// Length of a custom day in real-world hours.
    pub hours_per_day: f64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CustomDate {
    pub year: i64,
    /// 0-based index into `CalendarConfig::months`.
    pub month_index: i64,
    /// 1-based.
    pub day: i64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum RoutineMode {
    Quick,
    Regular,
    Max,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(
    tag = "kind",
    rename_all = "kebab-case",
    rename_all_fields = "camelCase"
)]
pub enum ScheduleType {
    Daily,
    Weekly {
        /// Indices into `CalendarConfig::days_of_week`.
        days_of_week: Vec<i64>,
    },
    CustomInterval {
        every_n_days: i64,
        start_date: CustomDate,
    },
    OneOff {
        date: CustomDate,
    },
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum SourceType {
    Notion,
    Manual,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RoutineSource {
    #[serde(rename = "type")]
    pub source_type: SourceType,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub notion_page_id: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AutoPause {
    pub enabled: bool,
    pub after_missed_count: i64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Routine {
    pub id: String,
    pub title: String,
    pub instructions: String,
    pub mode: RoutineMode,
    pub schedule: ScheduleType,
    /// "HH:MM" in custom-day time, or null for anytime.
    pub time_of_day: Option<String>,
    pub source: RoutineSource,
    pub auto_pause: AutoPause,
    pub is_paused: bool,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RoutineCompletion {
    pub id: String,
    pub routine_id: String,
    /// ISO real-world timestamp.
    pub completed_at: String,
    pub custom_date: CustomDate,
    pub synced_to_google_calendar: bool,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct NotionSettings {
    pub api_key: Option<String>,
    pub database_id: Option<String>,
    pub last_synced_at: Option<String>,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct GoogleCalendarSettings {
    pub connected: bool,
    pub calendar_id: Option<String>,
    pub last_synced_at: Option<String>,
}

/// Which release path the app checks for updates on.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum UpdateChannel {
    #[default]
    Stable,
    Alpha,
    Beta,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct UpdateSettings {
    pub channel: UpdateChannel,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct NotificationSettings {
    pub enabled: bool,
}

impl Default for NotificationSettings {
    fn default() -> Self {
        Self { enabled: true }
    }
}

/// Which parts of a date the dashboard shows.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct DisplaySettings {
    pub show_month: bool,
    pub show_weekday: bool,
}

impl Default for DisplaySettings {
    fn default() -> Self {
        Self { show_month: true, show_weekday: true }
    }
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct AppSettings {
    pub notion: NotionSettings,
    pub google_calendar: GoogleCalendarSettings,
    pub updates: UpdateSettings,
    pub notifications: NotificationSettings,
    pub display: DisplaySettings,
}

/// `Partial<AppSettings>` from the renderer: each present key replaces that whole section.
#[derive(Debug, Clone, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettingsPatch {
    pub notion: Option<NotionSettings>,
    pub google_calendar: Option<GoogleCalendarSettings>,
    pub updates: Option<UpdateSettings>,
    pub notifications: Option<NotificationSettings>,
    pub display: Option<DisplaySettings>,
}

impl AppSettings {
    pub fn apply(&mut self, patch: AppSettingsPatch) {
        if let Some(notion) = patch.notion {
            self.notion = notion;
        }
        if let Some(google_calendar) = patch.google_calendar {
            self.google_calendar = google_calendar;
        }
        if let Some(updates) = patch.updates {
            self.updates = updates;
        }
        if let Some(notifications) = patch.notifications {
            self.notifications = notifications;
        }
        if let Some(display) = patch.display {
            self.display = display;
        }
    }
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct AppState {
    pub calendar: Option<CalendarConfig>,
    pub routines: Vec<Routine>,
    pub completions: Vec<RoutineCompletion>,
    pub settings: AppSettings,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum UpdateStatusKind {
    Idle,
    Checking,
    Available,
    NotAvailable,
    Downloading,
    Downloaded,
    Error,
    Unsupported,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateStatus {
    pub kind: UpdateStatusKind,
    pub channel: UpdateChannel,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub version: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub percent: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub message: Option<String>,
}

impl UpdateStatus {
    pub fn new(kind: UpdateStatusKind, channel: UpdateChannel) -> Self {
        Self {
            kind,
            channel,
            version: None,
            percent: None,
            message: None,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn schedule_types_use_the_renderers_json_shape() {
        let weekly: ScheduleType =
            serde_json::from_value(json!({ "kind": "weekly", "daysOfWeek": [0, 2] })).unwrap();
        assert_eq!(weekly, ScheduleType::Weekly { days_of_week: vec![0, 2] });

        let interval: ScheduleType = serde_json::from_value(json!({
            "kind": "custom-interval",
            "everyNDays": 3,
            "startDate": { "year": 1, "monthIndex": 0, "day": 1 }
        }))
        .unwrap();
        assert!(matches!(interval, ScheduleType::CustomInterval { every_n_days: 3, .. }));

        assert_eq!(
            serde_json::to_value(ScheduleType::Daily).unwrap(),
            json!({ "kind": "daily" })
        );
        assert_eq!(
            serde_json::to_value(ScheduleType::OneOff {
                date: CustomDate { year: 2, month_index: 1, day: 3 }
            })
            .unwrap(),
            json!({ "kind": "one-off", "date": { "year": 2, "monthIndex": 1, "day": 3 } })
        );
    }

    #[test]
    fn routine_round_trips_with_nulls_and_optional_fields() {
        let value = json!({
            "id": "r1", "title": "Stretch", "instructions": "", "mode": "quick",
            "schedule": { "kind": "daily" }, "timeOfDay": null,
            "source": { "type": "manual" },
            "autoPause": { "enabled": false, "afterMissedCount": 3 },
            "isPaused": false,
            "createdAt": "2026-01-01T00:00:00.000Z", "updatedAt": "2026-01-01T00:00:00.000Z"
        });
        let routine: Routine = serde_json::from_value(value.clone()).unwrap();
        assert_eq!(serde_json::to_value(&routine).unwrap(), value);
    }

    #[test]
    fn missing_state_sections_fall_back_to_defaults() {
        let state: AppState = serde_json::from_value(json!({ "routines": [] })).unwrap();
        assert!(state.calendar.is_none());
        assert_eq!(state.settings.updates.channel, UpdateChannel::Stable);
    }

    #[test]
    fn notifications_default_to_on_for_data_saved_before_the_setting_existed() {
        let state: AppState =
            serde_json::from_value(json!({ "settings": { "updates": { "channel": "beta" } } })).unwrap();
        assert!(state.settings.notifications.enabled);
    }

    #[test]
    fn month_and_weekday_display_default_to_shown_and_save_independently() {
        let state: AppState = serde_json::from_value(json!({})).unwrap();
        assert!(state.settings.display.show_month && state.settings.display.show_weekday);

        let mut settings = AppSettings::default();
        let patch: AppSettingsPatch =
            serde_json::from_value(json!({ "display": { "showMonth": false } })).unwrap();
        settings.apply(patch);
        assert!(!settings.display.show_month);
        assert!(settings.display.show_weekday);
    }

    #[test]
    fn update_status_serializes_like_the_renderer_expects() {
        let mut status = UpdateStatus::new(UpdateStatusKind::NotAvailable, UpdateChannel::Beta);
        assert_eq!(
            serde_json::to_value(&status).unwrap(),
            json!({ "kind": "not-available", "channel": "beta" })
        );
        status.percent = Some(42.5);
        assert_eq!(serde_json::to_value(&status).unwrap()["percent"], json!(42.5));
    }

    #[test]
    fn settings_patch_replaces_only_the_sections_it_names() {
        let mut settings = AppSettings::default();
        settings.notion.api_key = Some("secret".into());
        let patch: AppSettingsPatch = serde_json::from_value(
            json!({ "googleCalendar": { "connected": true, "calendarId": "c1", "lastSyncedAt": null } }),
        )
        .unwrap();
        settings.apply(patch);
        assert!(settings.google_calendar.connected);
        assert_eq!(settings.notion.api_key.as_deref(), Some("secret"));
    }
}
