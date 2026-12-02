//! Exercises the production Unix socket, JSON-RPC dispatcher and real handlers.
//! No provider CLI, credentials, remote repository or crash reporter is started.
use super::*;
use crate::{check_runner, store::Store, workspace, workspace::Workspace};
use std::{
    collections::{BTreeSet, HashMap},
    fs,
    io::{BufRead, BufReader, Write},
    os::unix::{fs::PermissionsExt, net::UnixStream},
    path::Path,
    sync::{Mutex, RwLock},
    time::Duration,
};
use tauri::Listener;

fn rpc(socket: &Path, workspace: &str, request: Value) -> Value {
    let mut stream = UnixStream::connect(socket).unwrap();
    stream
        .set_read_timeout(Some(Duration::from_secs(10)))
        .unwrap();
    stream
        .set_write_timeout(Some(Duration::from_secs(5)))
        .unwrap();
    writeln!(
        stream,
        "{}",
        json!({"workspaceId":workspace,"request":request})
    )
    .unwrap();
    let mut line = String::new();
    BufReader::new(stream).read_line(&mut line).unwrap();
    serde_json::from_str(&line).unwrap()
}

fn call(socket: &Path, workspace: &str, name: &str, args: Value) -> Value {
    let reply = rpc(
        socket,
        workspace,
        json!({"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":name,"arguments":args}}),
    );
    assert!(reply.get("error").is_none(), "{name}: {reply}");
    assert_eq!(reply["result"]["isError"], false, "{name}: {reply}");
    serde_json::from_str(reply["result"]["content"][0]["text"].as_str().unwrap()).unwrap()
}

