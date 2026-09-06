import { app, type BrowserWindow } from "electron";
import { autoUpdater } from "electron-updater";
import type { UpdateChannel, UpdateStatus } from "../shared/types.js";
import { toElectronUpdaterChannel } from "../shared/version.js";

autoUpdater.autoDownload = false;
// Switching from an Alpha/Beta path back to Stable can mean installing a lower version
// number than what's currently running (the prerelease may be ahead of the last stable
// release) — that's an expected, user-initiated move, not an accidental downgrade.
autoUpdater.allowDowngrade = true;

let currentChannel: UpdateChannel = "stable";
let currentStatus: UpdateStatus = { kind: "idle", channel: currentChannel };
let broadcast: ((status: UpdateStatus) => void) | null = null;

function setStatus(status: UpdateStatus): void {
  currentStatus = status;
  broadcast?.(status);
}

export function initUpdater(window: BrowserWindow, initialChannel: UpdateChannel): void {
  broadcast = (status) => window.webContents.send("update:status", status);
  setChannel(initialChannel);

  autoUpdater.on("checking-for-update", () =>
    setStatus({ kind: "checking", channel: currentChannel })
  );
  autoUpdater.on("update-available", (info) =>
    setStatus({ kind: "available", channel: currentChannel, version: info.version })
  );
  autoUpdater.on("update-not-available", () =>
    setStatus({ kind: "not-available", channel: currentChannel })
  );
  autoUpdater.on("download-progress", (progress) =>
    setStatus({ kind: "downloading", channel: currentChannel, percent: progress.percent })
  );
  autoUpdater.on("update-downloaded", (info) =>
    setStatus({ kind: "downloaded", channel: currentChannel, version: info.version })
  );
  autoUpdater.on("error", (err) =>
    setStatus({ kind: "error", channel: currentChannel, message: err.message })
  );
}

export function setChannel(channel: UpdateChannel): void {
  currentChannel = channel;
  autoUpdater.channel = toElectronUpdaterChannel(channel);
  autoUpdater.allowPrerelease = channel !== "stable";
  setStatus({ kind: "idle", channel });
}

export function getStatus(): UpdateStatus {
  return currentStatus;
}

export async function checkForUpdates(): Promise<void> {
  if (!app.isPackaged) {
    setStatus({
      kind: "unsupported",
      channel: currentChannel,
      message: "Updates only run in packaged builds, not in dev mode.",
    });
    return;
  }
  await autoUpdater.checkForUpdates();
}

export async function downloadUpdate(): Promise<void> {
  if (!app.isPackaged) return;
  await autoUpdater.downloadUpdate();
}

export function quitAndInstall(): void {
  if (!app.isPackaged) return;
  autoUpdater.quitAndInstall();
}
