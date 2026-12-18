//! Pure math for the user's custom calendar. Port of `shared/calendarEngine.ts`, limited to
//! what the notification scheduler needs; the renderer keeps using the TypeScript version.

use crate::types::{CalendarConfig, CustomDate};
use chrono::{DateTime, NaiveDate};

pub fn days_in_year(config: &CalendarConfig) -> i64 {
    config.months.iter().map(|m| m.days_in_month).sum()
}

/// A calendar the math can run on: at least one day per year and week, and a positive day length.
pub fn is_usable(config: &CalendarConfig) -> bool {
    days_in_year(config) > 0
        && !config.days_of_week.is_empty()
        && config.hours_per_day > 0.0
        && config.months.iter().all(|m| m.days_in_month > 0)
}

/// Linear day count from custom-year `epoch.custom_year`, month 0, day 1 up to `date`.
pub fn custom_date_to_day_index(config: &CalendarConfig, date: &CustomDate) -> i64 {
    let years_elapsed = date.year - config.epoch.custom_year;
    let days_before_month: i64 = config
        .months
        .iter()
        .take(date.month_index.max(0) as usize)
        .map(|m| m.days_in_month)
        .sum();
    years_elapsed * days_in_year(config) + days_before_month + (date.day - 1)
}

pub fn day_index_to_custom_date(config: &CalendarConfig, day_index: i64) -> Option<CustomDate> {
    let year_length = days_in_year(config);
    if year_length <= 0 {
        return None;
    }

    let mut remaining = day_index.rem_euclid(year_length);
    let year = config.epoch.custom_year + day_index.div_euclid(year_length);

    for (month_index, month) in config.months.iter().enumerate() {
        if remaining < month.days_in_month {
            return Some(CustomDate {
                year,
                month_index: month_index as i64,
                day: remaining + 1,
            });
        }
        remaining -= month.days_in_month;
    }
    None
}

pub fn get_weekday_index(config: &CalendarConfig, date: &CustomDate) -> Option<i64> {
    let week_length = config.days_of_week.len() as i64;
    if week_length == 0 {
        return None;
    }
    Some(custom_date_to_day_index(config, date).rem_euclid(week_length))
}

/// Milliseconds since the Unix epoch for the calendar's real-world anchor. Accepts a full
/// RFC 3339 timestamp or a bare `YYYY-MM-DD` (read as UTC midnight, like JavaScript does).
pub fn epoch_ms(config: &CalendarConfig) -> Option<i64> {
    let raw = config.epoch.real_world_date.trim();
    if let Ok(parsed) = DateTime::parse_from_rfc3339(raw) {
        return Some(parsed.timestamp_millis());
    }
    NaiveDate::parse_from_str(raw, "%Y-%m-%d")
        .ok()
        .and_then(|d| d.and_hms_opt(0, 0, 0))
        .map(|d| d.and_utc().timestamp_millis())
}

fn parse_time_of_day(time_of_day: &str) -> Option<f64> {
    let (hours, minutes) = time_of_day.split_once(':')?;
    let hours: f64 = hours.trim().parse().ok()?;
    let minutes: f64 = minutes.trim().parse().ok()?;
    Some(hours * 60.0 + minutes)
}

/// Real-world instant (Unix ms) for a custom date plus an optional "HH:MM" custom-day time.
pub fn custom_date_to_real_ms(
    config: &CalendarConfig,
    date: &CustomDate,
    time_of_day: Option<&str>,
) -> Option<i64> {
    let ms_per_custom_day = config.hours_per_day * 60.0 * 60.0 * 1000.0;
    let mut offset_ms = custom_date_to_day_index(config, date) as f64 * ms_per_custom_day;

    if let Some(time) = time_of_day.filter(|t| !t.is_empty()) {
        let minutes_into_day = parse_time_of_day(time)?;
        offset_ms += minutes_into_day / (config.hours_per_day * 60.0) * ms_per_custom_day;
    }

    Some((epoch_ms(config)? as f64 + offset_ms).trunc() as i64)
}

pub fn real_ms_to_custom_date(config: &CalendarConfig, real_ms: i64) -> Option<CustomDate> {
    let ms_per_custom_day = config.hours_per_day * 60.0 * 60.0 * 1000.0;
    let day_index = ((real_ms - epoch_ms(config)?) as f64 / ms_per_custom_day).floor() as i64;
    day_index_to_custom_date(config, day_index)
}

