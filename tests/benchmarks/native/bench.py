#!/usr/bin/env python3
"""Opt-in packaged Linux benchmark. Synthetic data only. Standard library + native AT-SPI/X11 tools."""
import argparse
import base64
import collections
import hashlib
import json
import math
import os
import platform
import re
import shutil
import signal
import statistics
import subprocess
import tempfile
import threading
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PROFILES = {'small': 1000, 'large': 20000}
TIMEOUT = 45


def run(args, **kw):
    return subprocess.run([str(x) for x in args], check=True, text=True, capture_output=True, timeout=TIMEOUT, **kw).stdout.strip()


def digest_file(path):
    h=hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda:f.read(1024*1024),b''):h.update(chunk)
    return h.hexdigest()


def fixture(path, count):
    path.mkdir()
    files = {'README.md': b'GALEATA_BENCH_TARGET\nSynthetic editor text.\n', '.gitignore': b'ignored/\n'}
    for i in range(count-2):
        name = f'group-{i//100:03d}/nested-{i//10%10}/file-{i:05d}.txt'
        files[name] = (f'fixture {i:05d} '+hashlib.sha256(f'galeata170:{i}'.encode()).hexdigest()+'\n').encode()
    h = hashlib.sha256()
    for name, body in sorted(files.items()):
        file = path/name
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_bytes(body)
        h.update(name.encode()+b'\0'+hashlib.sha256(body).digest())
    (path/'ignored').mkdir()
    (path/'ignored'/'not-searchable.txt').write_text('GALEATA_BENCH_TARGET')
    git_env={'PATH':'/usr/bin:/bin','HOME':str(path.parent),'GIT_CONFIG_NOSYSTEM':'1','GIT_CONFIG_GLOBAL':'/dev/null','GIT_TERMINAL_PROMPT':'0','LC_ALL':'C.UTF-8'}
    run(['git','init','-q','-b','main'],cwd=path,env=git_env)
    run(['git','-c','user.name=Benchmark','-c','user.email=benchmark@example.invalid','-c','core.hooksPath=/dev/null','add','.'],cwd=path,env=git_env)
    run(['git','-c','user.name=Benchmark','-c','user.email=benchmark@example.invalid','-c','core.hooksPath=/dev/null','commit','-qm','fixture'],cwd=path,env=git_env)
    return {'files':count,'bytes':sum(map(len,files.values())),'sha256':h.hexdigest(),'ignored_files':1,'seed':'galeata170'}


def wait_for(fn, label, timeout=TIMEOUT):
    deadline = time.monotonic()+timeout
    while time.monotonic()<deadline:
        value = fn()
        if value is not None and value is not False:
            return value
        time.sleep(.025)
    raise TimeoutError(label)


def summary(xs):
    if not xs:
        return None
    a = sorted(xs)
    return {'n':len(a),'min':a[0],'max':a[-1],'median':statistics.median(a),'p95':a[math.ceil(.95*len(a))-1] if len(a)>=20 else None}


def measure(fn):
    start=time.monotonic_ns()
    result=fn()
    return (time.monotonic_ns()-start)/1e6,result


def proc_tree(root):
    # PID + starttime prevents PID reuse from being mistaken for a descendant.
    rows={}
    for file in Path('/proc').glob('[0-9]*/stat'):
        try:
            pid=int(file.parent.name); fields=file.read_text().rsplit(')',1)[1].split()
            rows[pid]=(int(fields[1]),int(fields[19]),int(fields[11])+int(fields[12]),max(0,int(fields[21]))*os.sysconf('SC_PAGE_SIZE'),fields[0])
        except (OSError,ValueError,IndexError):
            continue
    if root not in rows:return {}
    children=collections.defaultdict(list)
    for pid,row in rows.items():children[row[0]].append(pid)
    stack=[root]; out={}
    while stack:
        pid=stack.pop()
        if pid not in out:
            out[pid]=rows[pid];stack.extend(children[pid])
    return out


def resource_snapshot(pid, profile):
    """Record only aggregate counters for this disposable app's own process tree."""
    rows=proc_tree(pid)
    fds=threads=missing=0
    for child in rows:
        try:
            count=len(list(Path(f'/proc/{child}/fd').iterdir()))
            status=Path(f'/proc/{child}/status').read_text()
            thread_count=int(next(line.split()[1] for line in status.splitlines() if line.startswith('Threads:')))
            # Never mistake a reused PID for the sampled child.
            if not same_process_alive(child,rows[child][1]):
                missing+=1;continue
            fds+=count;threads+=thread_count
        except (OSError,ValueError,StopIteration):missing+=1
    db_bytes=0; db_missing=0
    for suffix in ('','-wal','-shm'):
        path=profile/'data/dev.olivierlb.galeata'/('galeata.sqlite'+suffix)
        try:db_bytes+=path.stat().st_size
        except FileNotFoundError:pass
        except OSError:db_missing+=1
    return {'rss_bytes':sum(r[3] for r in rows.values()),'processes':len(rows),'fds_observed':fds,'threads_observed':threads,'unreadable_processes':missing,'db_bytes':db_bytes,'unreadable_db_files':db_missing,'monotonic_ns':time.monotonic_ns()}


