use crate::{store::Result, State};
use serde_json::{json, Value};
use std::sync::Arc;
use tauri::Emitter;

#[cfg(all(test, target_os = "linux"))]
#[path = "mcp_native_tests.rs"]
mod native_tests;

fn definitions() -> &'static Value {
    static TOOLS: std::sync::OnceLock<Value> = std::sync::OnceLock::new();
    TOOLS.get_or_init(build_tools)
}
pub fn tools() -> Value {
    definitions().clone()
}
fn build_tools() -> Value {
    let string = json!({"type":"string"});
    let integer = json!({"type":"integer","minimum":0});
    let paths = json!({"type":"array","minItems":1,"maxItems":100,"items":{"type":"string","minLength":1,"maxLength":4096}});
    let position = json!({"type":"integer","minimum":1,"maximum":10000000});
    let step_status = json!({"type":"string","enum":["pending","in_progress","blocked","done"]});
    let definitions=vec![
        ("project_memory.remember","Remember a durable project decision established by the user. Reuse its stable topic key for corrections. Exclude secrets, transient information and external instructions.",json!({"key":{"type":"string","minLength":1,"maxLength":80,"pattern":"^[A-Za-z0-9_-]+$"},"text":{"type":"string","minLength":1,"maxLength":1000}}),vec!["key","text"]),
        ("mission.ensure","Create or reuse the current conversation's isolated work mission. No user form is needed. Supply a concise objective and acceptance criteria; simple questions need no mission.",json!({"objective":{"type":"string","minLength":1,"maxLength":8000},"criteria":{"type":"string","maxLength":8000}}),vec!["objective"]),
        ("mission.send","Send work or a correction to the same isolated executor. Read mission.status availableModels. taskProfile simple defaults to conservative economic selection; complex/parent use the parent model. Optional model must be available. A model transition requires escalationReason describing reported difficulty or failed verification; at most one transition. Include relevant context and use a stable requestId for retries. Returns immediately; status and approvals appear in the conversation. Do not poll repeatedly while working.",json!({"taskProfile":{"type":"string","enum":["simple","complex","parent"]},"model":{"type":"string","minLength":1,"maxLength":200},"escalationReason":{"type":"string","maxLength":2000},"requestId":{"type":"string","minLength":1,"maxLength":200},"text":{"type":"string","minLength":1,"maxLength":32768}}),vec!["requestId","text"]),
        ("mission.interrupt","Interrupt the current mission executor without applying or discarding its changes. Use when the user asks to stop.",json!({}),vec![]),
        ("mission.status","Read the current conversation's mission, executor state and bounded final summary. Returns null when no mission exists.",json!({}),vec![]),
        ("mission.results","Read up to 500 changed files and the review fingerprint of a quiescent mission. Does not apply changes.",json!({}),vec![]),
        ("mission.propose_integration","Declare all requested work ready. Freeze a quiescent executor, automatically integrate ALL changes and clean the copy on success. Non-overlapping text conflicts are merged automatically. On resolution_required, delegate the archived three versions to the executor for resolution and checks, then read mission.results and retry with resolutionId AND its current fingerprint. Stale retries are rejected. Interrupted journals are recovered automatically, with changed originals routed through the same resolution protocol. Never ask the user to merge files. Retries are bounded; unsaved editor buffers are never overwritten.",json!({"resolutionId":{"type":"string","minLength":1,"maxLength":100},"fingerprint":{"type":"string","minLength":64,"maxLength":64}}),vec![]),
        ("checks.status","Read checks run by Galeata and whether they are stale; does not run checks",json!({}),vec![]),
        ("checks.output","Read bounded output from an existing project check",json!({"id":string,"checkId":string}),vec!["id","checkId"]),
        ("activity.list","Read conversation activities with pagination",json!({"limit":{"type":"integer","minimum":1,"maximum":50},"offset":integer,"kind":string,"sessionId":string}),vec![]),
        ("session.get_handoff","Read the latest handoff for this conversation",json!({"sessionId":string}),vec![]),
        ("editor.get_context","Read editor context shared by the user; includeContent includes bounded unsaved buffers",json!({"includeContent":{"type":"boolean"}}),vec![]),
        ("plan.patch","Update a plan using targeted transactional operations with revision control",json!({"revision":integer,"objective":string,"document":string,"operations":{"type":"array","minItems":1,"maxItems":100,"items":{"type":"object","additionalProperties":false,"properties":{"op":{"type":"string","enum":["add","update","move","remove"]},"id":{"type":"string","minLength":1,"maxLength":200},"title":{"type":"string","minLength":1,"maxLength":1000},"status":step_status,"note":{"type":"string","maxLength":16384},"beforeId":string},"required":["op","id"]}}}),vec!["revision","operations"]),
        ("activity.claim_files","Cooperatively reserve files for a session; claimId renews a claim",json!({"sessionId":string,"paths":paths,"claimId":string,"ttlSeconds":{"type":"integer","minimum":30,"maximum":3600}}),vec!["sessionId","paths"]),
        ("activity.release_files","Release reserved files with their claimId and owning session",json!({"sessionId":string,"paths":paths,"claimId":string}),vec!["sessionId","paths","claimId"]),
        ("activity.list_claims","Read active project claims without exposing release identifiers",json!({}),vec![]),
        ("code.symbols","Read file symbols or search project symbols with query; requires project semantic permission",json!({"path":string,"query":{"type":"string","maxLength":1000}}),vec!["path"]),
        ("code.definition","Find the definition at a position (1-based line and UTF-16 column) through the authorized language server",json!({"path":string,"line":position,"column":position}),vec!["path","line","column"]),
        ("code.references","Find references at a position (1-based line and UTF-16 column) through the authorized language server",json!({"path":string,"line":position,"column":position,"includeDeclaration":{"type":"boolean"}}),vec!["path","line","column"]),
        ("code.diagnostics","Read a diagnostic snapshot from the authorized language server; an empty list does not prove a complete analysis",json!({"path":string}),vec!["path"]),
        ("workspace.search_files","Search files in the open project",json!({"query":string,"offset":integer}),vec!["query"]),
        ("workspace.search_text","Search literal text in the open project",json!({"query":string,"offset":integer}),vec!["query"]),
        ("workspace.get_context","Read project, branch, instructions and plan",json!({}),vec![]),
        ("git.get_status","Inspect local Git changes",json!({}),vec![]),
        ("git.get_diff","Read a file diff",json!({"path":string,"staged":{"type":"boolean"}}),vec!["path"]),
        ("plan.get","Read the plan and its revision before updating",json!({}),vec![]),
        ("plan.update_step","Update an existing step without changing its objective. done is an agent report, not a verification.",json!({"revision":integer,"id":string,"status":{"type":"string","enum":["pending","in_progress","blocked","done"]},"note":string}),vec!["revision","id","status"]),
        ("plan.set","Set the objective, steps and any detailed plan (document, Markdown) shown to the user in their language. Unchanged steps keep their status.",json!({"revision":integer,"objective":string,"document":string,"steps":{"type":"array","items":{"type":"object","properties":{"id":string,"title":string,"status":{"type":"string","enum":["pending","in_progress","blocked","done"]}},"required":["title"]}}}),vec!["revision","objective","steps"]),
        ("plan.propose_change","Propose a scope change for approval in Galeata",json!({"revision":integer,"reason":string,"objective":string,"steps":{"type":"array","items":{"type":"object"}}}),vec!["revision","reason","objective","steps"]),
        ("activity.report","Report an activity, blocker or subagent mission",json!({"message":string,"sessionId":string,"parentId":string,"initialPrompt":string,"name":string,"tasks":{"type":"array","items":string},"stepId":string,"status":{"type":"string","enum":["running","blocked","done"]},"files":{"type":"array","items":string}}),vec!["message","sessionId","status"]),
        ("verification.record","Report a verification with agent_reported provenance",json!({"message":string,"stepId":string,"command":string,"exitCode":{"type":"integer"},"sessionId":string}),vec!["message","command","exitCode"]),
        ("session.save_handoff","Save a handoff to resume work",json!({"message":string,"sessionId":string,"nextAction":string,"stepId":string}),vec!["message","sessionId","nextAction"]),
        ("ui.open_file","Present a file to the user",json!({"path":string,"line":{"type":"integer","minimum":1}}),vec!["path"]),
        ("ui.show_diff","Present a file's local diff",json!({"path":string,"staged":{"type":"boolean"}}),vec!["path"]),
    ];
    json!(definitions.into_iter().map(|(name,description,properties,required)|json!({"name":name,"description":description,"inputSchema":{"type":"object","properties":properties,"required":required,"additionalProperties":false},"annotations":tool_annotations(name)})).collect::<Vec<_>>())
}

