//! Persistent local missions. File operations are confined to private copies.
use crate::{
    error::AppError,
    store::{self, Result, Store},
    workspace::Workspace,
    State,
};
use rusqlite::{params, OptionalExtension};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{
    collections::BTreeMap,
    fs,
    io::Read,
    os::unix::fs::PermissionsExt,
    path::{Path, PathBuf},
};
use tauri::AppHandle;
static OPERATIONS: std::sync::Mutex<()> = std::sync::Mutex::new(());

const MAX_FILES: usize = 50_000;
const MAX_BYTES: u64 = 256 * 1024 * 1024;
const MAX_FILE: u64 = 2 * 1024 * 1024;
const EXCLUDED: &[&str] = &[
    ".git",
    ".galeata-resolution",
    ".claude",
    ".codex",
    "node_modules",
    "target",
    "dist",
    "build",
    ".cache",
    ".env",
    ".ssh",
    ".aws",
    ".venv",
    "vendor",
    ".venv-docs",
    "release-local",
    "test-results",
    "playwright-report",
    "coverage",
    "site-dist",
    "__pycache__",
    ".pytest_cache",
    ".mypy_cache",
    ".ruff_cache",
    ".wrangler",
    "galeata-mcp",
    ".mcp.json",
    ".npmrc",
    ".pypirc",
    ".netrc",
    "vault_password.txt",
    "secrets.yml",
    "id_rsa",
    "id_ed25519",
];
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
struct Stamp {
    hash: String,
    mode: u32,
}
type Manifest = BTreeMap<String, Stamp>;
fn failure() -> Box<AppError> {
    AppError::message("MISSION_UNAVAILABLE", json!({}))
}
fn io(error: impl std::fmt::Display) -> Box<AppError> {
    let mut e = failure();
    e.details = Some(error.to_string());
    e
}
fn excluded(name: &str) -> bool {
    EXCLUDED.contains(&name)
        || name.starts_with(".venv-")
        || name.starts_with(".dev.vars")
        || name.starts_with(".env.")
        || name.ends_with(".pem")
        || name.ends_with(".key")
}
fn stamp(path: &Path) -> Result<Option<Stamp>> {
    let meta = match fs::symlink_metadata(path) {
        Ok(m) => m,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => return Ok(None),
        Err(e) => return Err(io(e)),
    };
    if !meta.is_file() {
        return Err(failure());
    }
    // Hash fixed-size chunks; pre-existing assets are not executor output.
    let mut input = fs::File::open(path)
        .map_err(io)?
        .take(meta.len().saturating_add(1));
    let mut hash = Sha256::new();
    let mut buffer = [0; 64 * 1024];
    let mut length = 0u64;
    loop {
        let n = input.read(&mut buffer).map_err(io)?;
        if n == 0 {
            break;
        }
        length += n as u64;
        hash.update(&buffer[..n]);
    }
    if length != meta.len() {
        return Err(failure());
    }
    Ok(Some(Stamp {
        hash: format!("{:x}", hash.finalize()),
        mode: meta.permissions().mode() & 0o777,
    }))
}
fn scan(root: &Path) -> Result<Manifest> {
    fn walk(
        root: &Path,
        dir: &Path,
        result: &mut Manifest,
        total: &mut u64,
        entries: &mut usize,
    ) -> Result<()> {
        for entry in fs::read_dir(dir).map_err(io)? {
            let entry = entry.map_err(io)?;
            *entries += 1;
            if *entries > MAX_FILES {
                return Err(failure());
            }
            let name = entry.file_name().into_string().map_err(|_| failure())?;
            if excluded(&name)
                || entry
                    .path()
                    .strip_prefix(root)
                    .is_ok_and(|p| p == Path::new("src-tauri/gen"))
            {
                continue;
            }
            let kind = entry.file_type().map_err(io)?;
            if kind.is_symlink() || (!kind.is_dir() && !kind.is_file()) {
                return Err(failure());
            }
            let path = entry.path();
            if kind.is_dir() {
                walk(root, &path, result, total, entries)?;
            } else {
                *total += entry.metadata().map_err(io)?.len();
                if *total > MAX_BYTES {
                    return Err(failure());
                }
                let relative = path
                    .strip_prefix(root)
                    .map_err(io)?
                    .to_str()
                    .ok_or_else(failure)?
                    .to_owned();
                result.insert(relative, stamp(&path)?.ok_or_else(failure)?);
            }
        }
        Ok(())
    }
    let mut result = Manifest::new();
    walk(root, root, &mut result, &mut 0, &mut 0)?;
    Ok(result)
}
/// Deletions have no output payload. Renames retain the existing delete/add contract.
fn scan_result(root: &Path, base: &Manifest) -> Result<Manifest> {
    let current = scan(root)?;
    for path in changes(base, &current) {
        if current.contains_key(&path)
            && fs::symlink_metadata(root.join(&path)).map_err(io)?.len() > MAX_FILE
        {
            return Err(failure());
        }
    }
    Ok(current)
}

fn read_output(path: &Path) -> Result<Vec<u8>> {
    let mut bytes = Vec::new();
    fs::File::open(path)
        .map_err(io)?
        .take(MAX_FILE + 1)
        .read_to_end(&mut bytes)
        .map_err(io)?;
    if bytes.len() as u64 > MAX_FILE {
        return Err(failure());
    }
    Ok(bytes)
}

fn prepare_copy(w: &Workspace, dir: &Path) -> Result<Manifest> {
    let base = scan(&w.root)?;
    fs::create_dir(dir.join("working")).map_err(io)?;
    fs::create_dir(dir.join("base")).map_err(io)?;
    for path in base.keys() {
        let source = safe_target(w, path)?;
        for name in ["base", "working"] {
            let target = dir.join(name).join(path);
            fs::create_dir_all(target.parent().ok_or_else(failure)?).map_err(io)?;
            fs::copy(&source, &target).map_err(io)?;
        }
    }
    if scan(&dir.join("base"))? != base
        || scan(&dir.join("working"))? != base
        || scan(&w.root)? != base
    {
        return Err(failure());
    }
    Ok(base)
}

fn save(store: &Store, w: &Workspace, body: &mut Value) -> Result<Value> {
    body["updated"] = json!(store::now());
    let mut db = store.0.lock().map_err(io)?;
    let tx = db.transaction().map_err(io)?;
    tx.execute("INSERT INTO missions(id,workspace,updated,body) VALUES(?1,?2,?3,?4) ON CONFLICT(id) DO UPDATE SET updated=excluded.updated,body=excluded.body", params![body["id"].as_str(), w.id, store::now(), body.to_string()]).map_err(io)?;
    tx.execute("INSERT INTO events(id,workspace,kind,author,message,created_at,data) VALUES(?1,?2,'mission','galeata','',?3,?4)",params![uuid::Uuid::new_v4().to_string(),w.id,store::now(),json!({"missionId":body["id"],"status":body["status"]}).to_string()]).map_err(io)?;
    tx.commit().map_err(io)?;
    Ok(body.clone())
}
fn get(store: &Store, w: &Workspace, id: &str) -> Result<Value> {
    let db = store.0.lock().map_err(io)?;
    let body: Option<String> = db
        .query_row(
            "SELECT body FROM missions WHERE id=?1 AND workspace=?2",
            params![id, w.id],
            |r| r.get(0),
        )
        .optional()
        .map_err(io)?;
    serde_json::from_str(&body.ok_or_else(failure)?).map_err(io)
}
fn folder(data: &Path, id: &str) -> Result<PathBuf> {
    uuid::Uuid::parse_str(id).map_err(io)?;
    // Darwin temporary paths can have a /var or /tmp alias. Canonicalize only
    // the trusted app data parent, then keep refusing symlink mission directories.
    let root = data.canonicalize().map_err(io)?.join("missions");
    let path = root.join(id);
    for p in [&root, &path] {
        if p.symlink_metadata()
            .is_ok_and(|m| m.file_type().is_symlink())
        {
            return Err(failure());
        }
    }
    Ok(path)
}
fn read_manifest(path: &Path) -> Result<Manifest> {
    serde_json::from_slice(&fs::read(path).map_err(io)?).map_err(io)
}
fn private_workspace(w: &Workspace, dir: &Path) -> Result<Workspace> {
    let root = dir.join("working").canonicalize().map_err(io)?;
    if root != dir.join("working") || !root.is_dir() {
        return Err(failure());
    }
    Ok(Workspace { root, ..w.clone() })
}
fn safe_target(w: &Workspace, relative: &str) -> Result<PathBuf> {
    Workspace::validate_relative(relative)?;
    let mut path = w.root.clone();
    for component in Path::new(relative).components() {
        path.push(component);
        if let Ok(meta) = path.symlink_metadata() {
            if meta.file_type().is_symlink() {
                return Err(failure());
            }
        }
    }
    Ok(path)
}
fn changes(base: &Manifest, current: &Manifest) -> Vec<String> {
    let mut paths: Vec<_> = base
        .keys()
        .chain(current.keys())
        // A more restrictive copy policy must never become an original-file deletion.
        .filter(|p| {
            !Path::new(p)
                .components()
                .any(|c| excluded(&c.as_os_str().to_string_lossy()))
                && !Path::new(p).starts_with("src-tauri/gen")
        })
        .filter(|p| base.get(*p) != current.get(*p))
        .cloned()
        .collect();
    paths.sort();
    paths.dedup();
    paths
}
fn check_original(w: &Workspace, base: &Manifest, paths: &[String]) -> Result<()> {
    for path in paths {
        if stamp(&safe_target(w, path)?)?.as_ref() != base.get(path) {
            return Err(AppError::message("MISSION_CONFLICT", json!({"path":path})));
        }
    }
    Ok(())
}
fn filesystem_dispatch(
    state: &State,
    _app: &AppHandle,
    w: &Workspace,
    data: &Path,
    method: &str,
    args: &Value,
) -> Result<Value> {
    let _operation = OPERATIONS.lock().map_err(io)?;
    if method == "missions.create" {
        if args["criteria"].as_str().is_some_and(|s| s.len() > 8000) {
            return Err(failure());
        }
        let objective = args["objective"]
            .as_str()
            .filter(|s| !s.trim().is_empty() && s.len() <= 8000)
            .ok_or_else(failure)?;
        let id = uuid::Uuid::new_v4().to_string();
        let dir = folder(data, &id)?;
        if dir.starts_with(&w.root) {
            return Err(failure());
        }
        fs::create_dir_all(&dir).map_err(io)?;
        fs::set_permissions(&dir, fs::Permissions::from_mode(0o700)).map_err(io)?;
        let mut body = json!({"id":id,"objective":objective,"criteria":args["criteria"].as_str().unwrap_or(""),"status":"preparing","agentId":null,"ownerScope":args["ownerScope"],"path":dir.join("working"),"created":store::now(),"updated":store::now()});
        save(&state.store, w, &mut body)?;
        let result = (|| -> Result<()> {
            let base = prepare_copy(w, &dir)?;
            durable_write(
                &dir.join("manifest.json"),
                serde_json::to_vec(&base).map_err(io)?,
            )
            .map_err(io)?;
            body["status"] = json!("ready");
            Ok(())
        })();
        if let Err(error) = result {
            body["status"] = json!("failed");
            save(&state.store, w, &mut body)?;
            return Err(error);
        }
        return save(&state.store, w, &mut body);
    }
    let id = args["id"].as_str().ok_or_else(failure)?;
    let mut body = get(&state.store, w, id)?;
    let dir = folder(data, id)?;
    match method {
        "missions.results" => {
            let private = private_workspace(w, &dir)?;
            let base = read_manifest(&dir.join("manifest.json"))?;
            let current = scan_result(&private.root, &base)?;
            let paths = changes(&base, &current);
            let mut items = vec![];
            for path in paths.iter().take(500) {
                let conflict = stamp(&safe_target(w, path)?)?.as_ref() != base.get(path);
                items.push(json!({"path":path,"conflict":conflict,"kind":if !base.contains_key(path){"added"}else if !current.contains_key(path){"deleted"}else{"modified"}}));
            }
            Ok(
                json!({"items":items,"total":paths.len(),"fingerprint":format!("{:x}",Sha256::digest(serde_json::to_vec(&current).map_err(io)?))}),
            )
        }
        "missions.file" => {
            let private = private_workspace(w, &dir)?;
            let base = read_manifest(&dir.join("manifest.json"))?;
            let path = args["path"].as_str().ok_or_else(failure)?;
            if Path::new(path)
                .components()
                .any(|part| excluded(&part.as_os_str().to_string_lossy()))
            {
                return Err(failure());
            }
            let target = safe_target(&private, path)?;
            if !base.contains_key(path) && stamp(&target)?.is_none() {
                return Err(failure());
            }
            let text = |p: PathBuf| -> Result<Value> {
                if !p.exists() {
                    return Ok(Value::Null);
                }
                let mut bytes = vec![];
                fs::File::open(p)
                    .map_err(io)?
                    .take(128 * 1024 + 1)
                    .read_to_end(&mut bytes)
                    .map_err(io)?;
                if bytes.len() > 128 * 1024 || bytes.contains(&0) {
                    return Ok(json!({"binary":true}));
                }
                Ok(match String::from_utf8(bytes) {
                    Ok(text) => json!({"text":text}),
                    Err(_) => json!({"binary":true}),
                })
            };
            Ok(
                json!({"before":text(dir.join("base").join(path))?,"after":text(safe_target(&private,path)?)?}),
            )
        }
        "missions.apply" | "missions.recover" => {
            if method != "missions.recover"
                && !matches!(body["status"].as_str(), Some("ready" | "review"))
            {
                return Err(failure());
            }
            integrate(
                &state.store,
                w,
                &dir,
                args,
                &mut body,
                method == "missions.recover",
            )
        }
        "missions.clean" => {
            if !matches!(
                body["status"].as_str(),
                Some("done" | "failed" | "ready" | "review" | "preparing" | "cleaned")
            ) {
                return Err(failure());
            }
            if dir.join("integration.json").exists() {
                return Err(failure());
            }
            if dir.exists() {
                fs::remove_dir_all(&dir).map_err(io)?;
            }
            body["outcome"] = body["status"].clone();
            body["status"] = json!("cleaned");
            save(&state.store, w, &mut body)
        }
        _ => Err(failure()),
    }
}

