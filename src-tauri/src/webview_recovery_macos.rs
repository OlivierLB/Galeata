//! WKWebView owns rendering on macOS; Linux WebKitGTK switches are unavailable.
use std::path::Path;

pub fn prepare_environment(_: &str) -> bool {
    false
}

pub fn rendering_settings(_: &Path, _: Option<&str>) -> crate::store::Result<serde_json::Value> {
    // Do not report GPU acceleration as active or accept a setting WKWebView
    // cannot honor. The unchanged resource panel displays the native message.
    Err(crate::error::AppError::message(
        "RENDERING_UNAVAILABLE_MACOS",
        serde_json::json!({}),
    ))
}

pub fn init() -> tauri::plugin::TauriPlugin<tauri::Wry> {
    tauri::plugin::Builder::new("webview-recovery").build()
}
