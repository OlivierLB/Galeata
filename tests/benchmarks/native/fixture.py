#!/usr/bin/env python3
"""Synthetic Codex app-server: fixed traffic, no network, no credentials."""
import hashlib
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

COUNT = 64
PAYLOAD = 256


def emit(value):
    print(json.dumps(value), flush=True)


def mark(name, value):
    root = Path(os.environ['BENCH_FIXTURE_EVENTS'])
    path = root / (name + '.json')
    tmp = path.with_suffix('.tmp')
    tmp.write_text(json.dumps(value))
    tmp.replace(path)


def mcp(name, args):
    # Use the bridge and scope that the app itself supplied to this real child.
    options = dict(a.split('=', 1) for a in sys.argv[1:] if a.startswith('mcp_servers.galeata.') and '=' in a)
    command = json.loads(options['mcp_servers.galeata.command'])
    arguments = json.loads(options['mcp_servers.galeata.args'])
    req = {'jsonrpc': '2.0', 'id': 1, 'method': 'tools/call', 'params': {'name': name, 'arguments': args}}
    start = time.monotonic_ns()
    run = subprocess.run([command, *arguments], input=json.dumps(req)+'\n', text=True, capture_output=True, timeout=40, check=True)
    reply = json.loads(run.stdout)
    assert reply['result']['isError'] is False, reply
    return json.loads(reply['result']['content'][0]['text']), (time.monotonic_ns()-start)/1e6


def main():
    if '--version' in sys.argv:
        print('codex-cli 0.172.0-bench-fixture')
        return
    thread = f'00000000-0000-4000-8000-{os.getpid():012d}'
    for line in sys.stdin:
        msg = json.loads(line)
        method = msg.get('method')
        if 'id' not in msg:
            continue
        rid = msg['id']
        params = msg.get('params', {})
        if method == 'initialize':
            emit({'id': rid, 'result': {'userAgent': 'galeata-bench-fixture'}})
        elif method in ('thread/start', 'thread/resume'):
            thread = params.get('threadId', thread)
            if method == 'thread/resume':
                assert re.fullmatch(r'00000000-0000-4000-8000-[0-9]{12}', thread), 'unexpected synthetic session'
                mark(f'resume-{thread}-{os.getpid()}', {'thread':thread,'pid':os.getpid()})
            emit({'id': rid, 'result': {'thread': {'id': thread, 'turns': [], 'model': 'fake'}, 'model': 'fake'}})
        elif method == 'model/list':
            emit({'id': rid, 'result': {'data': [{'id': 'fake', 'model': 'fake', 'displayName': 'Fixture', 'description': 'Synthetic', 'isDefault': True, 'supportedReasoningEfforts': []}], 'nextCursor': None}})
        elif method == 'turn/start':
            prompt = json.dumps(params.get('input', []))
            role = next((x for x in ('BENCH_STREAM_A', 'BENCH_STREAM_B', 'BENCH_MISSION') if x in prompt), None)
            if role is None:
                match = re.search(r'\bBENCH_SOAK_[0-9]{3}\b', prompt)
                role = match.group(0) if match else None
            assert role, 'unexpected synthetic prompt'
            turn = f'{thread}-{rid}'
            emit({'id': rid, 'result': {'turn': {'id': turn}}})
            emit({'method': 'turn/started', 'params': {'threadId': thread, 'turn': {'id': turn, 'status': 'inProgress'}}})
            start_ns = time.monotonic_ns()
            mark(role+'-start', {'ns': start_ns, 'pid': os.getpid(), 'thread':thread})
            if role == 'BENCH_MISSION':
                result, ms = mcp('mission.ensure', {'objective': 'Synthetic benchmark', 'criteria': 'Do not change original'})
                working = Path(result['path'])
                assert result['status'] == 'ready' and working.is_dir() and working != Path.cwd()
                assert not working.is_relative_to(Path.cwd())
                def inventory(root):
                    return {str(p.relative_to(root)): hashlib.sha256(p.read_bytes()).hexdigest() for p in root.rglob('*') if p.is_file() and '.git' not in p.relative_to(root).parts}
                original=inventory(Path.cwd()); copied=inventory(working)
                assert original == copied, 'mission copy differs from synthetic source'
                mark(role+'-result', {'ms': ms, 'status': result['status'], 'copy_files': len(copied), 'copy_bytes': sum(p.stat().st_size for p in working.rglob('*') if p.is_file()), 'copy_sha256': hashlib.sha256(json.dumps(copied,sort_keys=True).encode()).hexdigest()})
                count = 1
            elif role.startswith('BENCH_SOAK_'):
                count = COUNT
            else:
                # Guarantee both independent native agent streams overlap. Fail if the second never starts.
                other = 'BENCH_STREAM_B' if role.endswith('_A') else 'BENCH_STREAM_A'
                deadline = time.monotonic()+15
                while not (Path(os.environ['BENCH_FIXTURE_EVENTS'])/(other+'-start.json')).exists():
                    if time.monotonic() > deadline:
                        raise RuntimeError('second stream never started')
                    time.sleep(.025)
                count = COUNT
            digest = hashlib.sha256()
            for i in range(count):
                # Use distinct fixed-size finalized messages; no stochastic generation.
                prefix = f'{role}_FRAME_{i:03d} '
                text = prefix + 'x'*(PAYLOAD-len(prefix))
                digest.update(text.encode())
                emit({'method':'item/completed','params':{'threadId':thread,'turnId':turn,'item':{'id':f'{role}-{i}', 'type':'agentMessage','text':text}}})
                time.sleep(.005)
            end_ns = time.monotonic_ns()
            emit({'method':'turn/completed','params':{'threadId':thread,'turn':{'id':turn,'status':'completed','items':[]}}})
            mark(role+'-end', {'ns':end_ns,'count':count,'bytes':count*PAYLOAD,'sha256':digest.hexdigest(),'final':f'{role}_FRAME_{count-1:03d}'})
        else:
            emit({'id':rid,'result':{}})

if __name__ == '__main__':
    main()
