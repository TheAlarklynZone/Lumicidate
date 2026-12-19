// Domain models shared between the renderer (React) app and the Rust backend (src-tauri/src/types.rs mirrors these).

import type { UpdateChannel } from "./version.js";
export type { UpdateChannel } from "./version.js";

/** A single named unit of the user's custom calendar (a day-of-week name, or a month name). */
export interface NamedUnit {
  name: string;
  /** Optional short abbreviation shown in tight UI spots. */
  abbreviation?: string;
}

export interface CustomMonth extends NamedUnit {
  /** Number of days in this specific month. */
  daysInMonth: number;
}

/** The user-defined calendar structure. Created during onboarding; foundational to the whole app. */
export interface CalendarConfig {
  worldName: string;
  daysOfWeek: NamedUnit[];
  months: CustomMonth[];
  /** Which real-world date corresponds to day 1 of year `epochYear`, so custom dates can be
   * converted to/from real time for notification scheduling and Google Calendar sync. */
  epoch: {
    /** ISO date string (real-world) that anchors the custom calendar. */
    realWorldDate: string;
    customYear: number;
  };
  /** Length of a custom day in real-world hours. 24 unless the user wants a stylized clock. */
  hoursPerDay: number;
}

export interface CustomDate {
  year: number;
  monthIndex: number; // 0-based index into CalendarConfig.months
  day: number; // 1-based
}

export type RoutineMode = "quick" | "regular" | "max";

export type ScheduleType =
  | { kind: "daily" }
  | { kind: "weekly"; daysOfWeek: number[] } // indices into CalendarConfig.daysOfWeek
  | { kind: "custom-interval"; everyNDays: number; startDate: CustomDate }
  | { kind: "one-off"; date: CustomDate };

export interface RoutineSource {
  type: "notion" | "manual";
  notionPageId?: string;
}

export interface Routine {
  id: string;
  title: string;
  instructions: string;
  mode: RoutineMode;
  schedule: ScheduleType;
  timeOfDay: string | null; // "HH:MM" in custom-day time, or null for anytime
  source: RoutineSource;
  autoPause: {
    enabled: boolean;
    afterMissedCount: number;
  };
  isPaused: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RoutineCompletion {
  id: string;
  routineId: string;
  completedAt: string; // ISO real-world timestamp
  customDate: CustomDate;
  syncedToGoogleCalendar: boolean;
}

export interface NotionSettings {
  apiKey: string | null;
  databaseId: string | null;
  lastSyncedAt: string | null;
}

export interface GoogleCalendarSettings {
  connected: boolean;
  calendarId: string | null;
  lastSyncedAt: string | null;
}

/** Which release path the app checks for updates on. "stable" is the vX.X.X main path;
 * "alpha"/"beta" are the vX.X.X-AlphaN / vX.X.X-BetaN alternate paths. Users can switch
 * back and forth freely. */
export interface UpdateSettings {
  channel: UpdateChannel;
}

export interface NotificationSettings {
  /** Whether due routines pop a desktop notification. */
  enabled: boolean;
}

/** Which parts of a date the dashboard shows. */
export interface DisplaySettings {
  showMonth: boolean;
  showWeekday: boolean;
}

export interface AppSettings {
  notion: NotionSettings;
  googleCalendar: GoogleCalendarSettings;
  updates: UpdateSettings;
  notifications: NotificationSettings;
  display: DisplaySettings;
}

export interface AppState {
  calendar: CalendarConfig | null;
  routines: Routine[];
  completions: RoutineCompletion[];
  settings: AppSettings;
}

export type UpdateStatusKind =
  | "idle"
  | "checking"
  | "available"
  | "not-available"
  | "downloading"
  | "downloaded"
  | "error"
  | "unsupported";

export interface UpdateStatus {
  kind: UpdateStatusKind;
  channel: UpdateChannel;
  version?: string;
  percent?: number;
  message?: string;
}

/** Contract for the IPC bridge exposed to the renderer as `window.lumicidate` (see src/tauriBridge.ts). */
export interface LumicidateBridge {
  getState: () => Promise<AppState>;
  setCalendar: (config: CalendarConfig) => Promise<AppState>;
  saveRoutine: (routine: Routine) => Promise<AppState>;
  deleteRoutine: (routineId: string) => Promise<AppState>;
  recordCompletion: (completion: RoutineCompletion) => Promise<AppState>;
  updateSettings: (settings: Partial<AppSettings>) => Promise<AppState>;
  notifyNow: (title: string, body: string) => Promise<void>;
  syncNotionTemplates: () => Promise<{ importedCount: number }>;
  syncGoogleCalendar: () => Promise<{ syncedCount: number }>;
  getAppVersion: () => Promise<string>;
  getUpdateStatus: () => Promise<UpdateStatus>;
  setUpdateChannel: (channel: UpdateChannel) => Promise<AppState>;
  checkForUpdates: () => Promise<void>;
  downloadUpdate: () => Promise<void>;
  quitAndInstall: () => Promise<void>;
  onUpdateStatus: (callback: (status: UpdateStatus) => void) => () => void;
}
