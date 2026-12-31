'use client';
import 'leaflet/dist/leaflet.css';
import type { LayerGroup, Map as LeafletMap, Marker } from 'leaflet';
import { useEffect, useRef } from 'react';
import type { Tone } from '@/lib/care/body';
import type { Place, Point } from '@/lib/places/types';

/** The list carries the same information, so the map is an extra for people who can see it. */
export function PlaceMap({ from, places, tone, active, onPick, label }: { from: Point; places: Place[]; tone: Tone; active: string | null; onPick: (id: string) => void; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const live = useRef<{ L: typeof import('leaflet'); map: LeafletMap; layer: LayerGroup } | null>(null);
  const pins = useRef(new Map<string, Marker>());
  const pick = useRef(onPick);
  useEffect(() => { pick.current = onPick; });

  useEffect(() => {
    let gone = false;
    void (async () => {
      const mod = await import('leaflet');
      const L = (mod as unknown as { default?: typeof mod }).default ?? mod;
      if (gone || !box.current) return;
      if (!live.current) {
        const map = L.map(box.current, { scrollWheelZoom: false, attributionControl: true });
        map.attributionControl.setPrefix(false);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
        live.current = { L, map, layer: L.layerGroup().addTo(map) };
      }
      const { map, layer } = live.current;
      layer.clearLayers();
      pins.current.clear();
      L.marker([from.lat, from.lng], { icon: L.divIcon({ className: '', html: '<div class="you"></div>', iconSize: [18, 18] }), interactive: false, keyboard: false }).addTo(layer);
      places.forEach((p, i) => {
        const icon = L.divIcon({ className: '', html: `<div class="pin ${p.fit === 'match' ? `tone-${tone}` : 'pin-soft'}"><span>${i + 1}</span></div>`, iconSize: [32, 32], iconAnchor: [16, 38] });
        const m = L.marker([p.lat, p.lng], { icon, title: p.name, alt: p.name }).addTo(layer).on('click', () => pick.current(p.id));
        pins.current.set(p.id, m);
      });
      // Fit the top of the list. One far hospital should not shrink the whole map.
      const near = places.slice(0, 6);
      map.fitBounds(L.latLngBounds([[from.lat, from.lng], ...near.map((p) => [p.lat, p.lng] as [number, number])]), { padding: [36, 36], maxZoom: 16 });
    })();
    return () => { gone = true; };
  }, [from, places, tone]);

  useEffect(() => () => { live.current?.map.remove(); live.current = null; }, []);

  useEffect(() => {
    for (const [id, m] of pins.current) {
      m.getElement()?.querySelector('.pin')?.classList.toggle('pin-on', id === active);
      m.setZIndexOffset(id === active ? 1000 : 0);
    }
    const m = active ? pins.current.get(active) : null;
    if (m && live.current && !live.current.map.getBounds().contains(m.getLatLng())) live.current.map.panTo(m.getLatLng());
  }, [active]);

  return <div ref={box} role="region" aria-label={label} className="isolate h-64 w-full overflow-hidden rounded-[18px] border-2 border-line bg-sunken lg:h-[30rem]" />;
}
