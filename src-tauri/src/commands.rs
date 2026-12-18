//! Tauri commands backing the renderer's `window.lumicidate` bridge (see `src/tauriBridge.ts`).
//! Every state-changing command returns the full new [`AppState`].

use crate::{integrations, store::Store, types::*, updater};
use serde::Serialize;
use tauri::{AppHandle, State};
use tauri_plugin_notification::NotificationExt;

type CmdResult<T> = Result<T, String>;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NotionImport {
    imported_count: usize,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CalendarSync {
    synced_count: usize,
}

fn now_iso() -> String {
    chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true)
}

#[tauri::command]
pub fn get_state(store: State<Store>) -> AppState {
    store.snapshot()
}

#[tauri::command]
pub fn set_calendar(store: State<Store>, config: CalendarConfig) -> CmdResult<AppState> {
    store.apply(|state| state.calendar = Some(config))
}

#[tauri::command]
pub fn save_routine(store: State<Store>, routine: Routine) -> CmdResult<AppState> {
    store.apply(|state| match state.routines.iter_mut().find(|r| r.id == routine.id) {
        Some(existing) => *existing = routine,
        None => state.routines.push(routine),
    })
}

#[tauri::command]
pub fn delete_routine(store: State<Store>, routine_id: String) -> CmdResult<AppState> {
    store.apply(|state| state.routines.retain(|r| r.id != routine_id))
}

#[tauri::command]
pub fn record_completion(store: State<Store>, completion: RoutineCompletion) -> CmdResult<AppState> {
    store.apply(|state| state.completions.push(completion))
}

#[tauri::command]
pub fn update_settings(store: State<Store>, partial: AppSettingsPatch) -> CmdResult<AppState> {
    store.apply(|state| state.settings.apply(partial))
}

#[tauri::command]
pub fn notify_now(app: AppHandle, title: String, body: String) -> CmdResult<()> {
    app.notification()
        .builder()
        .title(title)
        .body(body)
        .show()
        .map_err(|err| err.to_string())
}

#[tauri::command]
pub async fn sync_notion_templates(store: State<'_, Store>) -> CmdResult<NotionImport> {
    let notion = store.snapshot().settings.notion;
    let templates = integrations::fetch_routine_templates_from_notion(&notion).await;
    let imported_count = templates.len();
    let synced_at = now_iso();

    store.apply(|state| {
        state.routines.extend(templates);
        state.settings.notion.last_synced_at = Some(synced_at);
    })?;
    Ok(NotionImport { imported_count })
}

#[tauri::command]
pub async fn sync_google_calendar(store: State<'_, Store>) -> CmdResult<CalendarSync> {
    let snapshot = store.snapshot();
    let synced_count = integrations::push_completions_to_google_calendar(
        &snapshot.settings.google_calendar,
        &snapshot.completions,
    )
    .await;
    let synced_at = now_iso();

    store.apply(|state| state.settings.google_calendar.last_synced_at = Some(synced_at))?;
    Ok(CalendarSync { synced_count })
}

#[tauri::command]
pub fn get_app_version(app: AppHandle) -> String {
    app.package_info().version.to_string()
}

#[tauri::command]
pub fn get_update_status(app: AppHandle) -> UpdateStatus {
    updater::get_status(&app)
}

#[tauri::command]
pub fn set_update_channel(
    app: AppHandle,
    store: State<Store>,
    channel: UpdateChannel,
) -> CmdResult<AppState> {
    let state = store.apply(|state| state.settings.updates = UpdateSettings { channel })?;
    updater::set_channel(&app, channel);
    Ok(state)
}

#[tauri::command]
pub async fn check_for_updates(app: AppHandle) {
    updater::check(app).await;
}

#[tauri::command]
pub async fn download_update(app: AppHandle) {
    updater::download(app).await;
}

#[tauri::command]
pub fn quit_and_install(app: AppHandle) -> CmdResult<()> {
    updater::quit_and_install(&app)
}
