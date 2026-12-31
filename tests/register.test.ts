import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkDoctor, parseDoctor, RegisterUnavailableError, searchRegister, type RegisterPage } from '@/lib/register/imr';
import { degreeLevel, matchDoctorName, numberQuery, sameNumber } from '@/lib/register/match';

/** Invented people. */
const raw = (name: string, registration_no: string, over = {}) => ({ name, registration_no, state_medical_council: 'Karnataka Medical Council', registration_date: '01/02/1999', qualification: 'M.B.B.S', removed_status: null, ...over });
const register = (...rows: ReturnType<typeof raw>[]) => async (q: { name?: string; number?: string }): Promise<RegisterPage> => {
  const doctors = rows.filter((r) => (!q.name || r.name.toUpperCase().includes(q.name.toUpperCase())) && (!q.number || r.registration_no.includes(q.number))).map(parseDoctor);
  return { doctors, total: doctors.length };
};
const book = register(raw('RAMESH KUMAR IYER', '12345'), raw('IYER ANITA', '777'), raw('SUNITA PRAKASH RAO', '9001'));

describe('verdicts', () => {
  it.each([
    [{ name: 'Dr. Ramesh Kumar Iyer', number: '12345' }, 'registered'], [{ name: 'Anita Iyer', number: 'KMC 777' }, 'registered'], [{ name: 'Sunita Rao', number: '09001' }, 'registered'],
    [{ name: 'R. Iyer', number: '12345' }, 'similar'], [{ name: 'Mickey Mouse', number: '12345' }, 'mismatch'], [{ name: 'Anita Iyer', number: '778' }, 'other_number'],
    [{ name: 'Nobody Here', number: '5' }, 'not_found'], [{ name: 'Anita Iyer' }, 'choose'], [{ number: '777' }, 'choose'],
  ])('%j is %s', async (input, want) => expect((await checkDoctor(input, book)).verdict).toBe(want));
  it('does not mistake 112345 for 12345', async () => {
    expect((await checkDoctor({ name: 'Asha Pillai', number: '12345' }, register(raw('ASHA PILLAI', '112345')))).verdict).toBe('other_number');
  });
  it('shows a removal mark', async () => {
    expect((await checkDoctor({ name: 'Asha Pillai', number: '5' }, register(raw('ASHA PILLAI', '5', { removed_status: '1' })))).verdict).toBe('removed');
  });
  it('asks for more detail when the register has more than it can return', async () => {
    expect((await checkDoctor({ name: 'Kumar', number: '' }, async () => ({ doctors: [parseDoctor(raw('KUMAR A', '1'))], total: 25_000 }))).verdict).toBe('narrow');
  });
});

describe('names', () => {
  it.each([
    ['Dr Anita Sharma', 'SHARMA, ANITA', 'same'], ['Deviprasad Shetty', 'DEVI PRASAD SHETTY', 'same'], ['Anita Sharma', 'ANITA SHARMA D/O RAMESH SHARMA', 'same'],
    ['Manish Gupta', 'MANISHA GUPTA', 'different'], ['Anita Sharma', 'ANITA VERMA', 'different'], ['Ramesh Gupta', 'SURESH GUPTA', 'different'], ['Sreenivas Rao', 'SRINIVAS RAO', 'same'],
  ])('%s and %s: %s', (a, b, want) => expect(matchDoctorName(a, b)).toBe(want));
});

it.each([['KMC 17797', '17797', true], ['017797', '17797', true], ['17797', '117797', false], ['DMC/12', 'KMC/12', false], ['2019/05/1234', '2019/05/1234', true]])('number %s and %s: %s', (a, b, want) => expect(sameNumber(a, b)).toBe(want));
it.each([['KMC 17797', '17797'], ['2019/05/1234', '2019/05/1234'], ['no digits', '']])('searches %s as %s', (a, b) => expect(numberQuery(a)).toBe(b));
it.each([['M.B.B.S', 'basic'], ['MD (General Medicine)', 'specialist'], ['DNB', 'specialist'], ['DM Cardiology', 'super'], ['M.Ch', 'super'], ['D.G.O', 'diploma'], ['Diplomate of National Board', 'specialist']])('%s is %s', (d, want) => expect(degreeLevel(d)).toBe(want));

it('drops birth dates, parents and home addresses', () => {
  const d = parseDoctor({ ...raw('ANITA RAO D/O RAMESH RAO', '1'), father_name: 'RAMESH RAO', dob: '01/01/1970', permanent_address: '12 Secret Street' } as Parameters<typeof parseDoctor>[0]);
  expect(JSON.stringify(d)).not.toMatch(/RAMESH|1970|Secret/);
});

describe('when the register is down', () => {
  afterEach(() => vi.unstubAllGlobals());
  it.each([['an error page', () => new Response('<html>', { status: 200 })], ['a server error', () => new Response('', { status: 502 })], ['an unexpected body', () => Response.json({ success: false })]])('%s never reads as "not found"', async (_n, reply) => {
    vi.stubGlobal('fetch', async () => reply());
    await expect(searchRegister({ name: String(Math.random()) })).rejects.toBeInstanceOf(RegisterUnavailableError);
  });
});