def same_process_alive(pid, started):
    try:
        fields=Path(f'/proc/{pid}/stat').read_text().rsplit(')',1)[1].split()
        return int(fields[19])==started and fields[0]!='Z'
    except (OSError,ValueError,IndexError):return False


def owned_web_process(root):
    """Select exactly one real WebKit renderer in the disposable app's tree."""
    candidates=[]
    for pid,row in proc_tree(root).items():
        if pid==root:continue
        try:
            if Path(os.readlink(f'/proc/{pid}/exe')).name=='WebKitWebProcess':
                candidates.append((pid,row[1]))
        except OSError:continue
    return candidates[0] if len(candidates)==1 else None


def terminate_owned_renderer(root):
    """Use a pidfd so a recycled PID cannot be signalled. Never run on a user session."""
    if os.environ.get('GITHUB_ACTIONS')!='true':
        raise RuntimeError('renderer fault injection is limited to disposable CI')
    pid,started=wait_for(lambda:owned_web_process(root),'one owned WebKit renderer')
    fd=os.pidfd_open(pid)
    try:
        # Revalidate ancestry and exact process identity after opening the pidfd.
        assert owned_web_process(root)==(pid,started) and same_process_alive(pid,started), 'renderer identity changed'
        signal.pidfd_send_signal(fd,signal.SIGKILL)
    finally:os.close(fd)
    wait_for(lambda:not same_process_alive(pid,started),'injected renderer exited',10)
    return pid,started


def request_window_close(root, project):
    windows=run(['xdotool','search','--onlyvisible','--pid',root]).splitlines()
    matching=[window for window in windows if run(['xdotool','getwindowname',window])==f'{project.name} — Galeata']
    assert len(matching)==1,'expected one owned main window'
    run(['xdotool','windowactivate','--sync',matching[0],'key','alt+F4'])


