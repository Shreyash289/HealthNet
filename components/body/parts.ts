import type { RegionId, Shot } from '@/lib/care/body';

/**
 * One clay figure, described once. The 3D scene and the flat drawing both read this list, so a phone
 * without 3D gets the same figure with the same places to tap. Units: feet at y = 0, top of the head near 8.5.
 */
export const CLAY = {
  face: '#f08a4d', hair: '#43291a', ears: '#f5a800', chest: '#e0406a', tummy: '#a6d22c', shorts: '#138a50', arms: '#25b986', legs: '#a9502a', knees: '#cb6b3c',
  shoes: '#ff8427', cloud: '#fffdf6', glass: '#fffdf6', mercury: '#d5301f', eye: '#20140d', cheek: '#ee6572', podium: '#0f7040', rim: '#ffc530', spine: '#ffc530', mouth: '#7a1f1c', heart: '#fff1d0',
} as const;

type V = [number, number, number];
/** `sway`: moves with this group in the 3D scene. */
export interface Part { region: RegionId; color: string; at: V; size: V; to?: V; sway?: 'head' | 'armL' | 'armR' | 'cloud' | 'thermometer' }

const both = (p: Part): Part[] => {
  const flip = ([x, y, z]: V): V => [-x, y, z];
  return [p, { ...p, at: flip(p.at), ...(p.to && { to: flip(p.to) }), ...(p.sway === 'armR' && { sway: 'armL' as const }) }];
};

/** Balls and rounded limbs, back to front. */
export const PARTS: Part[] = [
  ...both({ region: 'legs', color: CLAY.legs, at: [0.7, 0.5, 0], to: [0.68, 1.35, 0], size: [0.42, 0.42, 0.42] }),
  ...both({ region: 'legs', color: CLAY.shoes, at: [0.76, 0.3, 0.26], size: [0.52, 0.32, 0.78] }),
  ...both({ region: 'legs', color: CLAY.legs, at: [0.66, 1.4, 0], to: [0.6, 2.1, 0], size: [0.47, 0.47, 0.47] }),
  ...both({ region: 'legs', color: CLAY.knees, at: [0.68, 1.36, 0.14], size: [0.43, 0.4, 0.42] }),
  ...both({ region: 'pelvis', color: CLAY.shorts, at: [0.6, 2.05, 0], to: [0.5, 2.4, 0], size: [0.62, 0.62, 0.62] }),
  { region: 'pelvis', color: CLAY.shorts, at: [0, 2.68, 0], size: [1.22, 0.72, 0.95] },
  { region: 'tummy', color: CLAY.tummy, at: [0, 3.42, 0.06], size: [1.27, 0.95, 1.05] },
  { region: 'ent', color: CLAY.ears, at: [0, 5.05, 0], to: [0, 5.5, 0], size: [0.5, 0.5, 0.5] },
  { region: 'chest', color: CLAY.chest, at: [0, 4.4, 0], size: [1.38, 0.98, 0.97] },
  { region: 'arms', color: CLAY.arms, at: [-1.4, 4.72, 0], to: [-1.95, 3.8, 0.05], size: [0.42, 0.42, 0.42], sway: 'armL' },
  { region: 'arms', color: CLAY.arms, at: [-1.95, 3.78, 0.05], to: [-2.15, 2.95, 0.2], size: [0.35, 0.35, 0.35], sway: 'armL' },
  { region: 'arms', color: CLAY.face, at: [-2.2, 2.55, 0.26], size: [0.42, 0.44, 0.4], sway: 'armL' },
  { region: 'arms', color: CLAY.face, at: [-1.87, 2.72, 0.48], size: [0.16, 0.25, 0.16], sway: 'armL' },
  { region: 'arms', color: CLAY.arms, at: [1.4, 4.72, 0], to: [1.95, 3.8, 0.05], size: [0.42, 0.42, 0.42], sway: 'armR' },
  // The bare forearm with a rash stands for skin.
  { region: 'skin', color: CLAY.face, at: [1.95, 3.74, 0.05], to: [2.15, 2.95, 0.2], size: [0.34, 0.34, 0.34], sway: 'armR' },
  ...([[1.86, 3.62, 0.36], [2.08, 3.44, 0.42], [1.96, 3.22, 0.46], [2.2, 3.1, 0.5], [2.03, 2.96, 0.52]] as V[]).map((at): Part => ({ region: 'skin', color: CLAY.chest, at, size: [0.085, 0.085, 0.07], sway: 'armR' })),
  { region: 'arms', color: CLAY.face, at: [2.2, 2.55, 0.26], size: [0.42, 0.44, 0.4], sway: 'armR' },
  { region: 'arms', color: CLAY.face, at: [1.87, 2.72, 0.48], size: [0.16, 0.25, 0.16], sway: 'armR' },
  ...both({ region: 'ent', color: CLAY.ears, at: [1.7, 6.75, 0], size: [0.3, 0.45, 0.36], sway: 'head' }),
  { region: 'head', color: CLAY.face, at: [0, 6.85, 0], size: [1.7, 1.6, 1.55], sway: 'head' },
  ...both({ region: 'head', color: CLAY.cheek, at: [1.03, 6.42, 1.13], size: [0.27, 0.18, 0.1], sway: 'head' }),
  { region: 'ent', color: CLAY.ears, at: [0, 6.6, 1.58], size: [0.23, 0.19, 0.22], sway: 'head' },
  { region: 'mind', color: CLAY.cloud, at: [1.35, 8.42, 0.1], size: [0.15, 0.15, 0.15], sway: 'cloud' },
  { region: 'mind', color: CLAY.cloud, at: [1.66, 8.72, 0.05], size: [0.23, 0.23, 0.23], sway: 'cloud' },
  { region: 'mind', color: CLAY.cloud, at: [2.05, 9.25, 0], size: [0.46, 0.42, 0.42], sway: 'cloud' },
  { region: 'mind', color: CLAY.cloud, at: [2.62, 9.45, 0], size: [0.58, 0.56, 0.5], sway: 'cloud' },
  { region: 'mind', color: CLAY.cloud, at: [3.12, 9.2, 0], size: [0.44, 0.4, 0.42], sway: 'cloud' },
  { region: 'mind', color: CLAY.cloud, at: [2.6, 9.08, 0.1], size: [0.62, 0.34, 0.44], sway: 'cloud' },
  { region: 'whole', color: CLAY.glass, at: [-2.8, 7.2, 0], to: [-2.8, 8.75, 0], size: [0.3, 0.3, 0.3], sway: 'thermometer' },
  { region: 'whole', color: CLAY.mercury, at: [-2.8, 7.1, 0.2], to: [-2.8, 8.05, 0.2], size: [0.14, 0.14, 0.14], sway: 'thermometer' },
  { region: 'whole', color: CLAY.mercury, at: [-2.8, 6.85, 0], size: [0.46, 0.46, 0.46], sway: 'thermometer' },
];

