use crate::serial::SerialConfig;
use serde_json::to_string;
use std::fs;

#[tauri::command]
pub fn save_settings(file_path: String, config: SerialConfig) {
    fs::write(file_path, to_string(&config).expect("Failed serialization"))
        .expect("Unable to write file");
}