def recovery_probe(ui, root, profile, diagnostic, events, project, marker, context, mode, result):
    """Verify the actual native consent dialog, then the documented recovery path."""
    result['phase']='recovery:select-saved-tab'
    role='BENCH_STREAM_A'; tab='BENCH_RECOVERY_SAVED'; draft='BENCH_RECOVERY_DRAFT'
    ui.click(role,('page tab','push button','button','toggle button'))
    result['phase']='recovery:rename-click'
    ui.click('Rename '+role,('push button','button'))
    result['phase']='recovery:rename-focus'
    ui.focus('Conversation name')
    result['phase']='recovery:rename-type'
    ui.keys('ctrl+a');ui.type(tab);ui.keys('Return')
    ui.require(tab,('page tab','push button','button','toggle button'))
    result['phase']='recovery:draft-focus'
    ui.focus('Message to agent')
    result['phase']='recovery:draft-type'
    ui.type(draft)
    def draft_visible():
        node=ui.find('Message to agent')
        return node is not None and draft in UI.exposed_text(node)
    wait_for(draft_visible,'synthetic draft visible before fault')
    # The project session persists after a 400 ms debounce; give WebKit storage time to flush.
    time.sleep(2)
    assert draft_visible()
    saved_bytes=(project/'README.md').read_bytes()
    marker_path=profile/'data/dev.olivierlb.galeata/software-rendering'
    assert not marker_path.exists(), 'unexpected prior recovery marker'
    before=diagnostic.read_text(errors='replace'); ready=before.count('scroll.probe dom-ready ')
    assert ready>0
    existing={}
    for role in ('BENCH_STREAM_A','BENCH_STREAM_B','BENCH_MISSION'):
        start=marker(role+'-start'); identity=proc_tree(root).get(start['pid'])
        assert identity is not None and same_process_alive(start['pid'],identity[1]), 'agent not alive before fault'
        existing[start['thread']]=(start['pid'],identity[1])
    result['phase']='recovery:inject'
    renderer=terminate_owned_renderer(root)
    result['recovery']={'choice':mode,'injected_renderer_pid':renderer[0],'before_dom_ready':ready}
    def logs():return diagnostic.read_text(errors='replace')
    wait_for(lambda:any(logs().count(x)>before.count(x) for x in ('webview.crashed ','webview.terminated ')), 'native renderer termination logged')
    result['phase']='recovery:prompt'
    ui.require('Stop and reload',('push button','button'))
    ui.require('Leave open',('push button','button'))
    time.sleep(1.5)
    assert logs().count('scroll.probe dom-ready ')==ready, 'reload before consent'
    assert logs().count('webview.recovery_started ')==before.count('webview.recovery_started '), 'recovery before consent'
    assert not marker_path.exists(), 'marker before consent'
    result['recovery']['consent_before_reload']=True
    if mode=='decline':
        ui.click('Leave open',('push button','button'))
        wait_for(lambda:ui.find('Leave open',('push button','button')) is None,'dialog dismissed')
        time.sleep(1.5)
        assert logs().count('scroll.probe dom-ready ')==ready and not marker_path.exists()
        assert logs().count('webview.recovery_started ')==before.count('webview.recovery_started ')
        assert all(same_process_alive(*identity) for identity in existing.values()), 'declined recovery stopped agents'
        assert (project/'README.md').read_bytes()==saved_bytes
        result['recovery'].update(declined_without_reload=True,saved_file_preserved=True)
        result['phase']='recovery:close-cancel'
        request_window_close(root,project)
        ui.require('Quit anyway',('push button','button'))
        ui.click('Leave open',('push button','button'))
        wait_for(lambda:ui.find('Quit anyway',('push button','button')) is None,'native close cancelled')
        assert all(same_process_alive(*identity) for identity in existing.values()), 'cancelled close stopped agents'
        assert not marker_path.exists() and logs().count('scroll.probe dom-ready ')==ready
        result['phase']='recovery:close-confirm'
        request_window_close(root,project)
        ui.require('Quit anyway',('push button','button'))
        ui.click('Quit anyway',('push button','button'))
        result['recovery'].update(native_close_cancelled=True,native_close_confirmed=True)
    else:
        ui.click('Stop and reload',('push button','button'))
        result['phase']='recovery:reload'
        wait_for(lambda:logs().count('webview.recovery_started ')>before.count('webview.recovery_started '),'accepted recovery logged')
        wait_for(lambda:logs().count('scroll.probe dom-ready ')>ready,'reloaded native DOM')
        assert marker_path.read_bytes()==b'1\n','accepted recovery marker missing'
        wait_for(lambda:all(not same_process_alive(*identity) for identity in existing.values()),'prior agent processes stopped',10)
        assert wait_for(context,'native workspace IPC after recovery')
        ui.click('Agents and sessions',('push button','button','toggle button'))
        ui.click(tab,('page tab','push button','button','toggle button'))
        wait_for(draft_visible,'saved conversation draft restored')
        assert (project/'README.md').read_bytes()==saved_bytes
        result['phase']='recovery:resume'
        # Fixture confirms the original session ID, and a real new message is processed.
        original_thread=marker('BENCH_STREAM_A-start')['thread']
        resumes=wait_for(lambda:list(events.glob(f'resume-{original_thread}-*.json')) or None,'original synthetic session resumed')
        assert any(json.loads(path.read_text())['pid']!=existing[original_thread][0] for path in resumes)
        ui.focus('Message to agent');ui.keys('ctrl+a');ui.type('BENCH_SOAK_999');ui.click('Send',('push button','button','toggle button'))
        end=marker('BENCH_SOAK_999-end');assert end['count']==64 and end['bytes']==16384
        assert marker('BENCH_SOAK_999-start')['thread']==original_thread,'wrong resumed session'
        ui.require(end['final'],contains=True)
        result['recovery'].update(old_agents_stopped=True,draft_restored=True,saved_file_preserved=True,session_resumed=True,new_message_observed=True,software_marker=True)
    result.pop('phase',None)


class Monitor:
    def __init__(self,pid):
        self.pid=pid; self.samples=[]; self.known={}; self.stop=threading.Event()
        self.thread=threading.Thread(target=self.sample,daemon=True); self.thread.start()
    def sample(self):
        prev={}; cumulative=0; hz=os.sysconf('SC_CLK_TCK')
        while not self.stop.is_set():
            rows=proc_tree(self.pid)
            for pid,row in rows.items():
                ident=(pid,row[1]); self.known[pid]=row[1]
                if ident in prev: cumulative+=max(0,row[2]-prev[ident])/hz
                prev[ident]=row[2]
            self.samples.append({'monotonic_ns':time.monotonic_ns(),'rss_bytes':sum(r[3] for r in rows.values()),'processes':len(rows),'observed_cpu_seconds':cumulative})
            self.stop.wait(.1)
    def finish(self):
        self.stop.set(); self.thread.join(2)
    def alive(self):
        live=[]
        for pid,start in self.known.items():
            try:
                s=Path(f'/proc/{pid}/stat').read_text().rsplit(')',1)[1].split()
                if int(s[19])==start and s[0]!='Z': live.append(pid)
            except (OSError,IndexError,ValueError):pass
        return live


