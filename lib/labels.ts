import type { Verdict } from './types';

export const VERDICT_LABELS: Record<Verdict, string> = {
  excluded: 'Excluded', mismatch: 'Wrong provider', invalid: 'Invalid NPI', review: 'Details disagree',
  incomplete: 'Not enough information', consistent: 'Consistent',
};
