/** NPI check digit: Luhn over the number prefixed with 80840 (45 CFR 162.406). */
export function isValidNpi(value: string): boolean {
  if (!/^[12]\d{9}$/.test(value)) return false;
  const digits = `80840${value}`;
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

export function cleanNpi(value: string | undefined | null): string {
  return (value ?? '').replace(/[\s-]/g, '');
}
