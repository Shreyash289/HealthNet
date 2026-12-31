import { VERDICT_LABELS } from '@/lib/labels';
import type { CheckStatus, Verdict } from '@/lib/types';

type Tone = 'good' | 'warn' | 'bad' | 'idle';
const TONES: Record<Tone, string> = {
  good: 'bg-good-soft text-good', warn: 'bg-warn-soft text-warn', bad: 'bg-bad-soft text-bad', idle: 'bg-idle-soft text-idle',
};
const PATHS: Record<Tone, string> = { good: 'M3.5 8.5l3 3 6-7', warn: 'M8 3.5v5.5M8 12.2v.1', bad: 'M4 4l8 8M12 4l-8 8', idle: 'M4 8h8' };

const VERDICT_TONES: Record<Verdict, Tone> = { excluded: 'bad', mismatch: 'bad', invalid: 'bad', review: 'warn', incomplete: 'idle', consistent: 'good' };
const CHECKS: Record<CheckStatus, { label: string; tone: Tone }> = {
  pass: { label: 'Agrees', tone: 'good' }, warn: { label: 'Check this', tone: 'warn' }, fail: { label: 'Problem', tone: 'bad' },
  unknown: { label: 'Could not check', tone: 'idle' }, skipped: { label: 'Not given', tone: 'idle' },
};

function Icon({ tone }: { tone: Tone }) {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[tone]} />
    </svg>
  );
}

export function Tag({ tone, label }: { tone: Tone; label: string }) {
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-sm font-semibold ${TONES[tone]}`}><Icon tone={tone} />{label}</span>;
}
export const VerdictTag = ({ verdict }: { verdict: Verdict }) => <Tag tone={VERDICT_TONES[verdict]} label={VERDICT_LABELS[verdict]} />;
export const CheckTag = ({ status, label }: { status: CheckStatus; label?: string }) => <Tag {...CHECKS[status]} {...(label && { label })} />;
