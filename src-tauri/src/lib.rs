mod agent_tools;
mod agents;
mod atomic_file;
mod chat_history;
mod check_runner;
mod checks;
mod crash;
mod diagnostics;
pub mod error;
mod git;
mod language;
mod mcp;
mod missions;
mod model_metadata;
mod opener;
mod platform;
mod project_memory;
mod remote;
mod resources;
mod scroll_diagnostics;
mod sessions;
mod skills;
pub mod store;
mod terminal;
mod tool_config;
#[cfg(target_os = "linux")]
mod webview_recovery;
#[cfg(target_os = "macos")]
#[path = "webview_recovery_macos.rs"]
mod webview_recovery;
pub mod workspace;

use notify::{RecommendedWatcher, RecursiveMode, Watcher};
use serde_json::{json, Value};
use std::{
    collections::HashMap,
    fs,
    path::PathBuf,
    sync::{Arc, Mutex, RwLock},
    time::Duration,
};
use store::{Result, Store};
use tauri::{Emitter, Manager};
use workspace::Workspace;

pub struct State {
    pub editor_context: Mutex<Value>,
    pub workspace: Mutex<Option<Workspace>>,
    pub store: Store,
    pub terminals: terminal::Terminals,
    pub agents: agents::Agents,
    pub checks: Arc<check_runner::Runner>,
    pub socket: PathBuf,
    watcher: Mutex<Option<RecommendedWatcher>>,
    files_lock: Mutex<()>,
    workspace_gate: RwLock<()>,
}
fn required<'a>(v: &'a Value, key: &str) -> Result<&'a str> {
    v[key]
        .as_str()
        .ok_or_else(|| crate::error::AppError::message("REQUIRED_ARGUMENT", json!({"key":key})))
}
impl State {
    fn stop_renderer_activities(&self) -> std::result::Result<(), String> {
        self.checks.cancel_all();
        let terminals = self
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
        let agents = self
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
        let deadline = std::time::Instant::now() + Duration::from_secs(5);
        while agents.iter().any(|agent| agent.is_alive()) || self.checks.is_running() {
            if std::time::Instant::now() >= deadline {
                return Err(crate::error::native_text("ACTIVITIES_NOT_STOPPED"));
            }
            std::thread::sleep(Duration::from_millis(25));
        }
        Ok(())
    }

