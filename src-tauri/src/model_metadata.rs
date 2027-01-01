//! User-administered local metadata; never accepts paths from MCP arguments.
use serde::Deserialize;
use serde_json::{json, Value};
use std::{
    fs,
    io::{Read, Write},
    path::Path,
};
const LIMIT: u64 = 262144;
#[derive(Clone, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Catalog {
    schema_version: u32,
    version: String,
    models: Vec<Model>,
}
#[derive(Clone, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Model {
    provider: String,
    model_id: String,
    provenance: String,
    as_of: u64,
    expires_at: u64,
    capabilities: Vec<String>,
    cost: Option<Cost>,
    policy: Option<Policy>,
}
#[derive(Clone, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Policy {
    billing_scope: String,
    rank: u32,
}
#[derive(Clone, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Cost {
    billing: String,
    currency: String,
    unit: String,
    input: f64,
    output: f64,
}
fn read(path: &Path) -> Option<(Catalog, Vec<u8>)> {
    if !fs::metadata(path).ok()?.is_file() {
        return None;
    }
    let file = fs::File::open(path).ok()?;
    if !file.metadata().ok()?.is_file() {
        return None;
    }
    let mut bytes = Vec::new();
    file.take(LIMIT + 1).read_to_end(&mut bytes).ok()?;
    if bytes.len() as u64 > LIMIT {
        return None;
    }
    let c: Catalog = serde_json::from_slice(&bytes).ok()?;
    if c.schema_version != 1 || c.version.is_empty() || c.models.len() > 1024 {
        return None;
    }
    let mut ids = std::collections::HashSet::new();
    for m in &c.models {
        if m.provider.is_empty()
            || m.model_id.is_empty()
            || m.provenance.is_empty()
            || m.as_of >= m.expires_at
            || m.expires_at - m.as_of > 2678400
            || m.capabilities.len() > 32
            || !ids.insert((&m.provider, &m.model_id))
        {
            return None;
        }
        if m.policy
            .as_ref()
            .is_some_and(|p| p.billing_scope.is_empty() || p.rank > 100)
        {
            return None;
        }
        if let Some(cost) = &m.cost {
            if !matches!(cost.billing.as_str(), "api" | "subscription")
                || cost.currency.is_empty()
                || cost.unit.is_empty()
                || !cost.input.is_finite()
                || !cost.output.is_finite()
                || cost.input < 0.0
                || cost.output < 0.0
            {
                return None;
            }
        }
    }
    Some((c, bytes))
}
/// Refresh on each new decision. Local files only; zero network requests.
pub fn load(
    directory: &Path,
    provider: &str,
    models: &Value,
    parent: &str,
    now: u64,
    images: bool,
) -> Value {
    let configured = configured_source(directory).filter(|s| !s.trim().is_empty());
    let source = configured
        .map(|s| std::path::PathBuf::from(s.trim()))
        .or_else(|| std::env::var_os("GALEATA_MODEL_METADATA_SOURCE").map(std::path::PathBuf::from))
        .unwrap_or_else(|| directory.join("model-metadata.json"));
    if source == directory.join("model-metadata.json")
        && !source.exists()
        && !directory.join("model-metadata-cache.json").exists()
    {
        let _ = fs::create_dir_all(directory);
        let _ = fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&source)
            .and_then(|mut f| f.write_all(include_bytes!("../../resources/model-metadata.json")));
    }
    load_source(directory, &source, provider, models, parent, now, images)
}
fn load_source(
    directory: &Path,
    source: &Path,
    provider: &str,
    models: &Value,
    parent: &str,
    now: u64,
    images: bool,
) -> Value {
    let cache = directory.join("model-metadata-cache.json");
    let loaded = read(source);
    let state = if loaded.is_some() {
        "fresh"
    } else if source.exists() {
        "invalid"
    } else {
        "missing"
    };
    if let Some((c, bytes)) = &loaded {
        if c.models
            .iter()
            .all(|m| m.as_of <= now && now < m.expires_at)
        {
            let temporary = directory.join(format!("model-metadata-{}.tmp", uuid::Uuid::new_v4()));
            let persist = || -> std::io::Result<()> {
                let mut file = fs::OpenOptions::new()
                    .write(true)
                    .create_new(true)
                    .open(&temporary)?;
                file.write_all(bytes)?;
                file.sync_all()?;
                fs::rename(&temporary, &cache)?;
                fs::File::open(directory)?.sync_all()
            };
            let _ = persist();
            let _ = fs::remove_file(temporary);
        }
    }
    let cached = loaded.is_none();
    let Some((catalog, _)) = loaded.or_else(|| read(&cache)) else {
        return json!({"status":state,"sourceStatus":state,"cacheStatus":if cache.exists() {"invalid"} else {"missing"},"candidate":null});
    };
    // Native resolvedModel is authoritative for aliases; never infer identity from labels.
    let cli_id = |model_id: &str| {
        models
            .as_array()
            .and_then(|a| {
                a.iter()
                    .find(|v| v["id"] == model_id || v["resolvedModel"] == model_id)
            })
            .and_then(|v| v["id"].as_str())
    };
    let parent_id = models
        .as_array()
        .and_then(|a| a.iter().find(|v| v["id"] == parent))
        .and_then(|v| v["resolvedModel"].as_str())
        .unwrap_or(parent);
    let eligible = |m: &&Model| {
        m.provider == provider
            && m.as_of <= now
            && now < m.expires_at
            && m.capabilities.iter().any(|c| c == "simple")
            && (!images || m.capabilities.iter().any(|c| c == "images"))
            && cli_id(&m.model_id).is_some()
    };
    let baseline_model = catalog.models.iter().find(|m| {
        m.provider == provider && m.model_id == parent_id && m.as_of <= now && now < m.expires_at
    });
    let baseline = catalog
        .models
        .iter()
        .find(|m| {
            m.provider == provider
                && m.model_id == parent_id
                && m.as_of <= now
                && now < m.expires_at
        })
        .and_then(|m| m.cost.as_ref());
    let mut candidates: Vec<&Model> = catalog
        .models
        .iter()
        .filter(eligible)
        .filter(|m| match (&m.cost, baseline) {
            (Some(a), Some(b)) => {
                a.billing == "api"
                    && b.billing == "api"
                    && a.unit == b.unit
                    && a.currency == b.currency
                    && a.input <= b.input
                    && a.output <= b.output
            }
            _ => false,
        })
        .collect();
    candidates.sort_by(|a, b| a.model_id.cmp(&b.model_id));
    let winner = candidates.iter().find(|m| {
        candidates.iter().all(|other| {
            let a = m.cost.as_ref().unwrap();
            let b = other.cost.as_ref().unwrap();
            a.input <= b.input && a.output <= b.output
        })
    });
    let policy_winner = baseline_model
        .and_then(|b| b.policy.as_ref())
        .and_then(|baseline| {
            catalog
                .models
                .iter()
                .filter(eligible)
                .filter(|m| {
                    m.policy.as_ref().is_some_and(|p| {
                        p.billing_scope == baseline.billing_scope && p.rank < baseline.rank
                    })
                })
                .min_by_key(|m| (m.policy.as_ref().unwrap().rank, &m.model_id))
        });
    let (winner, basis) = if let Some(w) = winner {
        (Some(*w), "api")
    } else {
        (policy_winner, "policy")
    };
    let applicable: Vec<_> = catalog
        .models
        .iter()
        .filter(|m| m.provider == provider && cli_id(&m.model_id).is_some())
        .collect();
    let status = if applicable.is_empty() {
        "missing"
    } else if applicable
        .iter()
        .all(|m| m.as_of > now || m.expires_at <= now)
    {
        "stale"
    } else if winner.is_none() {
        "missing"
    } else {
        "fresh"
    };
    json!({"status":status,"sourceStatus":state,"cached":cached,"version":catalog.version,"basis":basis,"candidate":winner.and_then(|m| cli_id(&m.model_id)),"provenance":winner.map(|m| &m.provenance),"asOf":winner.map(|m| m.as_of),"expiresAt":winner.map(|m| m.expires_at)})
}

