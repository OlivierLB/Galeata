use rusqlite::{params, Connection, OptionalExtension};
use serde_json::{json, Value};
use std::path::Path;
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};
use uuid::Uuid;

pub type Result<T> = std::result::Result<T, Box<crate::error::AppError>>;
pub fn now() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as u64
}

/// A step as given by an agent or extracted from a proposed plan.
#[derive(Debug, Clone)]
pub struct PlanStepInput {
    pub id: Option<String>,
    pub title: String,
    pub status: Option<String>,
}

pub struct Store(pub Mutex<Connection>);
impl Store {
    pub fn open(path: &Path) -> Result<Self> {
        let connection = Connection::open(path).map_err(|e| e.to_string())?;
        connection.execute_batch("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
          CREATE TABLE IF NOT EXISTS missions (id TEXT PRIMARY KEY, workspace TEXT NOT NULL, updated INTEGER NOT NULL, body TEXT NOT NULL);
          CREATE INDEX IF NOT EXISTS missions_workspace ON missions(workspace,updated DESC);
          CREATE INDEX IF NOT EXISTS missions_owner ON missions(workspace,json_extract(body,'$.ownerScope'),updated DESC);
          CREATE TABLE IF NOT EXISTS plans (workspace TEXT PRIMARY KEY, revision INTEGER NOT NULL, body TEXT NOT NULL);
          CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, workspace TEXT NOT NULL, kind TEXT NOT NULL, author TEXT NOT NULL, message TEXT NOT NULL, created_at INTEGER NOT NULL, data TEXT NOT NULL);
          CREATE INDEX IF NOT EXISTS events_workspace ON events(workspace, created_at DESC);
          CREATE INDEX IF NOT EXISTS events_context ON events(COALESCE(json_extract(data,'$.conversationScope'),workspace),kind,created_at DESC);
          CREATE TABLE IF NOT EXISTS preferences (workspace TEXT NOT NULL, key TEXT NOT NULL, body TEXT NOT NULL, PRIMARY KEY(workspace,key));
          CREATE TABLE IF NOT EXISTS check_runs (id TEXT PRIMARY KEY, workspace TEXT NOT NULL, updated_at INTEGER NOT NULL, body TEXT NOT NULL);
          CREATE INDEX IF NOT EXISTS check_runs_workspace ON check_runs(workspace, updated_at DESC);
          CREATE TABLE IF NOT EXISTS file_claims (workspace TEXT NOT NULL,path TEXT NOT NULL,scope TEXT NOT NULL,session TEXT NOT NULL,claim TEXT NOT NULL,expires INTEGER NOT NULL,PRIMARY KEY(workspace,path));
          CREATE INDEX IF NOT EXISTS file_claims_expiry ON file_claims(expires);
          CREATE TABLE IF NOT EXISTS chat_history(workspace TEXT NOT NULL,conversation TEXT NOT NULL,item TEXT NOT NULL,ordinal INTEGER NOT NULL,body TEXT NOT NULL,updated INTEGER NOT NULL,PRIMARY KEY(workspace,conversation,item));
          CREATE INDEX IF NOT EXISTS chat_history_page ON chat_history(workspace,conversation,ordinal);").map_err(|e| e.to_string())?;
        Ok(Self(Mutex::new(connection)))
    }
    pub fn plan(&self, workspace: &str) -> Result<Value> {
        let db = self.0.lock().map_err(|e| e.to_string())?;
        let body: Option<String> = db
            .query_row(
                "SELECT body FROM plans WHERE workspace=?1",
                [workspace],
                |r| r.get(0),
            )
            .optional()
            .map_err(|e| e.to_string())?;
        Ok(body
            .map(|v| serde_json::from_str(&v).map_err(|e| e.to_string()))
            .unwrap_or_else(|| Ok(json!({"revision":0,"objective":"","steps":[]})))?)
    }
    pub fn save_check_run(&self, id: &str, workspace: &str, body: &Value) -> Result<()> {
        let mut db = self.0.lock().map_err(|e| e.to_string())?;
        let transaction = db.transaction().map_err(|e| e.to_string())?;
        transaction.execute("INSERT INTO check_runs(id,workspace,updated_at,body) VALUES(?1,?2,?3,?4) ON CONFLICT(id) DO UPDATE SET updated_at=excluded.updated_at,body=excluded.body",
            params![id, workspace, now(), body.to_string()]).map_err(|e| e.to_string())?;
        transaction.execute("DELETE FROM check_runs WHERE workspace=?1 AND id NOT IN (SELECT id FROM check_runs WHERE workspace=?1 ORDER BY updated_at DESC,rowid DESC LIMIT 8)", [workspace]).map_err(|e| e.to_string())?;
        Ok(transaction.commit().map_err(|e| e.to_string())?)
    }
    pub fn check_runs(&self, workspace: &str) -> Result<Value> {
        let db = self.0.lock().map_err(|e| e.to_string())?;
        let mut statement = db.prepare("SELECT body FROM check_runs WHERE workspace=?1 ORDER BY updated_at DESC,rowid DESC LIMIT 8").map_err(|e| e.to_string())?;
        let rows = statement
            .query_map([workspace], |row| row.get::<_, String>(0))
            .map_err(|e| e.to_string())?;
        let mut result = vec![];
        for row in rows {
            result.push(
                serde_json::from_str::<Value>(&row.map_err(|e| e.to_string())?)
                    .map_err(|e| e.to_string())?,
            );
        }
        Ok(json!(result))
    }
    pub fn update_plan(
        &self,
        workspace: &str,
        expected: u64,
        mut body: Value,
        author: &str,
        message: impl Into<crate::error::StoredMessage>,
    ) -> Result<Value> {
        let message = message.into();
        validate_plan(&body)?;
        let mut db = self.0.lock().map_err(|e| e.to_string())?;
        let tx = db.transaction().map_err(|e| e.to_string())?;
        let current: u64 = tx
            .query_row(
                "SELECT revision FROM plans WHERE workspace=?1",
                [workspace],
                |r| r.get(0),
            )
            .optional()
            .map_err(|e| e.to_string())?
            .unwrap_or(0);
        if expected != current {
            return Err(crate::error::AppError::message(
                "REVISION_CONFLICT",
                serde_json::json!({"current": current.to_string()}),
            ));
        }
        body["revision"] = json!(current + 1);
        tx.execute("INSERT INTO plans VALUES (?1,?2,?3) ON CONFLICT(workspace) DO UPDATE SET revision=excluded.revision, body=excluded.body", params![workspace, current + 1, body.to_string()]).map_err(|e| e.to_string())?;
        let mut event_data = body.clone();
        if let Some(reference) = message.reference {
            event_data["_message"] = reference;
        }
        tx.execute(
            "INSERT INTO events VALUES (?1,?2,'plan',?3,?4,?5,?6)",
            params![
                Uuid::new_v4().to_string(),
                workspace,
                author,
                message.text,
                now(),
                event_data.to_string()
            ],
        )
        .map_err(|e| e.to_string())?;
        tx.commit().map_err(|e| e.to_string())?;
        Ok(body)
    }
    /// Replaces the objective and steps (agent or automatic update). Steps that
    /// keep their id or title keep their state, note and history, so a refreshed
    /// plan never resets what is already done. `expected: None` uses the current
    /// revision (Galeata's own updates); agents pass the revision they read.
    pub fn set_plan(
        &self,
        workspace: &str,
        expected: Option<u64>,
        objective: &str,
        steps: &[PlanStepInput],
        author: &str,
        message: impl Into<crate::error::StoredMessage>,
    ) -> Result<Value> {
        self.set_plan_document(
            workspace, expected, objective, steps, None, None, author, message,
        )
    }

