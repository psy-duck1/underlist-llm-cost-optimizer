import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jsonBody, ipKey, HttpError } from '../server/http';
import { imageHeight, imageWidth, shareImage } from '../server/og';
import { sendReportEmail } from '../server/email';
import { calculateReport } from '../src/engine';
import { sampleLines } from '../src/workload';

test('oversized JSON streams are rejected even without a Content-Length', async () => {
  const request = new Request('https://underlist.example/api/reports', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: 'x'.repeat(500) }),
  });
  await assert.rejects(jsonBody(request, 50), (error: unknown) => error instanceof HttpError && error.status === 413);
});

test('rate-limiting keys ignore visitor-controlled forwarding headers', async () => {
  const first = await ipKey(new Request('https://underlist.example', { headers: { 'x-forwarded-for': '198.51.100.10' } }));
  const second = await ipKey(new Request('https://underlist.example', { headers: { 'x-forwarded-for': '198.51.100.11' } }));
  assert.equal(first, second);
  const trusted = await ipKey(new Request('https://underlist.example', { headers: { 'cf-connecting-ip': '198.51.100.10' } }));
  assert.notEqual(first, trusted);
});

test('share image dimensions match Open Graph metadata and change with the savings amount', () => {
  const a = shareImage(1000);
  const b = shareImage(2000);
  assert.deepEqual(Array.from(new Uint8Array(a, 0, 8)), [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(new DataView(a).getUint32(16), imageWidth);
  assert.equal(new DataView(a).getUint32(20), imageHeight);
  assert.notDeepEqual(new Uint8Array(a), new Uint8Array(b));
});

test('email sender uses a stable provider idempotency key and a report URL', async () => {
  await sendReportEmail('secret', 'reports@example.com', {
    email: 'person@example.com', company: '', role: '', spend: '', purpose: 'report',
  }, 'test-lead', { id: 'test-report', createdAt: 0, report: calculateReport(sampleLines) },
  'https://underlist.example/r/test-report', async (url, init) => {
    assert.equal(url, 'https://api.resend.com/emails');
    assert.equal(new Headers(init?.headers).get('Idempotency-Key'), 'underlist-test-lead');
    const body = JSON.parse(String(init?.body));
    assert.deepEqual(body.to, ['person@example.com']);
    assert.match(body.text, /https:\/\/underlist\.example\/r\/test-report/);
    return Response.json({ id: 'test-message' });
  });
});
