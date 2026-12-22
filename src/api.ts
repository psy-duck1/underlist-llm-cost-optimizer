import type { Report } from './engine';

export interface SharedReport {
  id: string;
  report: Report;
  createdAt: number;
}

export interface PageData {
  intake: boolean;
  email: boolean;
  bookingUrl?: string;
  report?: SharedReport;
  missing?: boolean;
}

export async function post<T>(path: string, data: unknown): Promise<T> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(18_000),
  });
  const result = await response.json();
  if (!response.ok) {
    const message = result && typeof result === 'object' && 'error' in result && typeof result.error === 'string'
      ? result.error : 'Something went wrong. Please try again.';
    throw new Error(message);
  }
  return result as T;
}

export function errorText(error: unknown) {
  if (error instanceof Error && error.name !== 'TimeoutError' && error.name !== 'TypeError') return error.message;
  return 'The request did not finish. Please try again.';
}
