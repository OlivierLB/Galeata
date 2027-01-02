use crate::{store::Result, workspace::Workspace};
use portable_pty::{native_pty_system, Child, ChildKiller, CommandBuilder, MasterPty, PtySize};
use serde_json::{json, Value};
use std::{
    collections::HashMap,
    io::{Read, Write},
    path::Path,
    sync::{Arc, Condvar, Mutex},
};
use tauri::{AppHandle, Emitter, Manager};

pub struct TerminalHandle {
    pub writer: Box<dyn Write + Send>,
    pub master: Box<dyn MasterPty + Send>,
    pub killer: Box<dyn ChildKiller + Send + Sync>,
    flow: Arc<OutputFlow>,
}
impl Drop for TerminalHandle {
    fn drop(&mut self) {
        self.flow.close();
    }
}

const MAX_IN_FLIGHT: u64 = 64 * 1024;
#[derive(Default)]
struct OutputFlow {
    // Cumulative byte watermarks make duplicate/stale acknowledgements harmless.
    state: Mutex<(u64, u64, bool, bool)>,
    ready: Condvar,
}
impl OutputFlow {
    fn reserve(&self, bytes: u64) -> Option<u64> {
        let mut state = self.state.lock().ok()?;
        while !state.2 && (!state.3 || state.0.saturating_sub(state.1) + bytes > MAX_IN_FLIGHT) {
            state = self.ready.wait(state).ok()?;
        }
        if state.2 {
            return None;
        }
        state.0 += bytes;
        Some(state.0)
    }
    fn acknowledge(&self, sequence: u64) {
        if let Ok(mut state) = self.state.lock() {
            if sequence == 0 {
                state.3 = true;
                self.ready.notify_all();
            }
            if sequence > state.1 && sequence <= state.0 {
                state.1 = sequence;
                self.ready.notify_all();
            }
        }
    }
    fn close(&self) {
        if let Ok(mut state) = self.state.lock() {
            state.2 = true;
            self.ready.notify_all();
        }
    }
}
pub type Terminals = Arc<Mutex<HashMap<String, TerminalHandle>>>;
pub fn bridge_path(app: &AppHandle) -> Result<std::path::PathBuf> {
    let sibling = std::env::current_exe()
        .map_err(|e| e.to_string())?
        .with_file_name("galeata-mcp");
    Ok(if sibling.is_file() {
        sibling
    } else {
        app.path()
            .resource_dir()
            .map_err(|e| e.to_string())?
            .join("galeata-mcp")
    })
}