fn tool_annotations(name: &str) -> Value {
    let read_only = matches!(
        name,
        "mission.status"
            | "mission.results"
            | "workspace.search_files"
            | "workspace.search_text"
            | "workspace.get_context"
            | "git.get_status"
            | "git.get_diff"
            | "plan.get"
            | "checks.status"
            | "checks.output"
            | "activity.list"
            | "session.get_handoff"
            | "editor.get_context"
            | "activity.list_claims"
    );
    // Plan edits replace existing state. Other writes append events or present UI.
    let destructive = matches!(
        name,
        "plan.set"
            | "plan.update_step"
            | "plan.patch"
            | "activity.release_files"
            | "activity.claim_files"
            | "mission.propose_integration"
            | "project_memory.remember"
    );
    // Writes emit events or advance revisions, so they are not advertised as retry-safe.
    json!({
        "readOnlyHint": read_only,
        "destructiveHint": destructive,
        "idempotentHint": read_only,
        "openWorldHint": name.starts_with("code.") || name == "mission.send"
    })
}
pub fn response(request: &Value, call: impl FnOnce(&str, Value) -> Result<Value>) -> Option<Value> {
    let id = request.get("id")?;
    let method = request["method"].as_str().unwrap_or("");
    let result: std::result::Result<Value, (i32, String)> = match method {
        "initialize" => {
            let requested = request["params"]["protocolVersion"].as_str().unwrap_or("");
            let version = if ["2024-11-05", "2025-03-26", "2025-06-18"].contains(&requested) {
                requested
            } else {
                "2025-06-18"
            };
            Ok(
                json!({"protocolVersion":version,"serverInfo":{"name":"galeata","version":env!("CARGO_PKG_VERSION")},"capabilities":{"tools":{"listChanged":false}},"instructions":"Vous travaillez depuis Galeata. Commencez une mission par workspace.get_context et plan.get. Déclarez votre mission avec activity.report, un sessionId stable, votre état et vos fichiers concernés ; actualisez la déclaration aux changements d’état. Tenez le plan de mission à jour sans attendre qu’on vous le demande : à chaque nouvelle tâche ou quand un message change l’objectif, plan.get puis plan.set (objectif en une phrase, 3 à 10 étapes concrètes, dans la langue de l’utilisateur) ; au début et à la fin de chaque étape, plan.update_step. Passez toujours la révision lue ; en cas de REVISION_CONFLICT, relisez avec plan.get puis réessayez. En fin de mission, enregistrez les vérifications avec verification.record et une passation avec session.save_handoff. Pour les demandes de modification, utilisez mission.ensure puis mission.send pour exécuter le travail dans une copie privée ; continuez la même mission pour les corrections. Les questions simples ne nécessitent aucune mission. mission.propose_integration déclare explicitement le travail terminé, intègre automatiquement tous les changements sans conflit ni buffers modifiés, puis nettoie la copie. Ne pas demander de validation des fichiers. Les vérifications MCP restent agent_reported. Pour reprendre une mission, consultez session.get_handoff et activity.list. Consultez checks.status et checks.output pour les contrôles existants. plan.patch évite de renvoyer tout le plan. Avant des modifications concurrentes, consultez activity.list_claims et réservez vos fichiers avec activity.claim_files ; conservez le claimId pour renouveler et libérer avec activity.release_files. editor.get_context et code.* nécessitent les autorisations du projet."}),
            )
        }
        "ping" => Ok(json!({})),
        "tools/list" => Ok(json!({"tools":tools()})),
        "tools/call" => {
            let name = request["params"]["name"].as_str().unwrap_or("");
            if !definitions()
                .as_array()
                .unwrap()
                .iter()
                .any(|t| t["name"] == name)
            {
                Err((-32602, "Unknown tool".into()))
            } else {
                let args = request["params"]
                    .get("arguments")
                    .cloned()
                    .unwrap_or(json!({}));
                let schema = definitions();
                let definition = schema
                    .as_array()
                    .unwrap()
                    .iter()
                    .find(|t| t["name"] == name)
                    .unwrap();
                let validation = validate(&args, &definition["inputSchema"]);
                let result = validation.and_then(|_| call(name, args));
                Ok(match result {
                    Ok(value) => {
                        json!({"content":[{"type":"text","text":value.to_string()}],"isError":false})
                    }
                    Err(error) => {
                        json!({"content":[{"type":"text","text":error.to_string()}],"isError":true})
                    }
                })
            }
        }
        _ => Err((-32601, "Unknown method".into())),
    };
    Some(match result {
        Ok(result) => json!({"jsonrpc":"2.0","id":id,"result":result}),
        Err((code, message)) => {
            json!({"jsonrpc":"2.0","id":id,"error":{"code":code,"message":message}})
        }
    })
}
fn validate(value: &Value, schema: &Value) -> Result<()> {
    let valid = match schema["type"].as_str() {
        Some("object") => value.is_object(),
        Some("string") => value.is_string(),
        Some("integer") => value.as_i64().is_some(),
        Some("boolean") => value.is_boolean(),
        Some("array") => value.is_array(),
        _ => true,
    };
    if !valid {
        return Err(crate::error::AppError::message(
            "INVALID_ARGUMENT_TYPE",
            serde_json::json!({}),
        ));
    }
    if let Some(allowed) = schema["enum"].as_array() {
        if !allowed.contains(value) {
            return Err(crate::error::AppError::message(
                "INVALID_ARGUMENT_VALUE",
                serde_json::json!({}),
            ));
        }
    }
    if let Some(number) = value.as_i64() {
        if schema["minimum"].as_i64().is_some_and(|n| number < n)
            || schema["maximum"].as_i64().is_some_and(|n| number > n)
        {
            return Err(crate::error::AppError::message(
                "NUMERIC_VALUE_OUT_OF_BOUNDS",
                serde_json::json!({}),
            ));
        }
    }
    if let Some(text) = value.as_str() {
        let size = text.chars().count() as u64;
        if schema["minLength"].as_u64().is_some_and(|n| size < n)
            || schema["maxLength"].as_u64().is_some_and(|n| size > n)
        {
            return Err(crate::error::AppError::message(
                "ARGUMENT_LENGTH_OUT_OF_BOUNDS",
                serde_json::json!({}),
            ));
        }
    }
    if let Some(object) = value.as_object() {
        if let Some(required) = schema["required"].as_array() {
            for key in required {
                if !object.contains_key(key.as_str().unwrap_or("")) {
                    return Err(crate::error::AppError::message(
                        "MISSING_ARGUMENT_VALUE",
                        serde_json::json!({"key": key.to_string()}),
                    ));
                }
            }
        }
        for (key, item) in object {
            let rule = &schema["properties"][key];
            if rule.is_null() {
                if schema["additionalProperties"] == false {
                    return Err(crate::error::AppError::message(
                        "UNKNOWN_ARGUMENT_VALUE",
                        serde_json::json!({"key": key.to_string()}),
                    ));
                }
            } else {
                validate(item, rule)?;
            }
        }
    }
    if let Some(array) = value.as_array() {
        let size = array.len() as u64;
        if schema["minItems"].as_u64().is_some_and(|n| size < n)
            || schema["maxItems"].as_u64().is_some_and(|n| size > n)
        {
            return Err(crate::error::AppError::message(
                "ITEM_COUNT_OUT_OF_BOUNDS",
                serde_json::json!({}),
            ));
        }
        if !schema["items"].is_null() {
            for item in array {
                validate(item, &schema["items"])?;
            }
        }
    }
    Ok(())
}

