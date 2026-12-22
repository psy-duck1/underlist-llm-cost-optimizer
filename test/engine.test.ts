import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateLine, calculateReport, leverKeys } from '../src/engine';
import { sampleLines, type Workload } from '../src/workload';
import { reportRequestSchema } from '../server/validation';

const workload = (overrides: Partial<Workload> = {}): Workload => ({
  model: 'gpt-6.3-astra', requests: 100_000, input: 1000, output: 200,
  task: 'chat', quality: 'balanced', prefix: 0, batch: 0, ...overrides,
});

const close = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-7, `${actual} differs from ${expected}`);

test('baseline includes both input and output at published standard rates', () => {
  close(calculateLine(workload()).currentSpend, 1600);
});

test('a long request prices all tokens at the long rates above the threshold', () => {
  close(calculateLine(workload({ requests: 1000, input: 272_000 })).currentSpend, 2184);
  close(calculateLine(workload({ requests: 1000, input: 272_001 })).currentSpend, 4364.016);
});

test('frontier quality filters tier 1 and tier 2 candidates and disables routing', () => {
  const line = calculateLine(workload({ quality: 'frontier', task: 'code' }));
  assert.equal(line.options.length, 3);
  assert.ok(line.options.every(option => option.tier === 3));
  assert.equal(line.routed, null);
});

test('router keeps the current model for 70% of eligible traffic and never adds a whole-model switch', () => {
  const line = calculateLine(workload({ model: 'claude-haiku-5-5', input: 12_000, output: 300 }));
  assert.equal(line.recommended.id, 'claude-haiku-5-5');
  assert.equal(line.routed?.id, 'ministral-3-3b-25-12');
  close(line.savings.routing, 3.6);
  assert.equal(line.savings.downgrade, 0);
});

test('published combined rates prevent double-counting cache and batch', () => {
  const line = calculateLine(workload({
    model: 'gpt-6-luna', task: 'extraction', requests: 1_000_000, input: 2000, output: 0, prefix: 60, batch: 50,
  }));
  close(line.currentSpend, 200);
  close(line.savings.batch, 50);
  close(line.savings.caching, 60.3);
  close(line.optimizedSpend, 89.7);
  close(leverKeys.reduce((sum, key) => sum + line.savings[key], 0), line.currentSpend - line.optimizedSpend);
});

test('unpublished combinations use separate cohorts, with cache blocks rounded down', () => {
  const line = calculateLine(workload({
    model: 'ministral-3-3b-25-12', quality: 'cheapest', requests: 1_000_000,
    input: 2000, output: 0, prefix: 50, batch: 40,
  }));
  close(line.savings.caching, 41.472);
  close(line.savings.batch, 40);
  close(line.optimizedSpend, 118.528);
});

test('prefixes below the minimum and already-lowlist workloads show zero unearned savings', () => {
  const line = calculateLine(workload({
    model: 'ministral-3-3b-25-12', quality: 'cheapest', input: 50, prefix: 100, batch: 0,
  }));
  assert.equal(line.savings.caching, 0);
  assert.equal(line.currentSpend, line.optimizedSpend);
});

test('scenario options exclude models that cannot produce the requested output', () => {
  const line = calculateLine(workload({ task: 'code', quality: 'frontier', output: 100_000 }));
  assert.ok(line.options.length > 0);
  assert.ok(line.options.every(option => !['mistral', 'google', 'together'].includes(option.provider)));
});

test('line totals reconcile with aggregate levers and commitments apply to the remaining bill', () => {
  const report = calculateReport(sampleLines);
  close(report.monthlySavings, report.currentSpend - report.optimizedSpend);
  close(report.annualSavings, report.monthlySavings * 12);
  close(leverKeys.reduce((sum, key) => sum + report.savings[key], 0), report.monthlySavings);
  close(report.commitmentSavings, report.optimizedSpend * 0.2);
  close(report.committedSpend, report.optimizedSpend * 0.8);
});

test('report input rejects extra fields, invalid shares, unknown models and context overruns', () => {
  for (const invalid of [
    { ...workload(), email: 'private@example.com' },
    workload({ prefix: 101 }), workload({ model: 'made-up' }), workload({ input: 1_040_000, output: 100_000 }),
  ]) {
    assert.equal(reportRequestSchema.safeParse({ lines: [invalid] }).success, false);
  }
});