/// Preserve every input before rebasing a private result onto a changed original.
/// The durable plan also makes retry after an interrupted rebase deterministic.
fn reconcile(w: &Workspace, dir: &Path, resolution: Option<&str>) -> Result<Option<Value>> {
    let private = private_workspace(w, dir)?;
    let plans = private.root.join(".galeata-resolution");
    fs::create_dir_all(&plans).map_err(io)?;
    if !fs::symlink_metadata(&plans)
        .map_err(io)?
        .file_type()
        .is_dir()
    {
        return Err(failure());
    }
    let pointer = dir.join("resolution.json");
    let mut plan: Value = if pointer.exists() {
        serde_json::from_slice(&fs::read(&pointer).map_err(io)?).map_err(io)?
    } else {
        let base = read_manifest(&dir.join("manifest.json"))?;
        let current = scan_result(&private.root, &base)?;
        let mut entries = vec![];
        let id = uuid::Uuid::new_v4().to_string();
        let archive = plans.join(&id);
        fs::create_dir_all(&archive).map_err(io)?;
        for path in changes(&base, &current) {
            let original = stamp(&safe_target(w, &path)?)?;
            if original.as_ref() == base.get(&path) {
                continue;
            }
            let slot = archive.join(entries.len().to_string());
            fs::create_dir(&slot).map_err(io)?;
            for (name, source) in [
                ("base", dir.join("base").join(&path)),
                ("original", safe_target(w, &path)?),
                ("result", safe_target(&private, &path)?),
            ] {
                if source.exists() {
                    durable_copy(&source, &slot.join(name)).map_err(io)?;
                    fs::set_permissions(
                        slot.join(name),
                        fs::metadata(source).map_err(io)?.permissions(),
                    )
                    .map_err(io)?;
                }
            }
            // Validate snapshots against the hashes used to identify this conflict.
            if stamp(&slot.join("original"))? != original
                || stamp(&slot.join("result"))?.as_ref() != current.get(&path)
                || stamp(&slot.join("base"))?.as_ref() != base.get(&path)
            {
                return Err(failure());
            }
            let text = ["base", "original", "result"].iter().all(|name| {
                read_output(&slot.join(name))
                    .is_ok_and(|bytes| !bytes.contains(&0) && std::str::from_utf8(&bytes).is_ok())
            });
            let mode_conflict = original
                .as_ref()
                .zip(current.get(&path))
                .is_some_and(|(a, b)| a.mode != b.mode);
            let mut merged = false;
            if text && !mode_conflict {
                let a = slot.join("result");
                let b = slot.join("base");
                let c = slot.join("original");
                let output = crate::workspace::run_outcome(
                    &private.root,
                    "git",
                    &[
                        "merge-file",
                        "--stdout",
                        a.to_str().ok_or_else(failure)?,
                        b.to_str().ok_or_else(failure)?,
                        c.to_str().ok_or_else(failure)?,
                    ],
                    &[0, 1],
                    std::time::Duration::from_secs(10),
                    MAX_FILE as usize,
                );
                if let Ok((text, 0, _)) = output {
                    durable_write(&slot.join("merged"), text.into_bytes()).map_err(io)?;
                    merged = true;
                }
            }
            entries.push(json!({"path":path,"slot":slot,"versions":{"base":slot.join("base"),"original":slot.join("original"),"result":slot.join("result")},"base":base.get(&path),"original":original,"result":current.get(&path),"merged":merged,"mergedStamp":stamp(&slot.join("merged"))?}));
        }
        if entries.is_empty() {
            return Ok(None);
        }
        let plan = json!({"resolutionId":id,"entries":entries,"baseFingerprint":format!("{:x}",Sha256::digest(serde_json::to_vec(&base).map_err(io)?)),"resultFingerprint":format!("{:x}",Sha256::digest(serde_json::to_vec(&current).map_err(io)?))});
        durable_write(&pointer, serde_json::to_vec(&plan).map_err(io)?).map_err(io)?;
        plan
    };
    if resolution.is_some() && resolution != plan["resolutionId"].as_str() {
        return Err(failure());
    }
    let entries = plan["entries"].as_array().ok_or_else(failure)?;
    // Never use a snapshot of the original after a concurrent modification.
    for entry in entries {
        let original: Option<Stamp> =
            serde_json::from_value(entry["original"].clone()).map_err(io)?;
        if stamp(&safe_target(
            w,
            entry["path"].as_str().ok_or_else(failure)?,
        )?)? != original
        {
            // Keep the old archive, but allow a fresh bounded attempt.
            fs::remove_file(&pointer).map_err(io)?;
            return Ok(Some(
                json!({"status":"retry_required","reason":"original_changed"}),
            ));
        }
    }
    if entries.iter().any(|e| e["merged"] != true) && resolution != plan["resolutionId"].as_str() {
        plan["status"] = json!("resolution_required");
        plan["instruction"] = json!("Delegate conflict resolution to the executor with mission.send. The entries contain archived base/original/result paths inside the private .galeata-resolution directory; a missing snapshot means the file did not exist. Preserve both intents, edit working files, run relevant checks, then read mission.results for the CURRENT result fingerprint and declare readiness with mission.propose_integration, this resolutionId and that fingerprint. Stale identifiers or result fingerprints are rejected. Never ask the user to perform a technical merge.");
        return Ok(Some(plan));
    }
    let mut base = read_manifest(&dir.join("manifest.json"))?;
    for entry in entries {
        let path = entry["path"].as_str().ok_or_else(failure)?;
        let slot = PathBuf::from(entry["slot"].as_str().ok_or_else(failure)?);
        let target = safe_target(&private, path)?;
        let expected: Option<Stamp> =
            serde_json::from_value(entry["original"].clone()).map_err(io)?;
        if stamp(&slot.join("original"))? != expected {
            return Err(failure());
        }
        if entry["merged"] == true
            && stamp(&target)?
                == serde_json::from_value::<Option<Stamp>>(entry["result"].clone()).map_err(io)?
        {
            if stamp(&slot.join("merged"))?
                != serde_json::from_value::<Option<Stamp>>(entry["mergedStamp"].clone())
                    .map_err(io)?
            {
                return Err(failure());
            }
            let bytes = read_output(&slot.join("merged"))?;
            crate::atomic_file::replace(&target, &bytes, || {
                if stamp(&target)?
                    != serde_json::from_value::<Option<Stamp>>(entry["result"].clone())
                        .map_err(io)?
                {
                    return Err(failure());
                }
                Ok(())
            })?;
        }
        let snapshot = dir.join("base").join(path);
        let original: Option<Stamp> =
            serde_json::from_value(entry["original"].clone()).map_err(io)?;
        if let Some(original) = original {
            fs::create_dir_all(snapshot.parent().ok_or_else(failure)?).map_err(io)?;
            durable_copy(&slot.join("original"), &snapshot).map_err(io)?;
            fs::set_permissions(&snapshot, fs::Permissions::from_mode(original.mode))
                .map_err(io)?;
            base.insert(path.to_owned(), original);
        } else {
            if snapshot.exists() {
                fs::remove_file(snapshot).map_err(io)?;
            }
            base.remove(path);
        }
    }
    durable_write(
        &dir.join("manifest.json"),
        serde_json::to_vec(&base).map_err(io)?,
    )
    .map_err(io)?;
    fs::remove_file(pointer).map_err(io)?;
    Ok(None)
}

fn validate_resolution(dir: &Path, args: &Value) -> Result<()> {
    if args["resolutionId"].is_null() {
        if !args["fingerprint"].is_null() {
            return Err(failure());
        }
        return Ok(());
    }
    let plan: Value =
        serde_json::from_slice(&fs::read(dir.join("resolution.json")).map_err(io)?).map_err(io)?;
    if args["resolutionId"] != plan["resolutionId"] {
        return Err(failure());
    }
    let mut baseline = read_manifest(&dir.join("manifest.json"))?;
    for entry in plan["entries"].as_array().ok_or_else(failure)? {
        let path = entry["path"].as_str().ok_or_else(failure)?;
        let old: Option<Stamp> = serde_json::from_value(entry["base"].clone()).map_err(io)?;
        let rebased: Option<Stamp> =
            serde_json::from_value(entry["original"].clone()).map_err(io)?;
        if baseline.get(path) != old.as_ref() && baseline.get(path) != rebased.as_ref() {
            return Err(failure());
        }
        if let Some(old) = old {
            baseline.insert(path.to_owned(), old);
        } else {
            baseline.remove(path);
        }
    }
    if format!(
        "{:x}",
        Sha256::digest(serde_json::to_vec(&baseline).map_err(io)?)
    ) != plan["baseFingerprint"]
    {
        return Err(failure());
    }
    let current = scan_result(&dir.join("working"), &baseline)?;
    let fingerprint = format!(
        "{:x}",
        Sha256::digest(serde_json::to_vec(&current).map_err(io)?)
    );
    if args["fingerprint"] != fingerprint {
        return Err(failure());
    }
    Ok(())
}

fn validate_receipt(receipt: &Value, args: &Value) -> Result<()> {
    if args["resolutionId"].is_null() {
        if !args["fingerprint"].is_null() {
            return Err(failure());
        }
    } else if args["resolutionId"] != receipt["acceptedResolution"]["resolutionId"]
        || args["fingerprint"] != receipt["acceptedResolution"]["fingerprint"]
    {
        return Err(failure());
    }
    Ok(())
}

fn copy_version(source: &Path, target: &Path, expected: Option<&Stamp>) -> Result<()> {
    if stamp(source)?.as_ref() != expected {
        return Err(failure());
    }
    if let Some(expected) = expected {
        fs::create_dir_all(target.parent().ok_or_else(failure)?).map_err(io)?;
        durable_copy(source, target).map_err(io)?;
        fs::set_permissions(target, fs::Permissions::from_mode(expected.mode)).map_err(io)?;
        if stamp(target)?.as_ref() != Some(expected) {
            return Err(failure());
        }
    } else if target.exists() {
        fs::remove_file(target).map_err(io)?;
    }
    Ok(())
}

/// First use journal recovery unchanged. If originals diverged, retain the journal
/// and its immutable inputs, then convert the remainder into the normal three-way
/// resolution protocol. No original file is modified by this conversion.
fn recover_or_rebase(
    store: &Store,
    w: &Workspace,
    dir: &Path,
    body: &mut Value,
) -> Result<Option<Value>> {
    let pointer = dir.join("integration.json");
    if !pointer.exists() {
        return Ok(None);
    }
    let journal: Value = serde_json::from_slice(&fs::read(&pointer).map_err(io)?).map_err(io)?;
    let private = private_workspace(w, dir)?;
    let result: Manifest = serde_json::from_value(journal["result"].clone()).map_err(io)?;
    if scan(&private.root)? == result {
        match integrate(store, w, dir, &Value::Null, body, true) {
            Ok(value) => {
                if value["status"] == "done" {
                    return Ok(Some(value));
                }
                *body = value;
                return Ok(None);
            }
            Err(error) if error.code == "MISSION_CONFLICT" => {}
            Err(error) => return Err(error),
        }
    }
    let mut base: Manifest = serde_json::from_value(journal["base"].clone()).map_err(io)?;
    let versions = journal["versions"].as_str().map(PathBuf::from);
    let history = dir.join("integration-history");
    fs::create_dir_all(&history).map_err(io)?;
    let archive = history.join(format!("{}.json", uuid::Uuid::new_v4()));
    durable_write(&archive, serde_json::to_vec(&journal).map_err(io)?).map_err(io)?;
    let paths = journal["paths"].as_array().ok_or_else(failure)?;
    // All source versions are checked before changing the private baseline.
    let mut snapshots = Vec::new();
    for path in paths {
        let path = path.as_str().ok_or_else(failure)?;
        let original = stamp(&safe_target(w, path)?)?;
        let applied = original.as_ref() == result.get(path);
        let expected = if applied {
            result.get(path)
        } else {
            base.get(path)
        }
        .cloned();
        let source = if let Some(versions) = &versions {
            versions
                .join(if applied { "result" } else { "base" })
                .join(path)
        } else if applied {
            safe_target(&private, path)?
        } else {
            dir.join("base").join(path)
        };
        if stamp(&source)?.as_ref() != expected.as_ref() {
            return Err(failure());
        }
        snapshots.push((path.to_owned(), source, expected));
    }
    for (path, source, expected) in snapshots {
        copy_version(&source, &dir.join("base").join(&path), expected.as_ref())?;
        if let Some(expected) = expected {
            base.insert(path, expected);
        } else {
            base.remove(&path);
        }
    }
    durable_write(
        &dir.join("manifest.json"),
        serde_json::to_vec(&base).map_err(io)?,
    )
    .map_err(io)?;
    durable_write(
        &dir.join("recovery-state.json"),
        serde_json::to_vec(&json!({"journal":archive,"status":"rebased"})).map_err(io)?,
    )
    .map_err(io)?;
    fs::remove_file(pointer).map_err(io)?;
    fs::File::open(dir).map_err(io)?.sync_all().map_err(io)?;
    body["status"] = json!("review");
    save(store, w, body)?;
    Ok(None)
}

