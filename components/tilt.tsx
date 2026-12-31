'use client';
import { useRef, type PointerEvent, type ReactNode } from 'react';

/** A card that leans towards the pointer, with a shine that follows it. The motion is in CSS, which switches it off for people who ask for less. */
export function Tilt({ className = '', children }: { className?: string; children: ReactNode }) {
  const card = useRef<HTMLDivElement>(null);
  const lean = (e: PointerEvent) => {
    const el = card.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width, y = (e.clientY - box.top) / box.height;
    el.style.setProperty('--ry', `${((x - 0.5) * 14).toFixed(2)}deg`);
    el.style.setProperty('--rx', `${((0.5 - y) * 12).toFixed(2)}deg`);
    el.style.setProperty('--sx', `${(x * 100).toFixed(1)}%`);
    el.style.setProperty('--sy', `${(y * 100).toFixed(1)}%`);
  };
  const rest = () => { card.current?.style.setProperty('--rx', '0deg'); card.current?.style.setProperty('--ry', '0deg'); };
  return <div className="tilt-room"><div ref={card} className={`tilt ${className}`} onPointerMove={lean} onPointerLeave={rest} onPointerUp={rest} onPointerCancel={rest}>{children}</div></div>;
}
