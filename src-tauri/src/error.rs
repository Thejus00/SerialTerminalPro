use std::io;
use thiserror::Error;

#[derive(Error, Debug)]
pub enum CError {
    #[error("Unknown Source configuration")]
    UnknownSourceConfig,
    #[error("Source disconnected")]
    Disconnect(#[from] io::Error),
    #[error("Corrupted Packet received. {0}")]
    Corrupted(String),
    #[error("EOF Reached.")]
    Eof,
    #[error("unknown data sending error {0}")]
    SenderError(String),
    #[error("unknown data receiving error {0}")]
    ReceiverError(String),
    // #[error("unknown data encoding error")]
    // EncodeError(#[from] bincode_next::error::EncodeError),
    // #[error("unknown data decoding error")]
    // DecodeError(#[from] bincode_next::error::DecodeError),
    #[error("unknown data store error")]
    Unknown,
}

pub type CResult<T> = Result<T, CError>;