pub fn start(
    app: AppHandle,
    terminals: &Terminals,
    w: &Workspace,
    kind: &str,
    session: Option<&str>,
    socket: &Path,
) -> Result<Value> {
    if let Some(id) = session {
        uuid::Uuid::parse_str(id).map_err(|_| {
            crate::error::AppError::message("INVALID_SESSION_ID", serde_json::json!({}))
        })?;
    }
    let mut command = match kind {
        "shell" => {
            let shell = std::env::var("SHELL").unwrap_or_else(|_| "/bin/sh".into());
            let mut c = CommandBuilder::new(shell);
            c.arg("-l");
            c
        }
        "codex" | "claude" => CommandBuilder::new(kind),
        "codex-login" => {
            let mut c = CommandBuilder::new("codex");
            c.arg("login");
            c
        }
        "claude-login" => {
            let mut c = CommandBuilder::new("claude");
            c.args(["auth", "login"]);
            c
        }
        _ => {
            return Err(crate::error::AppError::message(
                "UNKNOWN_TOOL",
                serde_json::json!({}),
            ))
        }
    };
    let bridge = bridge_path(&app)?;
    let bridge_available = bridge.is_file();
    let bridge_args = json!(["--socket", socket.to_string_lossy(), "--workspace", w.id]);
    if kind == "codex" {
        if bridge_available {
            command.args([
                "-c",
                &format!(
                    "mcp_servers.galeata.command={}",
                    json!(bridge.to_string_lossy())
                ),
                "-c",
                &format!("mcp_servers.galeata.args={bridge_args}"),
            ]);
        }
        if let Some(id) = session {
            command.args(["resume", id]);
        }
    } else if kind == "claude" {
        if bridge_available {
            let config = json!({"mcpServers":{"galeata":{"command":bridge.to_string_lossy(),"args":bridge_args}}});
            command.args(["--mcp-config", &config.to_string()]);
        }
        if let Some(id) = session {
            command.args(["--resume", id]);
        }
    }
    command.cwd(&w.root);
    // The shell and agents get the user's environment, not the AppImage runtime's.
    command.env_clear();
    for (key, value) in galeata_agent_protocol::host_env(std::env::vars_os()) {
        command.env(key, value);
    }
    command.env("TERM", "xterm-256color");
    command.env("COLORTERM", "truecolor");
    let pair = native_pty_system()
        .openpty(PtySize {
            rows: 24,
            cols: 100,
            pixel_width: 0,
            pixel_height: 0,
        })
        .map_err(|e| e.to_string())?;
    let child = pair
        .slave
        .spawn_command(command)
        .map_err(|e| e.to_string())?;
    drop(pair.slave);
    let killer = child.clone_killer();
    let reader = pair.master.try_clone_reader().map_err(|e| e.to_string())?;
    let writer = pair.master.take_writer().map_err(|e| e.to_string())?;
    let id = uuid::Uuid::new_v4().to_string();
    let flow = Arc::new(OutputFlow::default());
    terminals.lock().map_err(|e| e.to_string())?.insert(
        id.clone(),
        TerminalHandle {
            writer,
            master: pair.master,
            killer,
            flow: Arc::clone(&flow),
        },
    );
    let event_id = id.clone();
    let collection = Arc::clone(terminals);
    let event_app = app.clone();
    std::thread::spawn(move || pump(event_app, collection, event_id, reader, child, flow));
    Ok(json!({"id":id,"kind":kind,"mcpConnected":bridge_available&&kind!="shell"}))
}
fn pump(
    app: AppHandle,
    terminals: Terminals,
    id: String,
    mut reader: Box<dyn Read + Send>,
    mut child: Box<dyn Child + Send + Sync>,
    flow: Arc<OutputFlow>,
) {
    let mut bytes = [0u8; 4096];
    let mut pending = Vec::new();
    let mut frame = std::time::Instant::now();
    let mut frame_bytes = 0;
    while let Ok(size) = reader.read(&mut bytes) {
        if size == 0 {
            break;
        }
        pending.extend_from_slice(&bytes[..size]);
        let valid = match std::str::from_utf8(&pending) {
            Ok(_) => pending.len(),
            Err(e) if e.error_len().is_none() => e.valid_up_to(),
            Err(_) => pending.len(),
        };
        if valid > 0 {
            let data = String::from_utf8_lossy(&pending[..valid]).into_owned();
            let Some(sequence) = flow.reserve(data.len() as u64) else {
                break;
            };
            if app
                .emit(
                    "terminal:output",
                    json!({"id":id,"data":data,"sequence":sequence}),
                )
                .is_err()
            {
                flow.close();
                let _ = child.kill();
                break;
            }
            pending.drain(..valid);
        }
        frame_bytes += size;
        if frame_bytes >= 65536 {
            let budget = std::time::Duration::from_millis(16);
            if frame.elapsed() < budget {
                std::thread::sleep(budget.saturating_sub(frame.elapsed()));
            }
            frame = std::time::Instant::now();
            frame_bytes = 0;
        }
    }
    let status = child.wait().map(|s| s.exit_code()).unwrap_or(1);
    if let Ok(mut map) = terminals.lock() {
        map.remove(&id);
    }
    let _ = app.emit("terminal:exit", json!({"id":id,"code":status}));
}
pub fn input(terminals: &Terminals, id: &str, data: &str) -> Result<()> {
    if data.len() > 65536 {
        return Err(crate::error::AppError::message(
            "INPUT_TOO_LARGE",
            serde_json::json!({}),
        ));
    }
    let mut map = terminals.lock().map_err(|e| e.to_string())?;
    let term = map.get_mut(id).ok_or(crate::error::AppError::message(
        "TERMINAL_CLOSED",
        serde_json::json!({}),
    ))?;
    term.writer
        .write_all(data.as_bytes())
        .map_err(|e| e.to_string())?;
    Ok(term.writer.flush().map_err(|e| e.to_string())?)
}
pub fn acknowledge(terminals: &Terminals, id: &str, sequence: u64) -> Result<()> {
    if let Some(term) = terminals.lock().map_err(|e| e.to_string())?.get(id) {
        term.flow.acknowledge(sequence);
    }
    Ok(())
}
pub fn resize(terminals: &Terminals, id: &str, cols: u16, rows: u16) -> Result<()> {
    if cols == 0 || rows == 0 || cols > 1000 || rows > 1000 {
        return Err(crate::error::AppError::message(
            "INVALID_DIMENSIONS",
            serde_json::json!({}),
        ));
    }
    Ok(terminals
        .lock()
        .map_err(|e| e.to_string())?
        .get(id)
        .ok_or(crate::error::AppError::message(
            "TERMINAL_CLOSED",
            serde_json::json!({}),
        ))?
        .master
        .resize(PtySize {
            rows,
            cols,
            pixel_width: 0,
            pixel_height: 0,
        })
        .map_err(|e| e.to_string())?)
}
pub fn close(terminals: &Terminals, id: &str) -> Result<()> {
    if let Some(mut term) = terminals.lock().map_err(|e| e.to_string())?.remove(id) {
        term.killer.kill().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[cfg(test)]
mod flow_tests {
    use super::*;
    use std::{sync::mpsc, time::Duration};
    #[test]
    fn output_waits_for_processing_and_close_unblocks_waiters() {
        let flow = Arc::new(OutputFlow::default());
        flow.acknowledge(0);
        assert_eq!(flow.reserve(MAX_IN_FLIGHT), Some(MAX_IN_FLIGHT));
        let (sender, receiver) = mpsc::channel();
        let pending = Arc::clone(&flow);
        let thread = std::thread::spawn(move || sender.send(pending.reserve(1)).unwrap());
        assert!(receiver.recv_timeout(Duration::from_millis(20)).is_err());
        flow.acknowledge(MAX_IN_FLIGHT + 1); // Future acknowledgements grant no credit.
        assert!(receiver.recv_timeout(Duration::from_millis(20)).is_err());
        flow.acknowledge(1);
        assert_eq!(
            receiver.recv_timeout(Duration::from_secs(1)).unwrap(),
            Some(MAX_IN_FLIGHT + 1)
        );
        thread.join().unwrap();
        flow.close();
        assert_eq!(flow.reserve(1), None);
    }
    #[test]
    fn duplicate_acknowledgements_do_not_increase_the_budget() {
        let flow = OutputFlow::default();
        flow.acknowledge(0);
        flow.reserve(100);
        flow.acknowledge(50);
        flow.acknowledge(50);
        flow.acknowledge(20);
        assert_eq!(*flow.state.lock().unwrap(), (100, 50, false, true));
    }

    #[test]
    #[cfg(target_os = "linux")]
    #[ignore = "requires an isolated GTK display: xvfb-run -a cargo test --lib native_terminal_flow -- --ignored --test-threads=1"]
    fn native_terminal_flow_preserves_large_pty_output_with_processing_acknowledgements() {
        use tauri::Listener;
        let mut context = tauri::generate_context!();
        context.config_mut().app.windows.clear();
        let app = tauri::Builder::default()
            .any_thread()
            .build(context)
            .unwrap();
        let (sender, receiver) = mpsc::channel();
        let exit = sender.clone();
        app.listen("terminal:output", move |event| {
            sender
                .send((
                    false,
                    serde_json::from_str::<Value>(event.payload()).unwrap(),
                ))
                .unwrap();
        });
        app.listen("terminal:exit", move |event| {
            exit.send((
                true,
                serde_json::from_str::<Value>(event.payload()).unwrap(),
            ))
            .unwrap();
        });
        let pair = native_pty_system()
            .openpty(PtySize {
                rows: 24,
                cols: 80,
                pixel_width: 0,
                pixel_height: 0,
            })
            .unwrap();
        let mut command = CommandBuilder::new("python3");
        command.args([
            "-c",
            "import sys; sys.stdout.write('x' * 131072); sys.stdout.flush()",
        ]);
        let child = pair.slave.spawn_command(command).unwrap();
        drop(pair.slave);
        let reader = pair.master.try_clone_reader().unwrap();
        let flow = Arc::new(OutputFlow::default());
        let pump_flow = Arc::clone(&flow);
        let handle = app.handle().clone();
        let thread = std::thread::spawn(move || {
            pump(
                handle,
                Arc::new(Mutex::new(HashMap::new())),
                "fixture".into(),
                reader,
                child,
                pump_flow,
            )
        });
        assert!(
            receiver.recv_timeout(Duration::from_millis(100)).is_err(),
            "output must wait for the UI subscription handshake"
        );
        flow.acknowledge(0);
        let mut bytes = 0;
        let mut sequence = 0;
        while let Ok((exited, event)) = receiver.recv_timeout(Duration::from_millis(100)) {
            assert!(!exited);
            bytes += event["data"].as_str().unwrap().len();
            sequence = event["sequence"].as_u64().unwrap();
        }
        assert!(bytes > 0 && bytes <= MAX_IN_FLIGHT as usize);
        assert_eq!(bytes as u64, sequence);
        flow.acknowledge(sequence);
        loop {
            let (exited, event) = receiver.recv_timeout(Duration::from_secs(5)).unwrap();
            if exited {
                assert_eq!(event["code"], 0);
                break;
            }
            bytes += event["data"].as_str().unwrap().len();
            flow.acknowledge(event["sequence"].as_u64().unwrap());
        }
        assert_eq!(bytes, 131072);
        thread.join().unwrap();
    }
}
