/**
 * Fixed-window limit held in memory. Each serverless instance counts separately, so this
 * slows down casual abuse of the upstream registry; it is not a hard global quota.
 */
const windows = new Map<string, { start: number; count: number }>();

export function allow(key: string, limit: number, windowMs = 60_000, now = Date.now()): boolean {
  if (windows.size > 10_000) windows.clear();
  const w = windows.get(key);
  if (!w || now - w.start >= windowMs) {
    windows.set(key, { start: now, count: 1 });
    return true;
  }
  return ++w.count <= limit;
}

export function clientKey(req: Request, scope: string): string {
  return `${scope}:${req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'}`;
}
