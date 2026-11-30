import test from 'node:test';
import assert from 'node:assert/strict';
import { editorSnapshot, textPrefix } from '../src/editorSharing.ts';
const file = (path, content = '', savedContent = content) => ({ path, content, savedContent, stamp: 's', language: 'text' });
test('snapshots prioritize the active and unsaved files and report truncation', () => {
 const tabs = Array.from({ length: 25 }, (_, i) => file(`f${i}`, 'x'.repeat(20000)));
 tabs[23] = file('dirty', 'UNSAVED', 'saved');
 const snapshot = editorSnapshot(tabs, 'f24', { path: 'dirty', startLine: 1, startColumn: 1, endLine: 1, endColumn: 2, text: 's'.repeat(6000) });
 assert.equal(snapshot.buffers[0].path, 'f24'); assert.equal(snapshot.buffers[0].truncated, true);
 assert.equal(snapshot.buffers[1].path, 'dirty'); assert.equal(snapshot.buffers[1].dirty, true);
 assert.equal(snapshot.buffers.length, 20); assert.equal(snapshot.truncated, true);
 assert(snapshot.buffers.reduce((sum, buffer) => sum + buffer.content.length, 0) <= 32000);
 assert.equal(snapshot.selection.text.length, 4000);
});
test('snapshots drop selections belonging to closed files and keep empty buffers complete', () => {
 const snapshot = editorSnapshot([file('open')], 'open', { path: 'closed', text: 'private' });
 assert.equal(snapshot.selection, null); assert.equal(snapshot.buffers[0].truncated, false);
});

test('UTF-16 limits never produce a dangling high surrogate', () => {
 assert.equal(textPrefix('a😀b', 2), 'a'); assert.equal(textPrefix('a😀b', 3), 'a😀');
});
