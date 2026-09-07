use crate::app::{AsyncCmd, Direction, LoggerCmd, GLOBAL_STATE};
use chrono::Local;
use crossbeam_channel::bounded;
use serde::{Deserialize, Serialize};
use serialport::available_ports;
use std::fs::OpenOptions;
use std::io::Write;
use std::thread;
use std::time::Duration;

#[tauri::command]
pub fn refresh_ports() -> Vec<String> {
    // println!("{:#?}",&ports);
    if let Ok(ports) = available_ports() {
        ports
            .iter()
            .map(|p| p.port_name.clone())
            .collect::<Vec<String>>()
    } else {
        Vec::new()
    }
}

#[tauri::command]
pub fn connect(config: SerialConfig) -> Result<(), String> {
    // A one-shot channel so we can wait for the background thread to
    // actually attempt opening the port and tell us whether it worked,
    // instead of assuming success the moment the command is queued.
    let (resp_tx, resp_rx) = bounded(1);

    if let Ok(state) = GLOBAL_STATE.read() {
        state
            .command_tx
            .send(AsyncCmd::Connect(config, resp_tx))
            .map_err(|e| format!("Failed to queue connect command: {}", e))?;
    } else {
        return Err("Failed to acquire application state".to_string());
    }

    match resp_rx.recv_timeout(Duration::from_secs(3)) {
        Ok(result) => result,
        Err(_) => Err("Connection attempt timed out".to_string()),
    }
}

#[tauri::command]
pub fn disconnect() -> Result<(), String> {
    if let Ok(state) = GLOBAL_STATE.read() {
        state
            .command_tx
            .send(AsyncCmd::Disconnect)
            .map_err(|e| format!("Error while disconnecting serial port: {}", e))?;
    }
    Ok(())
}

#[tauri::command]
pub fn send_data(data: Vec<u8>) -> Result<(), String> {
    if let Ok(state) = GLOBAL_STATE.read() {
        state
            .command_tx
            .send(AsyncCmd::SendRaw(data))
            .map_err(|e| format!("Error while sending data: {}", e))?;
    }
    Ok(())
}

#[tauri::command]
pub fn start_log() -> Result<(), String> {
    let log_rx = GLOBAL_STATE
        .read()
        .map_err(|e| format!("Failed to acquire application state: {}", e))?
        .log_rx
        .clone();
    let filename = format!("session_{}.log", Local::now().format("%Y%m%d_%H%M%S"));
    let mut file = OpenOptions::new()
        .append(true)
        .create(true)
        .open(&filename)
        .map_err(|e| format!("Could not open log file: {}", e))?;

    thread::spawn(move || {
        'outer: loop {
            while let Ok(cmd) = log_rx.recv_timeout(Duration::from_millis(100)) {
                match cmd {
                    LoggerCmd::DataLog(data) => {
                        if let Ok(json) = serde_json::to_string(&data) {
                            if let Err(e) = file.write_all(json.as_bytes()) {
                                log::error!("Failed to write log entry: {:?}", e);
                            }
                        }
                    }
                    LoggerCmd::Terminate => {
                        if let Err(e) = file.flush() {
                            log::error!("Failed to flush log file: {:?}", e);
                        }
                        break 'outer;
                    }
                }
            }
        }
    });

    Ok(())
}

#[tauri::command]
pub fn stop_log() -> Result<(), String> {
    let log_tx = GLOBAL_STATE
        .read()
        .map_err(|e| format!("Failed to acquire application state: {}", e))?
        .log_tx
        .clone();
    log_tx
        .send(LoggerCmd::Terminate)
        .map_err(|e| format!("Error while stopping log: {}", e))
}

#[derive(Serialize, Clone)]
pub struct LogResponse {
    pub entries: Vec<LoggerCmd>,
    pub total_count: usize,
}
#[tauri::command]
pub async fn read_data_page(
    index: usize,
    window: Option<usize>,
) -> Result<LogResponse, String> {
    const DEFAULT_WINDOW: usize = 10;
    let window = window.unwrap_or(DEFAULT_WINDOW);

    // Compute bounds while holding the lock only briefly
    let (start, end, total) = {
        let state = GLOBAL_STATE.read().map_err(|e| format!("Failed to acquire lock: {:?}", e))?;
        let total = state.log_entries.len();
        if total == 0 {
            return Ok(LogResponse { entries: vec![], total_count: 0 });
        }
        let start = index.saturating_sub(window);
        let end = std::cmp::min(index + window, total);
        (start, end, total)
    };

    // Clone the slice outside the lock
    let entries = {
        let state = GLOBAL_STATE.read().unwrap();
        state.log_entries.range(start..end).cloned().collect::<Vec<_>>()
    };

    Ok(LogResponse { entries, total_count: total })
}

// #[tauri::command]
// pub async fn read_data(
//     batch_size: Option<usize>,
// ) -> Result<LogResponse, String> {
//     const DEFAULT_WINDOW: usize = 10;
//     let window = batch_size.unwrap_or(DEFAULT_WINDOW);
//
//     // Compute bounds while holding the lock only briefly
//     let (start, end, total) = {
//         let state = GLOBAL_STATE.read().map_err(|e| format!("Failed to acquire lock: {:?}", e))?;
//
//         let total = state.log_entries.len();
//         if total == 0 {
//             return Ok(LogResponse { entries: vec![], total_count: 0 });
//         }
//         let start = state.log_index.saturating_sub(window);
//         let end = std::cmp::min(state.log_index + window, total);
//         (start, end, total)
//     };
//
//     // Clone the slice outside the lock
//     let entries = {
//         let mut state = GLOBAL_STATE.write().unwrap();
//         state.log_index = end;
//         drop(state);
//         let state = GLOBAL_STATE.read().unwrap();
//         state.log_entries.range(start..end).cloned().collect::<Vec<_>>()
//     };
//
//     Ok(LogResponse { entries, total_count: total })
// }

#[derive(Deserialize, Serialize)]
pub struct SerialConfig {
    pub port: String,
    pub baud_rate: u32,
    pub data_bits: u8,
    pub stop_bits: u8,
    pub parity: Parity,
    pub flow_control: FlowControl,
}
#[derive(Deserialize, Serialize)]
pub enum FlowControl {
    None,
}

#[derive(Deserialize, Serialize)]
pub enum Parity {
    None,
    Even,
    Odd,
}