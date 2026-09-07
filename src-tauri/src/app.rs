use crate::serial::SerialConfig;
use chrono::Local;
use crossbeam_channel::{unbounded, Receiver, Sender};
use once_cell::sync::Lazy;
use serde::Serialize;
use serialport::SerialPort;
use std::collections::VecDeque;
use std::fs::File;
use std::io::{Read, Write};
use std::sync::{Arc, RwLock};
use std::thread;
use std::time::Duration;

pub static GLOBAL_STATE: Lazy<Arc<RwLock<AppState>>> =
    Lazy::new(|| Arc::new(RwLock::new(AppState::new())));
const MAX_LOG_ENTRIES: usize = 100000;
pub struct AppState {
    pub log_entries: VecDeque<LoggerCmd>,
    pub command_tx: Sender<AsyncCmd>,
    pub command_rx: Receiver<AsyncCmd>,
    pub log_tx: Sender<LoggerCmd>,
    pub log_rx: Receiver<LoggerCmd>,
    // pub log_index: usize,
}
impl AppState {
    pub fn new() -> Self {
        let (command_tx, command_rx) = unbounded();
        let (log_tx, log_rx) = unbounded();
        Self {
            log_entries: VecDeque::new(),
            command_tx,
            command_rx,
            log_tx,
            log_rx,
            // log_index: 0
        }
    }
}

pub enum AsyncCmd {
    // Connect now carries a one-shot response channel so the caller
    // (serial::connect) can wait for and report a real success/failure
    // result, instead of the background thread silently panicking on
    // a bad port.
    Connect(SerialConfig, Sender<Result<(), String>>),
    Disconnect,
    SendRaw(Vec<u8>),
    Terminate,
}

#[derive(Clone, PartialEq, Eq, Debug, Serialize)]
pub enum LoggerCmd {
    DataLog(DataLog),
    Terminate,
}
#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize)]
pub enum Direction {
    Tx,
    Rx,
}
#[derive(Clone, PartialEq, Eq, Debug, Serialize)]
pub struct DataLog {
    time: String,
    direction: Direction,
    data: Vec<u8>,
}
#[tauri::command]
pub fn close_app() {
    if let Ok(state) = GLOBAL_STATE.read() {
        if let Err(e) = state.command_tx.send(AsyncCmd::Terminate) {
            log::warn!("Could not send terminate command: {}", e);
        }
    } else {
        log::warn!("Failed to acquire AppState for close_app");
    }
}
#[tauri::command]
pub fn init_app() {
    let command_rx = if let Ok(state) = GLOBAL_STATE.read() {
        state.command_rx.clone()
    } else {
        return;
    };

    thread::spawn(move || {
        let result = std::panic::catch_unwind(|| {
            let mut conn: Option<Box<dyn SerialPort>> = None;
            let mut buffer = [0u8; 4096];
            'outer: loop {
                while let Ok(cmd) = command_rx.recv_timeout(Duration::from_millis(10)) {
                    match cmd {
                        AsyncCmd::SendRaw(data) => {
                            if let Some(ref mut conn) = conn {
                                if let Err(e) = conn.write_all(&data) {
                                    log::error!("Failed to write data: {:?}", e);
                                } else {
                                    store_log(&data, Direction::Tx);
                                }
                            }
                        }
                        AsyncCmd::Terminate => {
                            break 'outer;
                        }
                        AsyncCmd::Connect(config, resp_tx) => {
                            match serialport::new(&config.port, config.baud_rate)
                                .timeout(Duration::from_millis(10))
                                .open()
                            {
                                Ok(port) => {
                                    conn = Some(port);
                                    let _ = resp_tx.send(Ok(()));
                                }
                                Err(e) => {
                                    log::error!("Failed to open port: {:?}", e);
                                    let _ = resp_tx.send(Err(format!(
                                        "Failed to open port: {}",
                                        e
                                    )));
                                }
                            }
                        }
                        AsyncCmd::Disconnect => {
                            conn = None;
                        }
                    }
                }
                if let Some(ref mut c) = conn {
                    match c.read(&mut buffer) {
                        Ok(n) if n > 0 => {
                            store_log(&buffer[..n], Direction::Rx);
                        }
                        Ok(_) => {}          // no data
                        Err(ref e) if e.kind() == std::io::ErrorKind::TimedOut => {
                            log::error!("Read Timeout")
                        }
                        Err(e) => log::error!("Failed to read from serial port. {:?}", e),
                    }
                }
            }
        });

        if let Err(panic) = result {
            log::error!("Serial worker panicked: {:?}", panic);
            // Optionally restart the worker or set a flag to stop the app gracefully
        }
    });
}

fn store_log(data: &[u8], direction: Direction) {
    let log_tx = GLOBAL_STATE.read().unwrap().log_tx.clone();
    if let Ok(mut state) = GLOBAL_STATE.write() {
        if state.log_entries.len() >= MAX_LOG_ENTRIES {
            state.log_entries.pop_front();
        }
        let data_log = LoggerCmd::DataLog(DataLog {
            time: Local::now().format("%H:%M:%S%.6f").to_string(),
            direction,
            data: Vec::from(data),
        });
        log_tx.send(data_log.clone()).unwrap();
        state.log_entries.push_back(data_log);
    }
}