fn integrate(
    store: &Store,
    w: &Workspace,
    dir: &Path,
    args: &Value,
    body: &mut Value,
    recovery: bool,
) -> Result<Value> {
    if !recovery && dir.join("integration.json").exists() {
        return Err(failure());
    }
    let private = private_workspace(w, dir)?;

    let journal: Value = if recovery {
        serde_json::from_slice(&fs::read(dir.join("integration.json")).map_err(io)?).map_err(io)?
    } else {
        Value::Null
    };
    let base: Manifest = if recovery {
        serde_json::from_value(journal["base"].clone()).map_err(io)?
    } else {
        read_manifest(&dir.join("manifest.json"))?
    };
    let current = scan_result(&private.root, &base)?;
    if recovery && serde_json::to_value(&current).map_err(io)? != journal["result"] {
        return Err(failure());
    }
    let fingerprint = format!(
        "{:x}",
        Sha256::digest(serde_json::to_vec(&current).map_err(io)?)
    );
    if !recovery && args["fingerprint"] != fingerprint {
        return Err(failure());
    }
    let all = changes(&base, &current);
    let chosen = if recovery { &journal } else { args };
    let mut paths: Vec<String> = chosen["paths"]
        .as_array()
        .ok_or_else(failure)?
        .iter()
        .map(|p| {
            p.as_str()
                .filter(|s| all.iter().any(|a| a == s))
                .map(str::to_owned)
                .ok_or_else(failure)
        })
        .collect::<Result<_>>()?;
    paths.sort();
    paths.dedup();
    if paths.is_empty() {
        return Err(failure());
    }
    for path in &paths {
        let original = stamp(&safe_target(w, path)?)?;
        if !(recovery && original.as_ref() == current.get(path)) {
            check_original(w, &base, std::slice::from_ref(path))?;
        }
    }
    let versions = if recovery {
        journal["versions"].clone()
    } else {
        let versions = dir
            .join("integration-versions")
            .join(uuid::Uuid::new_v4().to_string());
        for path in &paths {
            copy_version(
                &dir.join("base").join(path),
                &versions.join("base").join(path),
                base.get(path),
            )?;
            copy_version(
                &safe_target(&private, path)?,
                &versions.join("result").join(path),
                current.get(path),
            )?;
        }
        json!(versions)
    };
    durable_write(
        &dir.join("integration.json"),
        serde_json::to_vec(
            &json!({"paths":paths,"base":base,"result":current,"versions":versions}),
        )
        .map_err(io)?,
    )
    .map_err(io)?;
    body["status"] = json!("integrating");
    save(store, w, body)?;
    for path in &paths {
        if recovery && stamp(&safe_target(w, path)?)?.as_ref() == current.get(path) {
            continue;
        }
        check_original(w, &base, std::slice::from_ref(path))?;
        let target = safe_target(w, path)?;
        if current.contains_key(path) {
            let source = safe_target(&private, path)?;
            if stamp(&source)?.as_ref() != current.get(path) {
                return Err(failure());
            }
            let bytes = read_output(&source)?;
            fs::create_dir_all(target.parent().ok_or_else(failure)?).map_err(io)?;
            if target.exists() {
                crate::atomic_file::replace(&target, &bytes, || {
                    check_original(w, &base, std::slice::from_ref(path))
                })?;
            } else {
                use std::io::Write;
                let mut f = fs::OpenOptions::new()
                    .write(true)
                    .create_new(true)
                    .open(&target)
                    .map_err(io)?;
                f.write_all(&bytes).map_err(io)?;
                f.sync_all().map_err(io)?;
            }
            fs::set_permissions(&target, fs::Permissions::from_mode(current[path].mode))
                .map_err(io)?;
        } else {
            fs::remove_file(target).map_err(io)?;
        }
    }
    body["status"] = json!("review");
    let mut applied: Vec<String> = body["applied"]
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(|path| path.as_str().map(str::to_owned))
        .collect();
    applied.extend(paths.iter().cloned());
    applied.sort();
    applied.dedup();
    body["applied"] = json!(applied);
    let mut next = base;
    for path in &paths {
        let snapshot = dir.join("base").join(path);
        if let Some(value) = current.get(path) {
            next.insert(path.clone(), value.clone());
            fs::create_dir_all(snapshot.parent().ok_or_else(failure)?).map_err(io)?;
            fs::copy(safe_target(&private, path)?, snapshot).map_err(io)?;
        } else {
            next.remove(path);
            if snapshot.exists() {
                fs::remove_file(snapshot).map_err(io)?;
            }
        }
    }
    durable_write(
        &dir.join("manifest.json"),
        serde_json::to_vec(&next).map_err(io)?,
    )
    .map_err(io)?;

    if changes(&next, &current).is_empty() {
        body["status"] = json!("done");
    }
    let result = save(store, w, body)?;
    fs::remove_file(dir.join("integration.json")).map_err(io)?;
    Ok(result)
}

// Copy snapshots without allocating an asset-sized buffer, preserving durability.
fn durable_copy(source: &Path, target: &Path) -> std::io::Result<()> {
    let tmp = target.with_extension("pending");
    fs::copy(source, &tmp)?;
    fs::File::open(&tmp)?.sync_all()?;
    fs::rename(tmp, target)?;
    fs::File::open(target.parent().unwrap())?.sync_all()
}

fn durable_write(path: &Path, bytes: Vec<u8>) -> std::io::Result<()> {
    use std::io::Write;
    let tmp = path.with_extension("pending");
    let mut file = fs::File::create(&tmp)?;
    file.write_all(&bytes)?;
    file.sync_all()?;
    fs::rename(tmp, path)?;
    fs::File::open(path.parent().unwrap())?.sync_all()
}

#[cfg(test)]
mod tests {
    #[test]
    fn public_codex_metadata_selects_affordable_tasks_and_unknown_economics_fall_back() {
        let metadata: serde_json::Value = serde_json::from_str(include_str!(
            "../../tests/fixtures/agents/public-model-metadata.json"
        ))
        .unwrap();
        let models: Vec<serde_json::Value> = metadata["models"].as_array().unwrap().iter()
            .map(|m| serde_json::json!({"id":m["slug"],"label":m["display_name"],"description":m["description"]})).collect();
        let parent = serde_json::json!({"model":"gpt-6.2-astra","models":models});
        let choice =
            super::select_worker_model(&serde_json::json!({}), &parent, &serde_json::json!({}))
                .unwrap();
        assert_eq!(choice["selectedModel"], "gpt-6.2-astra");
        assert_eq!(choice["modelReason"], "parent_fallback");
        let mut unknown = parent.clone();
        unknown["models"]
            .as_array_mut()
            .unwrap()
            .retain(|m| m["id"] != "gpt-6-luna");
        let choice =
            super::select_worker_model(&serde_json::json!({}), &unknown, &serde_json::json!({}))
                .unwrap();
        assert_eq!(choice["selectedModel"], "gpt-6.2-astra");
        assert_eq!(choice["modelReason"], "parent_fallback");
    }

    #[test]
    fn economic_model_selection_is_available_explicit_and_bounded() {
        let parent = serde_json::json!({"modelMetadata":{"candidate":"economical"},"model":"capable","models":[
            {"id":"capable","description":"General model"},
            {"id":"economical","description":"Lowest cost model"}]});
        let first =
            super::select_worker_model(&serde_json::json!({}), &parent, &serde_json::json!({}))
                .unwrap();
        assert_eq!(first["selectedModel"], "economical");
        assert_eq!(first["modelReason"], "provider_economical");
        assert!(super::select_worker_model(
            &first,
            &parent,
            &serde_json::json!({"model":"missing"})
        )
        .is_err());
        assert!(super::select_worker_model(
            &first,
            &parent,
            &serde_json::json!({"taskProfile":"complex"})
        )
        .is_err());
        let escalation = super::select_worker_model(&first, &parent, &serde_json::json!({"taskProfile":"complex","escalationReason":"Verification failed twice; requires broader reasoning"})).unwrap();
        assert_eq!(escalation["selectedModel"], "capable");
        assert_eq!(escalation["modelTransitions"], 1);
        assert!(super::select_worker_model(
            &escalation,
            &parent,
            &serde_json::json!({"model":"economical","escalationReason":"retry"})
        )
        .is_err());
        let restored: serde_json::Value =
            serde_json::from_str(&serde_json::to_string(&escalation).unwrap()).unwrap();
        assert_eq!(
            super::select_worker_model(&restored, &parent, &serde_json::json!({})).unwrap()
                ["selectedModel"],
            "capable"
        );
    }

    #[test]
    fn unknown_or_ambiguous_economics_fall_back_without_catalog_order() {
        for models in [
            serde_json::json!([]),
            serde_json::json!([
            {"id":"a","description":"Fast model"},{"id":"b","description":"General model"}]),
            serde_json::json!([
            {"id":"a","description":"Lowest cost"},{"id":"b","description":"Lowest cost"}]),
        ] {
            let choice = super::select_worker_model(
                &serde_json::json!({}),
                &serde_json::json!({"model":"parent","models":models}),
                &serde_json::json!({}),
            )
            .unwrap();
            assert_eq!(choice["selectedModel"], "parent");
            assert_eq!(choice["modelReason"], "parent_fallback");
        }
        assert!(super::select_worker_model(
            &serde_json::json!({}),
            &serde_json::json!({}),
            &serde_json::json!({"taskProfile":"unknown"})
        )
        .is_err());
    }

    use super::*;
    fn fixture() -> (tempfile::TempDir, Store, Workspace, PathBuf, Value) {
        let temp = tempfile::tempdir().unwrap();
        let original = temp.path().join("project");
        fs::create_dir(&original).unwrap();
        fs::write(original.join("edit.txt"), "original").unwrap();
        fs::write(original.join("delete.txt"), "remove").unwrap();
        let w = Workspace::open(original.to_str().unwrap()).unwrap();
        let store = Store::open(&temp.path().join("state.sqlite")).unwrap();
        let id = uuid::Uuid::new_v4().to_string();
        let dir = folder(temp.path(), &id).unwrap();
        fs::create_dir_all(dir.join("working")).unwrap();
        fs::create_dir(dir.join("base")).unwrap();
        let base = scan(&original).unwrap();
        for path in base.keys() {
            fs::copy(original.join(path), dir.join("working").join(path)).unwrap();
            fs::copy(original.join(path), dir.join("base").join(path)).unwrap();
        }
        durable_write(
            &dir.join("manifest.json"),
            serde_json::to_vec(&base).unwrap(),
        )
        .unwrap();
        let mut body = json!({"id":id,"status":"review"});
        save(&store, &w, &mut body).unwrap();
        (temp, store, w, dir, body)
    }
    #[test]
    fn canonical_data_alias_does_not_allow_symlink_mission_directories() {
        let temp = tempfile::tempdir().unwrap();
        let data = temp.path().join("data");
        let alias = temp.path().join("alias");
        let outside = temp.path().join("outside");
        fs::create_dir(&data).unwrap();
        fs::create_dir(&outside).unwrap();
        std::os::unix::fs::symlink(&data, &alias).unwrap();
        let id = uuid::Uuid::new_v4().to_string();
        let expected = data.canonicalize().unwrap().join("missions").join(&id);
        assert_eq!(folder(&alias, &id).unwrap(), expected);
        std::os::unix::fs::symlink(&outside, data.join("missions")).unwrap();
        assert!(folder(&alias, &id).is_err());
        fs::remove_file(data.join("missions")).unwrap();
        fs::create_dir(data.join("missions")).unwrap();
        std::os::unix::fs::symlink(&outside, data.join("missions").join(&id)).unwrap();
        assert!(folder(&alias, &id).is_err());
        assert_eq!(fs::read_dir(&outside).unwrap().count(), 0);
    }
    fn arguments(dir: &Path) -> Value {
        let base = read_manifest(&dir.join("manifest.json")).unwrap();
        let current = scan(&dir.join("working")).unwrap();
        json!({"paths":changes(&base,&current),"fingerprint":format!("{:x}",Sha256::digest(serde_json::to_vec(&current).unwrap()))})
    }
    fn large_file(path: &Path, size: u64) {
        // Sparse fixture exercises large files without an asset-sized allocation.
        let file = fs::File::create(path).unwrap();
        file.set_len(size).unwrap();
    }

