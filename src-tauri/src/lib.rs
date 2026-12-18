mod calendar;
mod commands;
mod integrations;
mod scheduler;
mod schedule;
mod store;
mod types;
mod updater;

use store::Store;
use tauri::Manager;

const DATA_FILE: &str = "lumicidate-data.json";

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            // The Electron build kept its data in <config dir>/Lumicidate (packaged) or
            // <config dir>/lumicidate (dev); import it the first time this build runs.
            let legacy: Vec<_> = app
                .path()
                .config_dir()
                .map(|dir| {
                    ["Lumicidate", "lumicidate"]
                        .iter()
                        .map(|name| dir.join(name).join(DATA_FILE))
                        .collect()
                })
                .unwrap_or_default();

            let store = Store::load(app.path().app_data_dir()?.join(DATA_FILE), &legacy);
            let channel = store.snapshot().settings.updates.channel;
            app.manage(store);

            updater::init(app.handle(), channel);
            scheduler::start(app.handle().clone());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_state,
            commands::set_calendar,
            commands::save_routine,
            commands::delete_routine,
            commands::record_completion,
            commands::update_settings,
            commands::notify_now,
            commands::sync_notion_templates,
            commands::sync_google_calendar,
            commands::get_app_version,
            commands::get_update_status,
            commands::set_update_channel,
            commands::check_for_updates,
            commands::download_update,
            commands::quit_and_install,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Lumicidate");
}
