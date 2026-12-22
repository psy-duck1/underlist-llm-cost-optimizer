import type { Report } from '../src/engine';

export interface StoredReport {
  id: string;
  report: Report;
  createdAt: number;
}

export type Lead = {
  email: string;
  company: string;
  role: string;
  spend: string;
  purpose: 'report' | 'alert' | 'call';
};

export async function saveReport(db: D1Database, report: Report): Promise<StoredReport> {
  const id = crypto.randomUUID();
  const createdAt = Date.now();
  await db.prepare('INSERT INTO reports (id, payload, created_at) VALUES (?, ?, ?)')
    .bind(id, JSON.stringify(report), createdAt).run();
  return { id, report, createdAt };
}

export async function readReport(db: D1Database, id: string): Promise<StoredReport | null> {
  const record = await db.prepare('SELECT payload, created_at FROM reports WHERE id = ?')
    .bind(id).first<{ payload: string; created_at: number }>();
  if (!record) return null;
  return { id, report: JSON.parse(record.payload) as Report, createdAt: record.created_at };
}

export async function reserve(db: D1Database, scope: string, bucket: number, limit: number) {
  const record = await db.prepare(`
    INSERT INTO request_counters (scope, bucket) VALUES (?, ?)
    ON CONFLICT(scope, bucket) DO UPDATE SET count = count + 1
    WHERE count < ?
    RETURNING count
  `).bind(scope, bucket, limit).first<{ count: number }>();
  return record !== null;
}

export async function saveLead(db: D1Database, reportId: string, lead: Lead) {
  const createdAt = Date.now();
  return db.prepare(`
    INSERT INTO leads (id, report_id, email, company, role, spend, purpose, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(report_id, email, purpose) DO UPDATE SET company = excluded.company,
      role = excluded.role, spend = excluded.spend
    RETURNING id, emailed_at, created_at
  `).bind(crypto.randomUUID(), reportId, lead.email, lead.company, lead.role, lead.spend,
    lead.purpose, createdAt).first<{ id: string; emailed_at: number | null; created_at: number }>();
}

export async function markEmailed(db: D1Database, id: string) {
  await db.prepare('UPDATE leads SET emailed_at = ? WHERE id = ? AND emailed_at IS NULL')
    .bind(Date.now(), id).run();
}