    /// Same as [`Store::set_plan`], with the plan's full text (markdown) shown to
    /// the user. Without a new text, the previous one is kept while the
    /// objective is unchanged (progress updates), and dropped otherwise.
    #[allow(clippy::too_many_arguments)]
    pub fn set_plan_document(
        &self,
        workspace: &str,
        expected: Option<u64>,
        objective: &str,
        steps: &[PlanStepInput],
        document: Option<&str>,
        untracked_since: Option<&str>,
        author: &str,
        message: impl Into<crate::error::StoredMessage>,
    ) -> Result<Value> {
        let current = self.plan(workspace)?;
        let revision = current["revision"].as_u64().unwrap_or(0);
        let existing = current["steps"].as_array().cloned().unwrap_or_default();
        let normalize = |s: &str| s.trim().to_lowercase();
        let mut used = std::collections::HashSet::new();
        let mut steps = steps
            .iter()
            .filter(|step| !step.title.trim().is_empty())
            .take(100)
            .map(|step| {
                let previous = existing.iter().find(|old| {
                    let id = old["id"].as_str().unwrap_or_default();
                    !used.contains(id)
                        && (step.id.as_deref() == Some(id)
                            || normalize(old["title"].as_str().unwrap_or_default())
                                == normalize(&step.title))
                });
                let id = previous
                    .and_then(|old| old["id"].as_str())
                    .map(str::to_owned)
                    .or_else(|| step.id.clone().filter(|id| !used.contains(id)))
                    .unwrap_or_else(|| format!("s-{}", &Uuid::new_v4().to_string()[..8]));
                used.insert(id.clone());
                let status = step
                    .status
                    .clone()
                    .or_else(|| previous.and_then(|old| old["status"].as_str().map(str::to_owned)))
                    .unwrap_or_else(|| "pending".to_owned());
                let changed = previous.is_none_or(|old| old["status"] != json!(status));
                json!({
                    "id": id,
                    "title": step.title.trim().chars().take(1000).collect::<String>(),
                    "status": status,
                    "note": previous.and_then(|old| old["note"].as_str()).unwrap_or(""),
                    "author": if changed { author } else { previous.and_then(|old| old["author"].as_str()).unwrap_or(author) },
                    "updatedAt": if changed { now() } else { previous.and_then(|old| old["updatedAt"].as_u64()).unwrap_or_else(now) },
                })
            })
            .collect::<Vec<_>>();
        // Completed work remains visible when a later message adds new tasks.
        for old in &existing {
            if old["status"] == "done" && !used.contains(old["id"].as_str().unwrap_or_default()) {
                steps.push(old.clone());
            }
        }
        if steps.is_empty() {
            return Err(crate::error::AppError::message(
                "A_PLAN_NEEDS_AT_LEAST_ONE_STEP",
                serde_json::json!({}),
            ));
        }
        let mut body = json!({"objective": objective.trim(), "steps": steps});
        let document = document.map(str::to_owned).or_else(|| {
            (current["objective"].as_str().map(str::trim) == Some(objective.trim()))
                .then(|| current["document"].as_str().map(str::to_owned))
                .flatten()
        });
        if let Some(document) = document.filter(|d| !d.trim().is_empty()) {
            body["document"] = json!(document);
        }
        // A plan taken from an older conversation: its progress was never tracked.
        // Any real status change (agent or user) writes a body without this flag.
        if let Some(since) = untracked_since {
            body["tracked"] = json!(false);
            body["proposedAt"] = json!(since);
        }
        self.update_plan(
            workspace,
            expected.unwrap_or(revision),
            body,
            author,
            message,
        )
    }

