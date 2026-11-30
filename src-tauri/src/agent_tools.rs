//! Bounded agent views, targeted plan edits and cooperative file reservations.
use crate::{
    store::{now, Result, Store},
    workspace::Workspace,
    State,
};
use rusqlite::params;
use serde_json::{json, Value};
use std::collections::HashSet;
fn agent_path(w: &Workspace, path: &str, create: bool) -> Result<std::path::PathBuf> {
    let resolved = w.resolve(path, create)?;
    Workspace::validate_relative(
        resolved
            .strip_prefix(&w.root)
            .map_err(|_| {
                crate::error::AppError::message("PATH_OUTSIDE_THE_PROJECT", serde_json::json!({}))
            })?
            .to_str()
            .ok_or(crate::error::AppError::message(
                "UTF_8_PATH_REQUIRED",
                serde_json::json!({}),
            ))?,
    )?;
    Ok(resolved)
}

impl Store {
    pub fn patch_plan(&self, scope: &str, args: &Value, author: &str) -> Result<Value> {
        let revision = args["revision"]
            .as_u64()
            .ok_or(crate::error::AppError::message(
                "REVISION_REQUIRED",
                serde_json::json!({}),
            ))?;
        let mut plan = self.plan(scope)?;
        if plan["revision"] != revision {
            return Err(crate::error::AppError::message(
                "REVISION_CONFLICT",
                json!({"current":plan["revision"]}),
            ));
        }
        let operations = args["operations"]
            .as_array()
            .filter(|v| !v.is_empty() && v.len() <= 100)
            .ok_or(crate::error::AppError::message(
                "EXPECTED_BETWEEN_1_AND_100_OPERATIONS",
                serde_json::json!({}),
            ))?;
        if let Some(value) = args.get("objective") {
            plan["objective"] = value.clone();
        }
        if let Some(value) = args.get("document") {
            plan["document"] = value.clone();
        }
        let steps = plan["steps"]
            .as_array_mut()
            .ok_or(crate::error::AppError::message(
                "INVALID_PLAN",
                serde_json::json!({}),
            ))?;
        for operation in operations {
            let id = operation["id"].as_str().filter(|s| !s.is_empty()).ok_or(
                crate::error::AppError::message("STEP_ID_REQUIRED", serde_json::json!({})),
            )?;
            let found = steps.iter().position(|s| s["id"] == id);
            match operation["op"].as_str() {
                Some("add") => {
                    if found.is_some() {
                        return Err(crate::error::AppError::message(
                            "DUPLICATE_STEP_ID",
                            serde_json::json!({}),
                        ));
                    }
                    let index = insertion_index(steps, operation)?;
                    steps.insert(index, json!({"id":id,"title":operation["title"],"status":operation.get("status").cloned().unwrap_or(json!("pending")),"note":operation.get("note").cloned().unwrap_or(json!("")),"author":author,"updatedAt":now()}));
                }
                Some("update") => {
                    let step = &mut steps[found.ok_or(crate::error::AppError::message(
                        "STEP_NOT_FOUND",
                        serde_json::json!({}),
                    ))?];
                    for key in ["title", "status", "note"] {
                        if let Some(value) = operation.get(key) {
                            step[key] = value.clone();
                        }
                    }
                    step["author"] = json!(author);
                    step["updatedAt"] = json!(now());
                }
                Some("move") => {
                    let step = steps.remove(found.ok_or(crate::error::AppError::message(
                        "STEP_NOT_FOUND",
                        serde_json::json!({}),
                    ))?);
                    let index = insertion_index(steps, operation)?;
                    steps.insert(index, step);
                }
                Some("remove") => {
                    steps.remove(found.ok_or(crate::error::AppError::message(
                        "STEP_NOT_FOUND",
                        serde_json::json!({}),
                    ))?);
                }
                _ => {
                    return Err(crate::error::AppError::message(
                        "UNKNOWN_PLAN_OPERATION",
                        serde_json::json!({}),
                    ))
                }
            }
        }
        if let Some(body) = plan.as_object_mut() {
            body.remove("tracked");
            body.remove("proposedAt");
        }
        self.update_plan(
            scope,
            revision,
            plan,
            author,
            crate::error::StoredMessage::localized("PLAN_PATCHED", json!({})),
        )
    }

