import { z } from 'zod';
import type { PageData } from '../src/api';
import { calculateReport, money } from '../src/engine';
import { sampleLines } from '../src/workload';
import { reportRequestSchema } from './validation';
import { sendReportEmail } from './email';
import { HttpError, ipKey, jsonBody, securityHeaders, uuidPattern } from './http';
import { DAILY_CALLS, extractWorkload, intakeRequestSchema } from './intake';
import { imageHeight, imageWidth, shareImage } from './og';
import { markEmailed, readReport, reserve, saveLead, saveReport, type StoredReport } from './storage';

declare const UNDERLIST_SHELL: string;
declare const UNDERLIST_LANDING: string;
declare const UNDERLIST_ASSETS: Record<string, { type: string; bytes: string }>;

interface Env {
  DB: D1Database;
  OPENAI_API_KEY?: string;
  RESEND_API_KEY?: string;
  REPORT_FROM?: string;
  IP_HASH_SECRET?: string;
  PUBLIC_ORIGIN?: string;
  METERLINE_BOOKING_URL?: string;
}

const hour = 60 * 60 * 1000;
const day = 24 * hour;
const publicRoute = new RegExp(`^/r/(${uuidPattern})(/og\\.png)?/?$`);
const spendBands = ['', 'Under $100', '$100–$499', '$500–$999', '$1,000–$4,999', '$5,000–$19,999', '$20,000 or more'] as const;

const leadSchema = z.strictObject({
  reportId: z.string().uuid(),
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  company: z.string().trim().max(100).default(''),
  role: z.string().trim().max(100).default(''),
  spend: z.enum(spendBands).default(''),
  purpose: z.enum(['report', 'alert', 'call']),
  website: z.string().max(150).default(''),
});

const landingTitle = 'Underlist | LLM cost optimizer';
const landingDescription = 'See what you spend on models today, where you can cut costs, and what each change would save.';
const landingAnnual = calculateReport(sampleLines).annualSavings;
const emailEnabled = (env: Env) => Boolean(env.RESEND_API_KEY && env.REPORT_FROM);

function json(data: unknown, status = 200, headers?: HeadersInit) {
  return Response.json(data, { status, headers: { ...securityHeaders, 'Cache-Control': 'no-store', ...headers } });
}

function httpsUrl(value?: string) {
  try {
    const url = new URL(value ?? '');
    if (url.protocol === 'https:' && !url.username && !url.password) return url;
  } catch { /* Optional URL setting. */ }
  return undefined;
}

function canonicalOrigin(url: URL, env: Env) {
  return httpsUrl(env.PUBLIC_ORIGIN)?.origin ?? url.origin;
}