    pub fn record(
        &self,
        workspace: &str,
        kind: &str,
        author: &str,
        message: impl Into<crate::error::StoredMessage>,
        mut data: Value,
    ) -> Result<Value> {
        let message = message.into();
        if let Some(reference) = message.reference {
            data["_message"] = reference;
        }
        let message = message.text;
        if message.len() > 16_384 || data.to_string().len() > 131_072 {
            return Err(crate::error::AppError::message(
                "EVENT_TOO_LARGE",
                serde_json::json!({}),
            ));
        }
        let event = json!({"id":Uuid::new_v4().to_string(),"kind":kind,"author":author,"message":message,"createdAt":now(),"data":data});
        self.0
            .lock()
            .map_err(|e| e.to_string())?
            .execute(
                "INSERT INTO events VALUES (?1,?2,?3,?4,?5,?6,?7)",
                params![
                    event["id"].as_str(),
                    workspace,
                    kind,
                    author,
                    message,
                    event["createdAt"].as_u64(),
                    event["data"].to_string()
                ],
            )
            .map_err(|e| e.to_string())?;
        Ok(event)
    }
    pub fn events(&self, workspace: &str) -> Result<Value> {
        let db = self.0.lock().map_err(|e| e.to_string())?;
        let mut query = db.prepare("SELECT id,kind,author,message,created_at,data FROM events WHERE workspace=?1 ORDER BY created_at DESC, rowid DESC LIMIT 100").map_err(|e| e.to_string())?;
        let rows = query.query_map([workspace], |r| Ok(json!({"id":r.get::<_,String>(0)?,"kind":r.get::<_,String>(1)?,"author":r.get::<_,String>(2)?,"message":r.get::<_,String>(3)?,"createdAt":r.get::<_,u64>(4)?,"data":serde_json::from_str::<Value>(&r.get::<_,String>(5)?).unwrap_or(Value::Null)}))).map_err(|e| e.to_string())?;
        Ok(Value::Array(
            rows.collect::<std::result::Result<Vec<_>, _>>()
                .map_err(|e| e.to_string())?,
        ))
    }
    pub fn preference(&self, workspace: &str, key: &str) -> Result<Value> {
        let db = self.0.lock().map_err(|e| e.to_string())?;
        let body: Option<String> = db
            .query_row(
                "SELECT body FROM preferences WHERE workspace=?1 AND key=?2",
                params![workspace, key],
                |r| r.get(0),
            )
            .optional()
            .map_err(|e| e.to_string())?;
        Ok(body
            .and_then(|s| serde_json::from_str(&s).ok())
            .unwrap_or(Value::Null))
    }
    pub fn compare_preference(
        &self,
        workspace: &str,
        key: &str,
        expected: &Value,
        value: &Value,
    ) -> Result<()> {
        let mut connection = self.0.lock().map_err(|e| e.to_string())?;
        let db = connection
            .transaction_with_behavior(rusqlite::TransactionBehavior::Immediate)
            .map_err(|e| e.to_string())?;
        let body: Option<String> = db
            .query_row(
                "SELECT body FROM preferences WHERE workspace=?1 AND key=?2",
                params![workspace, key],
                |r| r.get(0),
            )
            .optional()
            .map_err(|e| e.to_string())?;
        let current = body
            .and_then(|body| serde_json::from_str::<Value>(&body).ok())
            .unwrap_or(Value::Null);
        if &current != expected {
            return Err(crate::error::AppError::message(
                "REVISION_CONFLICT",
                json!({"current":key}),
            ));
        }
        db.execute("INSERT INTO preferences VALUES (?1,?2,?3) ON CONFLICT(workspace,key) DO UPDATE SET body=excluded.body", params![workspace,key,value.to_string()]).map_err(|e| e.to_string())?;
        db.commit().map_err(|e| e.to_string())?;
        Ok(())
    }
    pub fn set_preference(&self, workspace: &str, key: &str, value: &Value) -> Result<()> {
        self.0.lock().map_err(|e|e.to_string())?.execute("INSERT INTO preferences VALUES (?1,?2,?3) ON CONFLICT(workspace,key) DO UPDATE SET body=excluded.body",params![workspace,key,value.to_string()]).map_err(|e|e.to_string())?;
        Ok(())
    }
}