    pub fn scoped_events(
        &self,
        workspace: &str,
        scope: &str,
        args: &Value,
        kind: Option<&str>,
    ) -> Result<Value> {
        let limit = args["limit"].as_u64().unwrap_or(20).clamp(1, 50) as usize;
        let offset = args["offset"].as_u64().unwrap_or(0).min(i64::MAX as u64);
        let kind = kind.or(args["kind"].as_str());
        let session = args["sessionId"].as_str();
        let db = self.0.lock().map_err(|e| e.to_string())?;
        let mut query = db.prepare("SELECT id,kind,author,message,created_at,data FROM events WHERE workspace IN (?1,?2) AND COALESCE(json_extract(data,'$.conversationScope'),workspace)=?2 AND (?3 IS NULL OR kind=?3) AND (?4 IS NULL OR json_extract(data,'$.sessionId')=?4) ORDER BY created_at DESC,rowid DESC LIMIT ?5 OFFSET ?6").map_err(|e|e.to_string())?;
        let rows = query.query_map(params![workspace,scope,kind,session,limit+1,offset], |r| Ok(json!({"id":r.get::<_,String>(0)?,"kind":r.get::<_,String>(1)?,"author":r.get::<_,String>(2)?,"message":r.get::<_,String>(3)?,"createdAt":r.get::<_,u64>(4)?,"data":serde_json::from_str::<Value>(&r.get::<_,String>(5)?).unwrap_or(Value::Null)}))).map_err(|e|e.to_string())?;
        let mut items = vec![];
        let mut size = 0;
        let mut more = false;
        for row in rows {
            let mut item = row.map_err(|e| e.to_string())?;
            if item.to_string().len() > 128 * 1024 {
                item["data"] = json!({"truncated":true});
            }
            let bytes = item.to_string().len();
            if items.len() == limit || size + bytes > 256 * 1024 {
                more = true;
                break;
            }
            size += bytes;
            items.push(item);
        }
        Ok(
            json!({"nextOffset":if more {Some(offset+items.len() as u64)} else {None},"items":items}),
        )
    }

    pub fn claims(&self, workspace: &str) -> Result<Value> {
        let db = self.0.lock().map_err(|e| e.to_string())?;
        let mut query = db.prepare("SELECT path,session,expires FROM file_claims WHERE workspace=?1 AND expires>?2 ORDER BY path LIMIT 500").map_err(|e|e.to_string())?;
        let rows = query.query_map(params![workspace,now()], |r| Ok(json!({"path":r.get::<_,String>(0)?,"sessionId":r.get::<_,String>(1)?,"expiresAt":r.get::<_,u64>(2)?}))).map_err(|e|e.to_string())?;
        Ok(
            json!({"items":rows.collect::<std::result::Result<Vec<_>,_>>().map_err(|e|e.to_string())?}),
        )
    }

