// The calendar a fresh install starts with, so the app opens straight on the dashboard.
// Everything about it (names, lengths, day length) is editable in Settings → Your calendar.

import type { CalendarConfig } from "./types.js";

/** Day 1 of year 1 starts at local midnight today, so a 24-hour custom day lines up with the
 * wall clock and a routine set for "09:00" means 9 AM. */
export function createDefaultCalendar(now: Date = new Date()): CalendarConfig {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  return {
    worldName: "My World",
    daysOfWeek: [
      { name: "Solmen" },
      { name: "Lunei" },
      { name: "Starrow" },
      { name: "Duskwane" },
      { name: "Emberdays" },
    ],
    months: [
      { name: "Frostmoor", daysInMonth: 30 },
      { name: "Verdance", daysInMonth: 30 },
      { name: "Suncrest", daysInMonth: 30 },
    ],
    epoch: { realWorldDate: midnight.toISOString(), customYear: 1 },
    hoursPerDay: 24,
  };
}