    #[test]
    fn preexisting_large_assets_survive_creation_results_and_integration() {
        let (temp, store, w, old_dir, _) = fixture();
        let assets = w.root.join("tests/e2e/fixtures/files");
        fs::create_dir_all(&assets).unwrap();
        large_file(&assets.join("image-4.jpg"), 4 * 1024 * 1024);
        large_file(&assets.join("portfolio.pdf"), 47 * 1024 * 1024);
        let dir = temp.path().canonicalize().unwrap().join("large-mission");
        fs::create_dir(&dir).unwrap();
        let base = prepare_copy(&w, &dir).unwrap();
        durable_write(
            &dir.join("manifest.json"),
            serde_json::to_vec(&base).unwrap(),
        )
        .unwrap();
        let mut body =
            json!({"id":old_dir.file_name().unwrap().to_str().unwrap(),"status":"review"});
        assert_eq!(scan_result(&dir.join("working"), &base).unwrap(), base);
        assert!(changes(&base, &scan_result(&dir.join("working"), &base).unwrap()).is_empty());
        // A concurrent, even larger original must not be overwritten by unrelated work.
        large_file(&assets.join("portfolio.pdf"), 48 * 1024 * 1024);
        let concurrent = stamp(&assets.join("portfolio.pdf")).unwrap();
        fs::write(dir.join("working/edit.txt"), "agent edit").unwrap();
        assert!(reconcile(&w, &dir, None).unwrap().is_none());
        integrate(&store, &w, &dir, &arguments(&dir), &mut body, false).unwrap();
        assert_eq!(body["status"], "done");
        assert_eq!(stamp(&assets.join("portfolio.pdf")).unwrap(), concurrent);
        for name in ["base", "working"] {
            assert_eq!(
                stamp(
                    &dir.join(name)
                        .join("tests/e2e/fixtures/files/portfolio.pdf")
                )
                .unwrap()
                .as_ref(),
                base.get("tests/e2e/fixtures/files/portfolio.pdf")
            );
        }
        assert_eq!(
            fs::read_to_string(w.root.join("edit.txt")).unwrap(),
            "agent edit"
        );
    }

    #[test]
    fn executor_large_additions_edits_modes_and_renames_are_rejected_but_deletions_work() {
        let (_temp, store, w, dir, mut body) = fixture();
        for root in [&w.root, &dir.join("base"), &dir.join("working")] {
            large_file(&root.join("asset.bin"), MAX_FILE + 1);
        }
        let base = scan(&w.root).unwrap();
        durable_write(
            &dir.join("manifest.json"),
            serde_json::to_vec(&base).unwrap(),
        )
        .unwrap();
        let working = dir.join("working");
        large_file(&working.join("added.bin"), MAX_FILE + 1);
        assert!(scan_result(&working, &base).is_err());
        assert!(integrate(&store, &w, &dir, &arguments(&dir), &mut body, false).is_err());
        fs::remove_file(working.join("added.bin")).unwrap();
        large_file(&working.join("edit.txt"), MAX_FILE + 1);
        assert!(scan_result(&working, &base).is_err());
        fs::write(working.join("edit.txt"), "original").unwrap();
        use std::io::{Seek, SeekFrom, Write};
        let mut file = fs::OpenOptions::new()
            .write(true)
            .open(working.join("asset.bin"))
            .unwrap();
        file.seek(SeekFrom::End(-1)).unwrap();
        file.write_all(&[1]).unwrap();
        assert!(scan_result(&working, &base).is_err());
        file.seek(SeekFrom::End(-1)).unwrap();
        file.write_all(&[0]).unwrap();
        let mode = fs::metadata(working.join("asset.bin"))
            .unwrap()
            .permissions()
            .mode();
        fs::set_permissions(
            working.join("asset.bin"),
            fs::Permissions::from_mode(mode ^ 0o100),
        )
        .unwrap();
        assert!(scan_result(&working, &base).is_err());
        fs::set_permissions(working.join("asset.bin"), fs::Permissions::from_mode(mode)).unwrap();
        fs::rename(working.join("asset.bin"), working.join("renamed.bin")).unwrap();
        assert!(scan_result(&working, &base).is_err());
        fs::remove_file(working.join("renamed.bin")).unwrap();
        assert_eq!(
            changes(&base, &scan_result(&working, &base).unwrap()),
            vec!["asset.bin"]
        );
        integrate(&store, &w, &dir, &arguments(&dir), &mut body, false).unwrap();
        assert!(!w.root.join("asset.bin").exists());
        // The large deleted base remains available in the integration journal versions.
        let versions = fs::read_dir(dir.join("integration-versions"))
            .unwrap()
            .next()
            .unwrap()
            .unwrap()
            .path();
        assert_eq!(
            stamp(&versions.join("base/asset.bin")).unwrap().as_ref(),
            base.get("asset.bin")
        );
    }

    #[test]
    fn interrupted_large_deletion_recovers_with_preserved_base_version() {
        let (_temp, store, w, dir, mut body) = fixture();
        for root in [&w.root, &dir.join("base"), &dir.join("working")] {
            large_file(&root.join("asset.bin"), 4 * 1024 * 1024);
        }
        let base = scan(&w.root).unwrap();
        durable_write(
            &dir.join("manifest.json"),
            serde_json::to_vec(&base).unwrap(),
        )
        .unwrap();
        fs::remove_file(dir.join("working/asset.bin")).unwrap();
        interrupted_fixture(&dir);
        let result = recover_or_rebase(&store, &w, &dir, &mut body)
            .unwrap()
            .unwrap();
        assert_eq!(result["status"], "done");
        assert!(!w.root.join("asset.bin").exists());
        assert_eq!(
            stamp(&dir.join("integration-versions/test/base/asset.bin"))
                .unwrap()
                .as_ref(),
            base.get("asset.bin")
        );
    }

    #[test]
    fn concurrent_large_original_is_archived_without_automatic_merge_or_overwrite() {
        let (_temp, store, w, dir, mut body) = fixture();
        fs::write(dir.join("working/edit.txt"), "agent").unwrap();
        large_file(&w.root.join("edit.txt"), 47 * 1024 * 1024);
        let original = stamp(&w.root.join("edit.txt")).unwrap();
        let conflict = reconcile(&w, &dir, None).unwrap().unwrap();
        assert_eq!(conflict["status"], "resolution_required");
        let archive = PathBuf::from(
            conflict["entries"][0]["versions"]["original"]
                .as_str()
                .unwrap(),
        );
        assert_eq!(stamp(&archive).unwrap(), original);
        assert!(integrate(&store, &w, &dir, &arguments(&dir), &mut body, false).is_err());
        assert_eq!(stamp(&w.root.join("edit.txt")).unwrap(), original);
        // Explicit resolution may replace the large original with a bounded result.
        assert!(reconcile(&w, &dir, conflict["resolutionId"].as_str())
            .unwrap()
            .is_none());
        integrate(&store, &w, &dir, &arguments(&dir), &mut body, false).unwrap();
        assert_eq!(
            fs::read_to_string(w.root.join("edit.txt")).unwrap(),
            "agent"
        );
        assert_eq!(stamp(&archive).unwrap(), original);
    }

