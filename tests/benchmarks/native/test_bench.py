import hashlib
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0,str(Path(__file__).parent))
import bench
import compare
import copy


class BenchmarkTests(unittest.TestCase):
    def test_fixture_deterministic_and_exact(self):
        with tempfile.TemporaryDirectory() as td:
            root=Path(td)
            a=bench.fixture(root/'a',1000);b=bench.fixture(root/'b',1000)
            self.assertEqual(a,b);self.assertEqual(a['files'],1000)
            self.assertEqual(len(subprocess.check_output(['git','ls-files','-z'],cwd=root/'a').split(b'\0'))-1,1000)
            self.assertEqual(bench.run(['rg','--files-with-matches','GALEATA_BENCH_TARGET','.'],cwd=root/'a'),'./README.md')
            self.assertTrue((root/'a/ignored/not-searchable.txt').exists())

    def test_percentiles_are_not_fabricated_for_small_samples(self):
        self.assertIsNone(bench.summary([]));self.assertIsNone(bench.summary([1,2,3,4,5])['p95'])
        self.assertEqual(bench.summary(list(range(1,21)))['p95'],19)
        self.assertEqual(bench.summary([1,3,2])['median'],2)
        with tempfile.TemporaryDirectory() as td:
            p=Path(td)/'sample';p.write_bytes(b'abc');self.assertEqual(bench.digest_file(p),hashlib.sha256(b'abc').hexdigest())

    def test_compare_rejects_mismatched_environment_or_incomplete_runs(self):
        metric=bench.summary([1,2,2,3,4]); runs=[{'profile_mode':mode,'errors':[]} for mode in ('fresh-profile','warm-profile') for _ in range(5)]
        a={'schema':1,'method':'native','environment':{'arch':'x86_64'},'source_sha':'a','profiles':{'small':{'fixture':{'sha256':'fixture'},'runs':runs,'fresh-profile_summary':{'startup_ms':metric},'warm-profile_summary':{'startup_ms':metric}}}}
        b=copy.deepcopy(a);b['source_sha']='b';b['profiles']['small']['fresh-profile_summary']['startup_ms']=bench.summary([8,8,8,8,8])
        self.assertTrue(compare.compare(a,b)['comparison']['small/fresh-profile']['startup_ms']['candidate_median_above_envelope'])
        b['environment']['arch']='arm64'
        with self.assertRaises(ValueError):compare.compare(a,b)
        b=copy.deepcopy(a);b['rendering_mode']='software'
        with self.assertRaises(ValueError):compare.compare(a,b)
        b=copy.deepcopy(a);b['profiles']['small']['runs'].pop()
        with self.assertRaises(ValueError):compare.compare(a,b)

    def test_fault_injection_refuses_non_ci_and_performance_comparison(self):
        from unittest.mock import patch
        with patch.dict(os.environ, {'GITHUB_ACTIONS':'false'}):
            with self.assertRaisesRegex(RuntimeError,'disposable CI'):
                bench.terminate_owned_renderer(os.getpid())
        base={'schema':1,'method':'native','environment':{},'profiles':{},'source_sha':'a'}
        candidate={**base,'recovery_mode':'accept'}
        with self.assertRaisesRegex(ValueError,'fault-injection'):
            compare.compare(base,candidate)

    def test_pointer_focus_does_not_invoke_atspi_grab_focus(self):
        from unittest.mock import Mock, patch
        ui=object.__new__(bench.UI);ui.at=Mock();ui.focus_mode='pointer'
        component=Mock();component.getExtents.return_value=Mock(x=20,y=30,width=10,height=6)
        node=Mock();node.queryComponent.return_value=component
        ui.require=Mock(return_value=node)
        with patch.object(bench,'run') as command:
            ui.focus('Conversation name')
            command.assert_called_once_with(['xdotool','mousemove',25,33,'click','1'])
        component.grabFocus.assert_not_called()
        ui.focus_mode='atspi';component.grabFocus.return_value=True
        ui.focus('Conversation name')
        component.grabFocus.assert_called_once_with()

    def test_proc_tree_tracks_child_identity(self):
        p=subprocess.Popen([sys.executable,'-c','import time;time.sleep(10)'])
        try:
            rows=bench.proc_tree(os.getpid());self.assertIn(p.pid,rows);self.assertEqual(rows[p.pid][0],os.getpid())
        finally:p.terminate();p.wait()

    def test_soak_fixture_single_agent_and_resource_identity(self):
        with tempfile.TemporaryDirectory() as td:
            root=Path(td)
            env={**os.environ,'BENCH_FIXTURE_EVENTS':str(root)}
            role='BENCH_SOAK_001'
            p=subprocess.Popen([sys.executable,str(bench.ROOT/'fixture.py'),'app-server'],env=env,stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
            try:
                rows=bench.proc_tree(os.getpid());self.assertIn(p.pid,rows)
                self.assertTrue(bench.same_process_alive(p.pid,rows[p.pid][1]))
                self.assertFalse(bench.same_process_alive(p.pid,rows[p.pid][1]+1))
                result=bench.resource_snapshot(os.getpid(),root)
                self.assertGreaterEqual(result['processes'],2);self.assertGreater(result['threads_observed'],0)
                p.stdin.write(json.dumps({'id':1,'method':'turn/start','params':{'input':[{'type':'text','text':role}]}})+'\n');p.stdin.flush();p.stdin.close();p.stdin=None
                out,_=p.communicate(timeout=10);self.assertEqual(p.returncode,0)
                items=[m['params']['item']['text'] for m in map(json.loads,out.splitlines()) if m.get('method')=='item/completed']
                self.assertEqual(len(items),64)
                end=json.loads((root/(role+'-end.json')).read_text())
                self.assertEqual(end['sha256'],hashlib.sha256(''.join(items).encode()).hexdigest())
                self.assertFalse(bench.same_process_alive(p.pid,rows[p.pid][1]))
            finally:
                if p.poll() is None:p.kill();p.wait()

    def test_fixture_two_streams_overlap_and_exact_payload(self):
        with tempfile.TemporaryDirectory() as td:
            root=Path(td);env={**os.environ,'BENCH_FIXTURE_EVENTS':str(root)}
            ps=[subprocess.Popen([sys.executable,str(bench.ROOT/'fixture.py'),'app-server'],env=env,stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True) for _ in range(2)]
            try:
                for p,role in zip(ps,['BENCH_STREAM_A','BENCH_STREAM_B']):
                    p.stdin.write(json.dumps({'id':1,'method':'turn/start','params':{'input':[{'type':'text','text':role}]}})+'\n');p.stdin.flush();p.stdin.close();p.stdin=None
                for p,role in zip(ps,['BENCH_STREAM_A','BENCH_STREAM_B']):
                    out,_=p.communicate(timeout=20);self.assertEqual(p.returncode,0)
                    msgs=[json.loads(l) for l in out.splitlines()];items=[m['params']['item']['text'] for m in msgs if m.get('method')=='item/completed']
                    self.assertEqual(len(items),64);self.assertTrue(all(len(x.encode())==256 for x in items))
                    end=json.loads((root/(role+'-end.json')).read_text());self.assertEqual(end['sha256'],hashlib.sha256(''.join(items).encode()).hexdigest())
                starts=[json.loads((root/(r+'-start.json')).read_text())['ns'] for r in ['BENCH_STREAM_A','BENCH_STREAM_B']]
                ends=[json.loads((root/(r+'-end.json')).read_text())['ns'] for r in ['BENCH_STREAM_A','BENCH_STREAM_B']]
                self.assertLess(max(starts),min(ends))
            finally:
                for p in ps:
                    if p.poll() is None:p.kill();p.wait()

if __name__=='__main__':unittest.main()
