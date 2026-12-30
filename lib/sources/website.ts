import { fetch } from 'undici';
import { BlockedAddressError, isPublicAddress, publicAgent } from '../net';
import { isIP } from 'node:net';

const MAX_BYTES = 512 * 1024;
const MAX_REDIRECTS = 4;

export type SiteResult =
  | { state: 'ok'; text: string; host: string }
  | { state: 'blocked' | 'unreachable' | 'refused'; detail: string };

function parseUrl(value: string): URL | null {
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`);
    const host = url.hostname.replace(/^\[|\]$/g, '');
    if (!/^https?:$/.test(url.protocol) || url.username || url.password || url.port) return null;
    if (isIP(host) ? !isPublicAddress(host) : !host.includes('.')) return null;
    return url;
  } catch {
    return null;
  }
}

function toText(html: string): string {
  return html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#0?39;|&rsquo;/g, "'")
    .replace(/\s+/g, ' ');
}

/** Fetch a page a visitor typed in. The content is only searched on the server, never returned. */
export async function readSite(value: string): Promise<SiteResult> {
  let url = parseUrl(value);
  if (!url) return { state: 'refused', detail: 'That is not a public web address' };
  const signal = AbortSignal.timeout(8000);
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const res = await fetch(url, {
        dispatcher: publicAgent, redirect: 'manual', signal,
        headers: { 'user-agent': 'HealthNet/2.0 (provider website check)', accept: 'text/html' },
      });
      const next = res.status >= 300 && res.status < 400 ? res.headers.get('location') : null;
      if (next) {
        await res.body?.cancel();
        url = parseUrl(new URL(next, url).href);
        if (!url) return { state: 'refused', detail: 'The site redirects to a non-public address' };
        continue;
      }
      if ([401, 403, 429, 503].includes(res.status)) {
        await res.body?.cancel();
        return { state: 'blocked', detail: `The site refused an automated check (HTTP ${res.status})` };
      }
      if (!res.ok) {
        await res.body?.cancel();
        return { state: 'unreachable', detail: `The site returned HTTP ${res.status}` };
      }
      const chunks: Uint8Array[] = [];
      let size = 0;
      for await (const chunk of res.body ?? []) {
        chunks.push(chunk as Uint8Array);
        size += (chunk as Uint8Array).length;
        if (size >= MAX_BYTES) break;
      }
      return { state: 'ok', text: toText(Buffer.concat(chunks).subarray(0, MAX_BYTES).toString('utf8')), host: url.hostname };
    }
    return { state: 'unreachable', detail: 'Too many redirects' };
  } catch (err) {
    const cause = (err as Error).cause ?? err;
    if (cause instanceof BlockedAddressError) return { state: 'refused', detail: 'That is not a public web address' };
    const code = (cause as { code?: string }).code;
    return { state: 'unreachable', detail: code === 'ENOTFOUND' ? 'The domain does not exist' : 'The site did not respond' };
  }
}