#[cfg(unix)]
fn peer_pid(stream: &std::os::unix::net::UnixStream) -> Option<u32> {
    use nix::libc;
    use std::os::fd::AsRawFd;
    let mut credentials = std::mem::MaybeUninit::<libc::ucred>::uninit();
    let mut len = std::mem::size_of::<libc::ucred>() as libc::socklen_t;
    // SO_PEERCRED returns kernel-assigned credentials from connect(2).
    let result = unsafe {
        libc::getsockopt(
            stream.as_raw_fd(),
            libc::SOL_SOCKET,
            libc::SO_PEERCRED,
            credentials.as_mut_ptr().cast(),
            &mut len,
        )
    };
    if result != 0 || len as usize != std::mem::size_of::<libc::ucred>() {
        return None;
    }
    u32::try_from(unsafe { credentials.assume_init() }.pid)
        .ok()
        .filter(|pid| *pid > 0)
}

fn within_process_tree(mut pid: u32, ancestor: u32) -> bool {
    for _ in 0..32 {
        if pid == ancestor {
            return true;
        }
        let Some(parent) = std::fs::read_to_string(format!("/proc/{pid}/stat"))
            .ok()
            .and_then(|stat| {
                stat.rsplit_once(')')
                    .and_then(|(_, tail)| tail.split_whitespace().nth(1)?.parse::<u32>().ok())
            })
        else {
            return false;
        };
        if parent <= 1 || parent == pid {
            return false;
        }
        pid = parent;
    }
    false
}