function escapeHtml(value: string) {
  const chars: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return value.replace(/[&<>"']/g, char => chars[char]);
}

function page(url: URL, env: Env, record?: StoredReport, missing = false) {
  const origin = canonicalOrigin(url, env);
  const address = record ? `${origin}/r/${record.id}` : `${origin}/`;
  const title = record ? `Save ${money(record.report.annualSavings)}/year | Underlist`
    : missing ? 'Report not found | Underlist' : landingTitle;
  const description = record
    ? `${record.report.lines.length} workloads · ${money(record.report.currentSpend)}/mo today · ${money(record.report.optimizedSpend)}/mo estimated.`
    : landingDescription;
  const preview = record ? `${address}/og.png` : `${origin}/og.png`;
  const tags = [
    ['description', description], ['og:title', title], ['og:description', description],
    ['og:url', address], ['og:type', 'website'], ['og:image', preview],
    ['og:image:width', String(imageWidth)], ['og:image:height', String(imageHeight)],
    ['og:image:alt', record ? `Underlist estimate of ${money(record.report.annualSavings)} in annual savings` : 'Underlist sample cost report'],
    ['twitter:card', 'summary_large_image'], ['twitter:title', title],
    ['twitter:description', description], ['twitter:image', preview],
  ].map(([name, value]) => `<meta ${name.startsWith('og:') ? 'property' : 'name'}="${name}" content="${escapeHtml(value)}">`).join('');
  const booking = httpsUrl(env.METERLINE_BOOKING_URL);
  const data: PageData = {
    intake: Boolean(env.OPENAI_API_KEY),
    email: emailEnabled(env),
    bookingUrl: booking?.href,
    report: record,
    missing,
  };
  const payload = JSON.stringify(data).replace(/</g, '\\u003c');
  const rendered = UNDERLIST_SHELL
    .replace('<!--underlist-landing-->', () => record || missing ? '' : UNDERLIST_LANDING)
    .replace(/<title>.*?<\/title>/, () => `<title>${escapeHtml(title)}</title>`)
    .replace('<!--underlist-head-->', () => tags + `<link rel="canonical" href="${escapeHtml(address)}">`
      + (record || missing ? '<meta name="robots" content="noindex">' : ''))
    .replace('<!--underlist-data-->', () => `<script type="application/json" id="underlist-data">${payload}</script>`);

  return new Response(rendered, {
    status: missing ? 404 : 200,
    headers: {
      ...securityHeaders,
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache',
      'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
    },
  });
}

function imageResponse(amount: number) {
  return new Response(shareImage(amount), {
    headers: { ...securityHeaders, 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' },
  });
}

async function checkLimit(request: Request, env: Env, operation: string, max: number) {
  const now = Date.now();
  const bucket = Math.floor(now / hour) * hour;
  const key = await ipKey(request, env.IP_HASH_SECRET);
  if (!await reserve(env.DB, `${operation}:${key}`, bucket, max)) {
    throw new HttpError(429, 'Too many requests. Please try again in a little while.', Math.ceil((bucket + hour - now) / 1000));
  }
}

async function createReport(request: Request, env: Env) {
  await checkLimit(request, env, 'report', 30);
  const input = reportRequestSchema.safeParse(await jsonBody(request, 10_000));
  if (!input.success) throw new HttpError(400, input.error.issues[0].message);
  return json(await saveReport(env.DB, calculateReport(input.data.lines)), 201);
}

async function parseIntake(request: Request, env: Env) {
  if (!env.OPENAI_API_KEY) throw new HttpError(503, 'AI intake is unavailable in this deployment.');
  await checkLimit(request, env, 'intake', 5);
  const input = intakeRequestSchema.safeParse(await jsonBody(request, 15_000));
  if (!input.success) throw new HttpError(400, 'Enter a workload description between 12 and 2,400 characters.');
  const now = Date.now();
  const bucket = Math.floor(now / day) * day;
  if (!await reserve(env.DB, 'intake-global', bucket, DAILY_CALLS)) {
    throw new HttpError(429, 'AI intake reached its daily limit. It resets at midnight UTC.', Math.ceil((bucket + day - now) / 1000));
  }
  try {
    return json(await extractWorkload(input.data.description, env.OPENAI_API_KEY));
  } catch {
    throw new HttpError(502, 'AI intake couldn’t produce a valid workload.');
  }
}

async function captureLead(request: Request, url: URL, env: Env) {
  await checkLimit(request, env, 'lead', 8);
  const input = leadSchema.safeParse(await jsonBody(request, 6000));
  if (!input.success || input.data.website) throw new HttpError(400, 'Check the email address and form fields.');
  const record = await readReport(env.DB, input.data.reportId);
  if (!record) throw new HttpError(404, 'This report could not be found.');
  const lead = await saveLead(env.DB, record.id, input.data);
  if (!lead) throw new HttpError(503, 'The request could not be saved. Please try again.');

  const prefix = input.data.purpose === 'alert' ? 'You’re signed up for price-drop updates.'
    : input.data.purpose === 'call' ? 'Your call request was saved.' : 'Your report was saved.';
  if (lead.emailed_at) return json({ message: `${prefix} The report link was already emailed.` });
  if (!env.RESEND_API_KEY || !env.REPORT_FROM) {
    return json({ message: `${prefix} Email delivery is unavailable here. Copy the public link to keep a copy.` }, 201);
  }
  if (Date.now() - lead.created_at > day) {
    return json({ message: `${prefix} The original email retry window has ended. Copy the public link to keep a copy.` });
  }

  try {
    await sendReportEmail(env.RESEND_API_KEY, env.REPORT_FROM, input.data, lead.id, record,
      `${canonicalOrigin(url, env)}/r/${record.id}`);
    await markEmailed(env.DB, lead.id);
    return json({ message: `${prefix} Check your inbox for the report link.` }, 201);
  } catch {
    throw new HttpError(502, `${prefix} Email couldn’t be sent. Try again or copy the public link.`);
  }
}

async function route(request: Request, env: Env) {
  const url = new URL(request.url);
  if (request.method === 'POST') {
    const origin = request.headers.get('Origin');
    if (origin && origin !== url.origin && origin !== canonicalOrigin(url, env)) {
      throw new HttpError(403, 'Submit the form from Underlist.');
    }
    if (url.pathname === '/api/reports') return createReport(request, env);
    if (url.pathname === '/api/intake') return parseIntake(request, env);
    if (url.pathname === '/api/leads') return captureLead(request, url, env);
  }
  if (request.method === 'GET' || request.method === 'HEAD') {
    if (url.pathname === '/') return page(url, env);
    if (url.pathname === '/og.png') return imageResponse(landingAnnual);
    const match = url.pathname.match(publicRoute);
    if (match) {
      const record = await readReport(env.DB, match[1]);
      if (match[2]) return record ? imageResponse(record.report.annualSavings) : new Response(null, { status: 404 });
      return page(url, env, record ?? undefined, !record);
    }
    const asset = Object.hasOwn(UNDERLIST_ASSETS, url.pathname) ? UNDERLIST_ASSETS[url.pathname] : undefined;
    if (asset) {
      return new Response(Uint8Array.from(atob(asset.bytes), char => char.charCodeAt(0)), {
        headers: {
          ...securityHeaders, 'Content-Type': asset.type,
          'Cache-Control': url.pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=86400',
        },
      });
    }
    if (!url.pathname.startsWith('/api/')) return page(url, env, undefined, true);
  }
  return json({ error: 'This route could not be found.' }, 404);
}

export default {
  async fetch(request: Request, env: Env) {
    try {
      const response = await route(request, env);
      return request.method === 'HEAD' ? new Response(null, response) : response;
    } catch (error) {
      if (error instanceof HttpError) {
        return json({ error: error.message }, error.status, error.retryAfter ? { 'Retry-After': String(error.retryAfter) } : undefined);
      }
      console.error('Underlist request failed', error instanceof Error ? error.name : 'UnknownError');
      return json({ error: 'Something went wrong. Please try again.' }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