    pub fn change_claims(
        &self,
        w: &Workspace,
        scope: &str,
        args: &Value,
        release: bool,
    ) -> Result<Value> {
        let session = args["sessionId"]
            .as_str()
            .filter(|s| !s.is_empty() && s.len() <= 200)
            .ok_or(crate::error::AppError::message(
                "SESSION_REQUIRED_UP_TO_200_BYTES",
                serde_json::json!({}),
            ))?;
        let paths = args["paths"]
            .as_array()
            .filter(|p| !p.is_empty() && p.len() <= 100)
            .ok_or(crate::error::AppError::message(
                "EXPECTED_BETWEEN_1_AND_100_FILES",
                serde_json::json!({}),
            ))?;
        let mut normalized = HashSet::new();
        for path in paths {
            let resolved = w.resolve(
                path.as_str().ok_or(crate::error::AppError::message(
                    "PATH_REQUIRED",
                    serde_json::json!({}),
                ))?,
                true,
            )?;
            if resolved.is_dir() {
                return Err(crate::error::AppError::message(
                    "RESERVE_FILES_NOT_FOLDERS",
                    serde_json::json!({}),
                ));
            }
            let relative = resolved
                .strip_prefix(&w.root)
                .map_err(|_| {
                    crate::error::AppError::message(
                        "PATH_OUTSIDE_THE_PROJECT",
                        serde_json::json!({}),
                    )
                })?
                .to_string_lossy()
                .to_string();
            Workspace::validate_relative(&relative)?;
            normalized.insert(relative);
        }
        let supplied = args["claimId"].as_str();
        if release && supplied.is_none() {
            return Err(crate::error::AppError::message(
                "CLAIM_ID_REQUIRED",
                serde_json::json!({}),
            ));
        }
        let claim = supplied
            .map(str::to_owned)
            .unwrap_or_else(|| uuid::Uuid::new_v4().to_string());
        let expires = now() + args["ttlSeconds"].as_u64().unwrap_or(900).clamp(30, 3600) * 1000;
        let mut db = self.0.lock().map_err(|e| e.to_string())?;
        let tx = db
            .transaction_with_behavior(rusqlite::TransactionBehavior::Immediate)
            .map_err(|e| e.to_string())?;
        tx.execute("DELETE FROM file_claims WHERE expires<=?1", [now()])
            .map_err(|e| e.to_string())?;
        if let Some(token) = supplied {
            let owned: u64=tx.query_row("SELECT COUNT(*) FROM file_claims WHERE workspace=?1 AND scope=?2 AND session=?3 AND claim=?4",params![w.id,scope,session,token],|r|r.get(0)).map_err(|e|e.to_string())?;
            if owned == 0 {
                return Err(crate::error::AppError::message(
                    "UNKNOWN_OR_EXPIRED_CLAIM",
                    serde_json::json!({}),
                ));
            }
        }
        for path in &normalized {
            let existing = tx.query_row(
                "SELECT claim,scope,session FROM file_claims WHERE workspace=?1 AND path=?2",
                params![w.id, path],
                |r| {
                    Ok((
                        r.get::<_, String>(0)?,
                        r.get::<_, String>(1)?,
                        r.get::<_, String>(2)?,
                    ))
                },
            );
            match existing {
                Ok((token, owner_scope, owner_session))
                    if supplied == Some(token.as_str())
                        && owner_scope == scope
                        && owner_session == session => {}
                Ok(_) => {
                    return Err(crate::error::AppError::message(
                        "FILE_CLAIM_CONFLICT",
                        serde_json::json!({"path": path.to_string()}),
                    ))
                }
                Err(rusqlite::Error::QueryReturnedNoRows) if !release => {}
                Err(rusqlite::Error::QueryReturnedNoRows) => {
                    return Err(crate::error::AppError::message(
                        "MISSING_OR_EXPIRED_CLAIM_VALUE",
                        serde_json::json!({"path": path.to_string()}),
                    ))
                }
                Err(e) => return Err(e.to_string().into()),
            }
        }
        for path in &normalized {
            if release {
                tx.execute(
                    "DELETE FROM file_claims WHERE workspace=?1 AND path=?2",
                    params![w.id, path],
                )
                .map_err(|e| e.to_string())?;
            } else {
                tx.execute("INSERT INTO file_claims VALUES(?1,?2,?3,?4,?5,?6) ON CONFLICT(workspace,path) DO UPDATE SET expires=excluded.expires",params![w.id,path,scope,session,claim,expires]).map_err(|e|e.to_string())?;
            }
        }
        let count: u64 = tx
            .query_row(
                "SELECT COUNT(*) FROM file_claims WHERE workspace=?1",
                [&w.id],
                |r| r.get(0),
            )
            .map_err(|e| e.to_string())?;
        if count > 500 {
            return Err(crate::error::AppError::message(
                "LIMIT_OF_500_RESERVED_FILES_REACHED",
                serde_json::json!({}),
            ));
        }
        tx.commit().map_err(|e| e.to_string())?;
        let mut paths: Vec<_> = normalized.into_iter().collect();
        paths.sort();
        Ok(
            json!({"paths":paths,"claimId":claim,"released":release,"expiresAt":if release{Value::Null}else{json!(expires)}}),
        )
    }
}
fn insertion_index(steps: &[Value], operation: &Value) -> Result<usize> {
    match operation["beforeId"].as_str() {
        Some(id) => {
            steps
                .iter()
                .position(|s| s["id"] == id)
                .ok_or(crate::error::AppError::message(
                    "DESTINATION_STEP_NOT_FOUND",
                    serde_json::json!({}),
                ))
        }
        None => Ok(steps.len()),
    }
}

