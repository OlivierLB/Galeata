//! Recover a lost WebKit process without silently discarding frontend state.
use std::collections::HashMap;
use std::path::Path;
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc, Mutex,
};
use std::time::{Duration, Instant};
use tauri::Manager;
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons, MessageDialogKind};
use webkit2gtk::{
    HardwareAccelerationPolicy, LoadEvent, SettingsExt, WebProcessTerminationReason, WebViewExt,
};

const SOFTWARE_RENDERING_MARKER: &str = "software-rendering";
static SOFTWARE_ACTIVE: AtomicBool = AtomicBool::new(false);
static INHERITED_SOFTWARE: AtomicBool = AtomicBool::new(false);

fn saved_mode(directory: &Path) -> String {
    fs_mode(directory).unwrap_or_else(|| "auto".into())
}

fn fs_mode(directory: &Path) -> Option<String> {
    let mode = std::fs::read_to_string(directory.join("rendering-mode")).ok()?;
    matches!(mode.as_str(), "auto" | "hardware" | "software").then_some(mode)
}

pub fn rendering_settings(
    directory: &Path,
    mode: Option<&str>,
) -> crate::store::Result<serde_json::Value> {
    if let Some(mode) = mode {
        if !matches!(mode, "auto" | "hardware" | "software") {
            return Err(crate::error::AppError::message(
                "INVALID_RENDERING_MODE",
                serde_json::json!({}),
            ));
        }
        std::fs::create_dir_all(directory).map_err(|_| {
            crate::error::AppError::message("RENDERING_SAVE_FAILED", serde_json::json!({}))
        })?;
        let target = directory.join("rendering-mode");
        let temporary = directory.join(format!(".rendering-{}.tmp", uuid::Uuid::new_v4()));
        let result = (|| {
            std::fs::write(&temporary, mode)?;
            std::fs::rename(&temporary, target)
        })();
        if result.is_err() {
            let _ = std::fs::remove_file(temporary);
            return Err(crate::error::AppError::message(
                "RENDERING_SAVE_FAILED",
                serde_json::json!({}),
            ));
        }
    }
    let software = SOFTWARE_ACTIVE.load(Ordering::Relaxed);
    let desired = software_rendering_enabled(directory)
        || (saved_mode(directory) == "auto" && INHERITED_SOFTWARE.load(Ordering::Relaxed));
    Ok(
        serde_json::json!({"mode":saved_mode(directory),"softwareActive":software,
        "restartRequired":desired != software}),
    )
}

fn software_rendering_enabled(directory: &Path) -> bool {
    match saved_mode(directory).as_str() {
        "software" => true,
        "hardware" => false,
        _ => directory.join(SOFTWARE_RENDERING_MARKER).is_file(),
    }
}

/// Must run on the startup thread, before Tauri or WebKit starts any threads.
pub fn prepare_environment(identifier: &str) -> bool {
    INHERITED_SOFTWARE.store(
        std::env::var("WEBKIT_SKIA_ENABLE_CPU_RENDERING").is_ok_and(|value| value == "1"),
        Ordering::Relaxed,
    );
    let directory = webkit2gtk::glib::user_data_dir().join(identifier);
    if saved_mode(&directory) == "hardware" {
        std::env::set_var("WEBKIT_SKIA_ENABLE_CPU_RENDERING", "0");
        std::env::remove_var("WEBKIT_DISABLE_COMPOSITING_MODE");
    }
    let enabled = software_rendering_enabled(&directory)
        || std::env::var("WEBKIT_SKIA_ENABLE_CPU_RENDERING").is_ok_and(|value| value == "1");
    if enabled {
        // HardwareAccelerationPolicy only controls composition. Skia painting
        // has its own GPU resource cache and reads this at WebProcess startup.
        std::env::set_var("WEBKIT_SKIA_ENABLE_CPU_RENDERING", "1");
        // Create the scrolling tree in software mode too: changing composition
        // after loading can prevent wheel events from reaching the page.
        std::env::set_var("WEBKIT_DISABLE_COMPOSITING_MODE", "1");
    }
    SOFTWARE_ACTIVE.store(enabled, Ordering::Relaxed);
    enabled
}

