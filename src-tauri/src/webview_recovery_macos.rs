//! WKWebView owns rendering on macOS; Linux WebKitGTK switches are unavailable.
use std::path::Path;
use tauri::Manager;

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

/// Tauri 2.13 exposes the native WKNavigationDelegate termination hook. Replace
/// its automatic reload with the same explicit-consent contract as Linux.
pub fn on_terminate(
    webview: &tauri::Webview,
    stop: impl FnOnce(&tauri::Webview) -> Result<(), String> + Send + 'static,
) {
    use std::sync::atomic::{AtomicBool, Ordering};
    use tauri_plugin_dialog::{DialogExt, MessageDialogButtons, MessageDialogKind};
    static PROMPT_OPEN: AtomicBool = AtomicBool::new(false);
    crate::diagnostics::record("webview.terminated", 0, false);
    crate::crash::webview_terminated(None);
    if PROMPT_OPEN.swap(true, Ordering::AcqRel) {
        return;
    }
    let handle = webview.clone();
    webview
        .app_handle()
        .dialog()
        .message(crate::error::native_text("RECOVERY_PROMPT_MACOS"))
        .title(crate::error::native_text("RENDERER_STOPPED"))
        .kind(MessageDialogKind::Error)
        .buttons(MessageDialogButtons::OkCancelCustom(
            crate::error::native_text("STOP_AND_RELOAD"),
            crate::error::native_text("LEAVE_OPEN"),
        ))
        .show(move |reload| {
            if !reload {
                PROMPT_OPEN.store(false, Ordering::Release);
                return;
            }
            tauri::async_runtime::spawn_blocking(move || {
                let result = stop(&handle).and_then(|_| {
                    handle
                        .reload()
                        .map_err(|_| crate::error::native_text("RECOVERY_INTERRUPTED"))
                });
                crate::diagnostics::record(
                    if result.is_ok() {
                        "webview.recovery_started"
                    } else {
                        "webview.recovery_failed"
                    },
                    0,
                    result.is_ok(),
                );
                if let Err(message) = result {
                    handle
                        .app_handle()
                        .dialog()
                        .message(message)
                        .title(crate::error::native_text("RECOVERY_INTERRUPTED"))
                        .kind(MessageDialogKind::Error)
                        .show(move |_| PROMPT_OPEN.store(false, Ordering::Release));
                } else {
                    PROMPT_OPEN.store(false, Ordering::Release);
                }
            });
        });
}
