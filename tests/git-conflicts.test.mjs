import test from 'node:test';
import assert from 'node:assert/strict';
import { conflictBlocks, resolveBlock, hasConflictMarkers } from '../src/gitConflicts.ts';

test('resolves only the chosen block and preserves CRLF and surrounding text', () => {
  const text = 'before\r\n<<<<<<< HEAD\r\nlocal\r\n=======\r\nremote\r\n>>>>>>> topic\r\nafter\r\n';
  const [block] = conflictBlocks(text);
  assert.equal(block.destination, 'local\r\n');
  assert.equal(block.source, 'remote\r\n');
  assert.equal(resolveBlock(text, block, 'both'), 'before\r\nlocal\r\nremote\r\nafter\r\n');
  assert.equal(resolveBlock(text, block, 'source'), 'before\r\nremote\r\nafter\r\n');
});

test('diff3 ancestor is omitted and custom marker widths work', () => {
  const text = '<<<<<<<<< HEAD\na\n||||||||| base\nold\n=========\nb\n>>>>>>>>> topic';
  const [block] = conflictBlocks(text);
  assert.equal(block.destination, 'a\n');
  assert.equal(block.source, 'b\n');
  assert.equal(resolveBlock(text, block, 'destination'), 'a\n');
  assert.equal(hasConflictMarkers(text), true);
});

test('multiple conflicts can be resolved in sequence, incomplete markers still block saving', () => {
  let text = '<<<<<<< HEAD\na\n=======\nb\n>>>>>>> topic\nkeep\n<<<<<<< HEAD\nc\n=======\nd\n>>>>>>> topic\n';
  assert.equal(conflictBlocks(text).length, 2);
  text = resolveBlock(text, conflictBlocks(text)[1], 'source');
  text = resolveBlock(text, conflictBlocks(text)[0], 'destination');
  assert.equal(text, 'a\nkeep\nd\n');
  assert.equal(hasConflictMarkers(text), false);
  assert.equal(hasConflictMarkers('<<<<<<< broken\n'), true);
  assert.deepEqual(conflictBlocks('<<<<<<< broken\n'), []);
});