/** Beads down the back, seen when the figure turns round. */
export const SPINE: V[] = [[0, 4.95, -0.82], [0, 4.55, -0.98], [0, 4.12, -0.98], [0, 3.68, -0.98], [0, 3.24, -0.97], [0, 2.82, -0.95]];

/** Where the name of each part is shown. */
export const ANCHOR: Record<RegionId, V> = {
  head: [0, 8.55, 0.4], eyes: [0, 7.45, 1.5], ent: [1.75, 7.25, 0.2], teeth: [0, 5.75, 1.4], chest: [0, 5.1, 1], tummy: [0, 3.95, 1.1], back: [0, 5.1, -1], pelvis: [0, 2.95, 1],
  arms: [-2, 4.4, 0.3], legs: [0.7, 1.85, 0.6], skin: [2.1, 3.85, 0.4], mind: [2.55, 9.85, 0], whole: [-2.8, 9.05, 0],
};

/** The frame that holds the whole figure, and the close-ups used on the doctors' boards: centre, half height, turn. */
export const FRAME = { left: -3.75, right: 3.95, bottom: -0.75, top: 10.25 };
export const SHOTS: Record<Shot, { x: number; y: number; half: number; turn?: number }> = {
  body: { x: 0, y: 4.2, half: 4.9 }, bust: { x: 0, y: 6.1, half: 2.7 }, head: { x: 0, y: 6.95, half: 2 }, eyes: { x: 0, y: 6.95, half: 1.15 }, ent: { x: 0.85, y: 6.6, half: 1.35, turn: -0.5 },
  teeth: { x: 0, y: 6.15, half: 0.95 }, neck: { x: 0, y: 5.4, half: 1.4 }, chest: { x: 0, y: 4.5, half: 1.5 }, tummy: { x: 0, y: 3.4, half: 1.5 }, back: { x: 0, y: 4, half: 2, turn: Math.PI },
  pelvis: { x: 0, y: 2.6, half: 1.6 }, arms: { x: -1.75, y: 4.1, half: 1.75 }, hand: { x: -2.1, y: 2.7, half: 0.95 }, legs: { x: 0, y: 1.25, half: 1.65 }, skin: { x: 2.05, y: 3.3, half: 1.05 },
  mind: { x: 2.4, y: 9.1, half: 1.15 }, whole: { x: -2.8, y: 7.7, half: 1.6 },
};
