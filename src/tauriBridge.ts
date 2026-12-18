// Installs `window.lumicidate` on top of Tauri's IPC. The renderer only ever talks to this
// bridge (contract: LumicidateBridge in shared/types.ts), so nothing else in src/ knows which
// shell it runs in. Each method maps to a command in src-tauri/src/commands.rs.

import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { LumicidateBridge, UpdateStatus } from "../shared/types";

const bridge: LumicidateBridge = {
  getState: () => invoke("get_state"),
  setCalendar: (config) => invoke("set_calendar", { config }),
  saveRoutine: (routine) => invoke("save_routine", { routine }),
  deleteRoutine: (routineId) => invoke("delete_routine", { routineId }),
  recordCompletion: (completion) => invoke("record_completion", { completion }),
  updateSettings: (partial) => invoke("update_settings", { partial }),
  notifyNow: (title, body) => invoke("notify_now", { title, body }),
  syncNotionTemplates: () => invoke("sync_notion_templates"),
  syncGoogleCalendar: () => invoke("sync_google_calendar"),
  getAppVersion: () => invoke("get_app_version"),
  getUpdateStatus: () => invoke("get_update_status"),
  setUpdateChannel: (channel) => invoke("set_update_channel", { channel }),
  checkForUpdates: () => invoke("check_for_updates"),
  downloadUpdate: () => invoke("download_update"),
  quitAndInstall: () => invoke("quit_and_install"),
  onUpdateStatus: (callback) => {
    // `listen` resolves asynchronously, but callers need a synchronous unsubscribe function.
    const unlisten = listen<UpdateStatus>("update:status", (event) => callback(event.payload));
    return () => void unlisten.then((stop) => stop());
  },
};

window.lumicidate = bridge;