#[cfg(test)]
mod tests {
    use super::*;
    fn catalog() -> Value {
        json!({"schemaVersion":1,"version":"test-v1","models":[
            {"provider":"test","modelId":"future-2099","provenance":"fixture only","asOf":100,"expiresAt":200,"capabilities":["simple"],"cost":{"billing":"api","currency":"TEST","unit":"millionTokens","input":1,"output":2}},
            {"provider":"test","modelId":"parent","provenance":"fixture only","asOf":100,"expiresAt":200,"capabilities":["simple"],"cost":{"billing":"api","currency":"TEST","unit":"millionTokens","input":3,"output":4}}
        ]})
    }
    #[test]
    fn future_ids_cache_refresh_invalid_offline_and_expiry() {
        let d = tempfile::tempdir().unwrap();
        let source = d.path().join("source.json");
        let models = json!([{"id":"parent"},{"id":"future-2099","description":"arbitrary changed marketing"}]);
        let load = |now| load_source(d.path(), &source, "test", &models, "parent", now, false);
        assert_eq!(load(150)["status"], "missing");
        fs::write(&source, catalog().to_string()).unwrap();
        assert_eq!(load(150)["candidate"], "future-2099");
        fs::write(&source, "invalid").unwrap();
        assert_eq!(load(150)["sourceStatus"], "invalid");
        assert_eq!(load(150)["candidate"], "future-2099");
        fs::remove_file(&source).unwrap();
        assert_eq!(load(150)["cached"], true);
        assert_eq!(load(201)["status"], "stale");
        assert!(load(201)["candidate"].is_null());
        let mut c = catalog();
        c["version"] = json!("test-v2");
        fs::write(&source, c.to_string()).unwrap();
        assert_eq!(load(150)["version"], "test-v2");
        assert!(
            load_source(d.path(), &source, "test", &json!([]), "parent", 150, false)["candidate"]
                .is_null()
        );
    }
    #[test]
    fn subscription_unknown_currency_and_schema_are_not_comparable() {
        let d = tempfile::tempdir().unwrap();
        let source = d.path().join("source.json");
        for field in ["billing", "currency", "unit"] {
            let mut c = catalog();
            c["models"][0]["cost"][field] = json!(if field == "billing" {
                "subscription"
            } else {
                "different"
            });
            fs::write(&source, c.to_string()).unwrap();
            let result = load_source(
                d.path(),
                &source,
                "test",
                &json!([{"id":"future-2099"}]),
                "parent",
                150,
                false,
            );
            assert!(result["candidate"].is_null());
        }
        let mut c = catalog();
        c["schemaVersion"] = json!(2);
        fs::write(&source, c.to_string()).unwrap();
        assert!(read(&source).is_none());
        c = catalog();
        c["models"][0]["cost"] = Value::Null;
        fs::write(&source, c.to_string()).unwrap();
        assert!(load_source(
            d.path(),
            &source,
            "test",
            &json!([{"id":"future-2099"}]),
            "parent",
            150,
            false
        )["candidate"]
            .is_null());
    }
}