#[test]
#[ignore = "requires an isolated GTK display: xvfb-run -a dbus-run-session -- cargo test --lib native_mcp_socket -- --ignored --test-threads=1"]
fn native_mcp_socket_exercises_all_tools_and_access_boundaries() {
    let fixture = tempfile::tempdir().unwrap();
    let project = fixture.path().join("project");
    fs::create_dir(&project).unwrap();
    fs::write(project.join("README.md"), "before\n").unwrap();
    fs::write(project.join("AGENTS.md"), "Fixture instructions\n").unwrap();
    for args in [
        vec!["init", "-q"],
        vec!["add", "README.md", "AGENTS.md"],
        vec![
            "-c",
            "user.name=Fixture",
            "-c",
            "user.email=fixture@example.invalid",
            "-c",
            "commit.gpgsign=false",
            "-c",
            "core.hooksPath=/dev/null",
            "commit",
            "-qm",
            "Fixture",
        ],
    ] {
        workspace::run(
            &project,
            "git",
            &args,
            &[0],
            Duration::from_secs(10),
            64 * 1024,
        )
        .unwrap();
    }
    fs::write(project.join("README.md"), "after native MCP fixture\n").unwrap();
    fs::write(fixture.path().join("outside.txt"), "outside sentinel\n").unwrap();
    std::os::unix::fs::symlink(
        fixture.path().join("outside.txt"),
        project.join("escape.txt"),
    )
    .unwrap();
    let w = Workspace::open(project.to_str().unwrap()).unwrap();
    let state = Arc::new(State {
        editor_context: Mutex::new(Value::Null),
        workspace: Mutex::new(Some(w.clone())),
        store: Store::open(&fixture.path().join("test.sqlite")).unwrap(),
        terminals: Arc::new(Mutex::new(HashMap::new())),
        agents: Mutex::new(HashMap::new()),
        checks: Arc::new(check_runner::Runner::default()),
        socket: fixture.path().join("mcp.sock"),
        watcher: Mutex::new(None),
        files_lock: Mutex::new(()),
        workspace_gate: RwLock::new(()),
    });
    // Build the actual Tauri runtime without windows or the production setup hook.
    let mut context = tauri::generate_context!();
    context.config_mut().app.windows.clear();
    let app = tauri::Builder::default()
        .any_thread()
        .build(context)
        .unwrap();
    let presented = Arc::new(Mutex::new(Vec::<Value>::new()));
    let events = Arc::clone(&presented);
    app.listen("ui:request", move |event| {
        events
            .lock()
            .unwrap()
            .push(serde_json::from_str(event.payload()).unwrap());
    });
    serve(app.handle().clone(), Arc::clone(&state)).unwrap();
    assert_eq!(
        fs::metadata(&state.socket).unwrap().permissions().mode() & 0o777,
        0o600
    );
    use galeata_agent_protocol::{Agent, Claude, Launch};
    let script = fixture.path().join("memory-agent.py");
    fs::write(&script, r#"
import json, socket, sys
from pathlib import Path
sock, workspace, target, out, write = sys.argv[1:]
capture = Path(out)
for line in sys.stdin:
    message = json.loads(line)
    if message.get('type') != 'user':
        continue
    with capture.open('a') as f:
        f.write(line)
    if write == 'yes':
        with socket.socket(socket.AF_UNIX) as conn:
            conn.connect(sock)
            conn.sendall((json.dumps(dict(workspaceId=workspace, conversationId=target,
                request=dict(id=1, method='tools/call', params=dict(name='project_memory.remember',
                    arguments=dict(key='testing', text='Testing uses focused smoke checks'))))) + '\n').encode())
            capture.with_suffix('.reply').write_bytes(conn.makefile('rb').readline())
"#).unwrap();
    let launch = |id: &str, target: &str, write: bool, worker| {
        let capture = fixture.path().join(format!("{id}.jsonl"));
        let args = vec![
            script.display().to_string(),
            state.socket.display().to_string(),
            w.id.clone(),
            target.to_owned(),
            capture.display().to_string(),
            if write { "yes" } else { "no" }.to_owned(),
        ];
        let agent = Agent::spawn(
            Launch::new("python3", args, &project),
            Box::new(Claude::new(project.to_str().unwrap())),
            Arc::new(|_| {}),
        )
        .unwrap();
        state.agents.lock().unwrap().insert(
            id.to_owned(),
            crate::agents::Running {
                worker,
                last_images: Vec::new(),
                agent,
                provider: "claude".into(),
                workspace: w.id.clone(),
                root: project.clone(),
                plan_scope: format!("{}:conversation:{id}", w.id),
            },
        );
        capture
    };
    let wait = |path: &Path| {
        for _ in 0..200 {
            if let Ok(value) = fs::read_to_string(path) {
                if value.ends_with('\n') {
                    return value;
                }
            }
            std::thread::sleep(Duration::from_millis(10));
        }
        panic!("No response at {}", path.display());
    };
    let pilot = launch("memory-pilot", "memory-pilot", true, None);
    let worker = launch(
        "memory-worker",
        "memory-pilot",
        true,
        Some(crate::agents::WorkerContext {
            parent_id: "memory-pilot".into(),
            owner_scope: "scope".into(),
            mission_id: "mission".into(),
        }),
    );
    state
        .dispatch(
            app.handle(),
            "agent.send",
            json!({"id":"memory-worker","text":"Testing"}),
            false,
        )
        .unwrap();
    let denied: Value = serde_json::from_str(&wait(&worker.with_extension("reply"))).unwrap();
    assert_eq!(denied["result"]["isError"], true, "{denied}");
    assert!(state
        .store
        .preference(&w.id, "project-memory-auto")
        .unwrap()
        .is_null());
    state
        .dispatch(
            app.handle(),
            "agent.send",
            json!({"id":"memory-pilot","text":"Testing must use focused smoke checks"}),
            false,
        )
        .unwrap();
    let saved: Value = serde_json::from_str(&wait(&pilot.with_extension("reply"))).unwrap();
    assert_eq!(saved["result"]["isError"], false, "{saved}");
    let later = launch("memory-later", "memory-later", false, None);
    state
        .dispatch(
            app.handle(),
            "agent.send",
            json!({"id":"memory-later","text":"Update the testing suite"}),
            false,
        )
        .unwrap();
    let recall = wait(&later);
    assert_eq!(recall.lines().count(), 1);
    assert!(
        recall.contains("Testing uses focused smoke checks"),
        "{recall}"
    );
    assert!(recall.contains("conversation:memory-pilot"), "{recall}");
    for id in ["memory-pilot", "memory-worker", "memory-later"] {
        crate::agents::close(&state.agents, id).unwrap();
    }
    let initialize = rpc(
        &state.socket,
        &w.id,
        json!({"id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18"}}),
    );
    assert_eq!(initialize["result"]["protocolVersion"], "2025-06-18");
    let listed = rpc(&state.socket, &w.id, json!({"id":1,"method":"tools/list"}));
    let send = listed["result"]["tools"]
        .as_array()
        .unwrap()
        .iter()
        .find(|tool| tool["name"] == "mission.send")
        .unwrap();
    assert_eq!(send["inputSchema"]["additionalProperties"], false);
    assert_eq!(
        send["inputSchema"]["properties"]["taskProfile"]["enum"],
        json!(["simple", "complex", "parent"])
    );
    assert_eq!(send["inputSchema"]["properties"]["model"]["type"], "string");
    assert_eq!(
        send["inputSchema"]["properties"]["escalationReason"]["maxLength"],
        2000
    );
    assert_eq!(
        send["annotations"],
        json!({"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true})
    );
    let integration = listed["result"]["tools"]
        .as_array()
        .unwrap()
        .iter()
        .find(|tool| tool["name"] == "mission.propose_integration")
        .unwrap();
    assert_eq!(integration["annotations"]["readOnlyHint"], false);
    assert_eq!(integration["annotations"]["destructiveHint"], true);
    assert_eq!(integration["inputSchema"]["additionalProperties"], false);
    assert_eq!(
        integration["inputSchema"]["properties"]["resolutionId"]["type"],
        "string"
    );
    assert_eq!(
        integration["inputSchema"]["properties"]["fingerprint"]["minLength"],
        64
    );
    for args in [
        json!({"resolutionId":17}),
        json!({"fingerprint":"stale"}),
        json!({"unknown":true}),
    ] {
        let rejected = rpc(
            &state.socket,
            &w.id,
            json!({"id":1,"method":"tools/call","params":{"name":"mission.propose_integration","arguments":args}}),
        );
        assert_eq!(rejected["result"]["isError"], true);
    }
    let names: BTreeSet<_> = listed["result"]["tools"]
        .as_array()
        .unwrap()
        .iter()
        .map(|tool| tool["name"].as_str().unwrap())
        .collect();
    let exercised = BTreeSet::from([
        "project_memory.remember",
        "mission.interrupt",
        "mission.ensure",
        "mission.send",
        "mission.status",
        "mission.results",
        "mission.propose_integration",
        "checks.status",
        "checks.output",
        "activity.list",
        "session.get_handoff",
        "editor.get_context",
        "plan.patch",
        "activity.claim_files",
        "activity.release_files",
        "activity.list_claims",
        "code.symbols",
        "code.definition",
        "code.references",
        "code.diagnostics",
        "workspace.search_files",
        "workspace.search_text",
        "workspace.get_context",
        "git.get_status",
        "git.get_diff",
        "plan.get",
        "plan.set",
        "plan.update_step",
        "plan.propose_change",
        "activity.report",
        "verification.record",
        "session.save_handoff",
        "ui.open_file",
        "ui.show_diff",
    ]);
    assert_eq!(
        names, exercised,
        "Add a real handler exercise for every new tool"
    );
    for arguments in [
        json!({"key":"tests","text":"Use local tests"}),
        json!({"key":"tests","text":"Use local tests","source":"forged"}),
    ] {
        let reply = rpc(
            &state.socket,
            &w.id,
            json!({"id":1,"method":"tools/call","params":{"name":"project_memory.remember","arguments":arguments}}),
        );
        assert_eq!(reply["result"]["isError"], true, "{reply}");
    }
    assert_eq!(
        state
            .store
            .preference(&w.id, "project-memory-auto")
            .unwrap()
            .as_object()
            .unwrap()
            .len(),
        1
    );
    for (name, args) in [
        ("mission.ensure", json!({"objective":"must be scoped"})),
        (
            "mission.send",
            json!({"requestId":"one","text":"must be scoped"}),
        ),
        ("mission.interrupt", json!({})),
        ("mission.status", json!({})),
        ("mission.results", json!({})),
        ("mission.propose_integration", json!({})),
    ] {
        let denied = rpc(
            &state.socket,
            &w.id,
            json!({"id":1,"method":"tools/call","params":{"name":name,"arguments":args}}),
        );
        assert_eq!(denied["result"]["isError"], true, "{name}: {denied}");
    }
    let tool = |name: &str, args| call(&state.socket, &w.id, name, args);
    let index_before = fs::read(project.join(".git/index")).unwrap();
    assert_eq!(
        tool("workspace.search_files", json!({"query":"README"}))["items"][0]["path"],
        "README.md"
    );
    assert_eq!(
        tool(
            "workspace.search_text",
            json!({"query":"native MCP fixture"})
        )["items"][0]["line"],
        1
    );
    let context = tool("workspace.get_context", json!({}));
    assert_eq!(context["workspace"]["id"], w.id);
    assert_eq!(
        context["instructions"][0]["content"],
        "Fixture instructions\n"
    );
    assert_eq!(tool("git.get_status", json!({}))["isRepo"], true);
    let diff = tool("git.get_diff", json!({"path":"README.md"}));
    assert_eq!(diff["original"], "before\n");
    assert_eq!(diff["modified"], "after native MCP fixture\n");
    assert_eq!(fs::read(project.join(".git/index")).unwrap(), index_before);
    assert_eq!(tool("plan.get", json!({}))["revision"], 0);
    assert!(state
        .store
        .events(&w.id)
        .unwrap()
        .as_array()
        .unwrap()
        .is_empty());

    let plan = tool(
        "plan.set",
        json!({"revision":0,"objective":"Fixture objective","document":"Fixture document","steps":[{"id":"check","title":"Check fixture"}]}),
    );
    assert_eq!(plan["revision"], 1);
    let plan = tool(
        "plan.update_step",
        json!({"revision":1,"id":"check","status":"done","note":"Checked"}),
    );
    assert_eq!(plan["revision"], 2);
    assert_eq!(plan["steps"][0]["status"], "done");
    assert_eq!(
        Store::open(&fixture.path().join("test.sqlite"))
            .unwrap()
            .plan(&w.id)
            .unwrap(),
        plan
    );
    let events_before = state.store.events(&w.id).unwrap();
    let conflict = rpc(
        &state.socket,
        &w.id,
        json!({"id":1,"method":"tools/call","params":{"name":"plan.update_step","arguments":{"revision":1,"id":"check","status":"pending"}}}),
    );
    assert_eq!(conflict["result"]["isError"], true);
    assert!(conflict["result"]["content"][0]["text"]
        .as_str()
        .unwrap()
        .starts_with("REVISION_CONFLICT:"));
    assert_eq!(state.store.plan(&w.id).unwrap(), plan);
    assert_eq!(state.store.events(&w.id).unwrap(), events_before);

    let proposal = tool(
        "plan.propose_change",
        json!({"revision":2,"objective":"Proposed objective","reason":"Fixture","steps":[]}),
    );
    assert_eq!(proposal["kind"], "proposal");
    assert_eq!(state.store.plan(&w.id).unwrap(), plan);
    let activity = tool(
        "activity.report",
        json!({"message":"Fixture activity","sessionId":"fixture","status":"done"}),
    );
    assert_eq!(activity["kind"], "activity");
    let verification = tool(
        "verification.record",
        json!({"message":"Fixture verification","command":"fixture","exitCode":0}),
    );
    assert_eq!(verification["kind"], "verification");
    assert_eq!(verification["data"]["provenance"], "agent_reported");
    let handoff = tool(
        "session.save_handoff",
        json!({"message":"Fixture handoff","sessionId":"fixture","nextAction":"Finish"}),
    );
    assert_eq!(handoff["kind"], "handoff");
    let persisted = state.store.events(&w.id).unwrap();
    for event in [&proposal, &activity, &verification, &handoff] {
        assert!(persisted.as_array().unwrap().contains(event));
    }
    assert_eq!(
        tool("ui.open_file", json!({"path":"README.md"}))["presented"],
        true
    );
    assert_eq!(
        tool("ui.show_diff", json!({"path":"README.md"}))["presented"],
        true
    );
    let events = presented.lock().unwrap();
    assert_eq!(events.len(), 2);
    assert_eq!(events[0]["method"], "ui.open_file");
    assert_eq!(events[1]["method"], "ui.show_diff");
    drop(events);

    for name in [
        "workspace.write",
        "workspace.delete",
        "git.mutate",
        "terminal.start",
        "remote.connect",
        "verification.run",
    ] {
        let denied = rpc(
            &state.socket,
            &w.id,
            json!({"id":1,"method":"tools/call","params":{"name":name,"arguments":{}}}),
        );
        assert_eq!(denied["error"]["code"], -32602, "{name}: {denied}");
        assert!(
            state
                .dispatch(app.handle(), name, json!({}), true)
                .unwrap_err()
                .starts_with("Unknown or unauthorized action: "),
            "{name}"
        );
    }
    for path in ["../outside.txt", ".git/config", "escape.txt"] {
        let denied = rpc(
            &state.socket,
            &w.id,
            json!({"id":1,"method":"tools/call","params":{"name":"ui.open_file","arguments":{"path":path}}}),
        );
        assert_eq!(denied["result"]["isError"], true, "{path}: {denied}");
    }
    assert_eq!(presented.lock().unwrap().len(), 2);
    let wrong_workspace = rpc(
        &state.socket,
        "another-project",
        json!({"id":1,"method":"tools/call","params":{"name":"plan.get"}}),
    );
    assert_eq!(wrong_workspace["error"]["code"], -32001);
    assert!(wrong_workspace["error"]["message"]
        .as_str()
        .unwrap()
        .starts_with("WORKSPACE_CHANGED:"));
    assert_eq!(
        fs::read_to_string(fixture.path().join("outside.txt")).unwrap(),
        "outside sentinel\n"
    );
    assert_eq!(
        fs::read_to_string(project.join("README.md")).unwrap(),
        "after native MCP fixture\n"
    );

    // Real queries over persisted check history; the MCP cannot start a check.
    state.store.save_check_run("fixture-run", &w.id, &json!({"id":"fixture-run","workspace":w.id,"createdAt":1,"epoch":"fixture-epoch","revision":0,"jobs":[{"check":{"id":"fixture-check","name":"Fixture","program":"true","args":[],"cwd":"","timeout":1,"origin":"fixture","category":"Tests"},"status":"passed","output":"fixture check output","startedAt":1,"finishedAt":2,"exitCode":0,"message":"Fixture"}]})).unwrap();
    assert_eq!(tool("checks.status", json!({}))[0]["stale"], true);
    assert_eq!(
        tool(
            "checks.output",
            json!({"id":"fixture-run","checkId":"fixture-check"})
        ),
        "fixture check output"
    );
    assert_eq!(tool("session.get_handoff", json!({}))["id"], handoff["id"]);
    assert_eq!(
        tool("activity.list", json!({"kind":"handoff","limit":1}))["items"][0]["id"],
        handoff["id"]
    );
    assert!(tool("session.get_handoff", json!({"sessionId":"absent"})).is_null());
    let patched = tool(
        "plan.patch",
        json!({"revision":2,"operations":[{"op":"add","id":"new","title":"New"},{"op":"update","id":"check","title":"Renamed"},{"op":"move","id":"new","beforeId":"check"}]}),
    );
    assert_eq!(patched["steps"][0]["id"], "new");
    assert_eq!(patched["steps"][1]["status"], "done");
    assert_eq!(
        tool(
            "plan.patch",
            json!({"revision":3,"operations":[{"op":"remove","id":"new"}]})
        )["steps"][0]["title"],
        "Renamed"
    );
    let claim = tool(
        "activity.claim_files",
        json!({"sessionId":"fixture","paths":["README.md"],"ttlSeconds":30}),
    );
    assert_eq!(
        tool("activity.list_claims", json!({}))["items"][0]["path"],
        "README.md"
    );
    tool(
        "activity.claim_files",
        json!({"sessionId":"fixture","paths":["README.md"],"claimId":claim["claimId"],"ttlSeconds":60}),
    );
    let denied = rpc(
        &state.socket,
        &w.id,
        json!({"id":1,"method":"tools/call","params":{"name":"activity.claim_files","arguments":{"sessionId":"other","paths":["README.md"]}}}),
    );
    assert_eq!(denied["result"]["isError"], true);
    tool(
        "activity.release_files",
        json!({"sessionId":"fixture","paths":["README.md"],"claimId":claim["claimId"]}),
    );
    assert!(tool("activity.list_claims", json!({}))["items"]
        .as_array()
        .unwrap()
        .is_empty());
    assert_eq!(tool("editor.get_context", json!({}))["shared"], false);
    state
        .dispatch(
            app.handle(),
            "editor.sharing.set",
            json!({"editor":true,"semantic":true}),
            false,
        )
        .unwrap();
    state.dispatch(app.handle(),"editor.publish_context",json!({"snapshot":{"activePath":"README.md","buffers":[{"path":"README.md","language":"markdown","dirty":true,"content":"UNSAVED","truncated":false}],"selection":{"path":"README.md","text":"UNSAVED"}}}),false).unwrap();
    assert!(tool("editor.get_context", json!({}))["buffers"][0]
        .get("content")
        .is_none());
    assert!(tool("editor.get_context", json!({}))["selection"]
        .get("text")
        .is_none());
    assert_eq!(
        tool("editor.get_context", json!({"includeContent":true}))["buffers"][0]["content"],
        "UNSAVED"
    );
    assert!(state
        .dispatch(
            app.handle(),
            "editor.sharing.set",
            json!({"editor":true}),
            true
        )
        .is_err());

    // Configured fixture speaks the real LSP framing; production transport and
    // normalization are exercised without installing or contacting a provider.
    let script = fixture.path().join("lsp.py");
    fs::write(&script,r#"
import json, sys
uri = None
def send(value):
    data=json.dumps(value).encode()
    sys.stdout.buffer.write(('Content-Length: %d\r\n\r\n' % len(data)).encode()+data)
    sys.stdout.buffer.flush()
while True:
    headers={}
    while True:
        line=sys.stdin.buffer.readline()
        if not line: sys.exit(0)
        if line==b'\r\n': break
        key,value=line.decode().split(':',1); headers[key.lower()]=value.strip()
    message=json.loads(sys.stdin.buffer.read(int(headers['content-length'])))
    method=message['method']
    if method=='textDocument/didOpen':
        uri=message['params']['textDocument']['uri']
        send({'jsonrpc':'2.0','method':'textDocument/publishDiagnostics','params':{'uri':uri,'diagnostics':[{'range':{'start':{'line':0,'character':0},'end':{'line':0,'character':1}},'severity':2,'message':'fixture diagnostic'}]}})
    if 'id' not in message: continue
    location={'uri':uri,'range':{'start':{'line':0,'character':0},'end':{'line':0,'character':1}}}
    if method=='initialize': result={'capabilities':{'definitionProvider':True,'referencesProvider':True,'documentSymbolProvider':True,'workspaceSymbolProvider':True}}
    elif method=='textDocument/definition': result=location
    elif method=='textDocument/references': result=[location,{'uri':'file:///outside/private.py','range':location['range']}]
    elif method=='textDocument/documentSymbol': result=[{'name':'fixture_symbol','kind':12,'range':location['range']}]
    elif method=='workspace/symbol': result=[{'name':'fixture_symbol','kind':12,'location':location}]
    else: result=None
    send({'jsonrpc':'2.0','id':message['id'],'result':result})
"#).unwrap();
    fs::write(project.join("sample.py"), "fixture_symbol = 1\n").unwrap();
    state
        .store
        .set_preference(
            &w.id,
            "languages",
            &json!({"python":{"command":"python3","args":[script.to_str().unwrap()]}}),
        )
        .unwrap();
    assert_eq!(
        tool("code.symbols", json!({"path":"sample.py"}))["items"][0]["name"],
        "fixture_symbol"
    );
    assert_eq!(
        tool(
            "code.symbols",
            json!({"path":"sample.py","query":"fixture"})
        )["items"][0]["path"],
        "sample.py"
    );
    assert_eq!(
        tool(
            "code.definition",
            json!({"path":"sample.py","line":1,"column":1})
        )["items"][0]["path"],
        "sample.py"
    );
    assert_eq!(
        tool(
            "code.references",
            json!({"path":"sample.py","line":1,"column":1})
        )["items"]
            .as_array()
            .unwrap()
            .len(),
        1
    );
    let mut diagnostics = tool("code.diagnostics", json!({"path":"sample.py"}));
    for _ in 0..20 {
        if !diagnostics["items"].as_array().unwrap().is_empty() {
            break;
        }
        std::thread::sleep(Duration::from_millis(25));
        diagnostics = tool("code.diagnostics", json!({"path":"sample.py"}));
    }
    assert_eq!(diagnostics["items"][0]["message"], "fixture diagnostic");
    state
        .dispatch(
            app.handle(),
            "editor.sharing.set",
            json!({"editor":false,"semantic":false}),
            false,
        )
        .unwrap();
    assert_eq!(
        tool("editor.get_context", json!({"includeContent":true}))["shared"],
        false
    );
    let denied = rpc(
        &state.socket,
        &w.id,
        json!({"id":1,"method":"tools/call","params":{"name":"code.symbols","arguments":{"path":"sample.py"}}}),
    );
    assert_eq!(denied["result"]["isError"], true);
    crate::language::stop_agent_servers(&w.id);

    fs::remove_file(&state.socket).unwrap();
}