    #[test]
    fn reconciles_nonoverlapping_changes_and_preserves_snapshots() {
        let (_temp, store, w, dir, mut body) = fixture();
        fs::write(w.root.join("edit.txt"), "one\ntwo\nthree\n").unwrap();
        fs::write(dir.join("base/edit.txt"), "one\ntwo\nthree\n").unwrap();
        let base = scan(&w.root).unwrap();
        durable_write(
            &dir.join("manifest.json"),
            serde_json::to_vec(&base).unwrap(),
        )
        .unwrap();
        fs::write(w.root.join("edit.txt"), "ONE\ntwo\nthree\n").unwrap();
        fs::write(dir.join("working/edit.txt"), "one\ntwo\nTHREE\n").unwrap();
        assert_eq!(reconcile(&w, &dir, None).unwrap(), None);
        assert_eq!(
            fs::read_to_string(dir.join("working/edit.txt")).unwrap(),
            "ONE\ntwo\nTHREE\n"
        );
        assert!(dir.join("working/.galeata-resolution").exists());
        integrate(&store, &w, &dir, &arguments(&dir), &mut body, false).unwrap();
        assert_eq!(
            fs::read_to_string(w.root.join("edit.txt")).unwrap(),
            "ONE\ntwo\nTHREE\n"
        );
    }
    #[test]
    fn overlapping_conflict_is_durable_and_race_never_overwrites_original() {
        let (_temp, store, w, dir, mut body) = fixture();
        fs::write(w.root.join("edit.txt"), "user").unwrap();
        fs::write(dir.join("working/edit.txt"), "agent").unwrap();
        let conflict = reconcile(&w, &dir, None).unwrap().unwrap();
        assert_eq!(conflict["status"], "resolution_required");
        assert_eq!(
            reconcile(&w, &dir, None).unwrap().unwrap()["resolutionId"],
            conflict["resolutionId"]
        );
        fs::write(dir.join("working/edit.txt"), "combined intents").unwrap();
        assert_eq!(
            reconcile(&w, &dir, conflict["resolutionId"].as_str()).unwrap(),
            None
        );
        fs::write(w.root.join("edit.txt"), "new concurrent edit").unwrap();
        assert!(integrate(&store, &w, &dir, &arguments(&dir), &mut body, false).is_err());
        assert_eq!(
            fs::read_to_string(w.root.join("edit.txt")).unwrap(),
            "new concurrent edit"
        );
    }
    fn interrupted_fixture(dir: &Path) {
        let base = read_manifest(&dir.join("manifest.json")).unwrap();
        let result = scan(&dir.join("working")).unwrap();
        let paths = changes(&base, &result);
        let versions = dir.join("integration-versions/test");
        for path in &paths {
            copy_version(
                &dir.join("base").join(path),
                &versions.join("base").join(path),
                base.get(path),
            )
            .unwrap();
            copy_version(
                &dir.join("working").join(path),
                &versions.join("result").join(path),
                result.get(path),
            )
            .unwrap();
        }
        durable_write(
            &dir.join("integration.json"),
            serde_json::to_vec(
                &json!({"base":base,"result":result,"paths":paths,"versions":versions}),
            )
            .unwrap(),
        )
        .unwrap();
    }
    #[test]
    fn journal_recovers_automatically_and_rebases_concurrent_changes_for_delegation() {
        let (_temp, store, w, dir, mut body) = fixture();
        fs::write(dir.join("working/edit.txt"), "agent").unwrap();
        fs::write(dir.join("working/add.txt"), "new").unwrap();
        interrupted_fixture(&dir);
        fs::write(w.root.join("add.txt"), "new").unwrap(); // already applied before interruption
        fs::write(w.root.join("edit.txt"), "concurrent user").unwrap();
        assert_eq!(
            recover_or_rebase(&store, &w, &dir, &mut body).unwrap(),
            None
        );
        assert!(!dir.join("integration.json").exists());
        assert!(dir.join("recovery-state.json").exists());
        assert_eq!(
            fs::read_to_string(w.root.join("edit.txt")).unwrap(),
            "concurrent user"
        );
        let plan = reconcile(&w, &dir, None).unwrap().unwrap();
        assert_eq!(plan["status"], "resolution_required");
        let versions = &plan["entries"][0]["versions"];
        assert_eq!(
            fs::read_to_string(versions["base"].as_str().unwrap()).unwrap(),
            "original"
        );
        assert_eq!(
            fs::read_to_string(versions["original"].as_str().unwrap()).unwrap(),
            "concurrent user"
        );
        assert_eq!(
            fs::read_to_string(versions["result"].as_str().unwrap()).unwrap(),
            "agent"
        );
        let stale = json!({"resolutionId":plan["resolutionId"],"fingerprint":arguments(&dir)["fingerprint"]});
        fs::write(dir.join("working/edit.txt"), "combined verified result").unwrap();
        assert!(validate_resolution(&dir, &stale).is_err());
        assert!(validate_resolution(
            &dir,
            &json!({"resolutionId":"old","fingerprint":arguments(&dir)["fingerprint"]})
        )
        .is_err());
        let fresh = json!({"resolutionId":plan["resolutionId"],"fingerprint":arguments(&dir)["fingerprint"]});
        validate_resolution(&dir, &fresh).unwrap();
        let manifest = read_manifest(&dir.join("manifest.json")).unwrap();
        let mut stale_base = manifest.clone();
        stale_base.remove("delete.txt");
        durable_write(
            &dir.join("manifest.json"),
            serde_json::to_vec(&stale_base).unwrap(),
        )
        .unwrap();
        assert!(validate_resolution(&dir, &fresh).is_err());
        durable_write(
            &dir.join("manifest.json"),
            serde_json::to_vec(&manifest).unwrap(),
        )
        .unwrap();
        validate_resolution(&dir, &fresh).unwrap();
        reconcile(&w, &dir, plan["resolutionId"].as_str()).unwrap();
        integrate(&store, &w, &dir, &arguments(&dir), &mut body, false).unwrap();
        assert_eq!(
            fs::read_to_string(w.root.join("edit.txt")).unwrap(),
            "combined verified result"
        );
        assert_eq!(fs::read_to_string(w.root.join("add.txt")).unwrap(), "new");
    }
    #[test]
    fn journal_resume_is_idempotent_when_originals_match_the_recorded_versions() {
        let (_temp, store, w, dir, mut body) = fixture();
        fs::write(dir.join("working/edit.txt"), "agent").unwrap();
        interrupted_fixture(&dir);
        let result = recover_or_rebase(&store, &w, &dir, &mut body)
            .unwrap()
            .unwrap();
        assert_eq!(result["status"], "done");
        assert_eq!(
            recover_or_rebase(&store, &w, &dir, &mut body).unwrap(),
            None
        );
        assert_eq!(
            fs::read_to_string(w.root.join("edit.txt")).unwrap(),
            "agent"
        );
    }
    #[test]
    fn applies_add_edit_delete_without_git_and_preserves_unrelated_changes() {
        let (_temp, store, w, dir, mut body) = fixture();
        fs::write(dir.join("working/edit.txt"), "changed").unwrap();
        fs::write(dir.join("working/add.txt"), "new").unwrap();
        fs::remove_file(dir.join("working/delete.txt")).unwrap();
        fs::write(w.root.join("user.txt"), "keep").unwrap();
        assert_eq!(
            fs::read_to_string(w.root.join("edit.txt")).unwrap(),
            "original"
        );
        let args = arguments(&dir);
        integrate(&store, &w, &dir, &args, &mut body, false).unwrap();
        assert_eq!(body["status"], "done");
        assert_eq!(
            fs::read_to_string(w.root.join("edit.txt")).unwrap(),
            "changed"
        );
        assert_eq!(fs::read_to_string(w.root.join("add.txt")).unwrap(), "new");
        assert_eq!(fs::read_to_string(w.root.join("user.txt")).unwrap(), "keep");
        assert!(!w.root.join("delete.txt").exists());
        assert!(!w.root.join(".git").exists());
        assert!(!dir.join("integration.json").exists());
    }
    #[test]
    fn conflicts_and_stale_reviews_never_write_originals() {
        let (_temp, store, w, dir, mut body) = fixture();
        fs::write(dir.join("working/edit.txt"), "agent").unwrap();
        let args = arguments(&dir);
        fs::write(dir.join("working/edit.txt"), "later agent").unwrap();
        assert!(integrate(&store, &w, &dir, &args, &mut body, false).is_err());
        let args = arguments(&dir);
        fs::write(w.root.join("edit.txt"), "user").unwrap();
        let error = integrate(&store, &w, &dir, &args, &mut body, false).unwrap_err();
        assert_eq!(error.code, "MISSION_CONFLICT");
        assert_eq!(fs::read_to_string(w.root.join("edit.txt")).unwrap(), "user");
        assert!(!dir.join("integration.json").exists());
    }
    #[test]
    fn partial_selection_keeps_remaining_work_reviewable() {
        let (_temp, store, w, dir, mut body) = fixture();
        fs::write(dir.join("working/edit.txt"), "one").unwrap();
        fs::write(dir.join("working/add.txt"), "two").unwrap();
        let mut args = arguments(&dir);
        args["paths"] = json!(["edit.txt"]);
        integrate(&store, &w, &dir, &args, &mut body, false).unwrap();
        assert_eq!(body["status"], "review");
        assert!(!w.root.join("add.txt").exists());
        let args = arguments(&dir);
        assert_eq!(args["paths"], json!(["add.txt"]));
        integrate(&store, &w, &dir, &args, &mut body, false).unwrap();
        assert_eq!(body["status"], "done");
    }
    #[test]
    fn interrupted_integration_is_recoverable_without_overwriting_new_user_edits() {
        let (_temp, store, w, dir, mut body) = fixture();
        fs::write(dir.join("working/edit.txt"), "agent").unwrap();
        fs::write(dir.join("working/add.txt"), "new").unwrap();
        let base = read_manifest(&dir.join("manifest.json")).unwrap();
        let result = scan(&dir.join("working")).unwrap();
        let journal = json!({"paths":changes(&base,&result),"base":base,"result":result});
        durable_write(
            &dir.join("integration.json"),
            serde_json::to_vec(&journal).unwrap(),
        )
        .unwrap();
        fs::copy(dir.join("working/add.txt"), w.root.join("add.txt")).unwrap();
        fs::write(w.root.join("edit.txt"), "user").unwrap();
        assert!(integrate(&store, &w, &dir, &Value::Null, &mut body, true).is_err());
        fs::write(w.root.join("edit.txt"), "original").unwrap();
        integrate(&store, &w, &dir, &Value::Null, &mut body, true).unwrap();
        assert_eq!(body["status"], "done");
        assert_eq!(
            fs::read_to_string(w.root.join("edit.txt")).unwrap(),
            "agent"
        );
    }
    #[test]
    fn generated_artifacts_do_not_block_a_source_snapshot() {
        let temp = tempfile::tempdir().unwrap();
        fs::write(temp.path().join("source.rs"), "fn main() {}").unwrap();
        for name in [
            "release-local",
            ".venv-docs",
            "src-tauri/gen",
            "test-results",
        ] {
            let folder = temp.path().join(name);
            fs::create_dir_all(&folder).unwrap();
            fs::File::create(folder.join("generated"))
                .unwrap()
                .set_len(MAX_BYTES + 1)
                .unwrap();
        }
        let files = scan(temp.path()).unwrap();
        assert_eq!(files.len(), 1);
        assert!(files.contains_key("source.rs"));
    }

    #[test]
    fn refuses_links_outside_paths_and_total_size_overflow_and_scopes_records() {
        use std::os::unix::fs::symlink;
        let (temp, store, w, dir, body) = fixture();
        let mut other = w.clone();
        other.id = "another".into();
        assert!(get(&store, &other, body["id"].as_str().unwrap()).is_err());
        assert!(folder(temp.path(), "../escape").is_err());
        assert!(safe_target(&w, "../escape").is_err());
        symlink(temp.path(), w.root.join("linked")).unwrap();
        assert!(scan(&w.root).is_err());
        assert!(safe_target(&w, "linked/file").is_err());
        fs::remove_file(w.root.join("linked")).unwrap();
        let large = fs::File::create(w.root.join("large")).unwrap();
        large.set_len(MAX_BYTES + 1).unwrap();
        assert!(scan(&w.root).is_err());
        assert!(dir.exists());
    }
}

#[cfg(test)]
#[cfg(target_os = "linux")]
mod native_tests {
    use super::*;
    use std::{
        collections::HashMap,
        sync::{Arc, Mutex, RwLock},
    };
    #[test]
    #[ignore = "requires isolated GTK display"]
    fn native_mission_roundtrip_without_git() {
        let temp = tempfile::tempdir().unwrap();
        let project = temp.path().join("project");
        fs::create_dir(&project).unwrap();
        fs::write(project.join("source.txt"), "uncommitted source").unwrap();
        let asset = project.join("image-4.jpg");
        fs::File::create(&asset)
            .unwrap()
            .set_len(4 * 1024 * 1024)
            .unwrap();
        let asset_stamp = stamp(&asset).unwrap();
        let w = Workspace::open(project.to_str().unwrap()).unwrap();
        let state = State {
            editor_context: Mutex::new(Value::Null),
            workspace: Mutex::new(Some(w.clone())),
            store: Store::open(&temp.path().join("db.sqlite")).unwrap(),
            terminals: Arc::new(Mutex::new(HashMap::new())),
            agents: Mutex::new(HashMap::new()),
            checks: Arc::new(crate::check_runner::Runner::default()),
            socket: temp.path().join("mcp.sock"),
            watcher: Mutex::new(None),
            files_lock: Mutex::new(()),
            workspace_gate: RwLock::new(()),
        };
        let mut context = tauri::generate_context!();
        context.config_mut().app.windows.clear();
        let app = tauri::Builder::default()
            .any_thread()
            .build(context)
            .unwrap();
        let data = temp.path().join("private");
        let call = |method: &str, args: Value| {
            filesystem_dispatch(&state, app.handle(), &w, &data, method, &args).unwrap()
        };
        let mission = call(
            "missions.create",
            json!({"objective":"Improve source","criteria":"Preserve content"}),
        );
        let id = mission["id"].as_str().unwrap();
        let private = PathBuf::from(mission["path"].as_str().unwrap());
        assert_eq!(call("missions.results", json!({"id":id}))["total"], 0);
        assert_eq!(stamp(&private.join("image-4.jpg")).unwrap(), asset_stamp);
        let preview = call("missions.file", json!({"id":id,"path":"image-4.jpg"}));
        assert_eq!(preview["before"]["binary"], true);
        assert_eq!(preview["after"]["binary"], true);
        assert!(!private.starts_with(&project));
        assert!(!project.join(".git").exists());
        assert_eq!(
            fs::read_to_string(private.join("source.txt")).unwrap(),
            "uncommitted source"
        );
        fs::write(private.join("source.txt"), "agent result").unwrap();
        let results = call("missions.results", json!({"id":id}));
        assert_eq!(results["items"][0]["path"], "source.txt");
        let preview = call("missions.file", json!({"id":id,"path":"source.txt"}));
        assert_eq!(preview["before"]["text"], "uncommitted source");
        assert_eq!(preview["after"]["text"], "agent result");
        call(
            "missions.apply",
            json!({"id":id,"paths":["source.txt"],"fingerprint":results["fingerprint"]}),
        );
        assert_eq!(
            fs::read_to_string(project.join("source.txt")).unwrap(),
            "agent result"
        );
        assert_eq!(stamp(&asset).unwrap(), asset_stamp);
        call("missions.clean", json!({"id":id}));
        assert!(!private.exists());
        let receipt = get(&state.store, &w, id).unwrap();
        assert_eq!(receipt["status"], "cleaned");
        assert_eq!(receipt["outcome"], "done");
        assert!(state
            .dispatch(app.handle(), "missions.list", json!({}), true)
            .is_err());
    }
}

/// Streaming content is delivered through mission:worker, not status refreshes.
pub fn runtime_event(event: &galeata_agent_protocol::AgentEvent) -> bool {
    use galeata_agent_protocol::AgentEvent as E;
    matches!(
        event,
        E::Message { .. }
            | E::TurnStarted
            | E::TurnCompleted { .. }
            | E::Session { .. }
            | E::Models { .. }
            | E::Model { .. }
            | E::Mode { .. }
            | E::Approval { .. }
            | E::Question { .. }
            | E::ApprovalResolved { .. }
            | E::Exited { .. }
    )
}

#[cfg(test)]
mod runtime_notification_tests {
    use super::*;
    use galeata_agent_protocol::AgentEvent as E;
    #[test]
    fn streaming_does_not_invalidate_status_but_final_content_does() {
        assert!(!runtime_event(&E::TextDelta {
            item_id: "m".into(),
            text: "delta".into()
        }));
        assert!(runtime_event(&E::Message {
            item_id: "m".into(),
            text: "final".into()
        }));
        assert!(runtime_event(&E::TurnStarted));
    }
}