pub fn editor_get(state: &State, w: &Workspace, content: bool) -> Result<Value> {
    if state.store.preference(&w.id, "agent-sharing")?["editor"] != true {
        return Ok(json!({"shared":false}));
    }
    let mut value = state
        .editor_context
        .lock()
        .map_err(|e| e.to_string())?
        .clone();
    if value["workspaceId"] != w.id
        || value["updatedAt"]
            .as_u64()
            .is_none_or(|t| now().saturating_sub(t) > 30_000)
    {
        return Ok(json!({"shared":true,"available":false}));
    }
    if !content {
        if let Some(selection) = value["selection"].as_object_mut() {
            selection.remove("text");
        }
        if let Some(buffers) = value["buffers"].as_array_mut() {
            for buffer in buffers {
                buffer.as_object_mut().unwrap().remove("content");
            }
        }
    }
    value["shared"] = json!(true);
    value["available"] = json!(true);
    Ok(value)
}
pub fn editor_publish(state: &State, w: &Workspace, args: &Value) -> Result<Value> {
    if state.store.preference(&w.id, "agent-sharing")?["editor"] != true {
        return Err(crate::error::AppError::message(
            "EDITOR_CONTEXT_SHARING_IS_DISABLED",
            serde_json::json!({}),
        ));
    }
    let mut snapshot = args["snapshot"].clone();
    if !snapshot.is_object() || snapshot.to_string().len() > 256 * 1024 {
        return Err(crate::error::AppError::message(
            "EDITOR_CONTEXT_IS_INVALID_OR_TOO_LARGE",
            serde_json::json!({}),
        ));
    }
    let buffers = snapshot["buffers"]
        .as_array()
        .filter(|b| b.len() <= 20)
        .ok_or(crate::error::AppError::message(
            "EXPECTED_BUFFERS_UP_TO_20",
            serde_json::json!({}),
        ))?;
    for buffer in buffers {
        agent_path(
            w,
            buffer["path"]
                .as_str()
                .ok_or(crate::error::AppError::message(
                    "PATH_REQUIRED",
                    serde_json::json!({}),
                ))?,
            true,
        )?;
        if !buffer.is_object()
            || !buffer["content"].is_string()
            || buffer["content"].as_str().unwrap().len() > 64 * 1024
        {
            return Err(crate::error::AppError::message(
                "BUFFER_IS_INVALID_OR_TOO_LARGE",
                serde_json::json!({}),
            ));
        }
    }
    if let Some(path) = snapshot["activePath"].as_str() {
        agent_path(w, path, true)?;
    }
    snapshot["workspaceId"] = json!(w.id);
    snapshot["updatedAt"] = json!(now());
    *state.editor_context.lock().map_err(|e| e.to_string())? = snapshot;
    Ok(json!({"published":true}))
}
pub fn code_query(state: &State, w: &Workspace, method: &str, args: &Value) -> Result<Value> {
    if state.store.preference(&w.id, "agent-sharing")?["semantic"] != true {
        return Err(crate::error::AppError::message(
            "AGENT_SEMANTIC_NAVIGATION_IS_DISABLED_IN_PROJECT_PREFERENCES",
            serde_json::json!({}),
        ));
    }
    let path = args["path"]
        .as_str()
        .ok_or(crate::error::AppError::message(
            "PATH_REQUIRED",
            serde_json::json!({}),
        ))?;
    agent_path(w, path, false)?;
    let language = language_for(path).ok_or(crate::error::AppError::message(
        "UNSUPPORTED_LANGUAGE",
        serde_json::json!({}),
    ))?;
    let shared = editor_get(state, w, true)?;
    let buffer = shared["buffers"].as_array().and_then(|b| {
        b.iter()
            .find(|b| b["path"] == path && b["truncated"] == false)
    });
    let (content, source) = if let Some(b) = buffer {
        (
            b["content"].as_str().unwrap_or_default().to_owned(),
            "editor",
        )
    } else {
        (
            w.read(path)?["content"]
                .as_str()
                .ok_or(crate::error::AppError::message(
                    "TEXT_FILE_REQUIRED",
                    serde_json::json!({}),
                ))?
                .to_owned(),
            "disk",
        )
    };
    let lsp_method = match method {
        "code.definition" => "textDocument/definition",
        "code.references" => "textDocument/references",
        "code.diagnostics" => "diagnostics",
        "code.symbols" if args["query"].is_string() => "workspace/symbol",
        "code.symbols" => "textDocument/documentSymbol",
        _ => {
            return Err(crate::error::AppError::message(
                "UNKNOWN_SEMANTIC_OPERATION",
                serde_json::json!({}),
            ))
        }
    };
    let mut params = match method {
        "code.symbols" if args["query"].is_string() => json!({"query":args["query"]}),
        "code.references" => {
            json!({"context":{"includeDeclaration":args["includeDeclaration"].as_bool().unwrap_or(true)}})
        }
        _ => json!({}),
    };
    if matches!(method, "code.definition" | "code.references") {
        let line =
            args["line"]
                .as_u64()
                .filter(|l| *l > 0)
                .ok_or(crate::error::AppError::message(
                    "LINE_REQUIRED",
                    serde_json::json!({}),
                ))?;
        let column =
            args["column"]
                .as_u64()
                .filter(|c| *c > 0)
                .ok_or(crate::error::AppError::message(
                    "COLUMN_REQUIRED",
                    serde_json::json!({}),
                ))?;
        let text =
            content
                .split('\n')
                .nth((line - 1) as usize)
                .ok_or(crate::error::AppError::message(
                    "LINE_OUTSIDE_THE_FILE",
                    serde_json::json!({}),
                ))?;
        if column - 1 > text.encode_utf16().count() as u64 {
            return Err(crate::error::AppError::message(
                "COLUMN_OUTSIDE_THE_LINE",
                serde_json::json!({}),
            ));
        }
        params["position"] = json!({"line":line-1,"character":column-1});
    }
    let raw = crate::language::dispatch(
        w,
        &json!({"path":path,"language":language,"content":content,"method":lsp_method,"params":params,"configuration":state.store.preference(&w.id,"languages")?,"clientScope":"mcp"}),
    )?;
    let settings = state.store.preference(&w.id, "agent-sharing")?;
    if settings["semantic"] != true || (source == "editor" && settings["editor"] != true) {
        return Err(crate::error::AppError::message(
            "PERMISSION_REVOKED_DURING_ANALYSIS",
            serde_json::json!({}),
        ));
    }
    let mut items = vec![];
    let values: &[Value] = if let Some(values) = raw.as_array() {
        values
    } else if raw.is_null() {
        &[]
    } else {
        std::slice::from_ref(&raw)
    };
    let mut truncated = false;
    for value in values {
        if items.len() >= 200 {
            truncated = true;
            break;
        }
        normalize_code(w, path, method, value, &mut items, 0, &mut truncated);
    }
    Ok(
        json!({"path":path,"source":source,"items":items,"truncated":truncated,"snapshot":method=="code.diagnostics"}),
    )
}
fn relative_uri(w: &Workspace, uri: &str) -> Option<String> {
    let absolute = url::Url::parse(uri).ok()?.to_file_path().ok()?;
    let relative = absolute.strip_prefix(&w.root).ok()?.to_str()?;
    agent_path(w, relative, false).ok()?;
    Some(relative.to_owned())
}
fn normalize_code(
    w: &Workspace,
    path: &str,
    method: &str,
    value: &Value,
    items: &mut Vec<Value>,
    depth: usize,
    truncated: &mut bool,
) {
    if items.len() >= 200 || depth > 16 {
        *truncated = true;
        return;
    }
    let result = if method == "code.diagnostics" {
        json!({"path":path,"range":value["range"],"severity":value["severity"],"code":value["code"].as_str().map(|s|s.chars().take(100).collect::<String>()),"source":value["source"].as_str().map(|s|s.chars().take(100).collect::<String>()),"message":value["message"].as_str().unwrap_or_default().chars().take(2000).collect::<String>()})
    } else {
        let uri = value["uri"]
            .as_str()
            .or(value["targetUri"].as_str())
            .or(value["location"]["uri"].as_str());
        let target = if let Some(uri) = uri {
            match relative_uri(w, uri) {
                Some(p) => p,
                None => return,
            }
        } else {
            path.to_owned()
        };
        let range = value
            .get("range")
            .or(value.get("targetSelectionRange"))
            .or(value["location"].get("range"))
            .cloned()
            .unwrap_or(Value::Null);
        json!({"path":target,"range":range,"name":value["name"].as_str().map(|s|s.chars().take(1000).collect::<String>()),"kind":value["kind"]})
    };
    if result.to_string().len() > 8192 {
        *truncated = true;
        return;
    }
    items.push(result);
    if let Some(children) = value["children"].as_array() {
        for child in children {
            if items.len() >= 200 {
                *truncated = true;
                break;
            }
            normalize_code(w, path, method, child, items, depth + 1, truncated);
        }
    }
}
fn language_for(path: &str) -> Option<&'static str> {
    Some(match path.rsplit('.').next()? {
        "rs" => "rust",
        "ts" | "tsx" | "mts" | "cts" => "typescript",
        "js" | "jsx" | "mjs" | "cjs" => "javascript",
        "py" => "python",
        "go" => "go",
        "c" | "h" => "c",
        "cc" | "cpp" | "hpp" => "cpp",
        "html" => "html",
        "css" => "css",
        "scss" => "scss",
        "less" => "less",
        "json" => "json",
        "yaml" | "yml" => "yaml",
        "sh" | "bash" => "shell",
        "vue" => "vue",
        "svelte" => "svelte",
        "lua" => "lua",
        "zig" => "zig",
        "rb" => "ruby",
        "php" => "php",
        _ => return None,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn patch_is_atomic_and_keeps_unmodified_progress() {
        let dir = tempfile::tempdir().unwrap();
        let db = Store::open(&dir.path().join("db")).unwrap();
        let original=db.patch_plan("scope",&json!({"revision":0,"objective":"Objective","operations":[{"op":"add","id":"done","title":"Done","status":"done","note":"Keep"}]}),"agent").unwrap();
        assert!(db.patch_plan("scope",&json!({"revision":1,"operations":[{"op":"add","id":"new","title":"New"},{"op":"update","id":"missing","title":"Bad"}]}),"agent").is_err());
        assert_eq!(db.plan("scope").unwrap(), original);
        assert_eq!(db.events("scope").unwrap().as_array().unwrap().len(), 1);
        let next = db
            .patch_plan(
                "scope",
                &json!({"revision":1,"operations":[{"op":"add","id":"new","title":"New"}]}),
                "other",
            )
            .unwrap();
        assert_eq!(next["steps"][0], original["steps"][0]);
        assert!(db
            .patch_plan(
                "scope",
                &json!({"revision":1,"operations":[{"op":"remove","id":"done"}]}),
                "agent"
            )
            .unwrap_err()
            .starts_with("REVISION_CONFLICT"));
    }
    #[test]
    fn event_filters_precede_limits_and_isolate_conversations() {
        let dir = tempfile::tempdir().unwrap();
        let db = Store::open(&dir.path().join("db")).unwrap();
        let old = db
            .record(
                "w",
                "handoff",
                "agent",
                "Previous handoff",
                json!({"conversationScope":"a","sessionId":"s"}),
            )
            .unwrap();
        for _ in 0..120 {
            db.record(
                "w",
                "activity",
                "agent",
                "Noise",
                json!({"conversationScope":"b"}),
            )
            .unwrap();
        }
        db.record(
            "w",
            "activity",
            "agent",
            "A",
            json!({"conversationScope":"a"}),
        )
        .unwrap();
        assert_eq!(
            db.scoped_events("w", "a", &json!({"limit":1}), Some("handoff"))
                .unwrap()["items"][0],
            old
        );
        assert!(
            db.scoped_events("w", "w", &json!({}), None).unwrap()["items"]
                .as_array()
                .unwrap()
                .is_empty()
        );
        let page = db
            .scoped_events("w", "b", &json!({"limit":2}), None)
            .unwrap();
        assert_eq!(page["nextOffset"], 2);
        let oversized = db
            .update_plan(
                "a",
                0,
                json!({"objective":"A","steps":[],"document":"x".repeat(200_000)}),
                "agent",
                "Big plan",
            )
            .unwrap();
        assert_eq!(oversized["revision"], 1);
        assert_eq!(
            db.scoped_events("w", "a", &json!({}), None).unwrap()["items"][0]["data"]["truncated"],
            true
        );
    }
    #[test]
    fn simultaneous_claims_have_one_owner_and_one_explicit_conflict() {
        let dir = tempfile::tempdir().unwrap();
        let w = Workspace::open(dir.path().to_str().unwrap()).unwrap();
        let first = Store::open(&dir.path().join("db")).unwrap();
        let second = Store::open(&dir.path().join("db")).unwrap();
        let barrier = std::sync::Arc::new(std::sync::Barrier::new(2));
        let handles = [first, second]
            .into_iter()
            .enumerate()
            .map(|(i, store)| {
                let barrier = barrier.clone();
                let w = w.clone();
                std::thread::spawn(move || {
                    barrier.wait();
                    store.change_claims(
                        &w,
                        &format!("scope-{i}"),
                        &json!({"sessionId":format!("session-{i}"),"paths":["shared"]}),
                        false,
                    )
                })
            })
            .collect::<Vec<_>>();
        let outcomes = handles
            .into_iter()
            .map(|h| h.join().unwrap())
            .collect::<Vec<_>>();
        assert_eq!(outcomes.iter().filter(|r| r.is_ok()).count(), 1);
        assert!(outcomes
            .iter()
            .find_map(|r| r.as_ref().err())
            .unwrap()
            .starts_with("FILE_CLAIM_CONFLICT:"));
    }
    #[test]
    fn claims_are_atomic_scoped_renewable_and_expire() {
        let dir = tempfile::tempdir().unwrap();
        let w = Workspace::open(dir.path().to_str().unwrap()).unwrap();
        let db = Store::open(&dir.path().join("db")).unwrap();
        let claim = db
            .change_claims(
                &w,
                "a",
                &json!({"sessionId":"s","paths":["one"],"ttlSeconds":30}),
                false,
            )
            .unwrap();
        assert!(db.claims(&w.id).unwrap()["items"][0]
            .get("claimId")
            .is_none());
        assert!(db
            .change_claims(
                &w,
                "b",
                &json!({"sessionId":"s","paths":["two","one"]}),
                false
            )
            .is_err());
        assert_eq!(
            db.claims(&w.id).unwrap()["items"].as_array().unwrap().len(),
            1
        );
        assert!(db
            .change_claims(
                &w,
                "b",
                &json!({"sessionId":"s","paths":["one"],"claimId":claim["claimId"]}),
                true
            )
            .is_err());
        db.change_claims(
            &w,
            "a",
            &json!({"sessionId":"s","paths":["one"],"claimId":claim["claimId"],"ttlSeconds":60}),
            false,
        )
        .unwrap();
        db.0.lock()
            .unwrap()
            .execute("UPDATE file_claims SET expires=0", [])
            .unwrap();
        assert!(db.claims(&w.id).unwrap()["items"]
            .as_array()
            .unwrap()
            .is_empty());
        db.change_claims(
            &w,
            "b",
            &json!({"sessionId":"other","paths":["one"]}),
            false,
        )
        .unwrap();
        assert!(db
            .change_claims(
                &w,
                "b",
                &json!({"sessionId":"other","paths":["../out"]}),
                false
            )
            .is_err());
    }
}
