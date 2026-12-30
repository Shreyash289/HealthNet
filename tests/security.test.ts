import { describe, expect, it } from 'vitest';
import { isPublicAddress } from '@/lib/net';
import { allow } from '@/lib/rate-limit';
import { readSite } from '@/lib/sources/website';

describe('website checks cannot reach private networks', () => {
  it.each(['127.0.0.1', '10.1.2.3', '172.16.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1', '64:ff9b::7f00:1', '2002:7f00:1::'])(
    '%s is not public', (ip) => expect(isPublicAddress(ip)).toBe(false));
  it.each(['1.1.1.1', '93.184.215.14', '2606:4700::1111'])('%s is public', (ip) => expect(isPublicAddress(ip)).toBe(true));
  it.each([
    'http://127.0.0.1/', 'http://169.254.169.254/latest/meta-data/', 'http://[::1]/', 'http://2130706433/', 'http://0x7f.1/',
    'http://localhost/', 'file:///etc/passwd', 'ftp://example.com/', 'http://user:pw@example.com/', 'http://example.com:8080/', 'not a url',
  ])('refuses %s', async (url) => expect((await readSite(url)).state).toBe('refused'));
});

it('limits requests per window', () => {
  const hits = Array.from({ length: 4 }, () => allow('t', 3, 1000, 5000));
  expect(hits).toEqual([true, true, true, false]);
  expect(allow('t', 3, 1000, 6001)).toBe(true);
});