/// Record only semantic changes, never streaming deltas or unbounded output.
pub fn observe_events(
    store: &Store,
    workspace: &str,
    id: &str,
    events: &[galeata_agent_protocol::AgentEvent],
) -> bool {
    use galeata_agent_protocol::AgentEvent as E;
    let events: Vec<Value> = events
        .iter()
        .filter(|event| runtime_event(event))
        .filter_map(|event| match event {
            E::Message { text, .. } => {
                Some(json!({"type":"message","text":text.chars().take(16384).collect::<String>()}))
            }
            _ => serde_json::to_value(event).ok(),
        })
        .collect();
    if events.is_empty() {
        return false;
    }
    let mut completed = false;
    let _ = update_runtime(store, workspace, id, |runtime| {
        for event in events {
            match event["type"].as_str().unwrap_or("") {
                "turnStarted" => {
                    runtime["busy"] = json!(true);
                    runtime["awaiting"] = json!(false);
                    runtime["summary"] = json!("");
                }
                "turnCompleted" => {
                    completed = runtime["busy"] == true;
                    runtime["busy"] = json!(false);
                    runtime["awaiting"] = json!(false);
                    runtime["turnStatus"] = event["status"].clone();
                }
                "session" => {
                    runtime["sessionId"] = event["sessionId"].clone();
                    if event["model"].is_string() {
                        runtime["model"] = event["model"].clone();
                    }
                }
                "models" => runtime["models"] = event["models"].clone(),
                "model" => runtime["model"] = event["model"].clone(),
                "mode" => runtime["mode"] = event["mode"].clone(),
                "message" => {
                    runtime["summary"] = json!(event["text"]
                        .as_str()
                        .unwrap_or("")
                        .chars()
                        .take(16384)
                        .collect::<String>())
                }
                "approval" | "question" => runtime["awaiting"] = json!(true),
                "approvalResolved" => runtime["awaiting"] = json!(false),
                "exited" => {
                    runtime["busy"] = json!(false);
                    runtime["exited"] = json!(true);
                }
                _ => {}
            }
        }
    });
    completed
}
pub fn begin_turn(store: &Store, workspace: &str, id: &str) -> Result<()> {
    update_runtime(store, workspace, id, |r| {
        r["busy"] = json!(true);
        r["summary"] = json!("");
        r["turnStatus"] = json!("queued");
    })
}
pub fn failed_send(store: &Store, workspace: &str, id: &str) {
    let _ = update_runtime(store, workspace, id, |r| {
        r["busy"] = json!(false);
        r["turnStatus"] = json!("failed");
    });
}
fn runtime(store: &Store, workspace: &str, id: &str) -> Result<Value> {
    store.preference(workspace, &format!("mission-runtime:{id}"))
}
fn update_runtime(
    store: &Store,
    workspace: &str,
    id: &str,
    update: impl FnOnce(&mut Value),
) -> Result<()> {
    let db = store.0.lock().map_err(io)?;
    let key = format!("mission-runtime:{id}");
    let previous: Option<String> = db
        .query_row(
            "SELECT body FROM preferences WHERE workspace=?1 AND key=?2",
            params![workspace, key],
            |r| r.get(0),
        )
        .optional()
        .map_err(io)?;
    let mut body = previous
        .and_then(|s| serde_json::from_str::<Value>(&s).ok())
        .filter(|v| v.is_object())
        .unwrap_or(json!({}));
    update(&mut body);
    db.execute("INSERT INTO preferences(workspace,key,body) VALUES(?1,?2,?3) ON CONFLICT(workspace,key) DO UPDATE SET body=excluded.body",params![workspace,key,body.to_string()]).map_err(io)?;
    Ok(())
}
static COORDINATOR: std::sync::Mutex<()> = std::sync::Mutex::new(());
fn owned(store: &Store, w: &Workspace, scope: &str) -> Result<Option<Value>> {
    let db = store.0.lock().map_err(io)?;
    let body:Option<String>=db.query_row("SELECT body FROM missions WHERE workspace=?1 AND json_extract(body,'$.ownerScope')=?2 AND json_extract(body,'$.status')!='cleaned' ORDER BY updated DESC LIMIT 1",params![w.id,scope],|r|r.get(0)).optional().map_err(io)?;
    body.map(|s| serde_json::from_str(&s).map_err(io))
        .transpose()
}
/// Only validated structured metadata establishes a cost preference.
/// Ambiguous catalogs deliberately have no ranking.
fn select_worker_model(body: &Value, parent: &Value, args: &Value) -> Result<Value> {
    let profile = args["taskProfile"].as_str().unwrap_or("simple");
    if !matches!(profile, "simple" | "complex" | "parent") {
        return Err(failure());
    }
    let models = parent["models"].as_array();
    let available = |id: &str| models.is_some_and(|models| models.iter().any(|m| m["id"] == id));
    let economic = parent["modelMetadata"]["candidate"]
        .as_str()
        .filter(|id| available(id));
    let requested = args["model"].as_str();
    if args.get("model").is_some() && requested.is_none_or(|id| !available(id)) {
        return Err(failure());
    }
    let previous = body["selectedModel"].as_str();
    let selected = requested.or_else(|| {
        if profile == "simple" {
            previous
                .filter(|id| available(id))
                .or(economic)
                .or(parent["model"].as_str())
        } else {
            parent["model"].as_str()
        }
    });
    let changing = previous.is_some() && selected != previous;
    let transitions = body["modelTransitions"].as_u64().unwrap_or(0);
    if changing
        && (transitions >= 1
            || args["escalationReason"]
                .as_str()
                .is_none_or(|r| r.trim().is_empty() || r.len() > 2000))
    {
        return Err(failure());
    }
    let reason = if selected == previous && body["modelReason"].is_string() {
        body["modelReason"].as_str().unwrap()
    } else if requested.is_some() {
        "explicit"
    } else if profile == "simple" && economic.is_some() && selected == economic {
        if parent["modelMetadata"]["basis"] == "policy" {
            "policy_economical"
        } else {
            "provider_economical"
        }
    } else if profile != "simple" {
        "parent_profile"
    } else {
        "parent_fallback"
    };
    Ok(
        json!({"selectedModel":selected,"modelReason":reason,"taskProfile":profile,
        "modelMetadata":parent["modelMetadata"],
        "modelTransitions":transitions + u64::from(changing),
        "escalationReason":if changing { &args["escalationReason"] } else { &body["escalationReason"] }}),
    )
}