fn validate_plan(body: &Value) -> Result<()> {
    let objective = body["objective"]
        .as_str()
        .ok_or(crate::error::AppError::message(
            "OBJECTIVE_EXPECTED",
            serde_json::json!({}),
        ))?;
    let steps = body["steps"]
        .as_array()
        .ok_or(crate::error::AppError::message(
            "STEPS_EXPECTED",
            serde_json::json!({}),
        ))?;
    if objective.len() > 16_384
        || steps.len() > 500
        || body["document"]
            .as_str()
            .is_some_and(|d| d.len() > 512 * 1024)
    {
        return Err(crate::error::AppError::message(
            "PLAN_TOO_LARGE",
            serde_json::json!({}),
        ));
    }
    let mut ids = std::collections::HashSet::new();
    for step in steps {
        let id = step["id"].as_str().filter(|s| !s.is_empty()).ok_or(
            crate::error::AppError::message("STEP_ID_EXPECTED", serde_json::json!({})),
        )?;
        if !ids.insert(id) {
            return Err(crate::error::AppError::message(
                "DUPLICATE_STEP_ID",
                serde_json::json!({}),
            ));
        }
        if step["title"]
            .as_str()
            .filter(|s| !s.trim().is_empty() && s.len() <= 1000)
            .is_none()
        {
            return Err(crate::error::AppError::message(
                "INVALID_STEP_TITLE",
                serde_json::json!({}),
            ));
        }
        if !matches!(
            step["status"].as_str(),
            Some("pending" | "in_progress" | "blocked" | "done")
        ) {
            return Err(crate::error::AppError::message(
                "INVALID_STEP_STATUS",
                serde_json::json!({}),
            ));
        }
        if step["note"]
            .as_str()
            .filter(|s| s.len() <= 16_384)
            .is_none()
            || step["author"].as_str().filter(|s| s.len() <= 200).is_none()
            || step["updatedAt"].as_u64().is_none()
        {
            return Err(crate::error::AppError::message(
                "INVALID_STEP_METADATA",
                serde_json::json!({}),
            ));
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn conversation_plans_are_isolated_and_resume_alias_survives_reopening() {
        let directory = tempfile::tempdir().unwrap();
        let path = directory.path().join("plans.sqlite");
        let store = Store::open(&path).unwrap();
        let body = json!({"objective":"Conversation A","steps":[]});
        store
            .update_plan("w:conversation:a", 0, body, "agent", "update")
            .unwrap();
        assert_eq!(store.plan("w:conversation:b").unwrap()["revision"], 0);
        store
            .set_preference(
                "w",
                "plan-session:codex:session",
                &json!("w:conversation:a"),
            )
            .unwrap();
        drop(store);
        let store = Store::open(&path).unwrap();
        let scope = store.preference("w", "plan-session:codex:session").unwrap();
        assert_eq!(
            store.plan(scope.as_str().unwrap()).unwrap()["objective"],
            "Conversation A"
        );
    }
    #[test]
    fn revision_and_event_are_atomic_and_survive_reopening() {
        let temp = tempfile::tempdir().unwrap();
        let path = temp.path().join("test.sqlite");
        let store = Store::open(&path).unwrap();
        let body = json!({"objective":"Mission","steps":[]});
        assert_eq!(
            store
                .update_plan("w", 0, body.clone(), "user", "creation")
                .unwrap()["revision"],
            1
        );
        assert!(store
            .update_plan("w", 0, body, "agent", "stale")
            .unwrap_err()
            .starts_with("REVISION_CONFLICT"));
        assert_eq!(store.events("w").unwrap().as_array().unwrap().len(), 1);
        drop(store);
        assert_eq!(
            Store::open(&path).unwrap().plan("w").unwrap()["objective"],
            "Mission"
        );
    }
    #[test]
    fn opens_v01_schema_without_losing_scoped_state() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("legacy.sqlite");
        // Schema shipped in v0.1.0, before the mission table and its indices.
        let old = Connection::open(&path).unwrap();
        old.execute_batch("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
          CREATE TABLE plans (workspace TEXT PRIMARY KEY, revision INTEGER NOT NULL, body TEXT NOT NULL);
          CREATE TABLE events (id TEXT PRIMARY KEY, workspace TEXT NOT NULL, kind TEXT NOT NULL, author TEXT NOT NULL, message TEXT NOT NULL, created_at INTEGER NOT NULL, data TEXT NOT NULL);
          CREATE INDEX events_workspace ON events(workspace, created_at DESC);
          CREATE INDEX events_context ON events(COALESCE(json_extract(data,'$.conversationScope'),workspace),kind,created_at DESC);
          CREATE TABLE preferences (workspace TEXT NOT NULL, key TEXT NOT NULL, body TEXT NOT NULL, PRIMARY KEY(workspace,key));
          CREATE TABLE check_runs (id TEXT PRIMARY KEY, workspace TEXT NOT NULL, updated_at INTEGER NOT NULL, body TEXT NOT NULL);
          CREATE INDEX check_runs_workspace ON check_runs(workspace, updated_at DESC);
          CREATE TABLE file_claims (workspace TEXT NOT NULL,path TEXT NOT NULL,scope TEXT NOT NULL,session TEXT NOT NULL,claim TEXT NOT NULL,expires INTEGER NOT NULL,PRIMARY KEY(workspace,path));
          CREATE INDEX file_claims_expiry ON file_claims(expires);
          CREATE TABLE chat_history(workspace TEXT NOT NULL,conversation TEXT NOT NULL,item TEXT NOT NULL,ordinal INTEGER NOT NULL,body TEXT NOT NULL,updated INTEGER NOT NULL,PRIMARY KEY(workspace,conversation,item));
          CREATE INDEX chat_history_page ON chat_history(workspace,conversation,ordinal);").unwrap();
        let existing_plan = json!({"objective":"Legacy objective","steps":[],"revision":7});
        for workspace in ["workspace-a", "workspace-b"] {
            old.execute(
                "INSERT INTO plans VALUES (?1,7,?2)",
                params![workspace, existing_plan.to_string()],
            )
            .unwrap();
            old.execute(
                "INSERT INTO events VALUES (?1,?1,'activity','user','legacy',77,'{}')",
                [workspace],
            )
            .unwrap();
            old.execute(
                "INSERT INTO preferences VALUES (?1,'setting',?2)",
                params![workspace, json!(workspace).to_string()],
            )
            .unwrap();
        }
        drop(old);
        let store = Store::open(&path).unwrap();
        assert_eq!(store.plan("workspace-a").unwrap(), existing_plan);
        assert_eq!(store.plan("workspace-b").unwrap(), existing_plan);
        assert_eq!(
            store
                .events("workspace-a")
                .unwrap()
                .as_array()
                .unwrap()
                .len(),
            1
        );
        assert_eq!(
            store.preference("workspace-b", "setting").unwrap(),
            "workspace-b"
        );
        assert_eq!(store.preference("unknown", "setting").unwrap(), Value::Null);
        let count: u64 = store
            .0
            .lock()
            .unwrap()
            .query_row("SELECT count(*) FROM missions", [], |row| row.get(0))
            .unwrap();
        assert_eq!(count, 0);
        store
            .update_plan(
                "workspace-a",
                7,
                json!({"objective":"Updated","steps":[]}),
                "user",
                "update",
            )
            .unwrap();
        drop(store);
        let reopened = Store::open(&path).unwrap();
        assert_eq!(reopened.plan("workspace-a").unwrap()["revision"], 8);
        assert_eq!(reopened.plan("workspace-b").unwrap(), existing_plan);
        assert_eq!(
            reopened
                .events("workspace-a")
                .unwrap()
                .as_array()
                .unwrap()
                .len(),
            2
        );
        assert_eq!(
            reopened
                .events("workspace-b")
                .unwrap()
                .as_array()
                .unwrap()
                .len(),
            1
        );
        assert_eq!(
            reopened.preference("workspace-a", "setting").unwrap(),
            "workspace-a"
        );
    }

    #[test]
    fn failed_event_insert_rolls_back_plan_before_retry_and_reopen() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("transaction.sqlite");
        let store = Store::open(&path).unwrap();
        let original = store
            .update_plan(
                "workspace",
                0,
                json!({"objective":"Original","steps":[]}),
                "user",
                "created",
            )
            .unwrap();
        let original_events = store.events("workspace").unwrap();
        // Fail the event write after the plan statement has already run, not the revision check.
        store.0.lock().unwrap().execute_batch("CREATE TRIGGER reject_plan_event BEFORE INSERT ON events WHEN NEW.message='reject' BEGIN SELECT RAISE(ABORT,'seeded event failure'); END;").unwrap();
        let candidate = json!({"objective":"Candidate","steps":[]});
        assert!(store
            .update_plan("workspace", 1, candidate.clone(), "agent", "reject")
            .is_err());
        assert_eq!(store.plan("workspace").unwrap(), original);
        assert_eq!(store.events("workspace").unwrap(), original_events);
        drop(store);
        let reopened = Store::open(&path).unwrap();
        assert_eq!(reopened.plan("workspace").unwrap(), original);
        assert_eq!(reopened.events("workspace").unwrap(), original_events);
        let accepted = reopened
            .update_plan("workspace", 1, candidate, "agent", "accepted")
            .unwrap();
        assert_eq!(accepted["revision"], 2);
        let events = reopened.events("workspace").unwrap();
        assert_eq!(events.as_array().unwrap().len(), 2);
        assert_eq!(events[0]["data"]["objective"], "Candidate");
        assert_eq!(events[1], original_events[0]);
    }

    #[test]
    fn set_plan_keeps_progress_of_unchanged_steps() {
        let dir = tempfile::tempdir().unwrap();
        let store = Store::open(&dir.path().join("p.sqlite")).unwrap();
        let step = |title: &str, status: Option<&str>| PlanStepInput {
            id: None,
            title: title.into(),
            status: status.map(str::to_owned),
        };
        store
            .set_plan(
                "w",
                None,
                "But",
                &[step("Lire", None), step("Corriger", None)],
                "agent:claude",
                "Plan proposé",
            )
            .unwrap();
        let first = store.plan("w").unwrap();
        let read_id = first["steps"][0]["id"].as_str().unwrap().to_owned();
        store
            .set_plan(
                "w",
                None,
                "But",
                &[step("Lire", Some("done"))],
                "agent:claude",
                "Avancement",
            )
            .unwrap();
        // Same title, new list: the step keeps its id; a new step starts pending.
        let plan = store
            .set_plan(
                "w",
                None,
                "But révisé",
                &[step("lire", None), step("Tester", None)],
                "agent:claude",
                "Plan révisé",
            )
            .unwrap();
        assert_eq!(plan["objective"], "But révisé");
        assert_eq!(plan["steps"][0]["id"], read_id.as_str());
        assert_eq!(plan["steps"][0]["status"], "done");
        assert_eq!(plan["steps"][1]["status"], "pending");
        assert_eq!(plan["revision"], 3);
        let with_doc = store
            .set_plan_document(
                "w",
                None,
                "But révisé",
                &[step("lire", None)],
                Some("# But révisé\n\n## Contexte"),
                None,
                "agent:claude",
                "Plan proposé",
            )
            .unwrap();
        assert_eq!(with_doc["document"], "# But révisé\n\n## Contexte");
        // Progress update without text: the document stays; a new objective drops it.
        let kept = store
            .set_plan(
                "w",
                None,
                "But révisé",
                &[step("lire", Some("done"))],
                "agent:claude",
                "Avancement",
            )
            .unwrap();
        assert_eq!(kept["document"], "# But révisé\n\n## Contexte");
        let dropped = store
            .set_plan(
                "w",
                None,
                "Autre chose",
                &[step("a", None)],
                "agent:claude",
                "Plan",
            )
            .unwrap();
        assert!(dropped.get("document").is_none());
        // An agent passing a stale revision is refused.
        assert!(store
            .set_plan("w", Some(1), "x", &[step("a", None)], "agent:codex", "x")
            .unwrap_err()
            .starts_with("REVISION_CONFLICT"));
    }

    #[test]
    fn rejects_duplicate_steps() {
        let s = json!({"id":"a","title":"A","status":"pending","note":"","author":"test","updatedAt":0});
        assert!(validate_plan(&json!({"objective":"","steps":[s.clone(),s]})).is_err());
    }

    #[test]
    fn localized_events_persist_references_and_plain_user_messages_remain_plain() {
        let directory = tempfile::tempdir().unwrap();
        let path = directory.path().join("messages.sqlite");
        let store = Store::open(&path).unwrap();
        store
            .record(
                "w",
                "activity",
                "galeata",
                crate::error::StoredMessage::localized("PLAN_UPDATED", json!({})),
                json!({}),
            )
            .unwrap();
        store
            .record("w", "activity", "user", "Plan updated", json!({}))
            .unwrap();
        drop(store);
        let store = Store::open(&path).unwrap();
        let events = store.events("w").unwrap();
        assert!(events[0]["data"].get("_message").is_none());
        assert_eq!(events[1]["message"], "Plan updated");
        assert_eq!(events[1]["data"]["_message"]["domain"], "plans");
    }
}
