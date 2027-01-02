#!/usr/bin/env python3
"""Report observed timing envelopes. Never use shared-runner timings as hard CI gates."""
import argparse
import json
from pathlib import Path


LOWER_IS_BETTER = ('_ms','_bytes','_seconds','_percent_one_core')


def compare(base, candidate):
    if base['schema']!=candidate['schema'] or base['method']!=candidate['method'] or base['environment']!=candidate['environment']:
        raise ValueError('incompatible schema, method or environment; no performance comparison')
    if base.get('rendering_mode', 'auto') != candidate.get('rendering_mode', 'auto'):
        raise ValueError('different rendering modes; no performance comparison')
    if base.get('soak_cycles',0)!=candidate.get('soak_cycles',0):raise ValueError('different soak workloads')
    if base.get('recovery_mode','none')!='none' or candidate.get('recovery_mode','none')!='none':raise ValueError('fault-injection results are not performance baselines')
    if base.get('focus_mode','atspi')!=candidate.get('focus_mode','atspi'):raise ValueError('different native input modes')
    if set(base['profiles'])!=set(candidate['profiles']):raise ValueError('different profiles')
    report={}
    for name,p in base['profiles'].items():
        q=candidate['profiles'][name]
        if p['fixture']!=q['fixture']:raise ValueError('different fixture '+name)
        for mode in ('fresh-profile','warm-profile'):
            if any(r['errors'] for r in p['runs']+q['runs']):raise ValueError('failed measurement')
            if min(sum(r['profile_mode']==mode for r in p['runs']),sum(r['profile_mode']==mode for r in q['runs']))<5:
                raise ValueError('not a five-repeat baseline')
            left=p[mode+'_summary'];right=q[mode+'_summary']
            if set(left)!=set(right):raise ValueError('different measured metrics')
            rows={}
            for k,b in left.items():
                c=right[k]
                if b['n']!=c['n'] or b['n']==0:raise ValueError('different sample counts')
                if k.startswith('BENCH_STREAM_') or not k.endswith(LOWER_IS_BETTER):continue
                # Observed baseline maximum + one full observed range (noise allowance).
                # This is a report-only review flag, not a statistically proven confidence interval.
                envelope=b['max']+(b['max']-b['min'])
                rows[k]={'baseline_median':b['median'],'candidate_median':c['median'],'review_above':envelope,'candidate_median_above_envelope':c['median']>envelope}
            report[name+'/'+mode]=rows
    return {'baseline_sha':base['source_sha'],'candidate_sha':candidate['source_sha'],'mode':'report-only; review observed baseline range; dedicated matched host required for optimization claims','comparison':report}


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('baseline',type=Path);p.add_argument('candidate',type=Path)
    a=p.parse_args();print(json.dumps(compare(json.loads(a.baseline.read_text()),json.loads(a.candidate.read_text())),indent=2))

if __name__=='__main__':main()