/// UI-only administration. MCP dispatch never exposes this operation.
pub fn configure(directory: &Path, path: &str) -> bool {
    if path.len() > 4096
        || (!path.is_empty() && (!Path::new(path).is_absolute() || read(Path::new(path)).is_none()))
    {
        return false;
    }
    fs::create_dir_all(directory).is_ok()
        && fs::write(directory.join("model-metadata-source.txt"), path).is_ok()
}

#[cfg(test)]
mod policy_tests {
    use super::*;
    #[test]
    fn default_policy_and_data_only_refresh_are_operational() {
        let d = tempfile::tempdir().unwrap();
        let models = json!([{"id":"gpt-6.2-astra"},{"id":"gpt-6-luna","description":"arbitrary"}]);
        let bundled: Value =
            serde_json::from_slice(include_bytes!("../../resources/model-metadata.json")).unwrap();
        let now = bundled["models"][0]["asOf"].as_u64().unwrap();
        let first = load(d.path(), "codex", &models, "gpt-6.2-astra", now, false);
        assert_eq!(first["candidate"], "gpt-6-luna");
        assert_eq!(first["basis"], "policy");
        let aliases = json!([{"id":"parent-alias","resolvedModel":"gpt-6.2-astra"},{"id":"worker-alias","resolvedModel":"gpt-6-luna"}]);
        assert_eq!(
            load(d.path(), "codex", &aliases, "parent-alias", now, false)["candidate"],
            "worker-alias"
        );
        assert!(!configure(d.path(), "relative"));
        assert!(configure(d.path(), ""));

        let source = d.path().join("model-metadata.json");
        let mut data: Value =
            serde_json::from_slice(include_bytes!("../../resources/model-metadata.json")).unwrap();
        data["version"] = json!("reviewed-future");
        data["models"][0]["modelId"] = json!("future-data-only-id");
        fs::write(&source, data.to_string()).unwrap();
        let changed = load(
            d.path(),
            "codex",
            &json!([{"id":"gpt-6.2-astra"},{"id":"future-data-only-id"}]),
            "gpt-6.2-astra",
            now,
            false,
        );
        assert_eq!(changed["candidate"], "future-data-only-id");
        assert_eq!(changed["version"], "reviewed-future");
    }
    #[test]
    fn reviewed_catalog_routes_only_exact_available_economical_models() {
        let d = tempfile::tempdir().unwrap();
        let data: Value =
            serde_json::from_slice(include_bytes!("../../resources/model-metadata.json")).unwrap();
        let now = data["models"][0]["asOf"].as_u64().unwrap();
        let expires = data["models"][0]["expiresAt"].as_u64().unwrap();
        let codex = json!([
            {"id":"pilot","resolvedModel":"gpt-6.3-astra"},
            {"id":"worker","resolvedModel":"gpt-6-luna"},
            {"id":"gpt-6.2-sol"}
        ]);
        let claude = json!([
            {"id":"opus","resolvedModel":"claude-opus-5-6"},
            {"id":"haiku","resolvedModel":"claude-haiku-5-5"},
            {"id":"sonnet","resolvedModel":"claude-sonnet-5-6"},
            {"id":"fable","resolvedModel":"claude-fable-5-2"}
        ]);
        for (provider, models, parent, worker) in [
            ("codex", &codex, "pilot", "worker"),
            ("claude", &claude, "opus", "haiku"),
            ("claude", &claude, "sonnet", "haiku"),
        ] {
            let result = load(d.path(), provider, models, parent, now, true);
            assert_eq!(result["candidate"], worker);
            assert_eq!(result["basis"], "policy");
            assert_eq!(result["status"], "fresh");
            let expired = load(d.path(), provider, models, parent, expires, true);
            assert_eq!(expired["status"], "stale");
            assert!(expired["candidate"].is_null());
        }
        let missing = json!([{"id":"pilot","resolvedModel":"gpt-6.3-astra"}]);
        assert!(load(d.path(), "codex", &missing, "pilot", now, false)["candidate"].is_null());
        assert!(load(d.path(), "claude", &claude, "fable", now, false)["candidate"].is_null());
        assert!(load(d.path(), "codex", &codex, "unknown", now, false)["candidate"].is_null());
    }

