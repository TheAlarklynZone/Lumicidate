//! Whether a routine is scheduled on a given custom date. Port of `isRoutineDueOn` from
//! `shared/routineSchedule.ts`.

use crate::calendar::{custom_date_to_day_index, get_weekday_index};
use crate::types::{CalendarConfig, CustomDate, Routine, ScheduleType};

/// Whether `routine` is scheduled to occur on `date`, ignoring pause state.
pub fn is_routine_due_on(config: &CalendarConfig, routine: &Routine, date: &CustomDate) -> bool {
    match &routine.schedule {
        ScheduleType::Daily => true,
        ScheduleType::Weekly { days_of_week } => get_weekday_index(config, date)
            .is_some_and(|weekday| days_of_week.contains(&weekday)),
        ScheduleType::CustomInterval { every_n_days, start_date } => {
            if *every_n_days <= 0 {
                return false;
            }
            let start = custom_date_to_day_index(config, start_date);
            let target = custom_date_to_day_index(config, date);
            target >= start && (target - start) % every_n_days == 0
        }
        ScheduleType::OneOff { date: scheduled } => scheduled == date,
    }
}

#[cfg(test)]
pub(crate) mod test_support {
    use crate::types::{AutoPause, Routine, RoutineMode, RoutineSource, ScheduleType, SourceType};

    pub fn routine(id: &str, schedule: ScheduleType) -> Routine {
        Routine {
            id: id.into(),
            title: format!("Routine {id}"),
            instructions: String::new(),
            mode: RoutineMode::Regular,
            schedule,
            time_of_day: None,
            source: RoutineSource { source_type: SourceType::Manual, notion_page_id: None },
            auto_pause: AutoPause { enabled: false, after_missed_count: 3 },
            is_paused: false,
            created_at: "2026-01-01T00:00:00.000Z".into(),
            updated_at: "2026-01-01T00:00:00.000Z".into(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::test_support::routine;
    use super::*;
    use crate::calendar::test_support::aetherfall;

    fn date(day: i64) -> CustomDate {
        CustomDate { year: 1, month_index: 0, day }
    }

    #[test]
    fn daily_routines_are_due_every_day() {
        let config = aetherfall();
        let r = routine("a", ScheduleType::Daily);
        assert!(is_routine_due_on(&config, &r, &date(1)));
        assert!(is_routine_due_on(&config, &r, &date(15)));
    }

    #[test]
    fn weekly_routines_only_fire_on_configured_weekdays() {
        let config = aetherfall();
        let r = routine("a", ScheduleType::Weekly { days_of_week: vec![0] });
        assert!(is_routine_due_on(&config, &r, &date(1)));
        assert!(!is_routine_due_on(&config, &r, &date(2)));
        assert!(is_routine_due_on(&config, &r, &date(6)));
    }

    #[test]
    fn custom_interval_fires_every_n_days_from_the_start_date() {
        let config = aetherfall();
        let r = routine(
            "a",
            ScheduleType::CustomInterval { every_n_days: 3, start_date: date(1) },
        );
        assert!(is_routine_due_on(&config, &r, &date(1)));
        assert!(is_routine_due_on(&config, &r, &date(4)));
        assert!(!is_routine_due_on(&config, &r, &date(2)));
    }

    #[test]
    fn custom_interval_never_fires_before_its_start_or_with_a_zero_interval() {
        let config = aetherfall();
        let later = routine(
            "a",
            ScheduleType::CustomInterval { every_n_days: 2, start_date: date(10) },
        );
        assert!(!is_routine_due_on(&config, &later, &date(8)));
        let zero = routine(
            "b",
            ScheduleType::CustomInterval { every_n_days: 0, start_date: date(1) },
        );
        assert!(!is_routine_due_on(&config, &zero, &date(1)));
    }

    #[test]
    fn one_off_routines_fire_only_on_their_date() {
        let config = aetherfall();
        let r = routine("a", ScheduleType::OneOff { date: date(7) });
        assert!(is_routine_due_on(&config, &r, &date(7)));
        assert!(!is_routine_due_on(&config, &r, &date(8)));
    }
}
