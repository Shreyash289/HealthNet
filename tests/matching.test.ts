import { describe, expect, it } from 'vitest';
import { matchAddress } from '@/lib/address';
import { matchOrganization, matchPerson } from '@/lib/names';
import { isValidNpi } from '@/lib/npi';
import { isDialable, normalizePhone } from '@/lib/phone';

describe('NPI check digit', () => {
  it.each(['1234567893', '1003000126', '1881018208'])('accepts %s', (n) => expect(isValidNpi(n)).toBe(true));
  it.each(['1234567890', '1003000127', '3003000126', '100300012', '', 'abcdefghij'])('rejects %j', (n) => expect(isValidNpi(n)).toBe(false));
});

describe('phone', () => {
  it.each(['507-284-2511', '+1 (507) 284-2511', '507.284.2511 ext. 12', '15072842511'])('normalizes %s', (p) => {
    expect(normalizePhone(p)).toBe('5072842511');
    expect(isDialable(p)).toBe(true);
  });
  it.each(['0000000000', '1234567890', '555-555-0100', '507-911-2511', '1234', ''])('rejects %j', (p) => expect(isDialable(p)).toBe(false));
});

describe('person names', () => {
  const jane = { first: 'KATHERINE', middle: 'LEE', last: "O'BRIEN" };
  it.each([
    ['Katherine O’Brien', 'exact'], ["O'Brien, Katherine", 'exact'], ['Dr. Katherine Lee OBrien, MD', 'exact'],
    ['Kate OBrien', 'close'], ['Lee O’Brien', 'close'], ['Obrien Katherine', 'close'],
    ['K. O’Brien', 'partial'], ['O’Brien', 'partial'], ['Katherine Quinn O’Brien', 'partial'],
    ['Katherine Miller', 'different'], ['Susan O’Brien', 'different'], ['', 'different'],
  ])('%j is %s', (given, expected) => expect(matchPerson(given, jane)).toBe(expected));

  it('handles names of more than two words', () => {
    expect(matchPerson('Maria Lizbeth Alvarado-Garcia', { first: 'MARIA LIZBETH', last: 'ALVARADO-GARCIA' })).toBe('exact');
    expect(matchPerson('Mona Al Banna, MB BCh, MSc', { first: 'MONA', last: 'AL BANNA' })).toBe('exact');
    expect(matchPerson('Ana Garcia Lopez', { first: 'ANA', last: 'GARCIA' })).toBe('close');
    expect(matchPerson('José Nuñez', { first: 'JOSE', last: 'NUNEZ' })).toBe('exact');
  });
  it('does not accept a near-identical but different person', () => {
    expect(matchPerson('Mario Lopez', { first: 'MARIA', last: 'LOPEZ' })).toBe('partial');
    expect(matchPerson('Maria Teresa Alvarado', { first: 'MARIA LIZBETH', last: 'ALVARADO' })).toBe('partial');
  });
  it('ignores credentials it has never seen', () => {
    expect(matchPerson('Rami Haddad, Specialist Dentist', { first: 'RAMI', last: 'HADDAD' })).toBe('exact');
  });
});

describe('organization names', () => {
  it.each([
    ['Mayo Clinic', 'MAYO CLINIC', 'exact'], ['The Mayo Clinic, Inc.', 'MAYO CLINIC', 'exact'],
    ['Example Fake Clinic', 'MAYO CLINIC', 'different'], ['Family Medical Clinic', 'FAMILY MEDICAL CENTER', 'different'],
  ])('%s / %s is %s', (a, b, expected) => expect(matchOrganization(a, b)).toBe(expected));
});

describe('addresses', () => {
  const reg = { line1: '200 1ST ST SW', city: 'ROCHESTER', state: 'MN', zip: '559050001' };
  it.each([
    ['200 First Street SW, Rochester, MN 55905', 'street'], ['200 1st St SW Rochester MN', 'street'],
    ['99 Elm Ave, Rochester, MN 55905', 'zip'], ['99 Elm Ave, Rochester, MN 55901', 'city'],
    ['99 Elm Ave, Duluth, MN 55802', 'state'], ['200 First St SW, Rochester, NY 14604', 'none'], ['', 'unknown'],
  ])('%j is %s', (given, expected) => expect(matchAddress(given, reg)).toBe(expected));
  it('handles streets named after a direction or a letter', () => {
    expect(matchAddress('205 N East Ave, Jackson, MI 49201', { line1: '205 N EAST AVE', city: 'JACKSON', state: 'MI', zip: '49201' })).toBe('street');
    expect(matchAddress('1235 E Street, Fresno, CA 93706', { line1: '1235 E ST', city: 'FRESNO', state: 'CA', zip: '93706' })).toBe('street');
  });
});