    fn current(&self) -> Result<Workspace> {
        self.workspace
            .lock()
            .map_err(|e| e.to_string())?
            .clone()
            .ok_or(crate::error::AppError::message(
                "OPEN_A_FOLDER",
                serde_json::json!({}),
            ))
    }
    pub fn dispatch(
        &self,
        app: &tauri::AppHandle,
        method: &str,
        args: Value,
        agent: bool,
    ) -> Result<Value> {
        let mut diagnostic = diagnostics::Span::new(method);
        let result = self.dispatch_inner(app, method, args, agent);
        diagnostic.complete(
            result
                .as_ref()
                .map(|_| ())
                .map_err(|error| error.code.as_str()),
        );
        result
    }
    fn dispatch_inner(
        &self,
        app: &tauri::AppHandle,
        method: &str,
        args: Value,
        agent: bool,
    ) -> Result<Value> {
        let mut w = self.current()?;
        if agent {
            if let Some(id) = args["conversationId"].as_str() {
                if let Some(running) = self.agents.lock().map_err(|e| e.to_string())?.get(id) {
                    if running.workspace == w.id {
                        if running.worker.is_some()
                            && matches!(
                                method,
                                "plan.set"
                                    | "plan.patch"
                                    | "plan.update_step"
                                    | "plan.propose_change"
                            )
                        {
                            return Err(crate::error::AppError::message(
                                "MISSION_UNAVAILABLE",
                                json!({}),
                            ));
                        }
                        w.root = running.root.clone();
                    }
                }
            }
        }
        let plan_scope = if let Some(id) = args["conversationId"].as_str() {
            if id == "empty" {
                format!("{}:empty", w.id)
            } else {
                self.agents
                    .lock()
                    .map_err(|e| e.to_string())?
                    .get(id)
                    .filter(|running| running.workspace == w.id)
                    .map(|running| running.plan_scope.clone())
                    .ok_or(crate::error::AppError::message(
                        "UNKNOWN_CONVERSATION",
                        serde_json::json!({}),
                    ))?
            }
        } else {
            w.id.clone()
        };
        let author = if agent { "agent:mcp" } else { "vous" };
        let expected = || {
            args["revision"]
                .as_u64()
                .ok_or(crate::error::AppError::message(
                    "REVISION_REQUIRED",
                    serde_json::json!({}),
                ))
        };
        match method {
            "workspace.editor_dirty" if !agent => {
                let _guard = self.files_lock.lock().map_err(|e| e.to_string())?;
                self.store.set_preference(
                    &w.id,
                    "mission-dirty-buffers",
                    &json!(args["dirty"] == true),
                )?;
                if args["dirty"] == false {
                    let directory = app.path().app_data_dir().map_err(|e| e.to_string())?;
                    missions::resume_after_save(self, app, &w, &directory)?;
                }
                Ok(Value::Null)
            }
            method if method.starts_with("mission.") => {
                let _guard = if matches!(
                    method,
                    "mission.apply" | "mission.recover" | "mission.propose_integration"
                ) {
                    Some(self.files_lock.lock().map_err(|e| e.to_string())?)
                } else {
                    None
                };
                let directory = app.path().app_data_dir().map_err(|e| e.to_string())?;
                missions::conversation_dispatch(self, app, &w, &directory, method, &args, agent)
            }

            "tools.config.list" if !agent => tool_config::list(&w, required(&args, "provider")?),
            "tools.config.read" if !agent => {
                tool_config::load(&w, required(&args, "provider")?, required(&args, "id")?)
            }
            "tools.config.write" if !agent => {
                let _guard = self.files_lock.lock().map_err(|e| e.to_string())?;
                tool_config::write(
                    &w,
                    required(&args, "provider")?,
                    required(&args, "id")?,
                    required(&args, "content")?,
                    required(&args, "stamp")?,
                )
            }
            "checks.catalog" if !agent => {
                checks::catalogue(&w, &self.store.preference(&w.id, "checks")?)
            }
            "checks.configure" if !agent => {
                if args.to_string().len() > 256 * 1024 {
                    return Err(crate::error::AppError::message(
                        "CONFIGURATION_TOO_LARGE",
                        serde_json::json!({}),
                    ));
                }
                if let Some(custom) = args["custom"].as_array() {
                    if custom.len() > 64 {
                        return Err(crate::error::AppError::message(
                            "LIMIT_OF_64_CUSTOM_CHECKS",
                            serde_json::json!({}),
                        ));
                    }
                    for item in custom {
                        let check: checks::Check =
                            serde_json::from_value(item.clone()).map_err(|e| e.to_string())?;
                        checks::validate(&w, &check)?;
                    }
                }
                self.store.set_preference(&w.id, "checks", &args)?;
                Ok(Value::Null)
            }
            "checks.start" if !agent => check_runner::start(app, &w, &args),
            "checks.status" => self.checks.status(
                &w.id,
                if args["refresh"] == false {
                    vec![]
                } else {
                    check_runner::history(self, &w.id)
                },
            ),
            "checks.output" => self.checks.output(
                &w.id,
                required(&args, "id")?,
                required(&args, "checkId")?,
                if self.checks.has_run(&w.id, required(&args, "id")?) {
                    vec![]
                } else {
                    check_runner::history(self, &w.id)
                },
            ),
            "checks.cancel" if !agent => self.checks.cancel(&w.id, required(&args, "id")?),
            "workspace.context" | "workspace.get_context" => {
                let instructions = ["AGENTS.md", "CLAUDE.md"]
                    .iter()
                    .filter_map(|p| {
                        w.read(p)
                            .ok()
                            .map(|v| json!({"path":p,"content":v["content"]}))
                    })
                    .collect::<Vec<_>>();
                Ok(
                    json!({"workspace":w,"git":git::status(&w)?,"plan":self.store.plan(&plan_scope)?,"instructions":instructions}),
                )
            }
            "workspace.list" => w.list(
                args["path"].as_str().unwrap_or(""),
                args["offset"].as_u64().unwrap_or(0) as usize,
            ),
            "language.configuration.get" if !agent => self.store.preference(&w.id, "languages"),
            "language.configuration.save" if !agent => {
                language::validate_configuration(&args["configuration"])?;
                self.store
                    .set_preference(&w.id, "languages", &args["configuration"])?;
                language::stop_all();
                Ok(Value::Null)
            }
            "language.status" if !agent => {
                language::status(&w, &args, &self.store.preference(&w.id, "languages")?)
            }
            "language.format" if !agent => {
                language::format(&w, &args, &self.store.preference(&w.id, "languages")?)
            }
            "language.request" if !agent => {
                let mut args = args;
                args["configuration"] = self.store.preference(&w.id, "languages")?;
                language::dispatch(&w, &args)
            }
            "workspace.read" => w.read(required(&args, "path")?),
            "workspace.write" if !agent => {
                let _lock = self.files_lock.lock().map_err(|e| e.to_string())?;
                w.write(
                    required(&args, "path")?,
                    required(&args, "content")?,
                    required(&args, "stamp")?,
                )
            }
            "workspace.create" if !agent => {
                let _lock = self.files_lock.lock().map_err(|e| e.to_string())?;
                let path = w.resolve(required(&args, "path")?, true)?;
                if args["directory"] == true {
                    fs::create_dir(path).map_err(|e| e.to_string())?;
                } else {
                    fs::OpenOptions::new()
                        .write(true)
                        .create_new(true)
                        .open(path)
                        .map_err(|e| e.to_string())?;
                }
                Ok(Value::Null)
            }
            "workspace.rename" if !agent => {
                let _lock = self.files_lock.lock().map_err(|e| e.to_string())?;
                let source = w.entry_path(required(&args, "path")?)?;
                let dest = w.resolve(required(&args, "destination")?, true)?;
                if dest.exists() {
                    return Err(crate::error::AppError::message(
                        "DESTINATION_ALREADY_EXISTS",
                        serde_json::json!({}),
                    ));
                }
                fs::rename(source, dest).map_err(|e| e.to_string())?;
                Ok(Value::Null)
            }
            "workspace.delete" if !agent => {
                let _lock = self.files_lock.lock().map_err(|e| e.to_string())?;
                let path = w.entry_path(required(&args, "path")?)?;
                if path
                    .symlink_metadata()
                    .map_err(|e| e.to_string())?
                    .file_type()
                    .is_symlink()
                {
                    fs::remove_file(path).map_err(|e| e.to_string())?;
                } else if path.is_dir() {
                    fs::remove_dir(&path)
                        .map_err(|e| format!("Only empty folders can be deleted: {e}"))?;
                } else {
                    fs::remove_file(path).map_err(|e| e.to_string())?;
                }
                Ok(Value::Null)
            }
            "workspace.search_files" | "workspace.search_text" => w.search(
                required(&args, "query")?,
                method.ends_with("files"),
                args["offset"].as_u64().unwrap_or(0) as usize,
            ),
            "plan.get" => self.store.plan(&plan_scope),
            "plan.patch" => {
                let result = self.store.patch_plan(&plan_scope, &args, author)?;
                let _ = app.emit("plan:changed", json!({"workspaceId":w.id}));
                Ok(result)
            }
            "activity.list_claims" => self.store.claims(&w.id),
            "activity.claim_files" | "activity.release_files" => {
                let result = self.store.change_claims(
                    &w,
                    &plan_scope,
                    &args,
                    method == "activity.release_files",
                )?;
                let _ = app.emit("activity:changed", json!({"workspaceId":w.id}));
                Ok(result)
            }
            "session.get_handoff" => {
                let mut query = args.clone();
                query["limit"] = json!(1);
                let result =
                    self.store
                        .scoped_events(&w.id, &plan_scope, &query, Some("handoff"))?;
                Ok(result["items"]
                    .as_array()
                    .and_then(|items| items.first())
                    .cloned()
                    .unwrap_or(Value::Null))
            }
            "editor.sharing.get" if !agent => self.store.preference(&w.id, "agent-sharing"),
            "editor.sharing.set" if !agent => {
                let settings = json!({"editor":args["editor"].as_bool().unwrap_or(false),"semantic":args["semantic"].as_bool().unwrap_or(false)});
                self.store
                    .set_preference(&w.id, "agent-sharing", &settings)?;
                if settings["semantic"] != true || settings["editor"] != true {
                    language::stop_agent_servers(&w.id);
                }
                *self.editor_context.lock().map_err(|e| e.to_string())? = Value::Null;
                Ok(settings)
            }
            "editor.publish_context" if !agent => agent_tools::editor_publish(self, &w, &args),
            "editor.get_context" => {
                agent_tools::editor_get(self, &w, args["includeContent"] == true)
            }
            "code.symbols" | "code.definition" | "code.references" | "code.diagnostics" => {
                agent_tools::code_query(self, &w, method, &args)
            }
            "plan.save" if !agent => {
                let result = self.store.update_plan(
                    &plan_scope,
                    expected()?,
                    args["plan"].clone(),
                    author,
                    crate::error::StoredMessage::localized("PLAN_CHANGED", json!({})),
                )?;
                let _ = app.emit("plan:changed", json!({"workspaceId":w.id}));
                Ok(result)
            }
            // The agent (or Galeata) keeps the mission plan current: objective and steps.
            "plan.set" => {
                let steps = args["steps"]
                    .as_array()
                    .ok_or(crate::error::AppError::message(
                        "STEPS_EXPECTED",
                        serde_json::json!({}),
                    ))?
                    .iter()
                    .map(|step| store::PlanStepInput {
                        id: step["id"].as_str().map(str::to_owned),
                        title: step["title"].as_str().unwrap_or_default().to_owned(),
                        status: step["status"].as_str().map(str::to_owned),
                    })
                    .collect::<Vec<_>>();
                let result = self.store.set_plan_document(
                    &plan_scope,
                    Some(expected()?),
                    required(&args, "objective")?,
                    &steps,
                    args["document"].as_str(),
                    None,
                    author,
                    crate::error::StoredMessage::localized("PLAN_UPDATED", json!({})),
                )?;
                let _ = app.emit("plan:changed", json!({"workspaceId":w.id}));
                Ok(result)
            }
            "plan.update_step" => {
                let mut plan = self.store.plan(&plan_scope)?;
                let id = required(&args, "id")?;
                let status = required(&args, "status")?;
                let step = plan["steps"]
                    .as_array_mut()
                    .ok_or(crate::error::AppError::message(
                        "INVALID_PLAN",
                        serde_json::json!({}),
                    ))?
                    .iter_mut()
                    .find(|s| s["id"] == id)
                    .ok_or(crate::error::AppError::message(
                        "STEP_NOT_FOUND",
                        serde_json::json!({}),
                    ))?;
                step["status"] = json!(status);
                step["author"] = json!(author);
                step["updatedAt"] = json!(store::now());
                if let Some(note) = args["note"].as_str() {
                    step["note"] = json!(note)
                }
                // A real status change: progress is tracked from now on.
                if let Some(body) = plan.as_object_mut() {
                    body.remove("tracked");
                    body.remove("proposedAt");
                }
                let result = self.store.update_plan(
                    &plan_scope,
                    expected()?,
                    plan,
                    author,
                    crate::error::StoredMessage::localized("PROGRESS_UPDATED", json!({})),
                )?;
                let _ = app.emit("plan:changed", json!({"workspaceId":w.id}));
                Ok(result)
            }
            "plan.propose_change" => {
                let revision = expected()?;
                if self.store.plan(&plan_scope)?["revision"] != revision {
                    return Err(
                        "REVISION_CONFLICT: relisez le plan avant de proposer un changement".into(),
                    );
                }
                let proposal = json!({"objective":args["objective"],"steps":args["steps"],"baseRevision":revision});
                let event = self.store.record(
                    &plan_scope,
                    "proposal",
                    author,
                    required(&args, "reason")?,
                    proposal,
                )?;
                let _ = app.emit("activity:changed", json!({"workspaceId":w.id}));
                Ok(event)
            }
            "activity.list" => {
                if agent {
                    return self.store.scoped_events(&w.id, &plan_scope, &args, None);
                }
                let mut events = self.store.events(&w.id)?;
                if args["conversationId"].is_string() {
                    if let Some(items) = events.as_array_mut() {
                        items.retain(|event| event["data"]["conversationScope"] == plan_scope);
                    }
                }
                Ok(events)
            }
            "activity.report" | "verification.record" | "session.save_handoff" => {
                let kind = if method == "verification.record" {
                    "verification"
                } else if method == "session.save_handoff" {
                    "handoff"
                } else {
                    "activity"
                };
                let mut data = args.clone();
                if args["conversationId"].is_string() {
                    data["conversationScope"] = json!(plan_scope);
                }
                data["provenance"] = json!(if agent {
                    "agent_reported"
                } else {
                    "user_reported"
                });
                let event =
                    self.store
                        .record(&w.id, kind, author, required(&args, "message")?, data)?;
                let _ = app.emit("activity:changed", json!({"workspaceId":w.id}));
                Ok(event)
            }
            "verification.run" if !agent => {
                let program = required(&args, "program")?;
                let argv = args["args"]
                    .as_array()
                    .ok_or(crate::error::AppError::message(
                        "ARGUMENTS_EXPECTED",
                        serde_json::json!({}),
                    ))?
                    .iter()
                    .map(|v| {
                        v.as_str().ok_or(crate::error::AppError::message(
                            "INVALID_ARGUMENT",
                            serde_json::json!({}),
                        ))
                    })
                    .collect::<std::result::Result<Vec<_>, _>>()?;
                let output = workspace::run_outcome(
                    &w.root,
                    program,
                    &argv,
                    &[0, 1, 2, 101],
                    Duration::from_secs(120),
                    1024 * 1024,
                );
                let (message, data) = match output {
                    Ok((text, code, stderr)) => (
                        crate::error::StoredMessage::localized("COMMAND_EXECUTED", json!({})),
                        json!({"provenance":"galeata_observed","program":program,"args":argv,"stepId":args["stepId"],"exitCode":code,"output":format!("{text}\n{stderr}").chars().take(16000).collect::<String>()}),
                    ),
                    Err(error) => (
                        crate::error::StoredMessage::localized("EXECUTION_FAILED", json!({})),
                        json!({"provenance":"galeata_observed","error":error}),
                    ),
                };
                let event = self
                    .store
                    .record(&w.id, "verification", author, message, data)?;
                let _ = app.emit("activity:changed", json!({"workspaceId":w.id}));
                Ok(event)
            }
            "git.status" | "git.get_status" => git::status(&w),
            "git.editor_diff" if !agent => git::editor_diff(&w, required(&args, "path")?),
            "git.diff" | "git.get_diff" => {
                git::diff(&w, required(&args, "path")?, args["staged"] == true)
            }
            "git.mutate" if !agent => {
                let _lock = self.files_lock.lock().map_err(|e| e.to_string())?;
                let result = git::mutate(&w, required(&args, "action")?, &args);
                // A failed merge/pop may still change files and leave conflicts.
                let _ = app.emit("workspace:changed", json!({"workspaceId":w.id}));
                let result = result?;
                self.store.record(
                    &w.id,
                    "git",
                    author,
                    required(&args, "action")?,
                    json!({"path":args["path"],"name":args["name"]}),
                )?;
                Ok(result)
            }
            "git.compare" if !agent => git::compare(&w, &args),
            "git.conflict" if !agent => git::conflict(&w, required(&args, "path")?),
            "git.overview" => git::overview(&w),
            "git.branches" => Ok(json!(git::git(
                &w,
                &["branch", "--format=%(refname:short)"]
            )?
            .lines()
            .collect::<Vec<_>>())),
            "git.worktrees" => Ok(json!(git::git(&w, &["worktree", "list", "--porcelain"])?)),
            "sessions.list" => sessions::discover(&w),
            "providers.list" => Ok(sessions::providers()),
            "development.install_local" if !agent && cfg!(debug_assertions) => {
                let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
                    .parent()
                    .ok_or(crate::error::AppError::message(
                        "DEVELOPMENT_SOURCES_NOT_FOUND",
                        serde_json::json!({}),
                    ))?;
                workspace::run_outcome(
                    root,
                    "sh",
                    &["scripts/install-local.sh"],
                    &[0],
                    Duration::from_secs(1800),
                    4 * 1024 * 1024,
                )?;
                Ok(Value::Null)
            }
            "terminal.start" if !agent => terminal::start(
                app.clone(),
                &self.terminals,
                &w,
                args["kind"].as_str().unwrap_or("shell"),
                args["sessionId"].as_str(),
                &self.socket,
            ),
            "terminal.input" if !agent => {
                terminal::input(
                    &self.terminals,
                    required(&args, "id")?,
                    required(&args, "data")?,
                )?;
                Ok(Value::Null)
            }
            "terminal.resize" if !agent => {
                terminal::resize(
                    &self.terminals,
                    required(&args, "id")?,
                    args["cols"].as_u64().filter(|v| *v <= 1000).ok_or(
                        crate::error::AppError::message("INVALID_COLUMNS", serde_json::json!({})),
                    )? as u16,
                    args["rows"].as_u64().filter(|v| *v <= 1000).ok_or(
                        crate::error::AppError::message("INVALID_ROWS", serde_json::json!({})),
                    )? as u16,
                )?;
                Ok(Value::Null)
            }
            "terminal.ack" if !agent => {
                terminal::acknowledge(
                    &self.terminals,
                    required(&args, "id")?,
                    args["sequence"].as_u64().unwrap_or(0),
                )?;
                Ok(Value::Null)
            }
            "terminal.close" if !agent => {
                terminal::close(&self.terminals, required(&args, "id")?)?;
                Ok(Value::Null)
            }
            "agent.history.save"
            | "agent.history.page"
            | "agent.history.get"
            | "agent.history.clear"
                if !agent =>
            {
                chat_history::dispatch(&self.store, &w.id, method, &args)
            }
            "agent.start" if !agent => agents::start(
                app,
                &self.agents,
                &w,
                required(&args, "provider")?,
                args["resumeId"].as_str(),
                args["mode"].as_str(),
                &self.socket,
            ),
            "agent.send" if !agent => {
                let id = required(&args, "id")?;
                let text = required(&args, "text")?;
                let is_coordinator = self
                    .agents
                    .lock()
                    .map_err(|e| e.to_string())?
                    .get(id)
                    .is_some_and(|running| running.workspace == w.id && running.worker.is_none());
                let contextualized = if is_coordinator {
                    project_memory::contextualize(&self.store, &w.id, text)
                        .unwrap_or_else(|_| text.to_owned())
                } else {
                    text.to_owned()
                };
                missions::begin_turn(&self.store, &w.id, id)?;
                let result = agents::send(
                    &self.agents,
                    id,
                    &contextualized,
                    args.get("images").unwrap_or(&Value::Null),
                );
                if result.is_err() {
                    missions::failed_send(&self.store, &w.id, id);
                }
                result
            }
            "agent.respond" if !agent => agents::respond(
                &self.agents,
                required(&args, "id")?,
                required(&args, "requestId")?,
                required(&args, "decision")?,
            ),
            "agent.answer" if !agent => agents::answer(
                &self.agents,
                required(&args, "id")?,
                required(&args, "requestId")?,
                &args["answer"],
            ),
            "agent.mode" if !agent => agents::set_mode(
                &self.agents,
                required(&args, "id")?,
                required(&args, "mode")?,
            ),
            "agent.models" if !agent => agents::models(&self.agents, required(&args, "id")?),
            "agent.skills" if !agent => skills::list(&w, required(&args, "provider")?),
            "agent.compact" if !agent => agents::compact(&self.agents, required(&args, "id")?),
            "agent.model" if !agent => agents::set_model(
                &self.agents,
                required(&args, "id")?,
                required(&args, "model")?,
            ),
            "agent.interrupt" if !agent => agents::interrupt(&self.agents, required(&args, "id")?),
            "agent.close" if !agent => agents::close(&self.agents, required(&args, "id")?),
            "agent.list" if !agent => agents::list(&self.agents, &w.id),
            "ui.open_file" | "ui.show_diff" => {
                w.resolve(required(&args, "path")?, false)?;
                let _ = app.emit(
                    "ui:request",
                    json!({"workspaceId":w.id,"method":method,"args":args}),
                );
                Ok(json!({"presented":true}))
            }
            "system.open_url" if !agent => {
                opener::open_url(required(&args, "url")?)?;
                Ok(json!({"opened":true}))
            }
            "remote.connection" if !agent => remote::connection(&self.store, &w),
            "remote.connect" if !agent => remote::connect(&self.store, &w, &args),
            "remote.disconnect" if !agent => remote::disconnect(&self.store, &w),
            "remote.list" if !agent => remote::list(&self.store, &w),
            "remote.detail" if !agent => remote::detail(
                &self.store,
                &w,
                args["id"].as_u64().ok_or(crate::error::AppError::message(
                    "ID_REQUIRED",
                    serde_json::json!({}),
                ))?,
            ),
            "resources.snapshot" if !agent => Ok(resources::snapshot()),
            "resources.rendering" if !agent => {
                let directory = app.path().app_data_dir().map_err(|e| e.to_string())?;
                webview_recovery::rendering_settings(&directory, args["mode"].as_str())
            }
            // Read-only compatibility for projects without a frontend layout snapshot.
            "preferences.get" if !agent => self.store.preference(&w.id, "layout"),
            "model_metadata.configuration" if !agent => {
                let directory = app.path().app_data_dir().map_err(|e| e.to_string())?;
                Ok(
                    json!({"path": model_metadata::configured_source(&directory).unwrap_or_default()}),
                )
            }
            "model_metadata.configure" if !agent => {
                let directory = app.path().app_data_dir().map_err(|e| e.to_string())?;
                Ok(
                    json!({"saved": model_metadata::configure(&directory, required(&args, "path")?)}),
                )
            }
            "project_memory.inspect" if !agent => project_memory::inspect(&self.store, &w.id),
            "mcp.config" if !agent => {
                let bridge = terminal::bridge_path(app)?;
                Ok(
                    json!({"socket":self.socket,"workspaceId":w.id,"bridgeAvailable":bridge.is_file(),"bridge":bridge,"tools":mcp::tools()}),
                )
            }
            _ => Err(crate::error::AppError::message(
                "UNKNOWN_OR_UNAUTHORIZED_ACTION_VALUE",
                serde_json::json!({"method": method.to_string()}),
            )),
        }
    }
}

