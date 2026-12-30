import { expect, it } from 'vitest';
import { run } from '../scripts/benchmark';

it.each(['sample', 'holdout'] as const)('holds the benchmark on the %s', (set) => {
  const rows = [...run(set).values()];
  const sum = (genuine: boolean, k: 'n' | 'v2' | 'rejected') => rows.filter((r) => r.genuine === genuine).reduce((s, r) => s + r[k], 0);
  expect(sum(true, 'rejected')).toBe(0);
  expect(sum(true, 'v2') / sum(true, 'n')).toBeGreaterThan(0.99);
  expect(sum(false, 'v2') / sum(false, 'n')).toBeLessThan(0.005);
});
