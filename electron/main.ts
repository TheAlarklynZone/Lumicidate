import { app, BrowserWindow, ipcMain, Notification } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { store } from "./store.js";
import { startNotificationScheduler } from "./notificationScheduler.js";
import { fetchRoutineTemplatesFromNotion } from "./integrations/notion.js";
import { pushCompletionsToGoogleCalendar } from "./integrations/googleCalendar.js";
import {
  checkForUpdates,
  downloadUpdate,
  getStatus,
  initUpdater,
  quitAndInstall,
  setChannel,
} from "./updater.js";
import type {
  AppState,
  CalendarConfig,
  Routine,
  RoutineCompletion,
  AppSettings,
  UpdateChannel,
} from "../shared/types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isDev = !app.isPackaged;

let mainWindow: BrowserWindow | null = null;
let stopScheduler: (() => void) | null = null;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: "Lumicidate",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) {
    void mainWindow.loadURL("http://localhost:5173");
  } else {
    void mainWindow.loadFile(path.join(__dirname, "../../dist/index.html"));
  }
}

function getState(): AppState {
  return store.store;
}

ipcMain.handle("state:get", () => getState());

ipcMain.handle("calendar:set", (_event, config: CalendarConfig) => {
  store.set("calendar", config);
  return getState();
});

ipcMain.handle("routine:save", (_event, routine: Routine) => {
  const routines = store.get("routines");
  const existingIndex = routines.findIndex((r) => r.id === routine.id);
  if (existingIndex >= 0) {
    routines[existingIndex] = routine;
  } else {
    routines.push(routine);
  }
  store.set("routines", routines);
  return getState();
});

ipcMain.handle("routine:delete", (_event, routineId: string) => {
  const routines = store.get("routines").filter((r) => r.id !== routineId);
  store.set("routines", routines);
  return getState();
});

ipcMain.handle("completion:record", (_event, completion: RoutineCompletion) => {
  const completions = store.get("completions");
  completions.push(completion);
  store.set("completions", completions);
  return getState();
});

ipcMain.handle("settings:update", (_event, partial: Partial<AppSettings>) => {
  const current = store.get("settings");
  store.set("settings", { ...current, ...partial });
  return getState();
});

ipcMain.handle("app:getVersion", () => app.getVersion());

ipcMain.handle("update:getStatus", () => getStatus());

ipcMain.handle("update:setChannel", (_event, channel: UpdateChannel) => {
  const current = store.get("settings");
  store.set("settings", { ...current, updates: { channel } });
  setChannel(channel);
  return getState();
});

ipcMain.handle("update:check", () => checkForUpdates());
ipcMain.handle("update:download", () => downloadUpdate());
ipcMain.handle("update:install", () => quitAndInstall());

ipcMain.handle("notify:now", (_event, title: string, body: string) => {
  new Notification({ title, body }).show();
});

ipcMain.handle("notion:sync", async () => {
  const settings = store.get("settings");
  const templates = await fetchRoutineTemplatesFromNotion(settings.notion);
  if (templates.length > 0) {
    const routines = store.get("routines");
    store.set("routines", [...routines, ...templates]);
  }
  store.set("settings", {
    ...settings,
    notion: { ...settings.notion, lastSyncedAt: new Date().toISOString() },
  });
  return { importedCount: templates.length };
});

ipcMain.handle("googleCalendar:sync", async () => {
  const settings = store.get("settings");
  const completions = store.get("completions");
  const result = await pushCompletionsToGoogleCalendar(settings.googleCalendar, completions);
  store.set("settings", {
    ...settings,
    googleCalendar: { ...settings.googleCalendar, lastSyncedAt: new Date().toISOString() },
  });
  return result;
});

app.whenReady().then(() => {
  createWindow();
  stopScheduler = startNotificationScheduler(getState);
  initUpdater(mainWindow!, store.get("settings").updates.channel);

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  stopScheduler?.();
  if (process.platform !== "darwin") app.quit();
});
