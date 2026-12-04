#!/usr/bin/env python3
"""Local protocol fixture: no model, network or credentials."""
import json
import os
import sys
import uuid
from pathlib import Path

def emit(value):
    print(json.dumps(value), flush=True)

thread = str(uuid.uuid4())
for line in sys.stdin:
    message = json.loads(line)
    method = message.get('method')
    if 'id' not in message:
        continue
    request = message['id']
    params = message.get('params', {})
    if method == 'initialize':
        emit({'id': request, 'result': {'userAgent': 'mission-fixture'}})
    elif method in ('thread/start', 'thread/resume'):
        thread = params.get('threadId', thread)
        emit({'id': request, 'result': {'thread': {'id': thread, 'turns': [], 'model': 'fake'}, 'model': 'fake'}})
    elif method == 'model/list':
        emit({'id': request, 'result': {'data': [{'id': 'fake', 'model': 'fake', 'displayName': 'Fixture', 'description': 'Local fixture', 'isDefault': True, 'supportedReasoningEfforts': []}, {'id': 'fake-economical', 'model': 'fake-economical', 'displayName': 'Economical fixture', 'description': 'Fast and affordable model for easier tasks.', 'supportedReasoningEfforts': []}], 'nextCursor': None}})
    elif method == 'turn/start':
        turn = str(uuid.uuid4())
        emit({'id': request, 'result': {'turn': {'id': turn}}})
        emit({'method': 'turn/started', 'params': {'threadId': thread, 'turn': {'id': turn, 'status': 'inProgress'}}})
        if Path.cwd().name == 'working':
            images = [item for item in params.get('input', []) if item.get('type') == 'image']
            if images:
                Path('build').mkdir(exist_ok=True)
                Path('build/received-images').write_text(str(len(images)))
            Path('build').mkdir(exist_ok=True)
            Path('build/effective-model').write_text(params.get('model', 'fake'))
            target = Path('result.txt')
            count = int(target.read_text()) + 1 if target.exists() else 1
            target.write_text(str(count))
        emit({'method': 'item/completed', 'params': {'threadId': thread, 'turnId': turn, 'item': {'id': str(uuid.uuid4()), 'type': 'agentMessage', 'text': 'Fixture turn completed'}}})
        emit({'method': 'turn/completed', 'params': {'threadId': thread, 'turn': {'id': turn, 'status': 'completed', 'items': []}}})
    else:
        emit({'id': request, 'result': {}})