fn remember_software_rendering(directory: &Path) -> std::io::Result<()> {
    std::fs::create_dir_all(directory)?;
    std::fs::write(directory.join(SOFTWARE_RENDERING_MARKER), b"1\n")?;
    // A user-approved recovery takes precedence over an earlier explicit mode.
    match std::fs::remove_file(directory.join("rendering-mode")) {
        Ok(()) => Ok(()),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(()),
        Err(error) => Err(error),
    }
}

fn apply_saved_rendering(view: &webkit2gtk::WebView, directory: &Path) {
    if software_rendering_enabled(directory) {
        if let Some(settings) = view.settings() {
            settings.set_hardware_acceleration_policy(HardwareAccelerationPolicy::Never);
        }
    }
}

fn failure_operation(reason: WebProcessTerminationReason) -> &'static str {
    match reason {
        WebProcessTerminationReason::Crashed => "webview.crashed",
        WebProcessTerminationReason::ExceededMemoryLimit => "webview.memory_limit",
        _ => "webview.terminated",
    }
}

fn reload_without_acceleration(view: &webkit2gtk::WebView) -> Result<(), String> {
    let settings = view
        .settings()
        .ok_or(crate::error::native_text("WEBKIT_SETTINGS"))?;
    settings.set_hardware_acceleration_policy(HardwareAccelerationPolicy::Never);
    // Let WebKit finish handling termination before starting the next load.
    let view = view.clone();
    webkit2gtk::glib::idle_add_local_once(move || view.reload());
    Ok(())
}

fn stop_activities(state: &crate::State) -> Result<(), String> {
    state.checks.cancel_all();
    let terminals = state
        .terminals
        .lock()
        .map_err(|_| crate::error::native_text("TERMINALS_UNAVAILABLE"))?
        .drain()
        .map(|(_, terminal)| terminal)
        .collect::<Vec<_>>();
    for mut terminal in terminals {
        terminal
            .killer
            .kill()
            .map_err(|_| crate::error::native_text("TERMINAL_NOT_STOPPED"))?;
    }
    crate::language::stop_all();
    let agents = state
        .agents
        .lock()
        .map_err(|_| crate::error::native_text("CONVERSATIONS_UNAVAILABLE"))?
        .drain()
        .map(|(_, running)| running.agent)
        .collect::<Vec<_>>();
    for agent in &agents {
        agent.stop();
    }
    // stop() returns before SIGTERM/SIGKILL completes. Session restoration must
    // not restart the same conversations while their old processes still run.
    let deadline = Instant::now() + Duration::from_secs(5);
    while agents.iter().any(|agent| agent.is_alive()) || state.checks.is_running() {
        if Instant::now() >= deadline {
            return Err(crate::error::native_text("ACTIVITIES_NOT_STOPPED"));
        }
        std::thread::sleep(Duration::from_millis(25));
    }
    Ok(())
}

#[derive(Default)]
struct RendererState {
    lost: AtomicBool,
    reloading: AtomicBool,
    recovery_prompt: AtomicBool,
    close_prompt: AtomicBool,
}

impl RendererState {
    fn terminated(&self) {
        self.reloading.store(false, Ordering::Release);
        self.lost.store(true, Ordering::Release);
    }

    fn load_finished(&self) {
        if self.reloading.swap(false, Ordering::AcqRel) {
            self.lost.store(false, Ordering::Release);
        }
    }

    fn needs_native_close(&self) -> bool {
        self.lost.load(Ordering::Acquire)
    }
}

