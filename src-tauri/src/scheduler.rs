//! Desktop notifications for routines that come due. Port of `electron/notificationScheduler.ts`:
//! polls once a minute and fires the minute a due, unpaused routine's scheduled time arrives,
//! using the custom calendar's own time math. Desktop only, no email.

use crate::calendar::{custom_date_to_real_ms, is_usable, real_ms_to_custom_date};
use crate::schedule::is_routine_due_on;
use crate::store::Store;
use crate::types::AppState;
use std::{collections::HashSet, time::Duration};
use tauri::{AppHandle, Manager};
use tauri_plugin_notification::NotificationExt;
use tokio::time::{interval_at, Instant, MissedTickBehavior};

const CHECK_INTERVAL: Duration = Duration::from_secs(60);
/// A routine still counts as "due now" for this many minutes after its time, so a slightly late
/// tick (or a laptop waking up) does not swallow the reminder.
const GRACE_MINUTES: f64 = 5.0;
const MAX_REMEMBERED: usize = 10_000;

/// Titles of routines whose reminder should fire at `now_ms`. Each routine fires at most once
/// per custom day; fired reminders are remembered in `notified`.
pub fn due_notifications(state: &AppState, now_ms: i64, notified: &mut HashSet<String>) -> Vec<String> {
    let mut fire = Vec::new();
    if !state.settings.notifications.enabled {
        return fire;
    }
    let Some(calendar) = state.calendar.as_ref().filter(|c| is_usable(c)) else {
        return fire;
    };
    let Some(current) = real_ms_to_custom_date(calendar, now_ms) else {
        return fire;
    };
    let date_key = format!("{}-{}-{}", current.year, current.month_index, current.day);

    for routine in &state.routines {
        if routine.is_paused || !is_routine_due_on(calendar, routine, &current) {
            continue;
        }
        let Some(time_of_day) = routine.time_of_day.as_deref().filter(|t| !t.is_empty()) else {
            continue;
        };
        let key = format!("{}::{}", routine.id, date_key);
        if notified.contains(&key) {
            continue;
        }
        let Some(due_at) = custom_date_to_real_ms(calendar, &current, Some(time_of_day)) else {
            continue;
        };

        let minutes_until_due = (due_at - now_ms) as f64 / 60_000.0;
        if minutes_until_due <= 0.0 && minutes_until_due > -GRACE_MINUTES {
            notified.insert(key);
            fire.push(routine.title.clone());
        }
    }

    if notified.len() > MAX_REMEMBERED {
        notified.clear();
    }
    fire
}

pub fn start(app: AppHandle) {
    tauri::async_runtime::spawn(async move {
        let mut ticker = interval_at(Instant::now() + CHECK_INTERVAL, CHECK_INTERVAL);
        ticker.set_missed_tick_behavior(MissedTickBehavior::Skip);
        let mut notified = HashSet::new();

        loop {
            ticker.tick().await;
            let state = app.state::<Store>().snapshot();
            let now_ms = chrono::Utc::now().timestamp_millis();

            for title in due_notifications(&state, now_ms, &mut notified) {
                if let Err(err) = app
                    .notification()
                    .builder()
                    .title("Lumicidate")
                    .body(format!("{title} is due now."))
                    .show()
                {
                    eprintln!("lumicidate: could not show notification: {err}");
                }
            }
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::calendar::test_support::aetherfall;
    use crate::schedule::test_support::routine;
    use crate::types::ScheduleType;

    const MINUTE: i64 = 60_000;

    fn state_with(time_of_day: Option<&str>) -> AppState {
        let mut r = routine("r1", ScheduleType::Daily);
        r.time_of_day = time_of_day.map(String::from);
        AppState { calendar: Some(aetherfall()), routines: vec![r], ..AppState::default() }
    }

    fn nine_am(state: &AppState) -> i64 {
        let calendar = state.calendar.as_ref().unwrap();
        let day = crate::types::CustomDate { year: 1, month_index: 0, day: 1 };
        custom_date_to_real_ms(calendar, &day, Some("09:00")).unwrap()
    }

    #[test]
    fn fires_once_when_the_scheduled_time_arrives() {
        let state = state_with(Some("09:00"));
        let due = nine_am(&state);
        let mut notified = HashSet::new();

        assert!(due_notifications(&state, due - MINUTE, &mut notified).is_empty());
        assert_eq!(due_notifications(&state, due, &mut notified), vec!["Routine r1"]);
        assert!(due_notifications(&state, due + MINUTE, &mut notified).is_empty());
    }

    #[test]
    fn a_slightly_late_tick_still_fires_but_a_stale_one_does_not() {
        let state = state_with(Some("09:00"));
        let due = nine_am(&state);

        let mut notified = HashSet::new();
        assert_eq!(due_notifications(&state, due + 4 * MINUTE, &mut notified).len(), 1);

        let mut notified = HashSet::new();
        assert!(due_notifications(&state, due + 6 * MINUTE, &mut notified).is_empty());
    }

    #[test]
    fn skips_paused_untimed_and_calendarless_routines() {
        let mut paused = state_with(Some("09:00"));
        paused.routines[0].is_paused = true;
        let due = nine_am(&paused);
        assert!(due_notifications(&paused, due, &mut HashSet::new()).is_empty());

        let untimed = state_with(None);
        assert!(due_notifications(&untimed, due, &mut HashSet::new()).is_empty());

        let mut no_calendar = state_with(Some("09:00"));
        no_calendar.calendar = None;
        assert!(due_notifications(&no_calendar, due, &mut HashSet::new()).is_empty());
    }

    #[test]
    fn stays_silent_when_notifications_are_turned_off() {
        let mut state = state_with(Some("09:00"));
        state.settings.notifications.enabled = false;
        let due = nine_am(&state);
        assert!(due_notifications(&state, due, &mut HashSet::new()).is_empty());
    }

    #[test]
    fn fires_again_on_the_next_custom_day() {
        let state = state_with(Some("09:00"));
        let due = nine_am(&state);
        let mut notified = HashSet::new();
        assert_eq!(due_notifications(&state, due, &mut notified).len(), 1);
        assert_eq!(due_notifications(&state, due + 24 * 60 * MINUTE, &mut notified).len(), 1);
    }
}
