'use client';
import { useSyncExternalStore } from 'react';
import type { Shot } from '@/lib/care/body';
import { FlatFigure } from './flat';
import { SHOTS } from './parts';

/** Close-ups taken by the 3D scene. Until there is one, the same crop of the flat drawing is shown. */
const shots = new Map<Shot, string>();
const listeners = new Set<() => void>();
export const keepShot = (shot: Shot, url: string) => { shots.set(shot, url); listeners.forEach((tell) => tell()); };
const subscribe = (tell: () => void) => { listeners.add(tell); return () => { listeners.delete(tell); }; };

export function BodyShot({ shot, className = '' }: { shot: Shot; className?: string }) {
  const url = useSyncExternalStore(subscribe, () => shots.get(shot), () => undefined);
  const { x, y, half } = SHOTS[shot];
  return (
    <span className={`porthole ${className}`} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt="" /> : <FlatFigure view={`${x - half} ${-y - half} ${half * 2} ${half * 2}`} />}
    </span>
  );
}