fn prompt_close_after_renderer_loss(window: tauri::WebviewWindow, state: Arc<RendererState>) {
    window
        .app_handle()
        .dialog()
        .message(crate::error::native_text("RENDERER_CLOSE_PROMPT"))
        .title(crate::error::native_text("RENDERER_CLOSE_TITLE"))
        .kind(MessageDialogKind::Warning)
        .buttons(MessageDialogButtons::OkCancelCustom(
            crate::error::native_text("RENDERER_QUIT_ANYWAY"),
            crate::error::native_text("LEAVE_OPEN"),
        ))
        .show(move |close| {
            if close && window.destroy().is_err() {
                window
                    .app_handle()
                    .dialog()
                    .message(crate::error::native_text("RENDERER_CLOSE_FAILED"))
                    .kind(MessageDialogKind::Error)
                    .show(|_| {});
            }
            state.close_prompt.store(false, Ordering::Release);
        });
}

fn recover(handle: tauri::Webview, renderer: Arc<RendererState>) {
    // Stopping agents must not block GTK's main loop.
    tauri::async_runtime::spawn_blocking(move || {
        let state = handle.app_handle().state::<Arc<crate::State>>();
        if let Err(message) = stop_activities(&state) {
            crate::diagnostics::record("webview.recovery_failed", 0, false);
            handle
                .app_handle()
                .dialog()
                .message(message)
                .title(crate::error::native_text("RECOVERY_INTERRUPTED"))
                .kind(MessageDialogKind::Error)
                .show(move |_| renderer.recovery_prompt.store(false, Ordering::Release));
            return;
        }
        let finished = Arc::clone(&renderer);
        let directory = handle.app_handle().path().app_data_dir();
        let result = handle.with_webview(move |platform| {
            finished.reloading.store(true, Ordering::Release);
            let ok = reload_without_acceleration(&platform.inner()).is_ok();
            if !ok {
                finished.reloading.store(false, Ordering::Release);
            }
            if ok {
                // Remember only an accepted recovery, never a crash alone.
                // A failed write must not prevent recovery of the current view.
                let saved = directory
                    .as_ref()
                    .is_ok_and(|directory| remember_software_rendering(directory).is_ok());
                if !saved {
                    crate::diagnostics::record("webview.rendering_save_failed", 0, false);
                }
            }
            let operation = if ok {
                "webview.recovery_started"
            } else {
                "webview.recovery_failed"
            };
            crate::diagnostics::record(operation, 0, ok);
            finished.recovery_prompt.store(false, Ordering::Release);
        });
        if result.is_err() {
            crate::diagnostics::record("webview.recovery_failed", 0, false);
            renderer.recovery_prompt.store(false, Ordering::Release);
        }
    });
}

fn prompt_recovery(handle: &tauri::Webview, renderer: Arc<RendererState>) {
    let recovery = handle.clone();
    handle
        .app_handle()
        .dialog()
        .message(crate::error::native_text("RECOVERY_PROMPT"))
        .title(crate::error::native_text("RENDERER_STOPPED"))
        .kind(MessageDialogKind::Error)
        .buttons(MessageDialogButtons::OkCancelCustom(
            crate::error::native_text("STOP_AND_RELOAD"),
            crate::error::native_text("LEAVE_OPEN"),
        ))
        .show(move |reload| {
            if reload {
                recover(recovery, renderer);
            } else {
                renderer.recovery_prompt.store(false, Ordering::Release);
            }
        });
}