class UI:
    def __init__(self,focus_mode="pointer"):
        import pyatspi
        self.at=pyatspi;self.focus_mode=focus_mode
    def nodes(self):
        # Isolated DBus and Xvfb session. Only inspect the Galeata accessibility tree.
        # AT-SPI objects can disappear during window/process transitions. A negative
        # child count is exposed by pyatspi as ValueError; retry the next poll.
        try:
            desktop=self.at.Registry.getDesktop(0)
            apps=[a for a in desktop if a is not None and 'galeata' in a.name.lower()]
        except (RuntimeError,AttributeError,TypeError,ValueError):return
        stack=list(reversed(apps)); seen=0
        while stack and seen<6000:
            item=stack.pop();seen+=1
            try:
                if item.getState().contains(self.at.STATE_DEFUNCT):continue
                if item.getState().contains(self.at.STATE_SHOWING):yield item
                stack.extend(reversed(list(item)))
            except (RuntimeError,AttributeError,TypeError,ValueError):continue
    @staticmethod
    def exposed_text(node):
        try:
            value=node.queryText()
            return value.getText(0,min(value.characterCount,32768))
        except (NotImplementedError,RuntimeError,AttributeError,TypeError,ValueError):return ''
    def find(self,name,role=None,contains=False):
        for node in self.nodes():
            try:
                match=name in node.name if contains else name==node.name
                if match and (role is None or node.getRoleName() in role):return node
                # WebKit static text sometimes exposes text, not accessible name.
                if contains and not role:
                    if name in self.exposed_text(node) or name in (node.description or ''):return node
            except (RuntimeError,AttributeError,TypeError,ValueError):pass
        return None
    def require(self,name,role=None,contains=False):
        return wait_for(lambda:self.find(name,role,contains),f'visible: {name}')
    def click(self,name,role=None,contains=False):
        obj=self.require(name,role,contains)
        try:
            action=obj.queryAction()
            if action.nActions and action.doAction(0):return
        except (RuntimeError,NotImplementedError):pass
        box=obj.queryComponent().getExtents(self.at.DESKTOP_COORDS)
        if box.width<=0 or box.height<=0:raise RuntimeError('unusable control')
        run(['xdotool','mousemove',box.x+box.width//2,box.y+box.height//2,'click','1'])
    def focus(self,name,role=None):
        obj=self.require(name,role)
        if self.focus_mode=='atspi':
            # Diagnostic only: this is the exact WebKit AT-SPI GrabFocus path
            # that aborted twice before fault injection.
            if not obj.queryComponent().grabFocus():self.click(name,role)
            return
        # Use the same input path as mouse users. Keep AT-SPI enabled for
        # discovery and observation; do not turn off accessibility in Galeata.
        box=obj.queryComponent().getExtents(self.at.DESKTOP_COORDS)
        if box.width<=0 or box.height<=0:raise RuntimeError('unusable focus control')
        run(['xdotool','mousemove',box.x+box.width//2,box.y+box.height//2,'click','1'])
    def keys(self,*args):run(['xdotool','key','--clearmodifiers',*args])
    def type(self,text):run(['xdotool','type','--clearmodifiers','--delay','0',text])
    def debug(self):
        return [{'role':n.getRoleName(),'name':n.name[:160],'text':self.exposed_text(n)[:512],'description':(n.description or '')[:160]} for n in self.nodes()][:250]


def bridge_call(bridge,socket,workspace,method,args):
    req={'jsonrpc':'2.0','id':1,'method':'tools/call','params':{'name':method,'arguments':args}}
    reply=json.loads(run([bridge,'--socket',socket,'--workspace',workspace],input=json.dumps(req)+'\n'))
    if 'error' in reply or reply.get('result',{}).get('isError') is not False:raise RuntimeError(f'{method}: rejected')
    return json.loads(reply['result']['content'][0]['text'])


def idle(monitor):
    start=time.monotonic_ns();time.sleep(2);end=time.monotonic_ns()
    samples=[s for s in monitor.samples if start<=s['monotonic_ns']<=end]
    if len(samples)<3:raise RuntimeError('insufficient idle sampling')
    elapsed=(samples[-1]['monotonic_ns']-samples[0]['monotonic_ns'])/1e9
    return {'duration_seconds':elapsed,'rss_bytes':statistics.median(s['rss_bytes'] for s in samples),'observed_cpu_percent_one_core':100*(samples[-1]['observed_cpu_seconds']-samples[0]['observed_cpu_seconds'])/elapsed,'processes':max(s['processes'] for s in samples)}


def launch(binary, bridge, project, profile, events, full, rendering_mode="auto", soak_cycles=0, recovery_mode="none", focus_mode="pointer"):
    profile.mkdir(exist_ok=True);events.mkdir(exist_ok=True)
    bin_dir=profile/'fake-bin';bin_dir.mkdir(exist_ok=True)
    for name in ['codex','claude']:
        f=bin_dir/name
        if name=='codex':shutil.copyfile(ROOT/'fixture.py',f)
        else:f.write_text('#!/bin/sh\nexit 1\n')
        f.chmod(0o700)
    home=profile/'home';home.mkdir(exist_ok=True)
    # Avoid inheriting tokens, real agent config, or user Git settings.
    env={k:os.environ[k] for k in ('DISPLAY','DBUS_SESSION_BUS_ADDRESS','XAUTHORITY','XDG_RUNTIME_DIR') if k in os.environ}
    env.update(HOME=str(home),XDG_DATA_HOME=str(profile/'data'),XDG_CONFIG_HOME=str(profile/'config'),XDG_CACHE_HOME=str(profile/'cache'),CODEX_HOME=str(home/'.codex'),CLAUDE_CONFIG_DIR=str(home/'.claude'),PATH=f'{bin_dir}:/usr/bin:/bin',LANG='C.UTF-8',LC_ALL='C.UTF-8',NO_AT_BRIDGE='0',GTK_MODULES='atk-bridge',BENCH_FIXTURE_EVENTS=str(events),GIT_CONFIG_NOSYSTEM='1',GIT_TERMINAL_PROMPT='0')
    appdata=profile/'data/dev.olivierlb.galeata'; workspace=hashlib.sha256(str(project.resolve()).encode()).hexdigest()
    # Only the disposable test profile is changed. The default remains automatic.
    if rendering_mode == 'software':
        appdata.mkdir(parents=True, exist_ok=True)
        (appdata/'rendering-mode').write_text('software')
    result={'profile_mode':'fresh-profile' if full else 'warm-profile','metrics':{},'errors':[], 'rendering_mode':rendering_mode}
    ui=UI(focus_mode); log=profile/('fresh.log' if full else 'warm.log')
    with log.open('wb') as stdout:
        start=time.monotonic_ns(); p=subprocess.Popen([str(binary),'--project',str(project)],env=env,stdout=stdout,stderr=subprocess.STDOUT,start_new_session=True)
        monitor=Monitor(p.pid)
        try:
            diagnostic=appdata/'diagnostics'/f'runtime-{p.pid}.log'; socket=appdata/f'mcp-{p.pid}.sock'
            wait_for(lambda: diagnostic.exists() and 'scroll.probe dom-ready ' in diagnostic.read_text(errors='replace'), 'native DOM-ready log')
            observed_software = 'webview.software_rendering ' in diagnostic.read_text(errors='replace')
            result['software_active'] = observed_software
            assert observed_software == (rendering_mode == 'software' or (recovery_mode=='accept' and not full)), 'unexpected rendering mode'
            result['metrics']['startup_dom_ready_ms']=(time.monotonic_ns()-start)/1e6
            def context():
                if not socket.exists():return None
                try:return bridge_call(bridge,socket,workspace,'workspace.get_context',{})
                except (RuntimeError,subprocess.SubprocessError,json.JSONDecodeError):return None
            assert wait_for(context,'native workspace IPC')['workspace']['id']==workspace
            # Restore saved conversations and layout before navigating; native IPC is ready earlier.
            ui.require(project.name,('push button','button'),contains=False)
            result['metrics']['startup_workspace_accessible_ms']=(time.monotonic_ns()-start)/1e6
            # Actual usable UI control, not a sleeping process or browser preview.
            ui.click('Files',('push button','button','toggle button'))
            ui.click('File tree',('push button','button','toggle button'))
            ui.require('group-000',('tree item','table row','push button','button','toggle button'))
            result['metrics']['startup_first_file_tree_ms']=(time.monotonic_ns()-start)/1e6
            result['idle']=idle(monitor)
            if full:
                m=result['metrics']; samples=result['samples']={}
                def open_file():
                    ui.keys('ctrl+p');ui.focus('File or action');ui.type('README.md')
                    ui.click('README.md',('push button','button'));ui.require('Editor README.md',contains=True)
                m['editor_open_accessible_ms'],_=measure(open_file)
                # Monaco content editable may only expose an unnamed textarea; use real control focus and disk verification.
                editor=ui.require('Editor README.md',contains=True)
                box=editor.queryComponent().getExtents(ui.at.DESKTOP_COORDS)
                run(['xdotool','mousemove',box.x+box.width//2,box.y+min(35,box.height//2),'click','1'])
                def edit_save():
                    ui.keys('ctrl+End');ui.keys('Return');ui.type('BENCH_EDIT_OK');ui.keys('ctrl+s')
                    wait_for(lambda:'BENCH_EDIT_OK' in (project/'README.md').read_text(),'editor saved synthetic text')
                m['editor_input_to_disk_ms'],_=measure(edit_save)
                ui.keys('ctrl+shift+f');ui.focus('Search contents')
                def search_ui():
                    ui.type('GALEATA_BENCH_TARGET');ui.require('README.md, ligne 1',contains=True)
                m['search_input_to_accessible_result_ms'],_=measure(search_ui)
                def git_ui():
                    ui.click('Git',('push button','button','toggle button'));ui.require('Code review');ui.require('README.md',('push button','button','toggle button'),contains=True)
                m['git_view_accessible_ms'],_=measure(git_ui)
                for name,args,check in [('workspace.search_text',{'query':'GALEATA_BENCH_TARGET'},lambda x:len(x['items'])==1 and x['items'][0]['path']=='README.md' and x['nextOffset'] is None),('git.get_status',{},lambda x:x['branch']=='main' and {f['path'] for f in x['files']}=={'README.md'})]:
                    samples[name]=[]
                    for _ in range(5):
                        t,val=measure(lambda:bridge_call(bridge,socket,workspace,name,args));assert check(val),name;samples[name].append(t)
                def burst():
                    for i in range(32):(project/f'bench-burst-{i:02}.txt').write_text('BURST_170\n')
                    value=bridge_call(bridge,socket,workspace,'workspace.search_text',{'query':'BURST_170'})
                    assert len(value['items'])==32 and value['nextOffset'] is None
                    for i in range(32):(project/f'bench-burst-{i:02}.txt').unlink()
                m['workspace_burst_search_ms'],_=measure(burst)
                ui.click('Agents and sessions',('push button','button','toggle button'))
                def new_agent():
                    if ui.find('New conversation (Codex)',('push button','button','toggle button')) is None:ui.click('New conversation',('push button','button','toggle button'))
                    ui.click('New conversation (Codex)',('push button','button','toggle button'));ui.require('Message to agent')
                def send(prompt):
                    ui.focus('Message to agent');ui.type(prompt);ui.click('Send',('push button','button','toggle button'))
                new_agent();send('BENCH_STREAM_A');wait_for(lambda:(events/'BENCH_STREAM_A-start.json').exists(),'A started')
                new_agent();send('BENCH_STREAM_B');wait_for(lambda:(events/'BENCH_STREAM_B-start.json').exists(),'B started')
                def marker(n):
                    return json.loads(wait_for(lambda:(events/(n+'.json')) if (events/(n+'.json')).exists() else None,n).read_text())
                b=marker('BENCH_STREAM_B-end');a=marker('BENCH_STREAM_A-end')
                for role,end in [('BENCH_STREAM_A',a),('BENCH_STREAM_B',b)]:
                    assert end['count']==64 and end['bytes']==16384
                    start_event=marker(role+'-start');m[role+'_fixture_emit_ms']=(end['ns']-start_event['ns'])/1e6
                    expected=hashlib.sha256()
                    for n in range(64):
                        prefix=f'{role}_FRAME_{n:03d} ';expected.update((prefix+'x'*(256-len(prefix))).encode())
                    assert end['sha256']==expected.hexdigest()
                assert max(marker('BENCH_STREAM_A-start')['ns'],marker('BENCH_STREAM_B-start')['ns']) < min(a['ns'],b['ns']), 'streams did not overlap'
                ui.require(b['final'],contains=True);m['visible_stream_B_final_observed_ms']=(time.monotonic_ns()-b['ns'])/1e6
                t,_=measure(lambda:(ui.click('BENCH_STREAM_A',('page tab','push button','button','toggle button')),ui.require(a['final'],contains=True)));m['hidden_stream_A_switch_to_final_ms']=t
                new_agent();send('BENCH_MISSION');mission=marker('BENCH_MISSION-result');assert mission['status']=='ready' and mission['copy_files']>0
                m['mission_materialization_mcp_ms']=mission['ms'];result['mission_copy']=mission
                assert mission['copy_files']==len(run(['git','ls-files'],cwd=project).splitlines())+1, 'mission copy file count'
                assert not list(project.glob('bench-burst-*'))
                ui.require(marker('BENCH_MISSION-end')['final'],contains=True)
                assert not list(project.glob('bench-burst-*'))
                if soak_cycles:
                    result['soak']={'requested':soak_cycles,'cycles':[], 'start_idle':idle(monitor),'initial_resources':resource_snapshot(p.pid,profile)}
                    for i in range(1,soak_cycles+1):
                        role=f'BENCH_SOAK_{i:03d}';result['phase']=f'soak-{i}:create'
                        started=time.monotonic_ns();new_agent();send(role)
                        child=marker(role+'-start')['pid'];identity=proc_tree(p.pid).get(child)
                        assert identity is not None, 'fixture is not an owned child'
                        result['phase']=f'soak-{i}:stream'
                        end=marker(role+'-end');expected=hashlib.sha256()
                        for n in range(64):
                            prefix=f'{role}_FRAME_{n:03d} ';expected.update((prefix+'x'*(256-len(prefix))).encode())
                        assert end['count']==64 and end['bytes']==16384 and end['sha256']==expected.hexdigest()
                        ui.require(end['final'],contains=True)
                        result['phase']=f'soak-{i}:switch'
                        ui.click('BENCH_STREAM_A',('page tab','push button','button','toggle button'))
                        ui.require(a['final'],contains=True)
                        ui.click(role,('page tab','push button','button','toggle button'))
                        ui.require(end['final'],contains=True)
                        result['phase']=f'soak-{i}:close'
                        ui.click('Close conversation '+role,('push button','button','toggle button'))
                        wait_for(lambda: not ui.find(role,('page tab','push button','button','toggle button')), 'closed conversation tab')
                        wait_for(lambda: not same_process_alive(child,identity[1]),'closed owned agent process',10)
                        row=resource_snapshot(p.pid,profile);row.update(cycle=i,elapsed_ms=(time.monotonic_ns()-started)/1e6)
                        result['soak']['cycles'].append(row)
                        print('soak cycle',i,json.dumps(row),flush=True)
                    result['soak']['end_idle']=idle(monitor)
                    result['soak']['final_resources']=resource_snapshot(p.pid,profile)
                    assert len(result['soak']['cycles'])==soak_cycles
                    result.pop('phase',None)
                if recovery_mode!='none':recovery_probe(ui,p.pid,profile,diagnostic,events,project,marker,context,recovery_mode,result)
            # Close via the window manager; no kill counted as a clean shutdown.
            if result.get('recovery',{}).get('native_close_confirmed') is not True:
                request_window_close(p.pid,project)
            p.wait(timeout=20)
            assert p.returncode==0 and not socket.exists(),'unclean exit'
            monitor.finish();wait_for(lambda:not monitor.alive(),'no orphan app/agent processes',10)
            result['cleanup']='clean'
        except Exception as exc:
            result['errors'].append(f'{type(exc).__name__}: {exc}')
            try:result['accessibility_debug']=ui.debug()
            except Exception:pass
            try:
                # Pixels are retained only on the disposable official CI runner.
                if os.environ.get('GITHUB_ACTIONS') != 'true':raise RuntimeError('screenshot disabled outside CI')
                import gi
                gi.require_version('Gdk','3.0')
                from gi.repository import Gdk
                window=Gdk.get_default_root_window()
                pixbuf=Gdk.pixbuf_get_from_window(window,0,0,window.get_width(),window.get_height())
                if pixbuf:
                    ok, data=pixbuf.save_to_bufferv('png',[],[])
                    if ok:result['synthetic_failure_screenshot_png_base64']=base64.b64encode(data).decode('ascii')
            except Exception:pass
        finally:
            monitor.finish();result['resources']=monitor.samples
            if monitor.samples:
                result['resource_summary']={'peak_rss_bytes':max(x['rss_bytes'] for x in monitor.samples),'observed_cpu_seconds':monitor.samples[-1]['observed_cpu_seconds'],'peak_processes':max(x['processes'] for x in monitor.samples)}
            if p.poll() is None:
                try:os.killpg(p.pid,signal.SIGTERM);p.wait(timeout=5)
                except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait(timeout=5)
                except ProcessLookupError:pass
            for child in monitor.alive():
                # Only previously observed process identities belonging to the fixture.
                try:os.kill(child,signal.SIGTERM)
                except ProcessLookupError:pass
            if result['errors']:
                result['log_tail']=log.read_text(errors='replace')[-6000:]
                if diagnostic.exists():result['diagnostic_tail']=diagnostic.read_text(errors='replace')[-12000:]
    return result


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--binary',type=Path,required=True);parser.add_argument('--bridge',type=Path,required=True)
    parser.add_argument('--source-sha',required=True);parser.add_argument('--package',type=Path,required=True)
    parser.add_argument('--output',type=Path,required=True);parser.add_argument('--profiles',nargs='+',choices=PROFILES,default=list(PROFILES))
    parser.add_argument('--repeats',type=int,default=5)
    parser.add_argument('--rendering-mode',choices=['auto','software'],default='auto')
    parser.add_argument('--soak-cycles',type=int,default=0)
    parser.add_argument('--recovery-mode',choices=['none','accept','decline'],default='none')
    parser.add_argument('--focus-mode',choices=['pointer','atspi'],default='pointer')
    args=parser.parse_args()
    if not 0<=args.soak_cycles<=100:parser.error('soak cycles must be 0..100')
    if args.recovery_mode!='none' and (args.soak_cycles or args.rendering_mode!='auto' or os.environ.get('GITHUB_ACTIONS')!='true'):parser.error('recovery requires disposable CI, auto mode and no soak')
    if not 1<=args.repeats<=20:parser.error('repeats must be 1..20')
    if not re.fullmatch('[a-f0-9]{40}',args.source_sha):parser.error('exact git SHA required')
    assert os.environ.get('DISPLAY') and os.environ.get('DBUS_SESSION_BUS_ADDRESS'),'Use isolated Xvfb and DBus session'
    data={'schema':1,'source_sha':args.source_sha,'package_sha256':digest_file(args.package),'package_bytes':args.package.stat().st_size,'binary_sha256':digest_file(args.binary),'binary_bytes':args.binary.stat().st_size,'bridge_sha256':digest_file(args.bridge),'environment':{'platform':platform.platform(),'arch':platform.machine(),'cpu':next((l.split(':',1)[1].strip() for l in Path('/proc/cpuinfo').read_text().splitlines() if l.startswith('model name')),platform.processor()),'logical_cpus':os.cpu_count(),'git':run(['git','--version']),'rg':run(['rg','--version']).splitlines()[0],'webkit':run(['pkg-config','--modversion','webkit2gtk-4.1']),'display':run(['xdotool','getdisplaygeometry']),'node':run(['node','--version']),'rustc':run(['rustc','--version']),'memory_kib':int(Path('/proc/meminfo').read_text().splitlines()[0].split()[1])},'profiles':{},'method':'native installed Linux package, AT-SPI visible state and scoped MCP round-trip; no browser preview; filesystem cache not flushed; sampled process tree RSS includes shared pages; CPU lower bound excludes unsampled short-lived children; not pixel/frame timing'}
    data['rendering_mode']=args.rendering_mode
    data['soak_cycles']=args.soak_cycles
    data['recovery_mode']=args.recovery_mode
    data['focus_mode']=args.focus_mode
    args.output.parent.mkdir(parents=True,exist_ok=True)
    def save():args.output.write_text(json.dumps(data,indent=2)+'\n')
    errors=0
    with tempfile.TemporaryDirectory(prefix='g170-',dir='/tmp') as td:
        root=Path(td)
        for label in args.profiles:
            profile_data=data['profiles'][label]={'runs':[]};save()
            for i in range(args.repeats):
                directory=root/f'{label}-{i}';directory.mkdir();project=directory/'project'
                info=fixture(project,PROFILES[label]);profile_data['fixture']=info
                for full in [True,False]:
                    # Scope every repeat to a fresh synthetic repo and profile; warm relaunch reuses profile and repo.
                    result=launch(args.binary.resolve(),args.bridge.resolve(),project,directory/'profile',directory/('events-fresh' if full else 'events-warm'),full,args.rendering_mode,args.soak_cycles,args.recovery_mode,args.focus_mode)
                    result['repeat']=i+1;profile_data['runs'].append(result);save()
                    print(label,i+1,result['profile_mode'],json.dumps(result['metrics']),result['errors'],flush=True)
                    if result['errors']:errors+=1;break
                # Preserve raw result and stop on first invalid measurement (not a green partial run).
                if errors:break
                shutil.rmtree(directory)
            for mode in ('fresh-profile','warm-profile'):
                runs=[r for r in profile_data['runs'] if r['profile_mode']==mode and not r['errors']]
                aggregated={k:[r['metrics'][k] for r in runs if k in r['metrics']] for k in sorted({k for r in runs for k in r['metrics']})}
                for r in runs:
                    for k,raw in r.get('samples',{}).items():aggregated.setdefault(k+'_mcp_roundtrip_ms',[]).extend(raw)
                    for k,v in r.get('resource_summary',{}).items():aggregated.setdefault(k,[]).append(v)
                    for k,v in r.get('idle',{}).items():aggregated.setdefault('idle_'+k,[]).append(v)
                profile_data[mode+'_summary']={k:summary(values) for k,values in aggregated.items()}
            save()
            if errors:break
    if errors:raise SystemExit(1)

if __name__=='__main__':main()
