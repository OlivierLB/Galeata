//! UI history cache, scoped by workspace and runtime conversation id.
use crate::store::{Result, Store};
use rusqlite::params;
use serde_json::{json, Value};

pub fn dispatch(store: &Store, workspace: &str, method: &str, args: &Value) -> Result<Value> {
    dispatch_inner(store, workspace, method, args)
        .map_err(|_| crate::error::AppError::message("HISTORY_STORAGE_FAILED", json!({})))
}

fn dispatch_inner(store: &Store, workspace: &str, method: &str, args: &Value) -> Result<Value> {
    let id = crate::required(args, "id")?;
    if id.len() > 200 {
        return Err("Invalid conversation id".into());
    }
    let mut db = store.0.lock().map_err(|e| e.to_string())?;
    if method == "agent.history.save" {
        let items = args["items"]
            .as_array()
            .filter(|items| items.len() <= 64)
            .ok_or("Invalid history batch")?;
        if args["items"].to_string().len() > 16 * 1024 * 1024 {
            return Err("History batch too large".into());
        }
        let tx = db.transaction().map_err(|e| e.to_string())?;
        for item in items {
            let item_id = crate::required(item, "id")?;
            let ordinal = item["historyOrder"]
                .as_u64()
                .filter(|n| *n <= i64::MAX as u64)
                .ok_or("Invalid history ordinal")?;
            tx.execute("INSERT INTO chat_history VALUES(?1,?2,?3,?4,?5,?6) ON CONFLICT(workspace,conversation,item) DO UPDATE SET body=excluded.body,updated=excluded.updated", params![workspace,id,item_id,ordinal,item.to_string(),crate::store::now()]).map_err(|e| e.to_string())?;
        }
        tx.commit().map_err(|e| e.to_string())?;
        return Ok(Value::Null);
    }
    if method == "agent.history.clear" {
        db.execute(
            "DELETE FROM chat_history WHERE workspace=?1 AND conversation=?2",
            params![workspace, id],
        )
        .map_err(|e| e.to_string())?;
        return Ok(Value::Null);
    }
    if method == "agent.history.get" {
        let ids = args["ids"]
            .as_array()
            .filter(|ids| ids.len() <= 512)
            .ok_or("Invalid history ids")?;
        let mut result = Vec::new();
        let mut bytes = 0;
        for item in ids {
            let item = item.as_str().ok_or("Invalid history item")?;
            let mut query = db.prepare("SELECT body FROM chat_history WHERE workspace=?1 AND conversation=?2 AND item=?3").map_err(|e| e.to_string())?;
            let mut rows = query
                .query(params![workspace, id, item])
                .map_err(|e| e.to_string())?;
            if let Some(row) = rows.next().map_err(|e| e.to_string())? {
                let body: String = row.get(0).map_err(|e| e.to_string())?;
                bytes += body.len();
                if bytes > 16 * 1024 * 1024 {
                    return Err("History batch too large".into());
                }
                result.push(serde_json::from_str::<Value>(&body).map_err(|e| e.to_string())?);
            }
        }
        return Ok(json!(result));
    }
    let before = args["before"]
        .as_u64()
        .unwrap_or(i64::MAX as u64)
        .min(i64::MAX as u64);
    let mut query = db.prepare("SELECT body,ordinal FROM chat_history WHERE workspace=?1 AND conversation=?2 AND ordinal<?3 ORDER BY ordinal DESC LIMIT 50").map_err(|e| e.to_string())?;
    let rows = query
        .query_map(params![workspace, id, before], |row| {
            Ok((row.get::<_, String>(0)?, row.get::<_, u64>(1)?))
        })
        .map_err(|e| e.to_string())?;
    let mut items = Vec::new();
    let mut bytes = 0;
    let mut cursor = before;
    for row in rows {
        let (body, ordinal) = row.map_err(|e| e.to_string())?;
        if !items.is_empty() && bytes + body.len() > 2 * 1024 * 1024 {
            break;
        }
        bytes += body.len();
        cursor = ordinal;
        items.push(serde_json::from_str::<Value>(&body).map_err(|e| e.to_string())?);
    }
    let has_more: bool = db.query_row("SELECT EXISTS(SELECT 1 FROM chat_history WHERE workspace=?1 AND conversation=?2 AND ordinal<?3)", params![workspace,id,cursor], |row| row.get(0)).map_err(|e| e.to_string())?;
    items.reverse();
    Ok(json!({"items":items,"before":cursor,"hasMore":has_more}))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn archive_survives_reopen_is_scoped_and_pages_without_gaps() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("history.sqlite");
        let store = Store::open(&path).unwrap();
        let items: Vec<_> = (1..=64)
            .map(|i| json!({"id":format!("m{i}"),"historyOrder":i,"text":"hello"}))
            .collect();
        dispatch(
            &store,
            "w",
            "agent.history.save",
            &json!({"id":"a","items":items}),
        )
        .unwrap();
        drop(store);
        let store = Store::open(&path).unwrap();
        let page = dispatch(&store, "w", "agent.history.page", &json!({"id":"a"})).unwrap();
        assert_eq!(page["items"].as_array().unwrap().len(), 50);
        assert_eq!(page["before"], 15);
        assert_eq!(page["hasMore"], true);
        let older = dispatch(
            &store,
            "w",
            "agent.history.page",
            &json!({"id":"a","before":15}),
        )
        .unwrap();
        assert_eq!(older["items"].as_array().unwrap().len(), 14);
        assert_eq!(older["hasMore"], false);
        assert_eq!(
            dispatch(&store, "other", "agent.history.page", &json!({"id":"a"})).unwrap()["items"],
            json!([])
        );
        assert_eq!(
            dispatch(&store, "w", "agent.history.page", &json!({"id":"b"})).unwrap()["items"],
            json!([])
        );
    }
}
