import { contextBridge, ipcRenderer } from "electron";
import type { IpcRendererEvent } from "electron";
import type {
  AppSettings,
  CalendarConfig,
  LumicidateBridge,
  Routine,
  RoutineCompletion,
  UpdateChannel,
  UpdateStatus,
} from "../shared/types.js";

const bridge: LumicidateBridge = {
  getState: () => ipcRenderer.invoke("state:get"),
  setCalendar: (config: CalendarConfig) => ipcRenderer.invoke("calendar:set", config),
  saveRoutine: (routine: Routine) => ipcRenderer.invoke("routine:save", routine),
  deleteRoutine: (routineId: string) => ipcRenderer.invoke("routine:delete", routineId),
  recordCompletion: (completion: RoutineCompletion) =>
    ipcRenderer.invoke("completion:record", completion),
  updateSettings: (settings: Partial<AppSettings>) =>
    ipcRenderer.invoke("settings:update", settings),
  notifyNow: (title: string, body: string) => ipcRenderer.invoke("notify:now", title, body),
  syncNotionTemplates: () => ipcRenderer.invoke("notion:sync"),
  syncGoogleCalendar: () => ipcRenderer.invoke("googleCalendar:sync"),
  getAppVersion: () => ipcRenderer.invoke("app:getVersion"),
  getUpdateStatus: () => ipcRenderer.invoke("update:getStatus"),
  setUpdateChannel: (channel: UpdateChannel) => ipcRenderer.invoke("update:setChannel", channel),
  checkForUpdates: () => ipcRenderer.invoke("update:check"),
  downloadUpdate: () => ipcRenderer.invoke("update:download"),
  quitAndInstall: () => ipcRenderer.invoke("update:install"),
  onUpdateStatus: (callback: (status: UpdateStatus) => void) => {
    const listener = (_event: IpcRendererEvent, status: UpdateStatus) => callback(status);
    ipcRenderer.on("update:status", listener);
    return () => ipcRenderer.removeListener("update:status", listener);
  },
};

contextBridge.exposeInMainWorld("lumicidate", bridge);
