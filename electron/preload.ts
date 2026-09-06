import { contextBridge, ipcRenderer } from "electron";
import type {
  AppSettings,
  CalendarConfig,
  LumicidateBridge,
  Routine,
  RoutineCompletion,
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
};

contextBridge.exposeInMainWorld("lumicidate", bridge);
