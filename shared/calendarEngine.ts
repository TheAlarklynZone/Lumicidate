// Pure, side-effect-free math for the user's custom calendar. Shared by the renderer
// (rendering the dashboard/onboarding). The Rust backend keeps a port of the parts the
// notification scheduler needs in src-tauri/src/calendar.rs; keep both in step. It must not
// depend on React or the DOM.

import type { CalendarConfig, CustomDate } from "./types.js";

export function daysInYear(config: CalendarConfig): number {
  return config.months.reduce((sum, month) => sum + month.daysInMonth, 0);
}

/** Total days elapsed from custom-year `epochYear`, day 1, month 0 up to (and including
 * the start of) `date`. Used as a linear time axis for date math and real-world conversion. */
export function customDateToDayIndex(config: CalendarConfig, date: CustomDate): number {
  const yearLength = daysInYear(config);
  const yearsElapsed = date.year - config.epoch.customYear;
  let index = yearsElapsed * yearLength;

  for (let m = 0; m < date.monthIndex; m++) {
    index += config.months[m].daysInMonth;
  }

  return index + (date.day - 1);
}

export function dayIndexToCustomDate(config: CalendarConfig, dayIndex: number): CustomDate {
  const yearLength = daysInYear(config);
  let remaining = dayIndex;
  let year = config.epoch.customYear;

  while (remaining < 0) {
    remaining += yearLength;
    year -= 1;
  }
  while (remaining >= yearLength) {
    remaining -= yearLength;
    year += 1;
  }

  let monthIndex = 0;
  while (remaining >= config.months[monthIndex].daysInMonth) {
    remaining -= config.months[monthIndex].daysInMonth;
    monthIndex += 1;
  }

  return { year, monthIndex, day: remaining + 1 };
}

export function addDays(config: CalendarConfig, date: CustomDate, n: number): CustomDate {
  return dayIndexToCustomDate(config, customDateToDayIndex(config, date) + n);
}

export function getWeekdayIndex(config: CalendarConfig, date: CustomDate): number {
  const dayIndex = customDateToDayIndex(config, date);
  const weekLength = config.daysOfWeek.length;
  return ((dayIndex % weekLength) + weekLength) % weekLength;
}

export function isSameDate(a: CustomDate, b: CustomDate): boolean {
  return a.year === b.year && a.monthIndex === b.monthIndex && a.day === b.day;
}

/** Converts a custom date (+ optional "HH:MM" time-of-day, in custom-day hours) to a
 * real-world JS Date, using the calendar's epoch as the anchor. */
export function customDateToRealDate(
  config: CalendarConfig,
  date: CustomDate,
  timeOfDay: string | null = null
): Date {
  const dayIndex = customDateToDayIndex(config, date);
  const epochMs = new Date(config.epoch.realWorldDate).getTime();
  const msPerCustomDay = config.hoursPerDay * 60 * 60 * 1000;

  let offsetMs = dayIndex * msPerCustomDay;
  if (timeOfDay) {
    const [hours, minutes] = timeOfDay.split(":").map(Number);
    const fractionOfDay = (hours * 60 + minutes) / (config.hoursPerDay * 60);
    offsetMs += fractionOfDay * msPerCustomDay;
  }

  return new Date(epochMs + offsetMs);
}

/** Converts a real-world JS Date back to a custom date, given the calendar's epoch. */
export function realDateToCustomDate(config: CalendarConfig, realDate: Date): CustomDate {
  const epochMs = new Date(config.epoch.realWorldDate).getTime();
  const msPerCustomDay = config.hoursPerDay * 60 * 60 * 1000;
  const dayIndex = Math.floor((realDate.getTime() - epochMs) / msPerCustomDay);
  return dayIndexToCustomDate(config, dayIndex);
}

export function formatCustomDate(
  config: CalendarConfig,
  date: CustomDate,
  { showMonth = true }: { showMonth?: boolean } = {}
): string {
  if (!showMonth) return `Day ${date.day}, Year ${date.year}`;
  const month = config.months[date.monthIndex];
  return `${month.name} ${date.day}, Year ${date.year}`;
}

export function getWeekdayName(config: CalendarConfig, date: CustomDate): string {
  return config.daysOfWeek[getWeekdayIndex(config, date)].name;
}

export function today(config: CalendarConfig): CustomDate {
  return realDateToCustomDate(config, new Date());
}
