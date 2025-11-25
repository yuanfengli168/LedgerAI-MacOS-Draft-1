#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::env;
use std::process::{Command, Stdio, Child};
use std::sync::{Arc, Mutex};

struct BackendHandle(Arc<Mutex<Option<Child>>>);

fn start_backend() -> Option<Child> {
    // Allow overriding python and backend dir via env vars
    let py = env::var("BACKEND_PYTHON").unwrap_or_else(|_| "python3".to_string());
    let dir = env::var("BACKEND_DIR").unwrap_or_else(|_| "../backend".to_string());

    let child = Command::new(py)
        .arg("run_backend.py")
        .current_dir(dir)
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
        .ok();
    child
}

fn stop_backend(handle: &BackendHandle) {
    if let Ok(mut guard) = handle.0.lock() {
        if let Some(child) = guard.as_mut() {
            let _ = child.kill();
        }
        *guard = None;
    }
}

fn main() {
    let handle = BackendHandle(Arc::new(Mutex::new(None)));

    let h2 = handle.0.clone();
    let _ = tauri::Builder::default()
        .setup(move |_app| {
            // Attempt to start backend once app launches
            if let Ok(mut guard) = h2.lock() {
                *guard = start_backend();
            }
            Ok(())
        })
        .on_window_event({
            let handle = handle.0.clone();
            move |event| {
                if let tauri::WindowEvent::CloseRequested { .. } = event.event() {
                    if let Ok(mut guard) = handle.lock() {
                        if let Some(child) = guard.as_mut() {
                            let _ = child.kill();
                        }
                        *guard = None;
                    }
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
