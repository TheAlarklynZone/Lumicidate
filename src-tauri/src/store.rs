//! JSON-file persistence for [`AppState`] (replaces `electron-store`).

use crate::types::AppState;
use std::{
    fs, io,
    path::{Path, PathBuf},
    sync::{Mutex, MutexGuard, PoisonError},
};

pub struct Store {
    path: PathBuf,
    state: Mutex<AppState>,
}

fn read_state(path: &Path) -> Option<Result<AppState, String>> {
    let raw = match fs::read_to_string(path) {
        Ok(raw) => raw,
        Err(err) if err.kind() == io::ErrorKind::NotFound => return None,
        Err(err) => return Some(Err(err.to_string())),
    };
    Some(serde_json::from_str(&raw).map_err(|err| err.to_string()))
}

fn persist(path: &Path, state: &AppState) -> io::Result<()> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)?;
    }
    let json = serde_json::to_string_pretty(state).map_err(io::Error::other)?;
    // Write beside the target and rename over it so a crash never leaves a half-written file.
    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, json)?;
    fs::rename(&tmp, path)
}

impl Store {
    /// Loads `path`. If it does not exist yet, imports the first readable file from
    /// `legacy_candidates` (the Electron build's `electron-store` file) so existing data carries
    /// over. An unreadable data file is moved aside rather than overwritten.
    pub fn load(path: PathBuf, legacy_candidates: &[PathBuf]) -> Self {
        let state = match read_state(&path) {
            Some(Ok(state)) => state,
            Some(Err(err)) => {
                let aside = path.with_extension("json.corrupt");
                eprintln!(
                    "lumicidate: could not read {} ({err}); keeping a copy at {}",
                    path.display(),
                    aside.display()
                );
                let _ = fs::rename(&path, &aside);
                AppState::default()
            }
            None => {
                let imported = legacy_candidates
                    .iter()
                    .find_map(|candidate| read_state(candidate)?.ok());
                let state = imported.unwrap_or_default();
                if let Err(err) = persist(&path, &state) {
                    eprintln!("lumicidate: could not create {}: {err}", path.display());
                }
                state
            }
        };

        Self { path, state: Mutex::new(state) }
    }

    fn lock(&self) -> MutexGuard<'_, AppState> {
        self.state.lock().unwrap_or_else(PoisonError::into_inner)
    }

    pub fn snapshot(&self) -> AppState {
        self.lock().clone()
    }

    /// Applies `change`, saves to disk, and returns the new state.
    pub fn apply(&self, change: impl FnOnce(&mut AppState)) -> Result<AppState, String> {
        let mut state = self.lock();
        change(&mut state);
        persist(&self.path, &state).map_err(|err| format!("could not save data: {err}"))?;
        Ok(state.clone())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::types::UpdateChannel;
    use std::sync::atomic::{AtomicUsize, Ordering};

    fn scratch_dir() -> PathBuf {
        static NEXT: AtomicUsize = AtomicUsize::new(0);
        let dir = std::env::temp_dir().join(format!(
            "lumicidate-test-{}-{}",
            std::process::id(),
            NEXT.fetch_add(1, Ordering::Relaxed)
        ));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn creates_a_default_file_when_nothing_exists() {
        let dir = scratch_dir();
        let path = dir.join("data.json");
        let store = Store::load(path.clone(), &[]);
        assert_eq!(store.snapshot(), AppState::default());
        assert!(path.exists());
    }

    #[test]
    fn changes_survive_a_reload() {
        let dir = scratch_dir();
        let path = dir.join("data.json");
        let store = Store::load(path.clone(), &[]);
        store.apply(|s| s.settings.updates.channel = UpdateChannel::Beta).unwrap();
        let reloaded = Store::load(path, &[]);
        assert_eq!(reloaded.snapshot().settings.updates.channel, UpdateChannel::Beta);
    }

    #[test]
    fn imports_the_old_electron_file_on_first_run() {
        let dir = scratch_dir();
        let legacy = dir.join("legacy.json");
        fs::write(
            &legacy,
            r#"{"calendar":null,"routines":[],"completions":[],
                "settings":{"notion":{"apiKey":"k","databaseId":null,"lastSyncedAt":null},
                "googleCalendar":{"connected":false,"calendarId":null,"lastSyncedAt":null},
                "updates":{"channel":"alpha"}}}"#,
        )
        .unwrap();
        let store = Store::load(dir.join("data.json"), &[dir.join("missing.json"), legacy]);
        let state = store.snapshot();
        assert_eq!(state.settings.notion.api_key.as_deref(), Some("k"));
        assert_eq!(state.settings.updates.channel, UpdateChannel::Alpha);
    }

    #[test]
    fn an_unreadable_file_is_kept_aside_not_overwritten() {
        let dir = scratch_dir();
        let path = dir.join("data.json");
        fs::write(&path, "{ not json").unwrap();
        let store = Store::load(path.clone(), &[]);
        assert_eq!(store.snapshot(), AppState::default());
        assert_eq!(fs::read_to_string(dir.join("data.json.corrupt")).unwrap(), "{ not json");
    }
}