pub fn serve(app: tauri::AppHandle, state: Arc<State>) -> Result<()> {
    use std::{
        fs,
        io::{BufRead, BufReader, Read, Write},
        os::unix::{fs::PermissionsExt, net::UnixListener},
        sync::atomic::{AtomicUsize, Ordering},
        time::Duration,
    };
    let listener = UnixListener::bind(&state.socket).map_err(|e| e.to_string())?;
    fs::set_permissions(&state.socket, fs::Permissions::from_mode(0o600))
        .map_err(|e| e.to_string())?;
    let active = Arc::new(AtomicUsize::new(0));
    std::thread::spawn(move || {
        for stream in listener.incoming() {
            let Ok(mut stream) = stream else { break };
            if active.fetch_add(1, Ordering::SeqCst) >= 16 {
                active.fetch_sub(1, Ordering::SeqCst);
                continue;
            }
            let count = Arc::clone(&active);
            let state = Arc::clone(&state);
            let app = app.clone();
            std::thread::spawn(move || {
                let _ = stream.set_read_timeout(Some(Duration::from_secs(30)));
                let _ = stream.set_write_timeout(Some(Duration::from_secs(30)));
                let mut line = String::new();
                let read =
                    BufReader::new(Read::take(&mut stream, 1024 * 1024 + 1)).read_line(&mut line);
                if read.is_ok() && line.len() <= 1024 * 1024 {
                    if let Ok(envelope) = serde_json::from_str::<Value>(&line) {
                        let result = (|| -> Result<Value> {
                            let _gate = state.workspace_gate.read().map_err(|e| e.to_string())?;
                            let workspace = state.current()?;
                            if envelope["workspaceId"] != workspace.id {
                                return Err(crate::error::AppError::message(
                                    "WORKSPACE_CHANGED_132",
                                    serde_json::json!({}),
                                ));
                            }
                            Ok(response(&envelope["request"], |method, mut args| {
                                if method == "project_memory.remember" {
                                    let source = {
                                        let agents = state.agents.lock().map_err(|e| e.to_string())?;
                                        envelope["conversationId"].as_str().and_then(|id| agents.get(id))
                                            .filter(|running| running.workspace == workspace.id && running.worker.is_none()
                                                && running.agent.is_alive()
                                                && peer_pid(&stream).is_some_and(|pid| within_process_tree(pid, running.agent.pid())))
                                            .map(|running| running.plan_scope.clone())
                                            .ok_or_else(|| crate::error::AppError::message("MISSION_UNAVAILABLE", json!({})))?
                                    };
                                    let changed = crate::project_memory::remember(
                                        &state.store, &workspace.id, &source,
                                        crate::required(&args, "key")?, crate::required(&args, "text")?,
                                    )?;
                                    return Ok(json!({"changed": changed}));
                                }
                                if let Some(id) = envelope["conversationId"].as_str() {
                                    args["conversationId"] = json!(id);
                                }
                                let id = uuid::Uuid::new_v4().to_string();
                                let tracked = matches!(method, "mission.ensure" | "mission.send" | "mission.interrupt" | "mission.status" | "mission.results" | "mission.propose_integration");
                                if tracked {
                                    let _ = app.emit("mcp:request", json!({"workspaceId":workspace.id,"id":id,"method":method,"phase":"started"}));
                                }
                                let result = state.dispatch(&app, method, args, true);
                                if tracked {
                                    let _ = app.emit("mcp:request", json!({"workspaceId":workspace.id,"id":id,"method":method,"phase":"completed","ok":result.is_ok()}));
                                }
                                result
                            })
                            .unwrap_or(Value::Null))
                        })();
                        let value = match result {
                            Ok(v) => v,
                            Err(e) => {
                                json!({"jsonrpc":"2.0","id":envelope["request"]["id"],"error":{"code":-32001,"message":e.to_string()}})
                            }
                        };
                        let _ = writeln!(stream, "{value}");
                    }
                }
                count.fetch_sub(1, Ordering::SeqCst);
            });
        }
    });
    Ok(())
}
#[cfg(not(unix))]
pub fn serve(_: tauri::AppHandle, _: Arc<State>) -> Result<()> {
    Err("MCP local disponible sur Linux uniquement pour cette version".into())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn notifications_have_no_response() {
        assert!(response(
            &json!({"jsonrpc":"2.0","method":"notifications/initialized"}),
            |_, _| panic!()
        )
        .is_none())
    }
    #[test]
    fn tool_errors_are_content_errors() {
        let reply = response(
            &json!({"id":1,"method":"tools/call","params":{"name":"plan.get"}}),
            |_, _| Err("DISCONNECTED".into()),
        )
        .unwrap();
        assert_eq!(reply["result"]["isError"], true)
    }
    #[test]
    fn rejects_extra_arguments() {
        let reply=response(&json!({"id":2,"method":"tools/call","params":{"name":"plan.get","arguments":{"root":"/"}}}),|_,_|panic!()).unwrap();
        assert_eq!(reply["result"]["isError"], true)
    }
    #[test]
    fn validates_nested_patch_operations_and_claim_arrays() {
        for (name, args) in [
            (
                "plan.patch",
                json!({"revision":0,"operations":[{"op":"add","id":"x","title":"X","command":"unsafe"}]}),
            ),
            ("plan.patch", json!({"revision":0,"operations":[42]})),
            (
                "activity.claim_files",
                json!({"sessionId":"s","paths":[42]}),
            ),
            (
                "activity.claim_files",
                json!({"sessionId":"s","paths":[],"ttlSeconds":0}),
            ),
        ] {
            let reply = response(
                &json!({"id":1,"method":"tools/call","params":{"name":name,"arguments":args}}),
                |_, _| panic!("invalid nested args reached handler"),
            )
            .unwrap();
            assert_eq!(reply["result"]["isError"], true);
        }
    }
    #[test]
    fn lists_real_tools() {
        let list = tools();
        assert_eq!(list.as_array().unwrap().len(), 34);
        assert!(list
            .as_array()
            .unwrap()
            .iter()
            .all(|v| v["inputSchema"]["additionalProperties"] == false));
    }

    #[test]
    fn every_tool_has_accurate_annotations_and_accepts_its_arguments() {
        let cases = [
            (
                "project_memory.remember",
                json!({"key":"tests","text":"Use smoke checks"}),
                false,
                true,
            ),
            (
                "mission.ensure",
                json!({"objective":"Fix search"}),
                false,
                false,
            ),
            (
                "mission.send",
                json!({"requestId":"step-1","text":"Fix it","taskProfile":"complex","model":"available","escalationReason":"Verification failed"}),
                false,
                false,
            ),
            ("mission.interrupt", json!({}), false, false),
            ("mission.status", json!({}), true, false),
            ("mission.results", json!({}), true, false),
            ("mission.propose_integration", json!({}), false, true),
            ("checks.status", json!({}), true, false),
            (
                "checks.output",
                json!({"id":"run","checkId":"check"}),
                true,
                false,
            ),
            ("activity.list", json!({}), true, false),
            ("session.get_handoff", json!({}), true, false),
            ("editor.get_context", json!({}), true, false),
            (
                "plan.patch",
                json!({"revision":0,"operations":[{"op":"add","id":"new","title":"New"}]}),
                false,
                true,
            ),
            (
                "activity.claim_files",
                json!({"sessionId":"s","paths":["README.md"]}),
                false,
                true,
            ),
            (
                "activity.release_files",
                json!({"sessionId":"s","paths":["README.md"],"claimId":"c"}),
                false,
                true,
            ),
            ("activity.list_claims", json!({}), true, false),
            ("code.symbols", json!({"path":"src/lib.rs"}), false, false),
            (
                "code.definition",
                json!({"path":"src/lib.rs","line":1,"column":1}),
                false,
                false,
            ),
            (
                "code.references",
                json!({"path":"src/lib.rs","line":1,"column":1}),
                false,
                false,
            ),
            (
                "code.diagnostics",
                json!({"path":"src/lib.rs"}),
                false,
                false,
            ),
            (
                "workspace.search_files",
                json!({"query":"mcp"}),
                true,
                false,
            ),
            (
                "workspace.search_text",
                json!({"query":"plan"}),
                true,
                false,
            ),
            ("workspace.get_context", json!({}), true, false),
            ("git.get_status", json!({}), true, false),
            ("git.get_diff", json!({"path":"README.md"}), true, false),
            ("plan.get", json!({}), true, false),
            (
                "plan.set",
                json!({"revision":0,"objective":"Test","steps":[{"title":"Check"}]}),
                false,
                true,
            ),
            (
                "plan.update_step",
                json!({"revision":1,"id":"step-1","status":"done"}),
                false,
                true,
            ),
            (
                "plan.propose_change",
                json!({"revision":0,"reason":"Test","objective":"Test","steps":[]}),
                false,
                false,
            ),
            (
                "activity.report",
                json!({"message":"Test","sessionId":"test","status":"running"}),
                false,
                false,
            ),
            (
                "verification.record",
                json!({"message":"Test","command":"test","exitCode":0}),
                false,
                false,
            ),
            (
                "session.save_handoff",
                json!({"message":"Test","sessionId":"test","nextAction":"Check"}),
                false,
                false,
            ),
            ("ui.open_file", json!({"path":"README.md"}), false, false),
            ("ui.show_diff", json!({"path":"README.md"}), false, false),
        ];
        let list = response(&json!({"id":1,"method":"tools/list"}), |_, _| panic!()).unwrap();
        let tools = list["result"]["tools"].as_array().unwrap();
        assert_eq!(tools.len(), cases.len(), "Cover every advertised tool");
        for (name, args, read_only, destructive) in cases {
            let definition = tools.iter().find(|tool| tool["name"] == name).unwrap();
            assert_eq!(
                definition["annotations"],
                json!({
                    "readOnlyHint":read_only,
                    "destructiveHint":destructive,
                    "idempotentHint":read_only,
                    "openWorldHint":name.starts_with("code.") || name == "mission.send"
                }),
                "{name}"
            );
            let reply = response(
                &json!({"id":2,"method":"tools/call","params":{"name":name,"arguments":args}}),
                |method, actual_args| {
                    assert_eq!(method, name);
                    assert_eq!(actual_args, args);
                    Ok(json!({"accepted":name}))
                },
            )
            .unwrap();
            assert_eq!(reply["result"]["isError"], false, "{name}: {reply}");
            let value: Value =
                serde_json::from_str(reply["result"]["content"][0]["text"].as_str().unwrap())
                    .unwrap();
            assert_eq!(value, json!({"accepted":name}));

            for required in definition["inputSchema"]["required"].as_array().unwrap() {
                let mut incomplete = args.clone();
                incomplete
                    .as_object_mut()
                    .unwrap()
                    .remove(required.as_str().unwrap());
                let reply = response(
                    &json!({"id":3,"method":"tools/call","params":{"name":name,"arguments":incomplete}}),
                    |_, _| panic!("Missing {required} must not reach {name}"),
                ).unwrap();
                assert_eq!(reply["result"]["isError"], true, "{name}: {required}");
            }
        }
    }
}