#[cfg(test)]
pub(crate) mod test_support {
    use crate::types::{CalendarConfig, CustomMonth, Epoch, NamedUnit};

    pub fn aetherfall() -> CalendarConfig {
        let unit = |name: &str| NamedUnit { name: name.into(), abbreviation: None };
        let month = |name: &str| CustomMonth {
            name: name.into(),
            abbreviation: None,
            days_in_month: 30,
        };
        CalendarConfig {
            world_name: "Aetherfall".into(),
            days_of_week: ["Solmen", "Lunei", "Starrow", "Duskwane", "Emberdays"]
                .into_iter()
                .map(unit)
                .collect(),
            months: ["Frostmoor", "Verdance", "Suncrest"].into_iter().map(month).collect(),
            epoch: Epoch { real_world_date: "2026-01-01T00:00:00.000Z".into(), custom_year: 1 },
            hours_per_day: 24.0,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::test_support::aetherfall;
    use super::*;

    fn date(year: i64, month_index: i64, day: i64) -> CustomDate {
        CustomDate { year, month_index, day }
    }

    #[test]
    fn round_trips_custom_date_and_day_index() {
        let config = aetherfall();
        let d = date(1, 1, 15);
        let index = custom_date_to_day_index(&config, &d);
        assert_eq!(day_index_to_custom_date(&config, index), Some(d));
    }

    #[test]
    fn rolls_over_into_the_next_month_and_year() {
        let config = aetherfall();
        let end_of_month = custom_date_to_day_index(&config, &date(1, 0, 30));
        assert_eq!(day_index_to_custom_date(&config, end_of_month + 1), Some(date(1, 1, 1)));
        let end_of_year = custom_date_to_day_index(&config, &date(1, 2, 30));
        assert_eq!(day_index_to_custom_date(&config, end_of_year + 1), Some(date(2, 0, 1)));
    }

    #[test]
    fn day_indexes_before_the_epoch_map_to_earlier_years() {
        let config = aetherfall();
        assert_eq!(day_index_to_custom_date(&config, -1), Some(date(0, 2, 30)));
        assert_eq!(day_index_to_custom_date(&config, -91), Some(date(-1, 2, 30)));
    }

    #[test]
    fn weekday_index_is_cyclic() {
        let config = aetherfall();
        assert_eq!(
            get_weekday_index(&config, &date(1, 0, 1)),
            get_weekday_index(&config, &date(1, 0, 6))
        );
        assert_eq!(get_weekday_index(&config, &date(1, 0, 2)), Some(1));
    }

    #[test]
    fn real_date_at_the_epoch_is_the_first_custom_day() {
        let config = aetherfall();
        let ms = epoch_ms(&config).unwrap();
        assert_eq!(real_ms_to_custom_date(&config, ms), Some(date(1, 0, 1)));
        assert_eq!(real_ms_to_custom_date(&config, ms - 1), Some(date(0, 2, 30)));
    }

    #[test]
    fn round_trips_custom_date_through_real_time() {
        let config = aetherfall();
        let d = date(2, 1, 10);
        let ms = custom_date_to_real_ms(&config, &d, None).unwrap();
        assert_eq!(real_ms_to_custom_date(&config, ms), Some(d));
    }

    #[test]
    fn time_of_day_is_a_fraction_of_the_custom_day() {
        let mut config = aetherfall();
        config.hours_per_day = 10.0;
        let d = date(1, 0, 1);
        let start = custom_date_to_real_ms(&config, &d, None).unwrap();
        let halfway = custom_date_to_real_ms(&config, &d, Some("05:00")).unwrap();
        assert_eq!(halfway - start, 5 * 60 * 60 * 1000);
    }

    #[test]
    fn bad_time_of_day_yields_no_instant() {
        let config = aetherfall();
        assert_eq!(custom_date_to_real_ms(&config, &date(1, 0, 1), Some("soon")), None);
    }

    #[test]
    fn epoch_accepts_a_bare_date() {
        let mut config = aetherfall();
        config.epoch.real_world_date = "2026-01-01".into();
        assert_eq!(epoch_ms(&config), Some(1_767_225_600_000));
    }

    #[test]
    fn unusable_calendars_are_detected_instead_of_looping() {
        let mut config = aetherfall();
        config.months.clear();
        assert!(!is_usable(&config));
        assert_eq!(day_index_to_custom_date(&config, 5), None);
    }
}
