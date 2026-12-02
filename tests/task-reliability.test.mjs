import test from 'node:test';
import assert from 'node:assert/strict';
import { repeatedFailure, repeatedObservation, delivery } from '../src/agents/taskReliability.ts';
const command = (ok = false, title = 'npm test') => ({ kind: 'tool', tool: 'command', title, ok });
test('requires three explicit failures and clears after success', () => {
 assert.equal(repeatedFailure([command(), command()]), null);
 assert.equal(repeatedFailure([command(), command(), command()]), 'npm test');
 assert.equal(repeatedFailure([command(), command(), command(true), command()]), null);
 assert.equal(repeatedFailure([command(), command(), { ...command(), running: true }]), null);
 assert.equal(repeatedFailure([command(), command(), ...Array(64).fill({kind:'assistant'})]), null);
});
test('does not infer failure from output or from unrelated tool activity', () => {
 assert.equal(repeatedFailure(Array(4).fill({kind:'tool',tool:'search',ok:false,title:'query'})), null);
 assert.equal(repeatedFailure(Array(4).fill({kind:'tool',tool:'command',output:'error',title:'cmd'})), null);
});
test('delivery excludes replies, ordinary commands, missing output and earlier tasks', () => {
 assert.deepEqual(delivery([{kind:'assistant',text:'# Reply'}, {...command(true,'cat file'),output:'file'}]).checks, []);
 assert.deepEqual(delivery([command(true)]).checks, []);
 const evidence = {...command(true),output:'passed'};
 assert.deepEqual(delivery([evidence]).checks, [evidence]);
 assert.deepEqual(delivery([evidence,{kind:'user',text:'new'}]).checks, []);
});
test('new requests and edits reset failure signals', () => {
 assert.equal(repeatedFailure([...Array(3).fill(command()),{kind:'user'}, command()]), null);
 assert.equal(repeatedFailure([...Array(3).fill(command()),{kind:'tool',tool:'fileEdit'}]), null);
});

test('unchanged read observations are bounded hints and edits reset them', () => {
 const read = {kind:'tool',tool:'fileRead',ok:true,title:'read file',output:'unchanged'};
 assert.equal(repeatedObservation(Array(5).fill(read)), null);
 assert.equal(repeatedObservation(Array(6).fill(read)), null);
 assert.equal(repeatedObservation([...Array(5).fill(read), {kind:'tool',tool:'fileEdit'},read]), null);
});
