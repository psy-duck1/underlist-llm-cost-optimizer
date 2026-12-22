import { money } from '../src/engine';
import type { Lead, StoredReport } from './storage';

export async function sendReportEmail(
  apiKey: string,
  from: string,
  lead: Lead,
  leadId: string,
  record: StoredReport,
  url: string,
  send = fetch,
) {
  const res = await send('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': `underlist-${leadId}`,
    },
    signal: AbortSignal.timeout(8_000),
    body: JSON.stringify({
      from,
      to: [lead.email],
      subject: 'Your Underlist cost report',
      text: [
        'Your LLM cost report is ready.',
        '',
        `Current monthly spend: ${money(record.report.currentSpend, 2)}`,
        `Estimated monthly spend: ${money(record.report.optimizedSpend, 2)}`,
        `Estimated annual savings: ${money(record.report.annualSavings, 2)}`,
        '',
        `Open your report: ${url}`,
        '',
        'The report link can be opened by anyone you share it with.',
      ].join('\n'),
    }),
  });
  if (!res.ok) throw new Error('Email provider did not accept the report');
}
