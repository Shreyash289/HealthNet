import type { RegionId } from '@/lib/care/body';
import { CLAY, FRAME, PARTS, type Part } from './parts';

const FULL = `${FRAME.left} ${-FRAME.top} ${FRAME.right - FRAME.left} ${FRAME.top - FRAME.bottom}`;
/** `#ff8427` darker or lighter, for the soft edge that makes a flat shape look round. */
const shade = (hex: string, by: number) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * by))).toString(16).padStart(2, '0')).join('');

function Shape({ p }: { p: Part }) {
  const [x, y] = p.at;
  if (!p.to) return <ellipse cx={x} cy={-y} rx={p.size[0]} ry={p.size[1]} fill={`url(#clay-${p.color.slice(1)})`} />;
  return <line x1={x} y1={-y} x2={p.to[0]} y2={-p.to[1]} stroke={shade(p.color, 0.94)} strokeWidth={p.size[0] * 2} strokeLinecap="round" />;
}

/** The figure as a drawing: shown at once while the 3D one loads, and kept on phones that cannot show 3D. */
export function FlatFigure({ view = FULL, onPick, lit = [], className }: { view?: string; onPick?: (id: RegionId) => void; lit?: RegionId[]; className?: string }) {
  const colors = [...new Set(PARTS.map((p) => p.color))];
  const pick = (id: RegionId) => (onPick ? { onClick: () => onPick(id), style: { cursor: 'pointer' } } : {});
  const glow = (id: RegionId) => (lit.includes(id) ? { stroke: '#fff', strokeWidth: 0.1, paintOrder: 'stroke' as const } : {});
  return (
    <svg viewBox={view} className={className} aria-hidden focusable="false">
      <defs>{colors.map((c) => (
        <radialGradient key={c} id={`clay-${c.slice(1)}`} cx="38%" cy="28%" r="80%"><stop offset="0" stopColor={shade(c, 1.14)} /><stop offset="0.55" stopColor={c} /><stop offset="1" stopColor={shade(c, 0.76)} /></radialGradient>
      ))}</defs>
      <ellipse cx="0" cy="0.22" rx="2.6" ry="0.42" fill={shade(CLAY.podium, 0.75)} />
      <ellipse cx="0" cy="0" rx="2.6" ry="0.42" fill={CLAY.podium} />
      {PARTS.map((p, i) => <g key={i} {...pick(p.region)} {...glow(p.region)}><Shape p={p} /></g>)}
      <g {...pick('head')}><path d="M-1.74 -7.05 C-1.95 -9.2 1.95 -9.2 1.74 -7.05 C1.2 -8.05 0.2 -7.75 -0.35 -8.05 C-0.8 -7.75 -1.45 -7.75 -1.74 -7.05Z" fill={CLAY.hair} /></g>
      <g {...pick('eyes')} {...glow('eyes')}>
        <rect x="-1.15" y="-7.4" width="2.3" height="0.75" fill="transparent" stroke="none" />
        {[-0.62, 0.62].map((x) => <g key={x}><ellipse cx={x} cy="-7" rx="0.2" ry="0.28" fill={CLAY.eye} /><circle cx={x - 0.06} cy="-7.1" r="0.07" fill="#fff" stroke="none" /></g>)}
      </g>
      <g {...pick('teeth')} {...glow('teeth')}><path d="M-0.55 -6.2 H0.55 C0.5 -5.55 -0.5 -5.55 -0.55 -6.2Z" fill={CLAY.mouth} /><path d="M-0.46 -6.2 H0.46 L0.4 -6.02 H-0.4Z" fill="#fff" stroke="none" /></g>
      <path {...pick('chest')} transform="translate(0.45 -4.68) scale(0.36)" d="M0 0.9 C-1.5 -0.1 -0.95 -1.15 0 -0.45 C0.95 -1.15 1.5 -0.1 0 0.9Z" fill={CLAY.heart} />
      <circle cx="0" cy="-3.25" r="0.07" fill={shade(CLAY.tummy, 0.6)} />
    </svg>
  );
}
