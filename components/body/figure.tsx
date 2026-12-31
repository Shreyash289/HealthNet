'use client';
import { useEffect, useRef, useState } from 'react';
import { region, type RegionId } from '@/lib/care/body';
import { useLang } from '@/lib/lang';
import { FlatFigure } from './flat';
import type { Stage } from './scene';
import { keepShot } from './shot';

/** The body people can turn and tap. The buttons next to it do the same job for keyboards and screen readers. */
export function Figure({ selected, lit, onPick }: { selected: RegionId | null; lit: RegionId[]; onPick: (id: RegionId) => void }) {
  const { t, pick } = useLang();
  const host = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const [ready, setReady] = useState(false);
  const [back, setBack] = useState(false);
  const [hovered, setHovered] = useState<RegionId | null>(null);
  const onTap = useRef(onPick);
  const now = useRef({ selected, lit });
  useEffect(() => { onTap.current = onPick; now.current = { selected, lit }; });

  useEffect(() => {
    // People who asked their phone to save data keep the drawing.
    if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
    let gone = false;
    const load = async () => {
      try {
        const { createStage } = await import('./scene');
        if (gone || !host.current || !label.current) return;
        stage.current = createStage(host.current, { label: label.current, onPick: (id) => onTap.current(id), onHover: setHovered, onTurn: setBack, onShot: keepShot });
        stage.current.show(now.current.selected, now.current.lit);
        setReady(true);
      } catch { /* No WebGL here, so the drawing stays. */ }
    };
    const timer = window.setTimeout(load, 60);
    return () => { gone = true; window.clearTimeout(timer); stage.current?.dispose(); stage.current = null; };
  }, []);

  const names = lit.join();
  useEffect(() => { stage.current?.show(selected, names ? (names.split(',') as RegionId[]) : []); }, [selected, names]);

  const named = hovered ?? selected;
  return (
    <div className="stage">
      <div ref={host} className="relative h-full w-full overflow-hidden">
        <div className={`absolute inset-0 grid place-items-center transition-opacity duration-300 ${ready ? 'pointer-events-none opacity-0' : ''}`}>
          <FlatFigure className="h-full w-full" onPick={onPick} lit={selected ? [selected, ...lit] : lit} />
        </div>
        <div ref={label} aria-hidden className={`tone-${named ? region(named).tone : 'leaf'} stage-label ${ready ? '' : 'hidden'}`}>{named ? pick(region(named)) : ''}</div>
      </div>
      {ready && (
        <button type="button" className="chip chip-small absolute bottom-2 right-2 sm:bottom-3 sm:right-3" onClick={() => stage.current?.turn(!back)}>
          <svg viewBox="0 0 20 20" className="mr-1.5 inline size-4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3.5 10a6.5 6.5 0 0 1 11.3-4.4L17 8M17 3.5V8h-4.5M16.5 10a6.5 6.5 0 0 1-11.3 4.4L3 12M3 16.5V12h4.5" /></svg>
          {back ? t('Show front', 'सामने से देखें') : t('Show back', 'पीछे से देखें')}
        </button>
      )}
    </div>
  );
}