fn visible(state: &State, w: &Workspace, body: &Value) -> Result<Value> {
    let mut result = body.clone();
    if let Some(fields) = result.as_object_mut() {
        fields.remove("requests");
        fields.remove("ownerScope");
    }
    if let Some(id) = body["agentId"].as_str() {
        let alive = state
            .agents
            .lock()
            .map_err(io)?
            .get(id)
            .is_some_and(|r| r.agent.is_alive());
        result["runtime"] = runtime(&state.store, &w.id, id)?;
        result["availableModels"] = runtime(
            &state.store,
            &w.id,
            body["parentAgentId"].as_str().unwrap_or(id),
        )?["models"]
            .clone();
        result["alive"] = json!(alive);
        if !alive {
            if result["runtime"]["busy"] == true {
                result["runtime"]["turnStatus"] = json!("interrupted");
            }
            result["runtime"]["busy"] = json!(false);
        }
    }
    Ok(result)
}
/// Transport-owned conversation identity is mandatory. Agents never supply an owner.
pub fn conversation_dispatch(
    state: &State,
    app: &AppHandle,
    w: &Workspace,
    data: &Path,
    method: &str,
    args: &Value,
    agent: bool,
) -> Result<Value> {
    use tauri::Emitter;
    let _operation = COORDINATOR.lock().map_err(io)?;
    let conversation = args["conversationId"].as_str().ok_or_else(failure)?;
    let (scope, provider) = {
        let agents = state.agents.lock().map_err(io)?;
        let parent = agents
            .get(conversation)
            .filter(|r| r.workspace == w.id && r.worker.is_none())
            .ok_or_else(failure)?;
        (parent.plan_scope.clone(), parent.provider.clone())
    };
    let current = owned(&state.store, w, &scope)?;
    let data = data.canonicalize().map_err(io)?;
    if method == "mission.ensure" {
        if let Some(body) = &current {
            if matches!(body["status"].as_str(), Some("failed" | "preparing")) {
                filesystem_dispatch(
                    state,
                    app,
                    w,
                    &data,
                    "missions.clean",
                    &json!({"id":body["id"]}),
                )?;
            } else {
                return visible(state, w, body);
            }
        }
        if state.store.preference(&w.id, "mission-dirty-buffers")? == true {
            return Err(AppError::message("MISSION_UNSAVED_BUFFERS", json!({})));
        }
        let objective = args["objective"].as_str().ok_or_else(failure)?;
        let body = filesystem_dispatch(
            state,
            app,
            w,
            &data,
            "missions.create",
            &json!({"objective":objective,"criteria":args["criteria"],"ownerScope":scope}),
        )?;
        let _ = app.emit("mission:changed", json!({"conversationId":conversation}));
        return visible(state, w, &body);
    }
    if method == "mission.propose_integration" && current.is_none() {
        let receipt = state
            .store
            .preference(&w.id, &format!("mission-integrated:{scope}"))?;
        if !receipt.is_null() {
            validate_receipt(&receipt, args)?;
            return Ok(receipt);
        }
    }
    let Some(mut body) = current else {
        return if method == "mission.status" {
            Ok(Value::Null)
        } else {
            Err(failure())
        };
    };
    let id = body["id"].as_str().ok_or_else(failure)?.to_owned();
    let dir = folder(&data, &id)?;
    if method == "mission.propose_integration" && body["status"] == "done" {
        validate_receipt(&body, args)?;
        state
            .store
            .set_preference(&w.id, &format!("mission-integrated:{scope}"), &body)?;
        filesystem_dispatch(state, app, w, &data, "missions.clean", &json!({"id":id}))?;
        let _ = app.emit("mission:changed", json!({"conversationId":conversation}));
        return Ok(body);
    }
    if dir.join("integration.json").exists() {
        body["status"] = json!("integrating");
    } else if body["status"] == "integrating" && dir.join("recovery-state.json").exists() {
        body["status"] = json!("review");
        save(&state.store, w, &mut body)?;
    }
    match method {
        "mission.interrupt" => {
            if let Some(worker) = body["agentId"].as_str() {
                crate::agents::interrupt(&state.agents, worker)?;
            }
            visible(state, w, &body)
        }
        "mission.status" => {
            let mut result = visible(state, w, &body)?;
            result["availableModels"] =
                runtime(&state.store, &w.id, conversation)?["models"].clone();
            Ok(result)
        }
        "mission.send" => {
            if !matches!(
                body["status"].as_str(),
                Some("ready" | "review" | "running")
            ) {
                return Err(failure());
            }
            let request_id = args["requestId"]
                .as_str()
                .filter(|s| !s.is_empty() && s.len() <= 200)
                .ok_or_else(failure)?;
            let text = args["text"]
                .as_str()
                .filter(|s| !s.trim().is_empty() && s.len() <= 32768)
                .ok_or_else(failure)?;
            let images = state
                .agents
                .lock()
                .map_err(io)?
                .get(conversation)
                .map(|r| r.last_images.clone())
                .unwrap_or_default();
            let mut hash = Sha256::new();
            hash.update((text.len() as u64).to_le_bytes());
            hash.update(text.as_bytes());
            hash.update(
                serde_json::to_vec(&json!([
                    args["taskProfile"],
                    args["model"],
                    args["escalationReason"]
                ]))
                .map_err(io)?,
            );
            for image in &images {
                hash.update((image.len() as u64).to_le_bytes());
                hash.update(image.as_bytes());
            }
            let digest = format!("{:x}", hash.finalize());
            if let Some(previous) = body["requests"].get(request_id) {
                if previous != &json!(digest) && previous["digest"] != json!(digest) {
                    return Err(failure());
                }
                let mut response = visible(state, w, &body)?;
                if let Some(snapshot) = previous["decision"].as_object() {
                    for (key, value) in snapshot {
                        response[key] = value.clone();
                    }
                }
                return Ok(response);
            }
            if body["requests"].as_object().is_some_and(|m| m.len() >= 256) {
                return Err(failure());
            }
            let mut parent_runtime = runtime(&state.store, &w.id, conversation)?;
            parent_runtime["modelMetadata"] = crate::model_metadata::load(
                &data,
                &provider,
                &parent_runtime["models"],
                parent_runtime["model"].as_str().unwrap_or(""),
                crate::store::now() / 1000,
                !images.is_empty(),
            );
            let decision = select_worker_model(&body, &parent_runtime, args)?;
            let old_id = body["agentId"].as_str().map(str::to_owned);
            let mut worker_id = old_id.clone().filter(|id| {
                state
                    .agents
                    .lock()
                    .ok()
                    .is_some_and(|m| m.get(id).is_some_and(|r| r.agent.is_alive()))
            });
            if let Some(id) = &worker_id {
                if runtime(&state.store, &w.id, id)?["busy"] == true {
                    return Err(failure());
                }
            }
            let mode = parent_runtime["mode"].as_str().unwrap_or("default");
            if worker_id.is_none() {
                if state
                    .agents
                    .lock()
                    .map_err(io)?
                    .values()
                    .filter(|r| r.workspace == w.id && r.worker.is_some() && r.agent.is_alive())
                    .count()
                    >= 2
                {
                    return Err(failure());
                }
                let private = private_workspace(w, &dir)?;
                let previous = old_id
                    .as_ref()
                    .map(|id| runtime(&state.store, &w.id, id))
                    .transpose()?
                    .unwrap_or(Value::Null);
                let result = crate::agents::start_worker(
                    app,
                    &state.agents,
                    &private,
                    &provider,
                    previous["sessionId"].as_str(),
                    Some(mode),
                    &state.socket,
                    crate::agents::WorkerContext {
                        parent_id: conversation.into(),
                        owner_scope: scope.clone(),
                        mission_id: id.clone(),
                    },
                )?;
                worker_id = Some(result["id"].as_str().ok_or_else(failure)?.into());
            }
            let worker_id = worker_id.ok_or_else(failure)?;
            // Reused workers already have their catalog; avoid another provider round trip.
            if !runtime(&state.store, &w.id, &worker_id)?["models"].is_array() {
                if let Err(error) = crate::agents::models(&state.agents, &worker_id) {
                    crate::agents::close(&state.agents, &worker_id)?;
                    return Err(error);
                }
                // The callback persists the catalog without holding the agents mutex.
                let deadline = std::time::Instant::now() + std::time::Duration::from_secs(2);
                while !runtime(&state.store, &w.id, &worker_id)?["models"].is_array()
                    && std::time::Instant::now() < deadline
                {
                    std::thread::sleep(std::time::Duration::from_millis(10));
                }
            }
            if old_id.as_deref() == Some(worker_id.as_str()) {
                crate::agents::set_mode(&state.agents, &worker_id, mode)?;
            }
            if let Some(model) = decision["selectedModel"].as_str() {
                let worker_runtime = runtime(&state.store, &w.id, &worker_id)?;
                if worker_runtime["model"].as_str() != Some(model) {
                    if let Err(error) = crate::agents::set_model(&state.agents, &worker_id, model) {
                        if old_id.as_deref() != Some(worker_id.as_str()) {
                            crate::agents::close(&state.agents, &worker_id)?;
                        }
                        return Err(error);
                    }
                    let deadline = std::time::Instant::now() + std::time::Duration::from_secs(2);
                    while runtime(&state.store, &w.id, &worker_id)?["model"].as_str() != Some(model)
                    {
                        if std::time::Instant::now() >= deadline {
                            if old_id.as_deref() != Some(worker_id.as_str()) {
                                crate::agents::close(&state.agents, &worker_id)?;
                            }
                            return Err(failure());
                        }
                        std::thread::sleep(std::time::Duration::from_millis(10));
                    }
                }
            }
            for (key, value) in decision.as_object().unwrap() {
                body[key] = value.clone();
            }

            if !body["requests"].is_object() {
                body["requests"] = json!({});
            }
            body["requests"][request_id] = json!({"digest":digest,"decision":decision,
                "effectiveModel":runtime(&state.store, &w.id, &worker_id)?["model"]});
            body["agentId"] = json!(worker_id);
            body["parentAgentId"] = json!(conversation);
            body["proposed"] = json!(false);
            body["status"] = json!("running");
            body["provider"] = json!(provider);
            begin_turn(&state.store, &w.id, &worker_id)?;
            if let Err(error) = save(&state.store, w, &mut body) {
                crate::agents::close(&state.agents, &worker_id)?;
                return Err(error);
            }
            let _=state.store.record(&w.id,"activity","galeata",text.lines().next().unwrap_or(text),json!({"conversationScope":scope,"sessionId":worker_id,"parentId":conversation,"name":body["objective"],"initialPrompt":text,"tasks":[text],"status":"running","missionId":id}));
            let _ = app.emit("activity:changed", json!({"workspaceId":w.id}));
            if let Err(error) = crate::agents::send(&state.agents, &worker_id, text, &json!(images))
            {
                body["requests"].as_object_mut().unwrap().remove(request_id);
                update_runtime(&state.store, &w.id, &worker_id, |r| {
                    r["busy"] = json!(false)
                })?;
                save(&state.store, w, &mut body)?;
                return Err(error);
            }
            let _ = app.emit("mission:changed", json!({"conversationId":conversation}));
            visible(state, w, &body)
        }
        "mission.results" | "mission.propose_integration" | "mission.review" | "mission.file" => {
            if let Some(worker) = body["agentId"].as_str() {
                let live = state
                    .agents
                    .lock()
                    .map_err(io)?
                    .get(worker)
                    .is_some_and(|r| r.agent.is_alive());
                if live && runtime(&state.store, &w.id, worker)?["busy"] == true {
                    return Err(failure());
                }
                // Stop a quiescent executor before freezing results; retain its session id for corrections.
                if matches!(method, "mission.propose_integration" | "mission.review") {
                    crate::agents::close(&state.agents, worker)?;
                }
            }
            if matches!(method, "mission.propose_integration" | "mission.review")
                && body["status"] == "running"
            {
                body["status"] = json!("review");
                save(&state.store, w, &mut body)?;
            }
            let result = filesystem_dispatch(
                state,
                app,
                w,
                &data,
                if method == "mission.file" {
                    "missions.file"
                } else {
                    "missions.results"
                },
                &json!({"id":id,"path":args["path"]}),
            )?;
            if method == "mission.propose_integration" {
                let accepted_retry = dir.join("integration.json").exists()
                    && !args["resolutionId"].is_null()
                    && args["resolutionId"] == body["acceptedResolution"]["resolutionId"]
                    && args["fingerprint"] == body["acceptedResolution"]["fingerprint"];
                if !accepted_retry {
                    validate_resolution(&dir, args)?;
                }
                if !args["resolutionId"].is_null() {
                    body["acceptedResolution"] = json!({"resolutionId":args["resolutionId"],"fingerprint":args["fingerprint"]});
                }
                update_runtime(&state.store, &w.id, conversation, |r| {
                    r["pendingWorker"] = Value::Null
                })?;
                body["proposed"] = json!(true);
                save(&state.store, w, &mut body)?;
                let _ = app.emit("mission:changed", json!({"conversationId":conversation}));
                if state.store.preference(&w.id, "mission-dirty-buffers")? == true {
                    body["awaitingSave"] = json!(true);
                    body["resolutionId"] = args["resolutionId"].clone();
                    body["resolutionFingerprint"] = args["fingerprint"].clone();
                    save(&state.store, w, &mut body)?;
                    return Ok(json!({"status":"awaiting_save"}));
                }
                body["awaitingSave"] = json!(false);
                let attempts = body["integrationAttempts"].as_u64().unwrap_or(0);
                if attempts >= 3 {
                    return Ok(
                        json!({"status":"retry_limit","instruction":"Stop automatic retries. Preserve the private copy and all resolution snapshots; investigate the repeated race or unresolved semantic ambiguity before continuing."}),
                    );
                }
                body["integrationAttempts"] = json!(attempts + 1);
                save(&state.store, w, &mut body)?;
                let recovered = recover_or_rebase(&state.store, w, &dir, &mut body)?;
                if recovered.is_none() {
                    let resolution = if accepted_retry {
                        None
                    } else {
                        args["resolutionId"].as_str()
                    };
                    if let Some(blocked) = reconcile(w, &dir, resolution)? {
                        body["integrationState"] = blocked.clone();
                        save(&state.store, w, &mut body)?;
                        return Ok(blocked);
                    }
                    let result = filesystem_dispatch(
                        state,
                        app,
                        w,
                        &data,
                        "missions.results",
                        &json!({"id":id}),
                    )?;
                    let base = read_manifest(&dir.join("manifest.json"))?;
                    let private = private_workspace(w, &dir)?;
                    let all_paths = changes(&base, &scan_result(&private.root, &base)?);
                    let integrated = if all_paths.is_empty() {
                        body["status"] = json!("done");
                        save(&state.store, w, &mut body)?
                    } else {
                        filesystem_dispatch(
                            state,
                            app,
                            w,
                            &data,
                            "missions.apply",
                            &json!({
                                "id":id, "fingerprint":result["fingerprint"],
                                "paths":all_paths
                            }),
                        )?
                    };
                    body = integrated;
                }
                let integrated = recovered.unwrap_or(body);
                state.store.set_preference(
                    &w.id,
                    &format!("mission-integrated:{scope}"),
                    &integrated,
                )?;
                filesystem_dispatch(state, app, w, &data, "missions.clean", &json!({"id":id}))?;
                let _ = app.emit("mission:changed", json!({"conversationId":conversation}));
                let _ = app.emit("workspace:changed", json!({"workspaceId":w.id}));
                return Ok(integrated);
            }
            Ok(result)
        }
        "mission.apply" | "mission.recover" | "mission.abandon" if !agent => {
            if method != "mission.abandon"
                && state.store.preference(&w.id, "mission-dirty-buffers")? == true
            {
                return Err(AppError::message("MISSION_UNSAVED_BUFFERS", json!({})));
            }
            if let Some(worker) = body["agentId"].as_str() {
                if state
                    .agents
                    .lock()
                    .map_err(io)?
                    .get(worker)
                    .is_some_and(|r| r.agent.is_alive())
                {
                    return Err(failure());
                }
            }
            update_runtime(&state.store, &w.id, conversation, |r| {
                r["pendingWorker"] = Value::Null
            })?;
            let mut operation = args.clone();
            operation["id"] = json!(id);
            let result = filesystem_dispatch(
                state,
                app,
                w,
                &data,
                match method {
                    "mission.apply" => "missions.apply",
                    "mission.recover" => "missions.recover",
                    _ => "missions.clean",
                },
                &operation,
            )?;
            if result["status"] == "done" {
                filesystem_dispatch(state, app, w, &data, "missions.clean", &json!({"id":id}))?;
            }
            let _ = app.emit("mission:changed", json!({"conversationId":conversation}));
            Ok(result)
        }
        _ => Err(failure()),
    }
}

/// Resume only explicitly declared integrations that were blocked by editor buffers.
/// Caller holds files_lock, the same lock used when publishing the dirty state.
pub fn resume_after_save(state: &State, app: &AppHandle, w: &Workspace, data: &Path) -> Result<()> {
    let parents: Vec<(String, String)> = state
        .agents
        .lock()
        .map_err(io)?
        .iter()
        .filter(|(_, running)| running.workspace == w.id && running.worker.is_none())
        .map(|(id, running)| (id.clone(), running.plan_scope.clone()))
        .collect();
    for (id, scope) in parents {
        if let Some(body) = owned(&state.store, w, &scope)? {
            if body["awaitingSave"] == true {
                // Errors preserve the copy and are visible through mission.status/results.
                let outcome = conversation_dispatch(
                    state,
                    app,
                    w,
                    data,
                    "mission.propose_integration",
                    &json!({"conversationId":id,"resolutionId":body["resolutionId"],"fingerprint":body["resolutionFingerprint"]}),
                    false,
                );
                if let Some(mut pending) = owned(&state.store, w, &scope)? {
                    pending["integrationState"] = match outcome {
                        Ok(value) => value,
                        Err(error) => {
                            json!({"status":"integration_error","error":error.to_string()})
                        }
                    };
                    save(&state.store, w, &mut pending)?;
                    let status = runtime(&state.store, &w.id, &id)?;
                    if status["busy"] != true && status["awaiting"] != true {
                        let parent = state
                            .agents
                            .lock()
                            .map_err(io)?
                            .get(&id)
                            .map(|r| r.agent.clone());
                        if let Some(parent) = parent {
                            let _ = parent.send_text("[Galeata internal mission update] Saved editor buffers allowed a deferred integration retry. Read mission.status.integrationState and continue resolving any technical conflict through the executor. Do not ask the user to merge files.");
                        }
                    }
                }
            }
        }
    }
    Ok(())
}

pub fn notify_parent(
    app: &AppHandle,
    workspace: &str,
    worker_id: &str,
    context: &crate::agents::WorkerContext,
) {
    use std::sync::Arc;
    use tauri::Manager;
    let state = app.state::<Arc<State>>();
    let _ = update_runtime(&state.store, workspace, &context.parent_id, |r| {
        r["pendingWorker"] = json!(worker_id);
        r["pendingMission"] = json!(context.mission_id);
    });
    notify_pending(app, workspace, &context.parent_id);
}
pub fn notify_pending(app: &AppHandle, workspace: &str, parent_id: &str) {
    use std::{sync::Arc, time::Duration};
    use tauri::Manager;
    let state = app.state::<Arc<State>>();
    let pending = runtime(&state.store, workspace, parent_id).unwrap_or(Value::Null);
    let Some(worker) = pending["pendingWorker"].as_str().map(str::to_owned) else {
        return;
    };
    let app = app.clone();
    let workspace = workspace.to_owned();
    let parent_id = parent_id.to_owned();
    std::thread::spawn(move || {
        for _ in 0..120 {
            std::thread::sleep(Duration::from_millis(250));
            let state = app.state::<Arc<State>>();
            let status = runtime(&state.store, &workspace, &parent_id).unwrap_or(Value::Null);
            if status["pendingWorker"] != worker {
                return;
            }
            if runtime(&state.store, &workspace, &worker).unwrap_or(Value::Null)["busy"] == true {
                return;
            }
            let parent = {
                let Ok(agents) = state.agents.lock() else {
                    return;
                };
                agents
                    .get(&parent_id)
                    .filter(|r| r.agent.is_alive())
                    .map(|r| r.agent.clone())
            };
            let Some(parent) = parent else {
                return;
            };
            if status["busy"] == true || status["awaiting"] == true {
                continue;
            }
            let mut claimed = false;
            let _ = update_runtime(&state.store, &workspace, &parent_id, |r| {
                if r["pendingWorker"] == worker && r["busy"] != true && r["awaiting"] != true {
                    r["busy"] = json!(true);
                    r["pendingWorker"] = Value::Null;
                    r["pendingMission"] = Value::Null;
                    claimed = true;
                }
            });
            if claimed {
                let _=parent.send_text("[Galeata internal mission update] The isolated executor finished its turn. Continue the current user request, not a new task. Read mission.status, check its actual outcome, summarize results in the user's language and use mission.propose_integration if ready. Declare readiness with mission.propose_integration only after checking the final outcome; it integrates all changes automatically when safe.");
            }
            return;
        }
        // A later parent turn completion retries the persisted notification.
    });
}

