import type { SearchResult } from '@/app/api/search/route';
import type { ProviderInput, Report } from './types';

export class RequestError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

async function read<T>(request: Promise<Response>): Promise<T> {
  let res: Response;
  try {
    res = await request;
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    throw new RequestError('Could not reach HealthNet. Check your connection and try again.', 0);
  }
  const body = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok || !body) throw new RequestError(body?.error ?? 'Something went wrong on our side. Try again.', res.status);
  return body;
}

export const verify = (input: ProviderInput, signal?: AbortSignal) =>
  read<Report>(fetch('/api/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input), signal }));

export const search = (query: Record<string, string>) =>
  read<{ results: SearchResult[] }>(fetch(`/api/search?${new URLSearchParams(query)}`)).then((r) => r.results);