pub fn init() -> tauri::plugin::TauriPlugin<tauri::Wry> {
    let states = Arc::new(Mutex::new(HashMap::<String, Arc<RendererState>>::new()));
    let close_states = Arc::clone(&states);
    tauri::plugin::Builder::new("webview-recovery")
        .on_event(move |app, event| {
            if let tauri::RunEvent::WindowEvent { label, event, .. } = event {
                match event {
                    tauri::WindowEvent::CloseRequested { api, .. } => {
                        let renderer = close_states
                            .lock()
                            .ok()
                            .and_then(|states| states.get(label).cloned());
                        if let Some(renderer) = renderer.filter(|state| state.needs_native_close())
                        {
                            // The normal close guard lives in JavaScript. After
                            // the renderer is lost it cannot answer the request.
                            // Require explicit native consent before destroying
                            // the window and allowing the normal exit cleanup.
                            api.prevent_close();
                            if renderer.recovery_prompt.load(Ordering::Acquire)
                                || renderer.close_prompt.swap(true, Ordering::AcqRel)
                            {
                                return;
                            }
                            if let Some(window) = app.get_webview_window(label) {
                                prompt_close_after_renderer_loss(window, renderer);
                            } else {
                                renderer.close_prompt.store(false, Ordering::Release);
                            }
                        }
                    }
                    tauri::WindowEvent::Destroyed => {
                        if let Ok(mut states) = close_states.lock() {
                            states.remove(label);
                        }
                    }
                    _ => {}
                }
            }
        })
        .on_webview_ready(move |webview| {
            let app = webview.app_handle().clone();
            let label = webview.label().to_owned();
            let renderer = Arc::new(RendererState::default());
            if let Ok(mut states) = states.lock() {
                states.insert(label.clone(), Arc::clone(&renderer));
            }
            let directory = app.path().app_data_dir();
            let result = webview.with_webview(move |platform| {
                let ready = Arc::clone(&renderer);
                platform.inner().connect_load_changed(move |_, event| {
                    if event == LoadEvent::Finished {
                        ready.load_finished();
                    }
                });
                if let Ok(directory) = directory {
                    apply_saved_rendering(&platform.inner(), &directory);
                }
                crate::scroll_diagnostics::record("startup", "gtk-webview-ready");
                {
                    use gtk::prelude::*;
                    let widget = platform.inner().clone();
                    crate::scroll_diagnostics::record(
                        "startup",
                        if widget.events().contains(gtk::gdk::EventMask::SCROLL_MASK) {
                            "gtk-webview-scroll-mask=yes"
                        } else {
                            "gtk-webview-scroll-mask=no"
                        },
                    );
                    let mut ancestor = widget.parent();
                    while let Some(parent) = ancestor {
                        if let Ok(window) = parent.clone().downcast::<gtk::Window>() {
                            let mask = window.events();
                            crate::scroll_diagnostics::record(
                                "startup",
                                if mask.contains(gtk::gdk::EventMask::SCROLL_MASK) {
                                    "gtk-window-scroll-mask=yes"
                                } else {
                                    "gtk-window-scroll-mask=no"
                                },
                            );
                            window.connect_event_after(move |_, event| {
                                if event.event_type() == gtk::gdk::EventType::Scroll {
                                    crate::scroll_diagnostics::record(
                                        "gtk-window-scroll",
                                        "event-after",
                                    );
                                } else if event.event_type() == gtk::gdk::EventType::ButtonPress {
                                    crate::scroll_diagnostics::record(
                                        "gtk-window-click",
                                        "event-after",
                                    );
                                }
                            });
                            break;
                        }
                        ancestor = parent.parent();
                    }
                    widget.connect_event_after(move |_, event| match event.event_type() {
                        gtk::gdk::EventType::Scroll => {
                            if let Some(scroll) = event.downcast_ref::<gtk::gdk::EventScroll>() {
                                let (dx, dy) = scroll.delta();
                                let direction = match scroll.direction() {
                                    gtk::gdk::ScrollDirection::Up => "up",
                                    gtk::gdk::ScrollDirection::Down => "down",
                                    gtk::gdk::ScrollDirection::Left => "left",
                                    gtk::gdk::ScrollDirection::Right => "right",
                                    gtk::gdk::ScrollDirection::Smooth => "smooth",
                                    _ => "other",
                                };
                                let detail = format!(
                                    "direction={direction},dx={},dy={}",
                                    dx.round() as i32,
                                    dy.round() as i32
                                );
                                crate::scroll_diagnostics::record("gtk-scroll", &detail);
                            } else {
                                crate::scroll_diagnostics::record(
                                    "gtk-scroll",
                                    "event-scroll-cast-failed",
                                );
                            }
                        }
                        gtk::gdk::EventType::ButtonPress => {
                            if let Some(button) = event.downcast_ref::<gtk::gdk::EventButton>() {
                                crate::scroll_diagnostics::record(
                                    "gtk-click",
                                    if button.button() == 1 {
                                        "button=left"
                                    } else {
                                        "button=other"
                                    },
                                );
                            }
                        }
                        _ => {}
                    });
                }
                // This signal is native: it still works when JavaScript and the
                // renderer have disappeared. Do not reload without consent.
                platform
                    .inner()
                    .connect_web_process_terminated(move |_, reason| {
                        renderer.terminated();
                        crate::diagnostics::record(failure_operation(reason), 0, false);
                        match reason {
                            WebProcessTerminationReason::Crashed => {
                                crate::crash::webview_terminated(false);
                            }
                            WebProcessTerminationReason::ExceededMemoryLimit => {
                                crate::crash::webview_terminated(true);
                            }
                            _ => {}
                        }
                        let Some(handle) = app.get_webview_window(&label) else {
                            return;
                        };
                        if !renderer.recovery_prompt.swap(true, Ordering::AcqRel) {
                            prompt_recovery(handle.as_ref(), Arc::clone(&renderer));
                        }
                    });
            });
            if result.is_err() {
                crate::diagnostics::record("webview.monitor_failed", 0, false);
            }
        })
        .build()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn native_close_guard_stays_active_until_explicit_reload_finishes() {
        let renderer = RendererState::default();
        assert!(!renderer.needs_native_close());
        renderer.terminated();
        assert!(renderer.needs_native_close());
        // A load notification after a declined recovery cannot clear the guard.
        renderer.load_finished();
        assert!(renderer.needs_native_close());
        renderer.reloading.store(true, Ordering::Release);
        renderer.terminated();
        renderer.load_finished();
        assert!(renderer.needs_native_close());
        renderer.reloading.store(true, Ordering::Release);
        renderer.load_finished();
        assert!(!renderer.needs_native_close());
    }

    #[test]
    fn explicit_modes_override_fallback_and_invalid_modes_do_not_write() {
        let directory = tempfile::tempdir().unwrap();
        remember_software_rendering(directory.path()).unwrap();
        rendering_settings(directory.path(), Some("hardware")).unwrap();
        assert!(!software_rendering_enabled(directory.path()));
        rendering_settings(directory.path(), Some("software")).unwrap();
        assert!(software_rendering_enabled(directory.path()));
        assert!(rendering_settings(directory.path(), Some("bad")).is_err());
        assert_eq!(saved_mode(directory.path()), "software");
        rendering_settings(directory.path(), Some("auto")).unwrap();
        assert!(software_rendering_enabled(directory.path()));
        rendering_settings(directory.path(), Some("hardware")).unwrap();
        remember_software_rendering(directory.path()).unwrap();
        assert_eq!(saved_mode(directory.path()), "auto");
        assert!(software_rendering_enabled(directory.path()));
    }

    #[test]
    fn saved_mode_configures_skia_in_a_fresh_process() {
        let directory = tempfile::tempdir().unwrap();
        for enabled in [false, true] {
            if enabled {
                remember_software_rendering(&directory.path().join("dev.olivierlb.galeata"))
                    .unwrap();
            }
            let result = std::process::Command::new(std::env::current_exe().unwrap())
                .args([
                    "--exact",
                    "webview_recovery::tests::early_rendering_fixture",
                ])
                .env("XDG_DATA_HOME", directory.path())
                .env("WEBKIT_SKIA_ENABLE_CPU_RENDERING", "0")
                .env_remove("WEBKIT_DISABLE_COMPOSITING_MODE")
                .env("GALEATA_RENDERING_FIXTURE", if enabled { "1" } else { "0" })
                .output()
                .unwrap();
            assert!(
                result.status.success(),
                "{}",
                String::from_utf8_lossy(&result.stderr)
            );
        }
    }

    #[test]
    fn early_rendering_fixture() {
        let Ok(expected) = std::env::var("GALEATA_RENDERING_FIXTURE") else {
            return;
        };
        assert_eq!(
            prepare_environment("dev.olivierlb.galeata"),
            expected == "1"
        );
        assert_eq!(
            std::env::var("WEBKIT_SKIA_ENABLE_CPU_RENDERING").unwrap(),
            expected
        );
        assert_eq!(
            std::env::var("WEBKIT_DISABLE_COMPOSITING_MODE")
                .ok()
                .as_deref(),
            if expected == "1" { Some("1") } else { None }
        );
    }

    #[test]
    fn software_rendering_survives_restart_and_can_be_reset() {
        let directory = tempfile::tempdir().unwrap();
        let data = directory.path().join("app-data");
        assert!(!software_rendering_enabled(&data));
        remember_software_rendering(&data).unwrap();
        assert!(software_rendering_enabled(&data));
        // A new launch reads the same app directory; unrelated installs stay accelerated.
        let reopened = data.clone();
        assert!(software_rendering_enabled(&reopened));
        assert!(!software_rendering_enabled(
            &directory.path().join("other-app")
        ));
        std::fs::remove_file(data.join(SOFTWARE_RENDERING_MARKER)).unwrap();
        assert!(!software_rendering_enabled(&reopened));
        // An unwritable location is reported to the caller, without a false saved state.
        let file = directory.path().join("file");
        std::fs::write(&file, b"").unwrap();
        assert!(remember_software_rendering(&file).is_err());
        assert!(!software_rendering_enabled(&file));
    }

    #[test]
    fn termination_metadata_is_fixed_and_distinguishes_memory_pressure() {
        assert_eq!(
            failure_operation(WebProcessTerminationReason::Crashed),
            "webview.crashed"
        );
        assert_eq!(
            failure_operation(WebProcessTerminationReason::ExceededMemoryLimit),
            "webview.memory_limit"
        );
        assert_eq!(
            failure_operation(WebProcessTerminationReason::TerminatedByApi),
            "webview.terminated"
        );
    }

    #[test]
    #[ignore = "Requires an isolated GTK display: xvfb-run cargo test --lib native_webkit -- --ignored"]
    fn native_webkit_termination_can_reload_with_software_rendering() {
        use gtk::prelude::*;
        use std::{
            cell::Cell,
            rc::Rc,
            time::{Duration, Instant},
        };
        gtk::init().unwrap();
        let view = webkit2gtk::WebView::new();
        let window = gtk::Window::new(gtk::WindowType::Toplevel);
        window.add(&view);
        window.show_all();
        let loaded = Rc::new(Cell::new(0));
        let count = Rc::clone(&loaded);
        view.connect_load_changed(move |_, event| {
            if event == webkit2gtk::LoadEvent::Finished {
                count.set(count.get() + 1);
            }
        });
        let terminated = Rc::new(Cell::new(false));
        let observed = Rc::clone(&terminated);
        view.connect_web_process_terminated(move |view, _| {
            observed.set(true);
            reload_without_acceleration(view).unwrap();
        });
        let wait_for = |phase: &str, condition: &dyn Fn() -> bool| {
            let deadline = Instant::now() + Duration::from_secs(15);
            let context = webkit2gtk::glib::MainContext::default();
            while !condition() {
                assert!(
                    Instant::now() < deadline,
                    "WebKit did not respond during {phase} before the deadline"
                );
                context.iteration(false);
                std::thread::sleep(Duration::from_millis(5));
            }
        };
        let directory = tempfile::tempdir().unwrap();
        let path = directory.path().join("index.html");
        std::fs::write(&path, "<html><body>Recovery fixture</body></html>").unwrap();
        view.load_uri(url::Url::from_file_path(path).unwrap().as_str());
        wait_for("initial load", &|| loaded.get() == 1);
        view.terminate_web_process();
        wait_for("software recovery", &|| {
            terminated.get() && loaded.get() >= 2
        });
        assert_eq!(
            WebViewExt::settings(&view)
                .unwrap()
                .hardware_acceleration_policy(),
            HardwareAccelerationPolicy::Never
        );
        remember_software_rendering(directory.path()).unwrap();
        let restarted = webkit2gtk::WebView::new();
        apply_saved_rendering(&restarted, directory.path());
        assert_eq!(
            WebViewExt::settings(&restarted)
                .unwrap()
                .hardware_acceleration_policy(),
            HardwareAccelerationPolicy::Never
        );
        window.close();
    }
}
