import {
  CapsuleGeometry, Color, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group, HemisphereLight, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, Quaternion,
  Raycaster, Scene, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, Vector3, WebGLRenderer, type BufferGeometry, type Object3D,
} from 'three';
import type { RegionId, Shot } from '@/lib/care/body';
import { ANCHOR, CLAY, FRAME, PARTS, SHOTS, SPINE } from './parts';

export interface Stage {
  /** The part being asked about, and the parts named in the text. */
  show(selected: RegionId | null, lit: RegionId[]): void;
  turn(back: boolean): void;
  dispose(): void;
}
interface Options {
  /** Follows the part under the pointer, or the one selected. */
  label: HTMLElement;
  onPick(id: RegionId): void;
  onHover(id: RegionId | null): void;
  onTurn(back: boolean): void;
  onShot(shot: Shot, url: string): void;
}

const UP = new Vector3(0, 1, 0);
const FOV = 22;
const SHOT_PX = 224;

/** Builds the clay figure. Throws when the device has no WebGL, and the flat drawing stays. */
export function createStage(host: HTMLElement, { label, onPick, onHover, onTurn, onShot }: Options): Stage {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let still = calm.matches;
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  let ratio = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab';

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 1, 80);
  scene.add(new HemisphereLight('#fffaf0', '#d99a55', 1.75));
  const sun = new DirectionalLight('#ffffff', 2.35);
  sun.position.set(-5, 13, 11);
  sun.target.position.set(0, 4, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -5; sun.shadow.camera.right = 5; sun.shadow.camera.top = 7; sun.shadow.camera.bottom = -6;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 5;
  const rim = new DirectionalLight('#ffe2a8', 1.3);
  rim.position.set(6, 7, -9);
  scene.add(sun, sun.target, rim);

  // The body turns. The cloud and thermometer float beside it and stay facing you.
  const body = new Group();
  const group = (parent: Object3D, x: number, y: number, z = 0) => { const g = new Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const sways = {
    head: group(body, 0, 5.6), armL: group(body, -1.4, 4.72), armR: group(body, 1.4, 4.72),
    cloud: group(scene, 2.5, 9.2), thermometer: group(scene, -2.8, 7.7),
  };
  sways.thermometer.rotation.z = 0.24;
  scene.add(body);

  const garbage: { dispose(): void }[] = [];
  const paints = new Map<string, MeshStandardMaterial>();
  const paint = (region: RegionId | 'none', color: string, roughness = 0.52) => {
    const key = `${region}${color}`;
    let m = paints.get(key);
    if (!m) { m = new MeshStandardMaterial({ color, roughness, emissive: new Color(color), emissiveIntensity: 0 }); paints.set(key, m); garbage.push(m); }
    return m;
  };
  const targets: Mesh[] = [];
  const meshes = new Map<RegionId, Mesh[]>();
  const home = new WeakMap<Object3D, Vector3>();
  function add(geometry: BufferGeometry, color: string, region: RegionId | 'none', parent: Object3D, at: [number, number, number], extra: { quiet?: boolean } = {}) {
    const mesh = new Mesh(geometry, paint(region, color));
    garbage.push(geometry);
    mesh.position.set(...at).sub(parent === body || parent === scene ? new Vector3() : parent.position);
    mesh.castShadow = parent !== sways.cloud && parent !== sways.thermometer;
    mesh.receiveShadow = true;
    parent.add(mesh);
    if (region !== 'none') {
      mesh.userData.region = region;
      if (!extra.quiet) meshes.set(region, [...(meshes.get(region) ?? []), mesh]);
      targets.push(mesh);
    }
    return mesh;
  }
  const remember = (m: Mesh) => { home.set(m, m.scale.clone()); return m; };

  for (const p of PARTS) {
    const parent = p.sway ? sways[p.sway] : body;
    if (p.to) {
      const a = new Vector3(...p.at), b = new Vector3(...p.to);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const m = add(new CapsuleGeometry(p.size[0], a.distanceTo(b), 10, 24), p.color, p.region, parent, [mid.x, mid.y, mid.z]);
      m.quaternion.copy(new Quaternion().setFromUnitVectors(UP, b.sub(a).normalize()));
      remember(m);
    } else {
      const small = p.size[0] < 0.35;
      const m = add(new SphereGeometry(1, small ? 20 : 40, small ? 14 : 28), p.color, p.region, parent, p.at);
      m.scale.set(...p.size);
      if (p.color === CLAY.cheek) m.rotation.y = p.at[0] > 0 ? 0.7 : -0.7;
      remember(m);
    }
  }

  // Hair, face, heart and spine have shapes of their own.
  const hair = add(new SphereGeometry(1, 44, 24, 0, Math.PI * 2, 0, Math.PI * 0.47), CLAY.hair, 'head', sways.head, [0, 6.95, -0.06]);
  hair.scale.set(1.79, 1.66, 1.66); hair.rotation.x = -0.42; remember(hair);
  const curl = add(new SphereGeometry(1, 20, 14), CLAY.hair, 'head', sways.head, [0.15, 8.6, 0.25]);
  curl.scale.set(0.42, 0.26, 0.36); curl.rotation.z = -0.5; remember(curl);
  const eyes = [-0.62, 0.62].map((x) => {
    const eye = group(sways.head, x, 7 - 5.6, 1.43);
    const ball = new Mesh(new SphereGeometry(1, 22, 16), paint('eyes', CLAY.eye, 0.18));
    ball.scale.set(0.2, 0.28, 0.12);
    const glint = new Mesh(new SphereGeometry(0.062, 10, 8), paint('none', '#ffffff'));
    glint.position.set(-0.06, 0.11, 0.1);
    garbage.push(ball.geometry, glint.geometry);
    eye.add(ball, glint);
    return eye;
  });
  const grin = new Shape();
  grin.moveTo(-0.56, 0.14); grin.lineTo(0.56, 0.14); grin.bezierCurveTo(0.5, -0.52, -0.5, -0.52, -0.56, 0.14);
  const mouth = add(new ExtrudeGeometry(grin, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 20 }), CLAY.mouth, 'teeth', sways.head, [0, 6.14, 1.29]);
  mouth.rotation.x = 0.36; remember(mouth);
  const bite = new Shape();
  bite.moveTo(-0.47, 0.13); bite.lineTo(0.47, 0.13); bite.lineTo(0.41, -0.06); bite.lineTo(-0.41, -0.06);
  const teeth = add(new ExtrudeGeometry(bite, { depth: 0.1, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.02, bevelSegments: 2 }), '#ffffff', 'teeth', sways.head, [0, 6.14, 1.33]);
  teeth.rotation.x = 0.36; remember(teeth);
  const love = new Shape();
  love.moveTo(0, -0.32); love.bezierCurveTo(-0.55, 0.04, -0.34, 0.42, 0, 0.16); love.bezierCurveTo(0.34, 0.42, 0.55, 0.04, 0, -0.32);
  const heart = add(new ExtrudeGeometry(love, { depth: 0.08, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 18 }), CLAY.heart, 'chest', body, [0.45, 4.66, 0.8], { quiet: true });
  heart.rotation.set(-0.2, 0.36, 0);
  const button = add(new SphereGeometry(0.075, 12, 10), '#6d8f14', 'tummy', body, [0, 3.24, 1.08], { quiet: true });
  button.scale.z = 0.5;
  for (const at of SPINE) { const bead = add(new SphereGeometry(1, 20, 14), CLAY.spine, 'back', body, at); bead.scale.set(0.24, 0.17, 0.17); remember(bead); }

  // Fingers are wider than eyes, so small parts have larger invisible targets.
  const zone = (region: RegionId, at: [number, number, number], size: [number, number, number]) => {
    const m = add(new SphereGeometry(1, 12, 8), CLAY.eye, region, sways.head, at, { quiet: true });
    m.scale.set(...size); m.visible = false; m.castShadow = false;
  };
  zone('eyes', [0, 7.02, 1.36], [1.2, 0.42, 0.42]);
  zone('teeth', [0, 6.03, 1.26], [0.78, 0.34, 0.4]);
  for (const x of [-1.74, 1.74]) zone('ent', [x, 6.75, 0], [0.44, 0.62, 0.5]);

  const podium = add(new CylinderGeometry(2.55, 2.72, 0.42, 64), CLAY.podium, 'none', body, [0, -0.22, 0]);
  podium.castShadow = false;
  const ring = add(new TorusGeometry(2.56, 0.09, 12, 72), CLAY.rim, 'none', body, [0, -0.03, 0]);
  ring.rotation.x = Math.PI / 2;

  // --- Camera ---
  const middle = { x: (FRAME.left + FRAME.right) / 2, y: (FRAME.top + FRAME.bottom) / 2 };
  const reach = (half: number) => half / Math.tan((FOV * Math.PI) / 360);
  function aim(x: number, y: number, half: number, lift = 0) {
    camera.position.set(x, y + lift, reach(half) + 1);
    camera.lookAt(x, y, 0);
    camera.updateMatrixWorld();
  }
  let width = 1, height = 1;
  function frame() {
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    aim(middle.x, middle.y, Math.max((FRAME.top - FRAME.bottom) / 2, (FRAME.right - FRAME.left) / 2 / camera.aspect), 1.4);
  }
  function resize() {
    width = Math.max(1, host.clientWidth); height = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    frame();
    wake();
  }

  // --- State ---
  let selected: RegionId | null = null;
  let lit = new Set<RegionId>();
  let hovered: RegionId | null = null;
  let yaw = 0, aimYaw = 0, spin = 0, dragged = false;
  const look = new Vector2(), gaze = new Vector2();
  const pops = new Map([...meshes.keys()].map((id) => [id, { v: 1, speed: 0 }]));
  const wave = { until: 0 };

  const isBack = () => Math.cos(aimYaw) < 0;
  let wasBack = false;
  const tellTurn = () => { if (isBack() !== wasBack) { wasBack = isBack(); onTurn(wasBack); } };

  // --- Pointer ---
  const ray = new Raycaster();
  const at = new Vector2();
  function hit(e: PointerEvent): RegionId | null {
    const box = canvas.getBoundingClientRect();
    at.set(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
    ray.setFromCamera(at, camera);
    const [first] = ray.intersectObjects(targets, false);
    if (!first) return null;
    const region = first.object.userData.region as RegionId;
    // The torso counts as the back when it is touched from behind.
    return ['chest', 'tummy', 'pelvis'].includes(region) && body.worldToLocal(first.point.clone()).z < -0.25 ? 'back' : region;
  }
  let down: { id: number; x: number; y: number; last: number } | null = null;
  const onDown = (e: PointerEvent) => { if (e.button === 0) { down = { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientX }; dragged = false; spin = 0; } };
  const onMove = (e: PointerEvent) => {
    if (down && e.pointerId === down.id) {
      if (!dragged && Math.abs(e.clientX - down.x) > 7) { dragged = true; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; hover(null); }
      if (dragged) { spin = (e.clientX - down.last) * 0.011; aimYaw += spin; tellTurn(); wake(); }
      down.last = e.clientX;
    } else if (e.pointerType === 'mouse') hover(hit(e));
  };
  const onUp = (e: PointerEvent) => {
    if (!down || e.pointerId !== down.id) return;
    const tapped = !dragged && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10;
    down = null;
    canvas.style.cursor = 'grab';
    if (tapped) { const id = hit(e); if (id) onPick(id); }
    wake(1200);
  };
  const onCancel = () => { down = null; dragged = false; canvas.style.cursor = 'grab'; };
  const onLeave = () => hover(null);
  const onAnywhere = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const box = host.getBoundingClientRect();
    look.set(Math.max(-1, Math.min(1, (e.clientX - box.left - box.width / 2) / 500)), Math.max(-1, Math.min(1, (e.clientY - box.top - box.height * 0.33) / 400)));
  };
  function hover(id: RegionId | null) {
    if (id === hovered) return;
    hovered = id;
    canvas.style.cursor = id ? 'pointer' : 'grab';
    onHover(id);
    wake();
  }
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onCancel);
  canvas.addEventListener('pointerleave', onLeave);
  window.addEventListener('pointermove', onAnywhere, { passive: true });

  // --- Drawing ---
  let raf = 0, last = 0, awakeUntil = 0, onScreen = true, gone = false;
  const slow = { frames: 0, time: 0 };
  /** With reduced motion the figure is only redrawn after something changes. */
  function wake(ms = 900) {
    awakeUntil = performance.now() + ms;
    if (!raf && onScreen && !document.hidden && !gone) { last = 0; raf = requestAnimationFrame(tick); }
  }
  const spot = new Vector3();
  function pose(now: number, dt: number) {
    const s = now / 1000;
    if (!down) { aimYaw += spin; spin *= Math.pow(0.02, dt); if (Math.abs(spin) < 0.0004) spin = 0; }
    yaw += (aimYaw - yaw) * (still ? 1 : 1 - Math.pow(0.0008, dt));
    const idle = still || down ? 0 : 1;
    body.rotation.y = yaw + Math.sin(s * 0.7) * 0.16 * idle;
    gaze.lerp(look, still ? 0 : 1 - Math.pow(0.01, dt));
    sways.head.rotation.set(gaze.y * 0.16 + Math.sin(s * 1.1) * 0.02 * idle, gaze.x * 0.42 * Math.max(0, Math.cos(yaw)), Math.sin(s * 0.9) * 0.035 * idle);
    const hello = Math.max(0, Math.min(1, (wave.until - now) / 500, (now - (wave.until - 2600)) / 400));
    sways.armR.rotation.z = hello * (2.35 + Math.sin(s * 9) * 0.28) + Math.sin(s * 1.3) * 0.03 * idle;
    sways.armL.rotation.z = -Math.sin(s * 1.3) * 0.03 * idle;
    sways.cloud.position.y = 9.2 + Math.sin(s * 1.2) * 0.12 * idle;
    sways.thermometer.rotation.z = 0.24 + Math.sin(s * 1.4) * 0.07 * idle;
    const beat = still ? 0 : Math.pow(Math.max(0, Math.sin(s * 5.2)), 6) * 0.16;
    heart.scale.setScalar(1 + beat);
    const lid = still || s % 4.2 > 0.13 ? 1 : 0.12;
    for (const eye of eyes) eye.scale.y = lid * (selected === 'eyes' || lit.has('eyes') ? 1.18 : 1);
    for (const [id, pop] of pops) {
      const goal = 1 + (lit.has(id) ? 0.05 : 0) + (selected === id ? 0.07 + (still ? 0 : Math.sin(s * 4) * 0.018) : 0) + (hovered === id ? 0.03 : 0);
      if (still) pop.v = goal; else { pop.speed += (goal - pop.v) * 260 * dt; pop.speed *= Math.pow(0.0006, dt); pop.v += pop.speed * dt; }
      for (const m of meshes.get(id)!) m.scale.copy(home.get(m)!).multiplyScalar(pop.v);
    }
    for (const [key, m] of paints) {
      const on = (id: RegionId | null) => id !== null && key.startsWith(`${id}#`);
      const glow = on(selected) ? 0.34 : [...lit].some(on) ? 0.24 : on(hovered) ? 0.16 : 0;
      m.emissiveIntensity += (glow - m.emissiveIntensity) * (still ? 1 : 1 - Math.pow(0.002, dt));
    }
  }
  function place() {
    const id = hovered ?? selected;
    if (!id) { label.style.opacity = '0'; return; }
    spot.set(...ANCHOR[id]);
    if (id !== 'mind' && id !== 'whole') body.localToWorld(spot);
    spot.project(camera);
    const half = label.offsetWidth / 2 + 6;
    const x = Math.max(half, Math.min(width - half, ((spot.x + 1) / 2) * width));
    label.style.transform = `translate(${x}px, ${Math.max(4, ((1 - spot.y) / 2) * height - 14)}px) translate(-50%, -100%)`;
    label.style.opacity = '1';
  }
  function tick(now: number) {
    raf = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    if (last && slow.frames < 90) {
      slow.time += now - last;
      // Weak phones get fewer pixels first, then no idle motion.
      if (++slow.frames === 45 && slow.time / 45 > 30) { ratio = 1; renderer.shadowMap.enabled = false; sun.castShadow = false; resize(); }
      if (slow.frames === 90 && slow.time / 90 > 45) still = true;
    }
    last = now;
    pose(now, dt);
    renderer.render(scene, camera);
    place();
    if ((!still || now < awakeUntil) && onScreen && !document.hidden && !gone) raf = requestAnimationFrame(tick);
  }

  // --- Close-ups for the doctors' boards, made one at a time while nothing else is happening ---
  const queue = Object.keys(SHOTS) as Shot[];
  const paper = document.createElement('canvas');
  paper.width = paper.height = SHOT_PX;
  const pen = paper.getContext('2d');
  // Safari has no requestIdleCallback.
  const later = (fn: () => void) => { if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(fn, { timeout: 1500 }); else setTimeout(fn, 120); };
  function shoot() {
    const shot = queue.shift();
    if (gone || !shot || !pen) return;
    const { x, y, half, turn = 0 } = SHOTS[shot];
    const kept = { yaw: body.rotation.y, head: sways.head.rotation.clone(), arm: sways.armR.rotation.z, eye: eyes[0]!.scale.y };
    body.rotation.y = turn; sways.head.rotation.set(0, 0, 0); sways.armR.rotation.z = 0;
    for (const e of eyes) e.scale.y = 1;
    const side = Math.min(width, height);
    camera.aspect = 1; camera.updateProjectionMatrix();
    aim(turn && Math.abs(turn) < 1 ? x * Math.cos(turn) : x, y, half);
    renderer.setViewport(0, 0, side, side);
    renderer.setScissor(0, 0, side, side);
    renderer.setScissorTest(true);
    renderer.render(scene, camera);
    const px = Math.round(side * ratio);
    pen.clearRect(0, 0, SHOT_PX, SHOT_PX);
    pen.drawImage(canvas, 0, canvas.height - px, px, px, 0, 0, SHOT_PX, SHOT_PX);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, width, height);
    body.rotation.y = kept.yaw; sways.head.rotation.copy(kept.head); sways.armR.rotation.z = kept.arm;
    for (const e of eyes) e.scale.y = kept.eye;
    frame();
    // Drawn again before the browser paints, so the close-up is never seen on the page.
    renderer.render(scene, camera);
    onShot(shot, paper.toDataURL('image/webp', 0.86));
    later(shoot);
  }

  const seen = new IntersectionObserver(([entry]) => { onScreen = entry!.isIntersecting; if (onScreen) wake(); });
  const size = new ResizeObserver(resize);
  const onVisible = () => { if (!document.hidden) wake(); };
  const onCalm = () => { still = calm.matches; wake(); };
  document.addEventListener('visibilitychange', onVisible);
  calm.addEventListener('change', onCalm);
  host.prepend(canvas);
  resize();
  seen.observe(host);
  size.observe(host);
  if (!still) wave.until = performance.now() + 3000;
  window.setTimeout(() => later(shoot), 700);

  return {
    show(next, names) {
      if (next && next !== selected) {
        // Turn to whichever side the part is on.
        const turns = Math.round(aimYaw / (Math.PI * 2)) * Math.PI * 2;
        aimYaw = next === 'back' ? turns + Math.PI : next === 'mind' || next === 'whole' ? aimYaw : turns;
        spin = 0;
        tellTurn();
      }
      selected = next;
      lit = new Set(names);
      wake();
    },
    turn(back) { aimYaw = Math.round(aimYaw / (Math.PI * 2)) * Math.PI * 2 + (back ? Math.PI : 0); spin = 0; tellTurn(); wake(); },
    dispose() {
      gone = true;
      cancelAnimationFrame(raf);
      seen.disconnect(); size.disconnect();
      document.removeEventListener('visibilitychange', onVisible);
      calm.removeEventListener('change', onCalm);
      window.removeEventListener('pointermove', onAnywhere);
      canvas.remove();
      for (const g of garbage) g.dispose();
      renderer.dispose();
    },
  };
}
