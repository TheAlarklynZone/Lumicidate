import { useEffect, useState } from "react";
import { useAppStore } from "../state/appStore";
import type { UpdateChannel, UpdateStatus } from "../../shared/types";

const CHANNEL_LABELS: Record<UpdateChannel, string> = {
  stable: "Stable",
  beta: "Beta",
  alpha: "Alpha",
};

const CHANNEL_HINTS: Record<UpdateChannel, string> = {
  stable: "The main vX.X.X release path.",
  beta: "Alternate vX.X.X-BetaN path — newer, less tested.",
  alpha: "Alternate vX.X.X-AlphaN path — earliest builds.",
};

function statusMessage(status: UpdateStatus, appVersion: string | null): string {
  switch (status.kind) {
    case "idle":
      return appVersion ? `Running v${appVersion}.` : "";
    case "checking":
      return "Checking for updates…";
    case "available":
      return `Update available: v${status.version}.`;
    case "not-available":
      return "You're on the latest version for this channel.";
    case "downloading":
      return `Downloading update… ${Math.round(status.percent ?? 0)}%`;
    case "downloaded":
      return `v${status.version} downloaded — restart to install.`;
    case "error":
      return `Update check failed: ${status.message}`;
    case "unsupported":
      return status.message ?? "Updates aren't available right now.";
  }
}

export default function UpdateCard() {
  const { state, setUpdateChannel } = useAppStore();
  const channel = state!.settings.updates.channel;
  const [appVersion, setAppVersion] = useState<string | null>(null);
  const [status, setStatus] = useState<UpdateStatus>({ kind: "idle", channel });

  useEffect(() => {
    void window.lumicidate.getAppVersion().then(setAppVersion);
    void window.lumicidate.getUpdateStatus().then(setStatus);
    return window.lumicidate.onUpdateStatus(setStatus);
  }, []);

  const changeChannel = async (next: UpdateChannel) => {
    if (next === channel) return;
    await setUpdateChannel(next);
  };

  const isBusy = status.kind === "checking" || status.kind === "downloading";

  return (
    <div className="card">
      <p style={{ marginTop: 0, fontWeight: 500 }}>App updates</p>
      <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
        Choose which release path Lumicidate checks for updates on. You can switch between
        Stable and the Alpha/Beta paths at any time, in either direction.
      </p>

      <div className="field">
        <label>Update channel</label>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          {(Object.keys(CHANNEL_LABELS) as UpdateChannel[]).map((id) => (
            <button
              key={id}
              type="button"
              className={id === channel ? "btn btn-primary" : "btn btn-secondary"}
              onClick={() => void changeChannel(id)}
              title={CHANNEL_HINTS[id]}
            >
              {CHANNEL_LABELS[id]}
            </button>
          ))}
        </div>
        <p style={{ margin: "0.35rem 0 0", fontSize: 12, color: "var(--text-secondary)" }}>
          {CHANNEL_HINTS[channel]}
        </p>
      </div>

      <div style={{ display: "flex", gap: "0.5rem" }}>
        <button
          className="btn btn-secondary"
          disabled={isBusy}
          onClick={() => void window.lumicidate.checkForUpdates()}
        >
          Check for updates
        </button>
        {status.kind === "available" && (
          <button className="btn btn-primary" onClick={() => void window.lumicidate.downloadUpdate()}>
            Download update
          </button>
        )}
        {status.kind === "downloaded" && (
          <button className="btn btn-primary" onClick={() => void window.lumicidate.quitAndInstall()}>
            Restart & install
          </button>
        )}
      </div>

      <p style={{ marginTop: "0.75rem", fontSize: 12, color: "var(--text-secondary)" }}>
        {statusMessage(status, appVersion)}
      </p>
    </div>
  );
}