#[cfg(test)]
#[cfg(target_os = "linux")]
mod automatic_tests {
    use super::*;
    use std::{
        collections::HashMap,
        sync::{Arc, Mutex, RwLock},
        time::{Duration, Instant},
    };
    #[test]
    #[ignore = "requires isolated GTK display and local protocol fixture"]
    fn native_automatic_mission_preserves_conversation_and_isolates_execution() {
        let temp = tempfile::tempdir().unwrap();
        let project = temp.path().join("project");
        fs::create_dir(&project).unwrap();
        fs::write(project.join("source.txt"), "original").unwrap();
        let w = Workspace::open(project.to_str().unwrap()).unwrap();
        let data = temp.path().join("data");
        fs::create_dir(&data).unwrap();
        let bin = temp.path().join("bin");
        fs::create_dir(&bin).unwrap();
        fs::copy(
            Path::new(env!("CARGO_MANIFEST_DIR")).join("../tests/fixtures/agents/mission_codex.py"),
            bin.join("codex"),
        )
        .unwrap();
        fs::set_permissions(bin.join("codex"), fs::Permissions::from_mode(0o755)).unwrap();
        let previous_path = std::env::var_os("PATH").unwrap();
        std::env::set_var(
            "PATH",
            format!("{}:{}", bin.display(), previous_path.to_string_lossy()),
        );
        let state = Arc::new(State {
            editor_context: Mutex::new(Value::Null),
            workspace: Mutex::new(Some(w.clone())),
            store: Store::open(&data.join("db.sqlite")).unwrap(),
            terminals: Arc::new(Mutex::new(HashMap::new())),
            agents: Mutex::new(HashMap::new()),
            checks: Arc::new(crate::check_runner::Runner::default()),
            socket: temp.path().join("mcp.sock"),
            watcher: Mutex::new(None),
            files_lock: Mutex::new(()),
            workspace_gate: RwLock::new(()),
        });
        let previous_xdg = std::env::var_os("XDG_DATA_HOME");
        std::env::set_var("XDG_DATA_HOME", temp.path().join("appdata"));
        let mut context = tauri::generate_context!();
        context.config_mut().app.windows.clear();
        let app = tauri::Builder::default()
            .any_thread()
            .manage(state.clone())
            .build(context)
            .unwrap();
        use tauri::Manager;
        let data = app.path().app_data_dir().unwrap();
        assert!(data.starts_with(temp.path()));
        fs::create_dir_all(&data).unwrap();
        let now = crate::store::now() / 1000;
        fs::write(data.join("model-metadata.json"), json!({"schemaVersion":1,"version":"native-fixture","models":[
            {"provider":"codex","modelId":"fake-economical","provenance":"test fixture","asOf":now-1,"expiresAt":now+3600,"capabilities":["simple","images"],"cost":{"billing":"api","currency":"TEST","unit":"token","input":1,"output":1}},
            {"provider":"codex","modelId":"fake","provenance":"test fixture","asOf":now-1,"expiresAt":now+3600,"capabilities":["simple","images"],"cost":{"billing":"api","currency":"TEST","unit":"token","input":2,"output":2}}
        ]}).to_string()).unwrap();
        crate::mcp::serve(app.handle().clone(), state.clone()).unwrap();
        let parent = crate::agents::start(
            app.handle(),
            &state.agents,
            &w,
            "codex",
            None,
            Some("default"),
            &state.socket,
        )
        .unwrap()["id"]
            .as_str()
            .unwrap()
            .to_owned();
        state.agents.lock().unwrap().get_mut(&parent).unwrap().last_images=vec!["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jp1sAAAAASUVORK5CYII=".into()];
        let call = |method: &str, mut args: Value| {
            args["conversationId"] = json!(parent);
            conversation_dispatch(&state, app.handle(), &w, &data, method, &args, true)
        };
        let socket_reply = |owner: &str, method: &str, args: Value| {
            use std::io::{BufRead, BufReader, Write};
            use std::os::unix::net::UnixStream;
            let mut socket = UnixStream::connect(&state.socket).unwrap();
            socket
                .set_read_timeout(Some(Duration::from_secs(10)))
                .unwrap();
            writeln!(socket, "{}", json!({"workspaceId":w.id,"conversationId":owner,"request":{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":method,"arguments":args}}})).unwrap();
            let mut line = String::new();
            BufReader::new(socket).read_line(&mut line).unwrap();
            let response: Value = serde_json::from_str(&line).unwrap();
            response
        };
        let socket_call = |method: &str, args: Value| {
            let response = socket_reply(&parent, method, args);
            assert_eq!(response["result"]["isError"], false, "{response}");
            serde_json::from_str::<Value>(
                response["result"]["content"][0]["text"].as_str().unwrap(),
            )
            .unwrap()
        };
        assert_eq!(call("mission.status", json!({})).unwrap(), Value::Null);
        state
            .store
            .set_preference(&w.id, "mission-dirty-buffers", &json!(true))
            .unwrap();
        assert_eq!(
            call("mission.ensure", json!({"objective":"must wait"}))
                .unwrap_err()
                .code,
            "MISSION_UNSAVED_BUFFERS"
        );
        state
            .store
            .set_preference(&w.id, "mission-dirty-buffers", &json!(false))
            .unwrap();
        let mission = call(
            "mission.ensure",
            json!({"objective":"Create a result","criteria":"Preserve original"}),
        )
        .unwrap();
        assert_eq!(
            call("mission.ensure", json!({"objective":"retry"})).unwrap()["id"],
            mission["id"]
        );
        let wait = |worker: &str| {
            let deadline = Instant::now() + Duration::from_secs(10);
            loop {
                let r = runtime(&state.store, &w.id, worker).unwrap();
                if r["turnStatus"] == "completed" && r["busy"] != true {
                    break;
                }
                assert!(Instant::now() < deadline, "{r}");
                std::thread::sleep(Duration::from_millis(20));
            }
        };
        crate::agents::models(&state.agents, &parent).unwrap();
        let deadline = Instant::now() + Duration::from_secs(5);
        while !runtime(&state.store, &w.id, &parent).unwrap()["models"].is_array() {
            assert!(Instant::now() < deadline);
            std::thread::sleep(Duration::from_millis(10));
        }
        assert_eq!(
            call("mission.status", json!({})).unwrap()["availableModels"][0]["id"],
            "fake"
        );
        assert!(call(
            "mission.send",
            json!({"requestId":"invalid-model","text":"Never sent","model":"unavailable"})
        )
        .is_err());
        let first = call(
            "mission.send",
            json!({"requestId":"first","text":"Write result"}),
        )
        .unwrap();
        let worker = first["agentId"].as_str().unwrap();
        wait(worker);
        assert_eq!(first["selectedModel"], "fake-economical");
        assert_eq!(first["modelReason"], "provider_economical");
        assert!(call(
            "mission.send",
            json!({"requestId":"first","text":"Write result","taskProfile":"complex"})
        )
        .is_err());

        let path = PathBuf::from(mission["path"].as_str().unwrap());
        assert_eq!(
            fs::read_to_string(path.join("build/effective-model")).unwrap(),
            "fake-economical"
        );

        fs::write(data.join("model-metadata.json"), "invalid refreshed source").unwrap();
        let retry = call(
            "mission.send",
            json!({"requestId":"first","text":"Write result"}),
        )
        .unwrap();
        assert_eq!(retry["modelMetadata"], first["modelMetadata"]);
        assert_eq!(fs::read_to_string(path.join("result.txt")).unwrap(), "1");
        assert_eq!(
            fs::read_to_string(path.join("build/received-images")).unwrap(),
            "1"
        );
        assert!(!project.join("result.txt").exists());
        assert_eq!(
            call(
                "mission.send",
                json!({"requestId":"first","text":"Write result"})
            )
            .unwrap()["agentId"],
            worker
        );
        assert!(call(
            "mission.send",
            json!({"requestId":"first","text":"different"})
        )
        .is_err());
        let mut refreshed: Value =
            serde_json::from_slice(&fs::read(data.join("model-metadata-cache.json")).unwrap())
                .unwrap();
        refreshed["version"] = json!("native-fixture-refreshed");
        fs::write(data.join("model-metadata.json"), refreshed.to_string()).unwrap();
        let same_request = call(
            "mission.send",
            json!({"requestId":"first","text":"Write result"}),
        )
        .unwrap();
        assert_eq!(same_request["modelMetadata"], first["modelMetadata"]);
        assert_eq!(fs::read_to_string(path.join("result.txt")).unwrap(), "1");

        let previous_session = runtime(&state.store, &w.id, worker).unwrap()["sessionId"].clone();
        crate::agents::close(&state.agents, worker).unwrap();
        let second = call(
            "mission.send",
            json!({"requestId":"correction","text":"Continue the same work"}),
        )
        .unwrap();
        assert_ne!(second["agentId"], worker);
        let worker = second["agentId"].as_str().unwrap();
        assert_eq!(second["selectedModel"], "fake-economical");
        assert_eq!(second["modelTransitions"], 0);
        assert_eq!(
            second["modelMetadata"]["version"],
            "native-fixture-refreshed"
        );
        assert_eq!(
            runtime(&state.store, &w.id, worker).unwrap()["sessionId"],
            previous_session
        );
        wait(worker);
        assert_eq!(fs::read_to_string(path.join("result.txt")).unwrap(), "2");
        assert_eq!(
            runtime(&state.store, &w.id, worker).unwrap()["model"],
            "fake-economical"
        );
        let persisted = get(&state.store, &w, mission["id"].as_str().unwrap()).unwrap();
        assert_eq!(
            persisted["requests"]["first"]["decision"]["selectedModel"],
            "fake-economical"
        );
        let third = call("mission.send", json!({"requestId":"escalation","text":"Verification failed, retry with broader reasoning","taskProfile":"complex","escalationReason":"Reported verification failed; use parent capability"})).unwrap();
        assert_eq!(third["modelTransitions"], 1);
        wait(worker);
        assert_eq!(fs::read_to_string(path.join("result.txt")).unwrap(), "3");

        assert_eq!(
            fs::read_to_string(path.join("build/effective-model")).unwrap(),
            "fake"
        );
        assert!(call("mission.send", json!({"requestId":"oscillation","text":"Never sent","model":"fake-economical","escalationReason":"retry"})).is_err());

        assert_eq!(
            crate::agents::list(&state.agents, &w.id)
                .unwrap()
                .as_array()
                .unwrap()
                .len(),
            1
        );
        let denied = conversation_dispatch(
            &state,
            app.handle(),
            &w,
            &data,
            "mission.ensure",
            &json!({"conversationId":worker,"objective":"recursive"}),
            true,
        );
        assert!(denied.is_err());
        assert_eq!(
            socket_reply(worker, "mission.propose_integration", json!({}))["result"]["isError"],
            true
        );
        assert_eq!(
            socket_reply(
                &parent,
                "mission.propose_integration",
                json!({"resolutionId":"obsolete","fingerprint":"0".repeat(64)})
            )["result"]["isError"],
            true
        );
        assert!(!project.join("result.txt").exists());

        let notice_deadline = Instant::now() + Duration::from_secs(5);
        while runtime(&state.store, &w.id, &parent).unwrap()["turnStatus"] != "completed" {
            assert!(
                Instant::now() < notice_deadline,
                "coordinator did not receive automatic completion"
            );
            std::thread::sleep(Duration::from_millis(20));
        }
        assert!(
            !project.join("result.txt").exists(),
            "turn completion must not integrate"
        );
        let mission_dir = path.parent().unwrap();
        let base = read_manifest(&mission_dir.join("manifest.json")).unwrap();
        let result = scan(&path).unwrap();
        durable_write(
            &mission_dir.join("integration.json"),
            serde_json::to_vec(
                &json!({"base":base,"result":result,"paths":changes(&base,&result)}),
            )
            .unwrap(),
        )
        .unwrap();
        fs::write(project.join("result.txt"), "3").unwrap();
        state
            .store
            .set_preference(&w.id, "mission-dirty-buffers", &json!(true))
            .unwrap();
        assert_eq!(
            socket_call("mission.propose_integration", json!({}))["status"],
            "awaiting_save"
        );
        assert!(path.exists());
        state
            .store
            .set_preference(&w.id, "mission-dirty-buffers", &json!(false))
            .unwrap();
        resume_after_save(&state, app.handle(), &w, &data).unwrap();
        assert!(
            project.join("result.txt").exists(),
            "save must resume declared integration"
        );
        let result = socket_call("mission.propose_integration", json!({}));
        assert_eq!(result["status"], "done");
        assert_eq!(
            socket_reply(
                &parent,
                "mission.propose_integration",
                json!({"resolutionId":"obsolete","fingerprint":"0".repeat(64)})
            )["result"]["isError"],
            true
        );
        assert!(project.join("result.txt").exists());
        assert!(!path.exists());
        assert_eq!(
            call("mission.propose_integration", json!({})).unwrap(),
            result
        );
        assert_eq!(call("mission.status", json!({})).unwrap(), Value::Null);
        crate::agents::stop_all(&state.agents);
        std::env::set_var("PATH", previous_path);
        match previous_xdg {
            Some(value) => std::env::set_var("XDG_DATA_HOME", value),
            None => std::env::remove_var("XDG_DATA_HOME"),
        };
    }
}
