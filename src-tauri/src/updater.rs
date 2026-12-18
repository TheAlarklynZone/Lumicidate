//! In-app updates from GitHub Releases, one release path per channel: Stable follows the
//! newest regular release (vX.X.X), Alpha/Beta follow the newest vX.X.X-AlphaN / -BetaN
//! prerelease. Replaces `electron-updater`; the status events keep the renderer's contract.

use crate::types::{UpdateChannel, UpdateStatus, UpdateStatusKind};
use serde::Deserialize;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, Url};
use tauri_plugin_updater::{Update, UpdaterExt};

const REPO: &str = "TheAlarklynZone/Lumicidate";
const STATUS_EVENT: &str = "update:status";

struct Inner {
    channel: UpdateChannel,
    status: UpdateStatus,
    update: Option<Update>,
    bytes: Option<Vec<u8>>,
}

pub struct UpdaterState(Mutex<Inner>);

impl UpdaterState {
    fn lock(&self) -> std::sync::MutexGuard<'_, Inner> {
        self.0.lock().unwrap_or_else(std::sync::PoisonError::into_inner)
    }
}

fn state(app: &AppHandle) -> tauri::State<'_, UpdaterState> {
    app.state::<UpdaterState>()
}

pub fn init(app: &AppHandle, channel: UpdateChannel) {
    app.manage(UpdaterState(Mutex::new(Inner {
        channel,
        status: UpdateStatus::new(UpdateStatusKind::Idle, channel),
        update: None,
        bytes: None,
    })));
}

fn set_status(app: &AppHandle, status: UpdateStatus) {
    state(app).lock().status = status.clone();
    let _ = app.emit(STATUS_EVENT, status);
}

fn channel(app: &AppHandle) -> UpdateChannel {
    state(app).lock().channel
}

pub fn get_status(app: &AppHandle) -> UpdateStatus {
    state(app).lock().status.clone()
}

pub fn set_channel(app: &AppHandle, new_channel: UpdateChannel) {
    {
        let updater = state(app);
        let mut inner = updater.lock();
        inner.channel = new_channel;
        inner.update = None;
        inner.bytes = None;
    }
    set_status(app, UpdateStatus::new(UpdateStatusKind::Idle, new_channel));
}

fn failure(app: &AppHandle, channel: UpdateChannel, message: impl ToString) {
    let mut status = UpdateStatus::new(UpdateStatusKind::Error, channel);
    status.message = Some(message.to_string());
    set_status(app, status);
}

#[derive(Deserialize)]
struct GithubRelease {
    tag_name: String,
    draft: bool,
}

/// Newest published release whose tag is on the given prerelease path (e.g. `v1.4.2-Beta3`).
async fn newest_tag_on(channel: UpdateChannel) -> Result<Option<String>, String> {
    let marker = match channel {
        UpdateChannel::Alpha => "-alpha",
        UpdateChannel::Beta => "-beta",
        UpdateChannel::Stable => return Ok(None),
    };
    let releases: Vec<GithubRelease> = reqwest::Client::new()
        .get(format!("https://api.github.com/repos/{REPO}/releases?per_page=50"))
        .header("User-Agent", "Lumicidate-updater")
        .header("Accept", "application/vnd.github+json")
        .send()
        .await
        .and_then(|response| response.error_for_status())
        .map_err(|err| format!("could not look up releases: {err}"))?
        .json()
        .await
        .map_err(|err| format!("could not read the release list: {err}"))?;

    Ok(releases
        .into_iter()
        .find(|release| !release.draft && release.tag_name.to_lowercase().contains(marker))
        .map(|release| release.tag_name))
}

async fn manifest_url(channel: UpdateChannel) -> Result<Option<Url>, String> {
    let url = match channel {
        UpdateChannel::Stable => {
            format!("https://github.com/{REPO}/releases/latest/download/latest.json")
        }
        UpdateChannel::Alpha | UpdateChannel::Beta => match newest_tag_on(channel).await? {
            Some(tag) => format!("https://github.com/{REPO}/releases/download/{tag}/latest.json"),
            None => return Ok(None),
        },
    };
    Url::parse(&url).map(Some).map_err(|err| err.to_string())
}

async fn find_update(app: &AppHandle, channel: UpdateChannel) -> Result<Option<Update>, String> {
    let Some(endpoint) = manifest_url(channel).await? else {
        return Ok(None);
    };
    app.updater_builder()
        .endpoints(vec![endpoint])
        .map_err(|err| err.to_string())?
        // Moving between channels can mean installing a lower version number than the one
        // running (a prerelease can be ahead of the last stable release). That is an expected,
        // user-initiated move, so only an identical version counts as "up to date".
        .version_comparator(|current, release| release.version != current)
        .build()
        .map_err(|err| err.to_string())?
        .check()
        .await
        .map_err(|err| err.to_string())
}

fn unsupported(app: &AppHandle, channel: UpdateChannel) {
    let mut status = UpdateStatus::new(UpdateStatusKind::Unsupported, channel);
    status.message = Some("Updates only run in packaged builds, not in dev mode.".into());
    set_status(app, status);
}

pub async fn check(app: AppHandle) {
    let channel = channel(&app);
    if cfg!(debug_assertions) {
        return unsupported(&app, channel);
    }

    set_status(&app, UpdateStatus::new(UpdateStatusKind::Checking, channel));
    match find_update(&app, channel).await {
        Ok(Some(update)) => {
            let mut status = UpdateStatus::new(UpdateStatusKind::Available, channel);
            status.version = Some(update.version.clone());
            state(&app).lock().update = Some(update);
            set_status(&app, status);
        }
        Ok(None) => set_status(&app, UpdateStatus::new(UpdateStatusKind::NotAvailable, channel)),
        Err(err) => failure(&app, channel, err),
    }
}

pub async fn download(app: AppHandle) {
    if cfg!(debug_assertions) {
        return;
    }
    let channel = channel(&app);
    let Some(update) = state(&app).lock().update.clone() else {
        return;
    };

    let mut downloaded: u64 = 0;
    let mut last_percent: i64 = -1;
    let progress_app = app.clone();
    let result = update
        .download(
            move |chunk, total| {
                downloaded += chunk as u64;
                let percent = total.map_or(0.0, |t| downloaded as f64 / t as f64 * 100.0);
                if percent.floor() as i64 != last_percent {
                    last_percent = percent.floor() as i64;
                    let mut status = UpdateStatus::new(UpdateStatusKind::Downloading, channel);
                    status.percent = Some(percent);
                    set_status(&progress_app, status);
                }
            },
            || {},
        )
        .await;

    match result {
        Ok(bytes) => {
            state(&app).lock().bytes = Some(bytes);
            let mut status = UpdateStatus::new(UpdateStatusKind::Downloaded, channel);
            status.version = Some(update.version);
            set_status(&app, status);
        }
        Err(err) => failure(&app, channel, err),
    }
}

pub fn quit_and_install(app: &AppHandle) -> Result<(), String> {
    if cfg!(debug_assertions) {
        return Ok(());
    }
    let (update, bytes) = {
        let updater = state(app);
        let mut inner = updater.lock();
        (inner.update.clone(), inner.bytes.take())
    };
    let (Some(update), Some(bytes)) = (update, bytes) else {
        return Err("No downloaded update is ready to install.".into());
    };
    update.install(bytes).map_err(|err| err.to_string())?;
    app.restart()
}