    #[test]
    fn applicability_future_dates_invalid_cache_and_unknown_baseline_are_explicit() {
        let d = tempfile::tempdir().unwrap();
        let source = d.path().join("source");
        fs::write(d.path().join("model-metadata-cache.json"), "invalid").unwrap();
        assert_eq!(
            load_source(
                d.path(),
                &source,
                "absent",
                &json!([]),
                "unknown",
                150,
                false
            )["cacheStatus"],
            "invalid"
        );
        let mut c: Value =
            serde_json::from_slice(include_bytes!("../../resources/model-metadata.json")).unwrap();
        let reviewed_at = c["models"][0]["asOf"].as_u64().unwrap();
        fs::write(&source, c.to_string()).unwrap();
        assert_eq!(
            load_source(
                d.path(),
                &source,
                "absent",
                &json!([]),
                "unknown",
                reviewed_at,
                false
            )["status"],
            "missing"
        );
        assert_eq!(
            load_source(
                d.path(),
                &source,
                "codex",
                &json!([{"id":"gpt-6-luna"}]),
                "unknown",
                reviewed_at,
                false
            )["status"],
            "missing"
        );
        c["models"] = json!([]);
        fs::write(&source, c.to_string()).unwrap();
        assert_eq!(
            load_source(
                d.path(),
                &source,
                "codex",
                &json!([]),
                "unknown",
                150,
                false
            )["status"],
            "missing"
        );
        c = serde_json::from_slice(include_bytes!("../../resources/model-metadata.json")).unwrap();
        fs::write(&source, c.to_string()).unwrap();
        assert_eq!(
            load_source(
                d.path(),
                &source,
                "codex",
                &json!([{"id":"gpt-6-luna"}]),
                "gpt-6-luna",
                150,
                false
            )["status"],
            "stale"
        );
    }
}

pub fn configured_source(directory: &Path) -> Option<String> {
    let file = fs::File::open(directory.join("model-metadata-source.txt")).ok()?;
    let mut bytes = Vec::new();
    file.take(4097).read_to_end(&mut bytes).ok()?;
    if bytes.len() > 4096 {
        return None;
    }
    String::from_utf8(bytes).ok()
}
