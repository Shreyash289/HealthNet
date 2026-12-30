/** Reduce a US phone number to its 10 digits, dropping a leading 1 and any extension. */
export function normalizePhone(value: string | undefined | null): string {
  const withoutExt = (value ?? '').replace(/\s*(?:ext\.?|extension|x|#)\s*\d+\s*$/i, '');
  const digits = withoutExt.replace(/\D/g, '');
  return digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
}

/**
 * True when the number could be dialled in the US numbering plan.
 * Counting digits is not enough: 0000000000 has ten of them.
 */
export function isDialable(value: string | undefined | null): boolean {
  const d = normalizePhone(value);
  if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(d)) return false;
  if (/^\d11/.test(d)) return false; // N11 codes (411, 911) are not area codes
  if (/^\d{3}\d11/.test(d)) return false; // nor are they exchanges
  if (/^\d{3}55501\d{2}$/.test(d)) return false; // reserved for fiction
  return !/^(\d)\1{9}$/.test(d);
}

export function formatPhone(value: string | undefined | null): string {
  const d = normalizePhone(value);
  return d.length === 10 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : (value ?? '');
}