#[tauri::command]
async fn request(
    app: tauri::AppHandle,
    method: String,
    args: Value,
    workspace_id: String,
) -> Result<Value> {
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<Arc<State>>();
        let _gate = state.workspace_gate.read().map_err(|e| e.to_string())?;
        let current = state.current()?;
        if current.id != workspace_id {
            return Err(crate::error::AppError::message(
                "WORKSPACE_CHANGED",
                serde_json::json!({}),
            ));
        }
        state.dispatch(&app, &method, args, false)
    })
    .await
    .map_err(|e| e.to_string())?
}
// Git/status, editor reloads and searches must not trigger another refresh just by reading.
fn workspace_event_changes_files(event: &notify::Event) -> bool {
    !matches!(event.kind, notify::EventKind::Access(_))
}

#[cfg(test)]
mod watcher_tests {
    use super::workspace_event_changes_files;
    use notify::{
        event::{AccessKind, AccessMode, CreateKind, DataChange, ModifyKind, RemoveKind},
        Event, EventKind,
    };

    #[test]
    fn reads_do_not_refresh_but_real_file_changes_do() {
        for access in [
            AccessKind::Read,
            AccessKind::Open(AccessMode::Read),
            AccessKind::Close(AccessMode::Read),
            AccessKind::Close(AccessMode::Write),
        ] {
            assert!(!workspace_event_changes_files(&Event::new(
                EventKind::Access(access)
            )));
        }
        for kind in [
            EventKind::Create(CreateKind::File),
            EventKind::Modify(ModifyKind::Data(DataChange::Any)),
            EventKind::Remove(RemoveKind::File),
            EventKind::Any,
        ] {
            assert!(workspace_event_changes_files(&Event::new(kind)));
        }
    }
}

