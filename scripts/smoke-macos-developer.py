#!/usr/bin/env python3
"""Exercise the actual developer .app on a disposable native macOS runner."""
import hashlib
import json
import os
from pathlib import Path
import stat
import subprocess
import sys
import tempfile
import time

def run(*args, **kwargs):
    return subprocess.run(args, check=True, text=True, capture_output=True, timeout=30, **kwargs)

def wait_for(predicate, seconds=30):
    end = time.monotonic() + seconds
    while time.monotonic() < end:
        result = predicate()
        if result:
            return result
        time.sleep(0.25)
    raise RuntimeError("Timed out waiting for packaged app")

def rpc(bridge, endpoint, workspace, name, args):
    request = json.dumps({"jsonrpc": "2.0", "id": 1, "method": "tools/call",
                          "params": {"name": name, "arguments": args}})
    result = run(str(bridge), "--socket", str(endpoint), "--workspace", workspace,
                 input=request + "\n")
    return json.loads(result.stdout)

def main(app):
    assert sys.platform == "darwin" and os.uname().machine == "arm64"
    app = app.resolve()
    binary = app / "Contents/MacOS/galeata"
    bridge = app / "Contents/Resources/galeata-mcp"
    for executable in (binary, bridge):
        assert executable.is_file() and os.access(executable, os.X_OK), executable
        assert run("/usr/bin/lipo", "-archs", str(executable)).stdout.strip() == "arm64"
    data = Path.home() / "Library/Application Support/dev.olivierlb.galeata"
    with tempfile.TemporaryDirectory(prefix="galeata-macos-smoke-") as temp:
        project = Path(temp).resolve() / "fixture"
        project.mkdir()
        (project / "fixture.txt").write_text("unchanged\n")
        run("git", "-C", str(project), "init", "-q")
        workspace = hashlib.sha256(str(project).encode()).hexdigest()
        existing = set(Path("/tmp").glob("galeata-*/mcp.sock"))
        old_logs = set((data / "diagnostics").glob("runtime-*.log"))
        # Launch Services (same path as Finder), not a direct executable with a shell's PATH.
        run("/usr/bin/open", "-n", "-a", str(app), "--args", "--project", str(project))
        endpoint = None
        pid = None
        try:
            endpoint = wait_for(lambda: next(iter(set(Path("/tmp").glob("galeata-*/mcp.sock")) - existing), None))
            assert stat.S_IMODE(endpoint.parent.stat().st_mode) == 0o700
            assert stat.S_IMODE(endpoint.stat().st_mode) == 0o600
            log = wait_for(lambda: next(iter(set((data / "diagnostics").glob("runtime-*.log")) - old_logs), None))
            pid = int(log.stem.removeprefix("runtime-"))
            # Never signal a PID that doesn't belong to the just-launched app.
            command = run("/bin/ps", "-p", str(pid), "-o", "comm=").stdout.strip()
            assert command == str(binary), command
            wait_for(lambda: "dom-ready" in log.read_text())
            def context():
                result = rpc(bridge, endpoint, workspace, "workspace.get_context", {})
                if result.get("result", {}).get("isError") is False:
                    return result
            wait_for(context)
            # First-open layout compatibility is exercised by the real frontend.
            # Diagnostics record failures but not every successful fast request.
            time.sleep(2)
            assert not any("preferences.get" in line and "ok=false" in line
                           for line in log.read_text().splitlines()), "first workspace layout request failed"
            assert rpc(bridge, endpoint, "wrong-workspace", "workspace.get_context", {}).get("error")
            status = rpc(bridge, endpoint, workspace, "git.get_status", {})
            assert status.get("result", {}).get("isError") is False, status
            # A process outside the trusted running agent tree cannot write memory.
            denied = rpc(bridge, endpoint, workspace, "project_memory.remember", {"key": "fixture", "text": "deny"})
            assert denied.get("result", {}).get("isError") is True, denied
            assert (project / "fixture.txt").read_text() == "unchanged\n"
            print("PASS arm64 app + bridge, Launch Services start, WKWebView IPC, scoped MCP and Git")
        finally:
            if pid is not None:
                command = run("/bin/ps", "-p", str(pid), "-o", "comm=").stdout.strip()
                if command == str(binary):
                    # NSRunningApplication sends a normal quit request to this PID
                    # without scripting System Events or requesting Accessibility.
                    run("/usr/bin/osascript", "-l", "JavaScript", "-e", f"ObjC.import('AppKit'); $.NSRunningApplication.runningApplicationWithProcessIdentifier({pid}).terminate")
            if endpoint is not None:
                wait_for(lambda: not endpoint.exists())

if __name__ == "__main__":
    main(Path(sys.argv[1]))
