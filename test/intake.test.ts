import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractWorkload, INTAKE_MODEL, MAX_OUTPUT_TOKENS, responseSchema } from '../server/intake';
import { sampleLines } from '../src/workload';

const row = { ...sampleLines[0], inferred: ['model', 'prefix'] };
const valid = { lines: [row] };

test('accepts supported structured workloads and preserves the inferred fields', () => {
  assert.deepEqual(responseSchema.parse(valid), valid);
});

test('rejects missing, unexpected or repeated inferred field names', () => {
  for (const inferred of [undefined, ['notAField'], ['model', 'model']]) {
    assert.equal(responseSchema.safeParse({ lines: [{ ...row, inferred }] }).success, false);
  }
});

test('rejects hallucinated model IDs, invalid usage and unsupported context', () => {
  for (const invalid of [
    { ...row, model: 'not-sold' }, { ...row, requests: 0 },
    { ...row, prefix: -1 }, { ...row, input: 1_100_000 },
  ]) {
    assert.equal(responseSchema.safeParse({ lines: [invalid] }).success, false);
  }
});

test('provider request sets strict JSON, no storage, no retries and an output limit', async () => {
  let calls = 0;
  const send: typeof fetch = async (_url, init) => {
    calls++;
    const request = JSON.parse(String(init?.body));
    assert.equal(request.model, INTAKE_MODEL);
    assert.equal(request.store, false);
    assert.equal(request.max_output_tokens, MAX_OUTPUT_TOKENS);
    assert.equal(request.text.format.strict, true);
    assert.ok(init?.signal);
    return Response.json({ status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(valid) }] }] });
  };
  assert.deepEqual(await extractWorkload('Two support workloads', 'test-secret', send), valid);
  assert.equal(calls, 1);
});

test('provider refusal, incomplete response and malformed JSON all reject', async () => {
  for (const result of [
    { status: 'completed', output: [{ type: 'message', content: [{ type: 'refusal' }] }] },
    { status: 'incomplete', output: [] },
    { status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: '{' }] }] },
  ]) {
    await assert.rejects(extractWorkload('Two support workloads', 'test-secret', async () => Response.json(result)));
  }
});