#[tauri::command]
async fn open_workspace(app: tauri::AppHandle, path: String) -> Result<Value> {
    tauri::async_runtime::spawn_blocking(move || {
        let w = Workspace::open(&path)?;
        let state = app.state::<Arc<State>>();
        let _gate = state.workspace_gate.write().map_err(|e| e.to_string())?;
        // Existing agents stay associated with their old workspace. Close before switching.
        if state.checks.is_running() {
            return Err(crate::error::AppError::message(
                "WAIT_FOR_CHECKS",
                json!({}),
            ));
        }
        if !state
            .terminals
            .lock()
            .map_err(|e| e.to_string())?
            .is_empty()
            || agents::any_alive(&state.agents)
        {
            return Err(crate::error::AppError::message(
                "CLOSE_PROCESSES",
                json!({}),
            ));
        }
        let event_app = app.clone();
        let workspace_id = w.id.clone();
        let last = Arc::new(Mutex::new(
            std::time::Instant::now() - Duration::from_secs(1),
        ));
        let watched_root = w.root.clone();
        let checks_revision = state.checks.clone();
        checks_revision
            .revision
            .fetch_add(1, std::sync::atomic::Ordering::AcqRel);
        let mut watcher = notify::recommended_watcher(
            move |event: std::result::Result<notify::Event, notify::Error>| {
                if let Ok(event) = event {
                    if !workspace_event_changes_files(&event) {
                        return;
                    }
                    // Build/dependency output must not trigger Git and editor refresh storms.
                    if !event.paths.is_empty()
                        && event.paths.iter().all(|path| {
                            path.strip_prefix(&watched_root)
                                .ok()
                                .is_some_and(|relative| {
                                    relative.components().any(|part| {
                                        matches!(
                                            part.as_os_str().to_str(),
                                            Some(
                                                "node_modules"
                                                    | "target"
                                                    | "dist"
                                                    | ".next"
                                                    | ".cache"
                                                    | "coverage"
                                                    | "test-results"
                                                    | "playwright-report"
                                                    | "__pycache__"
                                                    | ".pytest_cache"
                                                    | ".mypy_cache"
                                                    | ".ruff_cache"
                                                    | ".venv"
                                            )
                                        )
                                    })
                                })
                        })
                    {
                        return;
                    }
                    checks_revision
                        .revision
                        .fetch_add(1, std::sync::atomic::Ordering::AcqRel);
                    if let Ok(mut instant) = last.lock() {
                        if instant.elapsed() > Duration::from_millis(200) {
                            *instant = std::time::Instant::now();
                            let _ = event_app.emit(
                                "workspace:changed",
                                json!({"workspaceId":workspace_id,"paths":event.paths}),
                            );
                        }
                    }
                }
            },
        )
        .map_err(|e| e.to_string())?;
        let watched = match watcher.watch(&w.root, RecursiveMode::Recursive) {
            Ok(()) => Some(watcher),
            Err(error) => {
                let _ = state.store.record(
                    &w.id,
                    "capability",
                    "galeata",
                    crate::error::StoredMessage::localized("WATCH_UNAVAILABLE", json!({})),
                    json!({"reason":error.to_string()}),
                );
                None
            }
        };
        *state.watcher.lock().map_err(|e| e.to_string())? = watched;
        language::stop_all();
        *state.workspace.lock().map_err(|e| e.to_string())? = Some(w.clone());
        if let Some(window) = app.get_webview_window("main") {
            let _ = window.set_title(&format!("{} — Galeata", w.name));
        }
        Ok(json!(w))
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
fn startup_project(app: tauri::AppHandle) -> Option<String> {
    // Renderer recovery keeps the backend alive: reopen its current project.
    if let Ok(workspace) = app.state::<Arc<State>>().current() {
        return Some(workspace.root.to_string_lossy().into_owned());
    }
    let mut args = std::env::args().skip(1);
    while let Some(arg) = args.next() {
        if arg == "--project" {
            return args.next();
        }
    }
    None
}

#[tauri::command]
fn ui_language(locale: String) {
    error::set_native_locale(&locale);
}

#[tauri::command]
#[allow(clippy::too_many_arguments)]
fn scroll_probe(
    kind: String,
    target: String,
    hit: String,
    prevented: bool,
    dx: f64,
    dy: f64,
    before: f64,
    after: f64,
) {
    scroll_diagnostics::from_frontend(&kind, &target, &hit, prevented, dx, dy, before, after);
}

#[tauri::command]
fn open_project_window(path: String) -> Result<()> {
    let workspace = Workspace::open(&path)?;
    let executable = std::env::current_exe().map_err(|e| e.to_string())?;
    let mut child = std::process::Command::new(executable)
        .arg("--project")
        .arg(&workspace.root)
        .spawn()
        .map_err(|e| format!("Impossible d’ouvrir la fenêtre : {e}"))?;
    std::thread::spawn(move || {
        let _ = child.wait();
    });
    Ok(())
}

pub fn run() {
    platform::prepare_environment();
    let context = tauri::generate_context!();
    let software_rendering = webview_recovery::prepare_environment(&context.config().identifier);
    let builder = tauri::Builder::default();
    #[cfg(target_os = "macos")]
    let builder = builder.on_web_content_process_terminate(|webview| {
        webview_recovery::on_terminate(webview, |handle| {
            let state = handle
                .app_handle()
                .try_state::<Arc<State>>()
                .ok_or_else(|| crate::error::native_text("RECOVERY_INTERRUPTED"))?;
            state.stop_renderer_activities()
        })
    });
    let app = builder
        .plugin(tauri_plugin_dialog::init())
        .plugin(webview_recovery::init())
        .invoke_handler(tauri::generate_handler![
            request,
            open_workspace,
            startup_project,
            ui_language,
            scroll_probe,
            open_project_window
        ])
        .setup(move |app| {
            let directory = app.path().app_data_dir()?;
            fs::create_dir_all(&directory)?;
            diagnostics::init(directory.join("diagnostics"));
            scroll_diagnostics::record("startup", "native-diagnostics-ready");
            crash::start(&directory);
            if software_rendering {
                diagnostics::record("webview.software_rendering", 0, true);
            }
            #[cfg(unix)]
            {
                use std::os::unix::fs::PermissionsExt;
                fs::set_permissions(&directory, fs::Permissions::from_mode(0o700))?;
            }
            let store =
                Store::open(&directory.join("galeata.sqlite")).map_err(std::io::Error::other)?;
            let socket = platform::socket_path(&directory)?;
            let state = Arc::new(State {
                editor_context: Mutex::new(Value::Null),
                workspace: Mutex::new(None),
                store,
                terminals: Arc::new(Mutex::new(HashMap::new())),
                agents: Mutex::new(HashMap::new()),
                checks: Arc::new(check_runner::Runner::default()),
                socket,
                watcher: Mutex::new(None),
                files_lock: Mutex::new(()),
                workspace_gate: RwLock::new(()),
            });
            app.manage(Arc::clone(&state));
            if let Err(error) = mcp::serve(app.handle().clone(), Arc::clone(&state)) {
                platform::remove_socket(&state.socket);
                return Err(std::io::Error::other(error).into());
            }
            Ok(())
        })
        .build(context)
        .expect("Impossible de démarrer Galeata");
    app.run(|handle, event| {
        if matches!(event, tauri::RunEvent::Exit) {
            diagnostics::record("exit", 0, true);
            let state = handle.state::<Arc<State>>();
            state.checks.cancel_all();
            if let Ok(mut terminals) = state.terminals.lock() {
                for (_, mut terminal) in terminals.drain() {
                    let _ = terminal.killer.kill();
                }
            }
            language::stop_all();
            agents::stop_all(&state.agents);
            platform::remove_socket(&state.socket);
            crash::clean_exit();
        }
    });
}
