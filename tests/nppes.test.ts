import { beforeEach, expect, it, vi } from 'vitest';

const fetchMock = vi.hoisted(() => vi.fn());
vi.mock('undici', async (original) => ({ ...(await original<typeof import('undici')>()), fetch: fetchMock }));
const { clearRegistryCache, lookupNpi, SourceUnavailableError } = await import('@/lib/sources/nppes');

const reply = (body: unknown, status = 200) => ({ ok: status < 400, status, json: async () => body });
beforeEach(() => { fetchMock.mockReset(); clearRegistryCache(); });

it('tells "no such provider" apart from an error sent with a 200 status', async () => {
  fetchMock.mockResolvedValue(reply({ result_count: 0, results: [] }));
  expect(await lookupNpi('1234567893')).toBeNull();
  clearRegistryCache();
  fetchMock.mockResolvedValue(reply({ Errors: [{ description: 'Service busy' }] }));
  await expect(lookupNpi('1234567893')).rejects.toBeInstanceOf(SourceUnavailableError);
});

it('retries once, then caches', async () => {
  const record = { number: '1003000126', enumeration_type: 'NPI-1', basic: { first_name: 'JANE', last_name: 'ROE', status: 'A', last_updated: '2026-01-01' },
    addresses: [{ address_purpose: 'MAILING', address_1: 'PO BOX 1', country_code: 'US' }, { address_purpose: 'LOCATION', address_1: '10 MAIN ST', country_code: 'US' }] };
  fetchMock.mockRejectedValueOnce(new Error('reset')).mockResolvedValue(reply({ results: [record] }));
  const first = await lookupNpi('1003000126');
  expect(first?.locations.map((l) => l.line1)).toEqual(['10 MAIN ST']); // mailing addresses are left out
  await lookupNpi('1003000126');
  expect(fetchMock).toHaveBeenCalledTimes(2);
});
