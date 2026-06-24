use crate::app::{close_app, init_app};
use crate::fs::save_settings;
use crate::serial::{connect, disconnect, read_data_page, refresh_ports, send_data, start_log, stop_log};

mod app;
mod error;
mod fs;
mod helper;
mod serial;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            init_app,
            refresh_ports,
            save_settings,
            connect,
            disconnect,
            close_app,
            send_data,
            read_data_page,
            start_log,
            stop_log
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
