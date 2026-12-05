// José as a cloud of particles. Every particle is sampled from the surface of his real rigged
// model (posed with his own animation data, coloured from his texture), and every chapter of a
// page is another shape the same particles fly into: a gamepad, a wireframe cube, a VR visor,
// a phone with AR rings, code, a pen… Scroll drives the morph; the pointer pushes them around.
//
// One engine, three looks: 'pixel' snaps every particle to a screen grid so he renders as live
// pixel art, 'blueprint' draws crisp dots, 'neon' glows additively on black.
// It renders only while its host is on screen and the tab is visible; with reduced motion the
// shapes switch per chapter without the flight, and nothing moves on its own.
import {
  AdditiveBlending, AnimationMixer, BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry,
  EdgesGeometry, Euler, ExtrudeGeometry, Matrix4, NormalBlending, Path, PerspectiveCamera, Plane, Points, Quaternion, Raycaster,
  Scene, ShaderMaterial, Shape as Outline, Vector2, Vector3, WebGLRenderer, type Bone, type Mesh, type MeshStandardMaterial,
  type Object3D, type SkinnedMesh,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { buildClips } from './clips';

export type Shape = 'jose' | 'wave' | 'run' | 'mesh' | 'rig' | 'ar' | 'pad' | 'cube' | 'visor' | 'phone' | 'code' | 'pen' | 'name' | 'cloud';
export type Look = 'pixel' | 'blueprint' | 'neon';
export type Chapter = { shape: Shape; color: string; accent?: string; bg?: string };
export type Particles = {
  set: (p: number) => void; // 0 … chapters-1, fractional while flying between two
  align: (x: number) => void; // where he stands: 0 centre, ±1 moves him half the canvas width
  poke: () => void; // a burst
  variant: (chapter: number, key: string) => void; // rebuild one chapter as another view of it (e.g. 'mesh-verts')
  onAnchors: (cb: (pts: Anchor[]) => void) => void; // screen positions of the active shape's named parts, every frame
  ready: Promise<void>;
};
export type Anchor = { id: string; x: number; y: number };

// col: his texture colour per particle (-1 where a particle isn't part of him).
// tone: 0 ink, 1 accent, 2 dark, 3 faint (hidden lines).
// colorful: show his real texture colours even in a one-ink look. anchors: named parts, for annotations.
type Cloud = { pos: Float32Array; col: Float32Array | null; tone?: Uint8Array; colorful?: boolean; anchors?: Record<string, Vector3> };
const TAU = Math.PI * 2;

export function mountParticles(host: HTMLElement, chapters: Chapter[], opts: { base: string; look: Look; count?: number; colorful?: boolean }): Particles {
  const reducedQ = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => reducedQ.matches || document.documentElement.classList.contains('paused');
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const small = Math.min(innerWidth, innerHeight) < 700;
  const look = opts.look;
  const N = opts.count ?? (look === 'pixel' ? (small ? 9000 : 15000) : small ? 14000 : 26000);

  const renderer = new WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, fine ? 2 : 1.5));
  const canvas = renderer.domElement;
  canvas.className = 'pt-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 40);
  const geo = new BufferGeometry();
  const pos = new Float32Array(N * 3);
  const to = new Float32Array(N * 3);
  const cFrom = new Float32Array(N * 3);
  const cTo = new Float32Array(N * 3);
  const rnd = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    rnd[i * 4] = Math.random(); rnd[i * 4 + 1] = Math.random(); rnd[i * 4 + 2] = Math.random(); rnd[i * 4 + 3] = Math.random();
  }
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setAttribute('aTo', new BufferAttribute(to, 3));
  geo.setAttribute('aColFrom', new BufferAttribute(cFrom, 3));
  geo.setAttribute('aColTo', new BufferAttribute(cTo, 3));
  geo.setAttribute('aRnd', new BufferAttribute(rnd, 4));

  const uniforms = {
    uT: { value: 0 }, uTime: { value: 0 }, uSize: { value: 1 }, uScatter: { value: look === 'pixel' ? 0.9 : 1.3 },
    uMouse: { value: new Vector3(99, 99, 0) }, uMouseR: { value: fine ? 0.32 : 0 }, uBurst: { value: 0 },
    uRes: { value: new Vector2(1, 1) }, uGrid: { value: 6 }, uPixel: { value: look === 'pixel' ? 1 : 0 }, uVary: { value: look === 'blueprint' ? 0.4 : 1 },
  };
  const material = new ShaderMaterial({
    uniforms,
    transparent: look !== 'pixel',
    depthWrite: look === 'pixel',
    blending: look === 'neon' ? AdditiveBlending : NormalBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aTo; attribute vec3 aColFrom; attribute vec3 aColTo; attribute vec4 aRnd;
      uniform float uT, uTime, uSize, uScatter, uMouseR, uBurst, uGrid, uPixel, uVary; uniform vec3 uMouse; uniform vec2 uRes;
      varying vec3 vCol; varying float vFly;
      mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
      void main(){
        // Each particle leaves on its own beat: top of the body first, so he comes apart head to toe.
        float d = aRnd.w;
        float t = clamp(uT * 1.7 - d * 0.7, 0., 1.);
        t = t * t * (3. - 2. * t);
        vec3 p = mix(position, aTo, t);
        float fly = sin(3.14159 * t);
        vec3 dir = normalize(aRnd.xyz - .5 + 1e-4);
        p += dir * fly * uScatter * (.35 + aRnd.y);
        p.xz = rot(fly * 1.4 * (aRnd.z - .5)) * (p.xz) ;
        p += dir * uBurst * (.4 + aRnd.x);
        p += (aRnd.xyz - .5) * .008 * sin(uTime * 1.7 + d * 40.);
        vec4 wp = modelMatrix * vec4(p, 1.);
        vec2 dm = wp.xy - uMouse.xy;
        float l = length(dm);
        wp.xy += normalize(dm + 1e-4) * smoothstep(uMouseR, 0., l) * uMouseR * .55;
        vec4 mv = viewMatrix * wp;
        gl_Position = projectionMatrix * mv;
        if (uPixel > .5) {
          // Live pixel art: snap to a screen grid, every particle exactly one cell.
          vec2 sp = (gl_Position.xy / gl_Position.w * .5 + .5) * uRes;
          sp = (floor(sp / uGrid) + .5) * uGrid;
          gl_Position.xy = (sp / uRes * 2. - 1.) * gl_Position.w;
          gl_PointSize = uGrid;
        } else {
          gl_PointSize = uSize * mix(1., .55 + aRnd.y * .9, uVary) / -mv.z;
        }
        vCol = mix(aColFrom, aColTo, t);
        vFly = fly;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uPixel;
      varying vec3 vCol; varying float vFly;
      void main(){
        vec2 c = gl_PointCoord - .5;
        ${look === 'pixel'
          ? `gl_FragColor = vec4(vCol, 1.);`
          : look === 'neon'
            ? `float r = length(c); float a = exp(-r * r * 14.) * (1. - step(.5, r)); gl_FragColor = vec4(vCol * a * (1. + vFly), a);`
            : `float r = length(c); if (r > .5) discard; gl_FragColor = vec4(vCol, 1. - smoothstep(.38, .5, r));`}
      }`,
  });
  const points = new Points(geo, material);
  points.frustumCulled = false;
  scene.add(points);

  // Shapes, in order. Character poses come from the GLB; the rest are modelled below.
  const clouds: Cloud[] = [];
  let seg = -1;
  let p = 0;
  let alignX = 0, alignNow = 0;
  let burst = 0;

  const tones = (ch: Chapter) => [new Color(ch.color), new Color(ch.accent ?? ch.color), new Color(look === 'neon' ? '#2a2a3a' : '#1a1a1a'), new Color('#ffffff')];
  const tint = (c: Cloud | undefined, ch: Chapter, out: Float32Array) => {
    const pal = tones(ch);
    const bg = new Color(ch.bg ?? '#ffffff');
    const col = c?.col;
    const colorful = c?.colorful ?? opts.colorful ?? look !== 'blueprint';
    const mixBg = (m: Color, w: number, i: number) => {
      out[i * 3] = bg.r + (m.r - bg.r) * w; out[i * 3 + 1] = bg.g + (m.g - bg.g) * w; out[i * 3 + 2] = bg.b + (m.b - bg.b) * w;
    };
    for (let i = 0; i < N; i++) {
      if (col && col[i * 3] >= 0) {
        if (colorful) { out[i * 3] = col[i * 3]; out[i * 3 + 1] = col[i * 3 + 1]; out[i * 3 + 2] = col[i * 3 + 2]; continue; }
        // One-ink drawing: dark parts of his texture (hair, glasses, jeans) get full ink, light parts fade toward the paper.
        const L = 0.2126 * col[i * 3] + 0.7152 * col[i * 3 + 1] + 0.0722 * col[i * 3 + 2];
        mixBg(pal[0], 0.3 + 0.7 * (1 - L), i);
        continue;
      }
      const k = rnd[i * 4 + 1];
      const tone = c?.tone ? c.tone[i] : k > 0.85 ? 1 : 0;
      if (look === 'blueprint') { mixBg(tone === 1 ? pal[1] : pal[0], tone === 3 ? 0.34 : 1, i); continue; }
      const m = tone === 3 ? pal[0] : pal[tone];
      // Depth shading: the near side is lit, the far side falls off (gives the shapes volume).
      const z = c ? c.pos[i * 3 + 2] : 0;
      const v = (0.7 + 0.5 * Math.min(1, Math.max(0, (z + 0.4) / 0.8))) * (0.93 + k * 0.14) * (tone === 3 ? 0.45 : 1);
      out[i * 3] = m.r * v; out[i * 3 + 1] = m.g * v; out[i * 3 + 2] = m.b * v;
    }
  };
  const load = (i: number) => {
    if (!clouds.length) return;
    const a = Math.max(0, Math.min(chapters.length - 2, i));
    if (a === seg) return;
    seg = a;
    const A = clouds[a], B = clouds[Math.min(a + 1, clouds.length - 1)];
    pos.set(A.pos); to.set(B.pos);
    tint(A, chapters[a], cFrom); tint(B, chapters[a + 1] ?? chapters[a], cTo);
    for (const n of ['position', 'aTo', 'aColFrom', 'aColTo']) (geo.getAttribute(n) as BufferAttribute).needsUpdate = true;
  };

  // Framing: he is 1.79 m; every shape lives in the same box centred at y≈0.9.
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const dist = Math.max(1.25 / half, 1.05 / (half * camera.aspect));
    camera.position.set(0, 0.92, dist);
    camera.lookAt(0, 0.92, 0);
    camera.updateProjectionMatrix();
    const pr = renderer.getPixelRatio();
    uniforms.uRes.value.set(w * pr, h * pr);
    uniforms.uGrid.value = Math.round(Math.max(4, Math.min(9, h / 120)) * pr);
    uniforms.uSize.value = (look === 'neon' ? 7 : 4.2) * (h / 800) * dist * pr;
  };
  new ResizeObserver(() => { resize(); kick(); }).observe(host);
  resize();

  // Pointer → a point on the z=0 plane, which the particles shy away from.
  const ray = new Raycaster();
  const plane = new Plane(new Vector3(0, 0, 1), 0);
  const ndc = new Vector2();
  let look2 = 0;
  addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    ray.ray.intersectPlane(plane, uniforms.uMouse.value);
    look2 = Math.max(-1, Math.min(1, ndc.x));
  }, { passive: true });

  // Run only while visible.
  let visible = false;
  let raf = 0;
  // A rebuild between two views of the same chapter (tween ≥ 0 while it runs).
  let tween = -1, tweenP = 0;
  const extras: Record<string, Cloud> = {};
  let pending: [number, string] | null = null;
  let anchorCb: ((pts: Anchor[]) => void) | null = null;
  let hadAnchors = false;
  const tmp = new Vector3();
  const emitAnchors = () => {
    if (!anchorCb) return;
    const c = clouds[Math.round(p)];
    if (!c?.anchors) { if (hadAnchors) anchorCb([]); hadAnchors = false; return; }
    hadAnchors = true;
    const w = host.clientWidth, h = host.clientHeight;
    points.updateMatrixWorld();
    anchorCb(Object.entries(c.anchors).map(([id, v]) => {
      tmp.copy(v).applyMatrix4(points.matrixWorld).project(camera);
      return { id, x: (tmp.x * 0.5 + 0.5) * w, y: (-tmp.y * 0.5 + 0.5) * h };
    }));
  };
  let last = performance.now();
  const loop = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const calm = still();
    if (!calm) uniforms.uTime.value += dt;
    alignNow += (alignX - alignNow) * (calm ? 1 : Math.min(1, dt * 4));
    camera.setViewOffset(host.clientWidth, host.clientHeight, -alignNow * host.clientWidth * 0.5, 0, host.clientWidth, host.clientHeight);
    const yaw = calm ? 0 : Math.sin(uniforms.uTime.value * 0.25) * 0.18 + look2 * 0.3;
    points.rotation.y += (yaw - points.rotation.y) * Math.min(1, dt * 3);
    burst = Math.max(0, burst - dt * 1.6);
    uniforms.uBurst.value = calm ? 0 : Math.sin(Math.min(1, burst) * Math.PI) * 0.6;
    uniforms.uMouseR.value = calm || !fine ? 0 : 0.32;
    if (tween >= 0) {
      tween = Math.min(1, tween + dt / 1.3);
      uniforms.uT.value = tween;
      if (tween >= 1) { tween = -1; apply(); }
    }
    renderer.render(scene, camera);
    emitAnchors();
    if (visible && !document.hidden && (!calm || burst > 0 || tween >= 0)) raf = requestAnimationFrame(loop);
  };
  const kick = () => { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }).observe(host);
  document.addEventListener('visibilitychange', kick);
  reducedQ.addEventListener('change', kick);
  addEventListener('jose:pause', kick);

  const apply = () => {
    const calm = still();
    const q = calm ? Math.round(p) : p;
    const i = Math.min(chapters.length - 2, Math.floor(q));
    load(i);
    let f = q - Math.max(0, i);
    if (q >= chapters.length - 1) f = 1;
    uniforms.uT.value = Math.max(0, Math.min(1, f));
    kick();
  };

  const ready = (async () => {
    const char = await sampleCharacter(opts.base, N, new Set(chapters.map((c) => c.shape)));
    const yOf = (c: Cloud) => { for (let i = 0; i < N; i++) rnd[i * 4 + 3] = 0.7 * (1 - Math.min(1, Math.max(0, c.pos[i * 3 + 1] / 1.85))) + 0.3 * rnd[i * 4]; };
    yOf(char.jose);
    for (const ch of chapters) clouds.push(char[ch.shape] ?? makeShape(ch.shape, N, char));
    Object.assign(extras, char);
    host.classList.add('pt-ready');
    if (pending) { const [i, k] = pending; if (extras[k]) clouds[i] = extras[k]; }
    apply();
  })();

  const variant = (i: number, key: string) => {
    if (!clouds.length) { pending = [i, key]; return; }
    const next = extras[key], cur = clouds[i];
    if (!next || !cur || cur === next) return;
    clouds[i] = next;
    seg = -1;
    if (still() || Math.abs(p - i) > 0.5) { apply(); return; }
    // Fly from what's on screen into the new view.
    pos.set(cur.pos); to.set(next.pos);
    tint(cur, chapters[i], cFrom); tint(next, chapters[i], cTo);
    for (const n of ['position', 'aTo', 'aColFrom', 'aColTo']) (geo.getAttribute(n) as BufferAttribute).needsUpdate = true;
    tween = 0; tweenP = p;
    kick();
  };

  return {
    set: (v) => {
      p = Math.max(0, Math.min(chapters.length - 1, v));
      if (tween >= 0 && Math.abs(p - tweenP) < 0.06) return; // a nudge doesn't cut a rebuild short
      tween = -1;
      apply();
    },
    align: (x) => { alignX = x; kick(); },
    poke: () => { burst = 1; kick(); },
    variant,
    onAnchors: (cb) => { anchorCb = cb; kick(); },
    ready,
  };
}

// ── The character ──────────────────────────────────────────────────────────────────────────
// Particles are sampled once (triangle + barycentric weights, area-weighted) and evaluated on
// each pose, so particle #i is the same spot on his body in every pose.
async function sampleCharacter(base: string, n: number, want: Set<Shape>): Promise<Record<string, Cloud>> {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(`${base}character/jose.glb`);
  const model = gltf.scene;
  const mixer = new AnimationMixer(model);
  const clips = [...gltf.animations, ...buildClips(model, mixer, gltf.animations)];

  const meshes: { m: SkinnedMesh; name: string; px: Uint8ClampedArray | null; w: number; h: number; color: Color }[] = [];
  model.traverse((o: Object3D) => {
    const m = o as SkinnedMesh;
    if (!(m as unknown as Mesh).isMesh) return;
    const mat = m.material as MeshStandardMaterial;
    let px: Uint8ClampedArray | null = null, w = 0, h = 0;
    const img = mat.map?.image as (CanvasImageSource & { width: number; height: number }) | undefined;
    if (img && img.width) {
      w = Math.min(512, img.width); h = Math.round((img.height / img.width) * w);
      const cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
      const cx = cv.getContext('2d', { willReadFrequently: true })!;
      cx.drawImage(img, 0, 0, w, h);
      px = cx.getImageData(0, 0, w, h).data;
    }
    meshes.push({ m, name: `${m.name}|${m.parent?.name ?? ''}`, px, w, h, color: mat.color.clone() });
  });

  const pose = (clipName: string | null, t: number) => {
    mixer.stopAllAction();
    if (clipName) {
      const clip = clips.find((c) => c.name === clipName);
      if (clip) { const a = mixer.clipAction(clip); a.play(); a.time = t; }
    }
    mixer.update(0);
    model.updateMatrixWorld(true);
    // Every triangle's three skinned vertices, in world space.
    return meshes.map(({ m }) => {
      const g = m.geometry;
      const idx = g.index;
      const cnt = g.attributes.position.count;
      const out = new Float32Array(cnt * 3);
      const v = new Vector3();
      m.skeleton?.update();
      for (let i = 0; i < cnt; i++) {
        m.getVertexPosition(i, v);
        v.applyMatrix4(m.matrixWorld);
        out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z;
      }
      return { out, idx };
    });
  };

  const rest = pose('Rest', 0);
  // Area-weighted triangle pick on the rest pose.
  const tris: { mi: number; a: number; b: number; c: number }[] = [];
  const areas: number[] = [];
  let total = 0;
  const A = new Vector3(), B = new Vector3(), C = new Vector3();
  rest.forEach(({ out, idx }, mi) => {
    const count = idx ? idx.count : out.length / 3;
    for (let k = 0; k < count; k += 3) {
      const a = idx ? idx.getX(k) : k, b = idx ? idx.getX(k + 1) : k + 1, c = idx ? idx.getX(k + 2) : k + 2;
      A.fromArray(out, a * 3); B.fromArray(out, b * 3); C.fromArray(out, c * 3);
      const area = B.sub(A).cross(C.sub(A)).length() / 2;
      total += area; areas.push(total); tris.push({ mi, a, b, c });
    }
  });
  // Colour from his texture at a spot of a triangle.
  const colorAt = (t: { mi: number; a: number; b: number; c: number }, u: number, v: number, out: Float32Array, i: number) => {
    const mesh = meshes[t.mi];
    const uv = mesh.m.geometry.attributes.uv;
    if (mesh.px && uv) {
      const w = 1 - u - v;
      const U = uv.getX(t.a) * w + uv.getX(t.b) * u + uv.getX(t.c) * v;
      const V = uv.getY(t.a) * w + uv.getY(t.b) * u + uv.getY(t.c) * v;
      const x = Math.min(mesh.w - 1, Math.max(0, Math.floor((U - Math.floor(U)) * mesh.w)));
      const y = Math.min(mesh.h - 1, Math.max(0, Math.floor((V - Math.floor(V)) * mesh.h)));
      const o = (y * mesh.w + x) * 4;
      out[i * 3] = mesh.px[o] / 255; out[i * 3 + 1] = mesh.px[o + 1] / 255; out[i * 3 + 2] = mesh.px[o + 2] / 255;
    } else {
      out[i * 3] = mesh.color.r; out[i * 3 + 1] = mesh.color.g; out[i * 3 + 2] = mesh.color.b;
    }
  };
  const pick = new Uint32Array(n);
  const bary = new Float32Array(n * 2);
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = Math.random() * total;
    let lo = 0, hi = areas.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (areas[mid] < r) lo = mid + 1; else hi = mid; }
    pick[i] = lo;
    let u = Math.random(), v = Math.random();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    bary[i * 2] = u; bary[i * 2 + 1] = v;
    colorAt(tris[lo], u, v, col, i);
  }
  const evaluate = (posed: ReturnType<typeof pose>): Cloud => {
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const t = tris[pick[i]];
      const P = posed[t.mi].out;
      const u = bary[i * 2], v = bary[i * 2 + 1], w = 1 - u - v;
      for (let k = 0; k < 3; k++) out[i * 3 + k] = P[t.a * 3 + k] * w + P[t.b * 3 + k] * u + P[t.c * 3 + k] * v;
    }
    return { pos: out, col };
  };
  const jose = evaluate(rest);
  const triangles = (posed: ReturnType<typeof pose>): [Vector3, Vector3, Vector3][] => tris.map((t) => {
    const P = posed[t.mi].out;
    return [new Vector3().fromArray(P, t.a * 3), new Vector3().fromArray(P, t.b * 3), new Vector3().fromArray(P, t.c * 3)];
  });
  const out: Record<string, Cloud> = { jose };
  // GLTFLoader drops the dots from node names (hand.R → handR).
  const boneAt = (name: string) => (model.getObjectByName(name) ?? model.getObjectByName(name.replace(/\./g, '')))?.getWorldPosition(new Vector3()) ?? new Vector3();
  if (want.has('wave')) {
    out.wave = evaluate(pose('Hello', 0.55));
    const l = boneAt('hand.L'), r = boneAt('hand.R');
    out.wave.anchors = { hand: (l.y > r.y ? l : r).add(new Vector3(0, 0.08, 0)) };
  }
  if (want.has('mesh')) {
    // His topology, close up: chest and head at a three-quarter angle, big enough to read every edge loop.
    // Three views of it, like Blender's selection modes: vertices, edges and (textured) faces.
    const bust = new Matrix4().makeTranslation(0, 0.02, 0).multiply(new Matrix4().makeScale(2.35, 2.35, 2.35))
      .multiply(new Matrix4().makeRotationY(-0.5)).multiply(new Matrix4().makeTranslation(0, -1.06, 0));
    const all = triangles(rest);
    const keep: number[] = [];
    all.forEach((t, k) => { if (t[0].y + t[1].y + t[2].y > 3 * 1.06) keep.push(k); });
    const tri = keep.map((k) => all[k].map((v) => v.applyMatrix4(bust)) as [Vector3, Vector3, Vector3]);
    const e1 = new Vector3(), e2 = new Vector3();
    const front = tri.map(([a, b, c]) => e1.subVectors(b, a).cross(e2.subVectors(c, a)).z > 0);
    const part = (re: RegExp) => tri.filter((_, j) => re.test(meshes[tris[keep[j]].mi].name)).flat();
    const centre = (vs: Vector3[]) => vs.reduce((s, v) => s.add(v), new Vector3()).divideScalar(Math.max(1, vs.length));
    const hair = part(/Cabello/), shirt = part(/Camisa/);
    const anchors = {
      glasses: centre(part(/Gafas/)),
      hair: hair.length ? hair.reduce((a, v) => (v.y > a.y ? v : a)).clone() : new Vector3(0, 1.8, 0),
      shirt: shirt.length ? shirt.reduce((a, v) => (v.x - v.y < a.x - a.y ? v : a)).clone() : new Vector3(-0.5, 0.2, 0),
    };
    const edges: Cloud = { col: null, ...sampleSegs(meshSegs(tri), n, 0.002), anchors };
    // Vertices: every vertex facing you as a crisp dot, over a faint wireframe.
    const uniq = new Map<string, Vector3>();
    tri.forEach((t, j) => { if (front[j]) t.forEach((v) => uniq.set(`${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`, v)); });
    const vs = [...uniq.values()];
    const nv = Math.floor(n * 0.6);
    const vp = new Float32Array(nv * 3);
    for (let i = 0; i < nv; i++) {
      const v = vs[i % vs.length];
      vp[i * 3] = v.x + (Math.random() - 0.5) * 0.009; vp[i * 3 + 1] = v.y + (Math.random() - 0.5) * 0.009; vp[i * 3 + 2] = v.z + (Math.random() - 0.5) * 0.009;
    }
    const verts: Cloud = { ...join(toned(vp, 0), sampleSegs(meshSegs(tri, 3), n - nv, 0.002)), anchors };
    // Faces: his surface with the real colours of his texture.
    const fk = keep.filter((_, j) => front[j]), ft = tri.filter((_, j) => front[j]);
    const acc: number[] = [];
    let tot = 0;
    ft.forEach(([a, b, c]) => { tot += e1.subVectors(b, a).cross(e2.subVectors(c, a)).length() / 2; acc.push(tot); });
    const fp = new Float32Array(n * 3), fc = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = Math.random() * tot;
      let lo = 0, hi = acc.length - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (acc[mid] < r) lo = mid + 1; else hi = mid; }
      let u = Math.random(), v = Math.random();
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const [a, b, c] = ft[lo], w = 1 - u - v;
      fp[i * 3] = a.x * w + b.x * u + c.x * v; fp[i * 3 + 1] = a.y * w + b.y * u + c.y * v; fp[i * 3 + 2] = a.z * w + b.z * u + c.z * v;
      colorAt(tris[fk[lo]], u, v, fc, i);
    }
    const faces: Cloud = { pos: fp, col: fc, colorful: true, anchors };
    Object.assign(out, { mesh: edges, 'mesh-edges': edges, 'mesh-verts': verts, 'mesh-faces': faces });
  }
  if (want.has('run') || want.has('rig')) {
    const runPose = pose('Anim_Corriendo_SpiderVerse', 0.3);
    const run = evaluate(runPose);
    out.run = run;
    if (want.has('rig')) {
      // The skeleton mid-stride, over a faint ghost of the body it moves.
      const bones: { name: string; pos: Vector3; parent: string | null }[] = [];
      model.traverse((o) => {
        const b = o as Bone;
        if (b.isBone) bones.push({ name: b.name, pos: b.getWorldPosition(new Vector3()), parent: (b.parent as Bone)?.isBone ? b.parent!.name : null });
      });
      const { bones: bs, joints } = rigSegs(bones);
      const ghost = Math.floor(n * 0.42), nb = Math.floor(n * 0.5);
      out.rig = join(
        sampleSegs(meshSegs(triangles(runPose), 3), ghost, 0.002),
        sampleSegs(bs, nb, 0.002),
        sampleSegs(joints, n - ghost - nb, 0.002),
      );
      out.rig.anchors = { head: boneAt('head').add(new Vector3(0, 0.2, 0)), hand: boneAt('hand.R'), pelvis: boneAt('pelvis'), foot: boneAt('foot.L') };
    }
  }
  return out;
}

// ── The other shapes, drawn in code ────────────────────────────────────────────────────────
// Each object is a technical line drawing, the way it would sit on a blueprint: front edges in
// full ink, hidden edges faint, a dimension line in the accent colour. Outlines are real 2D
// profiles extruded to depth, so EdgesGeometry gives the crisp silhouette of each part.
// Lines are sampled stratified (evenly spaced along their total length), so they read as lines.
type Seg = [Vector3, Vector3, number, number?]; // from, to, tone, density
const quat = (rx: number, ry: number, rz: number) => new Quaternion().setFromEuler(new Euler(rx, ry, rz));
const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s: number | [number, number, number] = 1) =>
  new Matrix4().compose(new Vector3(x, y, z), quat(rx, ry, rz), Array.isArray(s) ? new Vector3(...s) : new Vector3(s, s, s));
const V = (x: number, y: number, z: number, m?: Matrix4) => { const v = new Vector3(x, y, z); return m ? v.applyMatrix4(m) : v; };
const mul = (a: Matrix4, b: Matrix4) => a.clone().multiply(b);

function sampleSegs(segs: Seg[], n: number, jitter = 0.0028): { pos: Float32Array; tone: Uint8Array } {
  const acc = new Float64Array(segs.length);
  let total = 0;
  segs.forEach((s, k) => { total += s[0].distanceTo(s[1]) * (s[3] ?? 1); acc[k] = total; });
  const pos = new Float32Array(n * 3), tone = new Uint8Array(n);
  const v = new Vector3();
  let k = 0;
  for (let i = 0; i < n; i++) {
    const r = ((i + Math.random()) / n) * total;
    while (k < segs.length - 1 && acc[k] < r) k++;
    const s = segs[k], start = k ? acc[k - 1] : 0, span = acc[k] - start;
    v.lerpVectors(s[0], s[1], span > 0 ? (r - start) / span : 0);
    pos[i * 3] = v.x + (Math.random() - 0.5) * jitter; pos[i * 3 + 1] = v.y + (Math.random() - 0.5) * jitter; pos[i * 3 + 2] = v.z + (Math.random() - 0.5) * jitter;
    tone[i] = s[2];
  }
  return { pos, tone };
}

// Feature edges of a solid. Edges behind its middle (local z < 0 by default) are hidden lines.
function edges(g: BufferGeometry, m: Matrix4, opt: { tone?: number; angle?: number; back?: (z: number) => boolean } = {}): Seg[] {
  const p = new EdgesGeometry(g, opt.angle ?? 20).attributes.position.array as Float32Array;
  const back = opt.back ?? ((z: number) => z < -1e-3);
  const out: Seg[] = [];
  for (let i = 0; i < p.length; i += 6) {
    const hidden = back((p[i + 2] + p[i + 5]) / 2);
    out.push([V(p[i], p[i + 1], p[i + 2], m), V(p[i + 3], p[i + 4], p[i + 5], m), hidden ? 3 : opt.tone ?? 0, hidden ? 0.5 : 1]);
  }
  return out;
}
const plate = (s: Outline, depth: number) => {
  const g = new ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 20 });
  g.translate(0, 0, -depth / 2);
  return g;
};
function rrect<T extends Path>(p: T, w: number, h: number, r: number, cx = 0, cy = 0): T {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
  p.moveTo(x0 + r, y0); p.lineTo(x1 - r, y0); p.quadraticCurveTo(x1, y0, x1, y0 + r);
  p.lineTo(x1, y1 - r); p.quadraticCurveTo(x1, y1, x1 - r, y1);
  p.lineTo(x0 + r, y1); p.quadraticCurveTo(x0, y1, x0, y1 - r);
  p.lineTo(x0, y0 + r); p.quadraticCurveTo(x0, y0, x0 + r, y0);
  return p;
}
const ring = (cx: number, cy: number, r: number) => new Path().absarc(cx, cy, r, 0, TAU, false);
// A flat 2D path drawn as a line at depth z.
function loop(path: Path, z: number, tone: number, m: Matrix4, w = 1): Seg[] {
  const pts = path.getPoints(14);
  const out: Seg[] = [];
  for (let i = 1; i < pts.length; i++) out.push([V(pts[i - 1].x, pts[i - 1].y, z, m), V(pts[i].x, pts[i].y, z, m), tone, w]);
  return out;
}
function curve(f: (t: number) => Vector3, steps: number, tone: number, m?: Matrix4, w = 1): Seg[] {
  const out: Seg[] = [];
  let prev = f(0);
  if (m) prev.applyMatrix4(m);
  for (let i = 1; i <= steps; i++) {
    const v = f(i / steps);
    if (m) v.applyMatrix4(m);
    out.push([prev, v, tone, w]);
    prev = v;
  }
  return out;
}
const circleXZ = (c: Vector3, r: number, tone: number, w = 1, m?: Matrix4) =>
  curve((t) => new Vector3(c.x + Math.cos(t * TAU) * r, c.y, c.z + Math.sin(t * TAU) * r), 64, tone, m, w);
function dashed(a: Vector3, b: Vector3, tone: number, dashes = 14, w = 1): Seg[] {
  const out: Seg[] = [];
  for (let i = 0; i < dashes; i++) out.push([a.clone().lerp(b, i / dashes), a.clone().lerp(b, (i + 0.55) / dashes), tone, w]);
  return out;
}
// A dimension line between two points of the drawing, with end ticks and arrowheads.
function dim(a: Vector3, b: Vector3, m: Matrix4, tick = 0.05): Seg[] {
  const d = b.clone().sub(a).normalize();
  const up = new Vector3(-d.y, d.x, 0).multiplyScalar(tick);
  const ar = d.clone().multiplyScalar(tick * 0.8), side = up.clone().multiplyScalar(0.45);
  const segs: Seg[] = [[a, b, 1, 0.8]];
  for (const [p, s] of [[a, 1], [b, -1]] as [Vector3, number][]) {
    segs.push([p.clone().add(up), p.clone().sub(up), 1, 0.8]);
    segs.push([p, p.clone().addScaledVector(ar, s).add(side), 1, 0.8], [p, p.clone().addScaledVector(ar, s).sub(side), 1, 0.8]);
  }
  return segs.map(([p, q, t, w]) => [p.clone().applyMatrix4(m), q.clone().applyMatrix4(m), t, w]);
}

// Points that fill glyphs (for code), optionally placed with a matrix.
function text(str: string, n: number, width: number, cy = 0.92, font = '700 160px ui-monospace, Menlo, monospace', dx = 0, m?: Matrix4, zJitter = 0.16): Float32Array {
  const cv = Object.assign(document.createElement('canvas'), { width: 512, height: 256 });
  const cx = cv.getContext('2d', { willReadFrequently: true })!;
  cx.font = font; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#fff';
  cx.fillText(str, 256 + dx, 128);
  const d = cx.getImageData(0, 0, 512, 256).data;
  const pts: number[] = [];
  for (let y = 0; y < 256; y += 2) for (let x = 0; x < 512; x += 2) if (d[(y * 512 + x) * 4 + 3] > 128) pts.push(x, y);
  const out = new Float32Array(n * 3);
  const s = width / 512;
  const v = new Vector3();
  for (let i = 0; i < n; i++) {
    const k = (Math.random() * (pts.length / 2)) | 0;
    v.set((pts[k * 2] - 256 + Math.random() * 2) * s, cy - (pts[k * 2 + 1] - 128 + Math.random() * 2) * s, (Math.random() - 0.5) * zJitter);
    if (m) v.applyMatrix4(m);
    out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z;
  }
  return out;
}

function join(...parts: { pos: Float32Array; tone: Uint8Array; col?: Float32Array }[]): Cloud {
  const n = parts.reduce((s, p) => s + p.tone.length, 0);
  const pos = new Float32Array(n * 3), tone = new Uint8Array(n);
  const col = parts.some((p) => p.col) ? new Float32Array(n * 3).fill(-1) : null;
  let o = 0;
  for (const p of parts) {
    pos.set(p.pos, o * 3); tone.set(p.tone, o);
    if (col && p.col) col.set(p.col, o * 3);
    o += p.tone.length;
  }
  return { pos, tone, col };
}
const toned = (pos: Float32Array, t: number) => ({ pos, tone: new Uint8Array(pos.length / 3).fill(t) });

// A phone in outline: body, screen, camera.
const phoneSegs = (m: Matrix4): Seg[] => [
  ...edges(plate(rrect(new Outline(), 0.5, 1.0, 0.08), 0.05), m),
  ...loop(rrect(new Path(), 0.43, 0.88, 0.05), 0.026, 0, m, 0.8),
  ...loop(ring(0, 0.455, 0.013), 0.026, 0, m),
  [V(0.252, 0.3, 0, m), V(0.252, 0.14, 0, m), 0, 1],
];

// The character's own topology: every edge of his mesh that faces the viewer.
export function meshSegs(tris: [Vector3, Vector3, Vector3][], tone = 0): Seg[] {
  const seen = new Map<string, Seg>();
  const key = (a: Vector3, b: Vector3) => {
    const k1 = `${a.x.toFixed(4)},${a.y.toFixed(4)},${a.z.toFixed(4)}`, k2 = `${b.x.toFixed(4)},${b.y.toFixed(4)},${b.z.toFixed(4)}`;
    return k1 < k2 ? k1 + k2 : k2 + k1;
  };
  const e1 = new Vector3(), e2 = new Vector3();
  for (const [a, b, c] of tris) {
    const front = e1.subVectors(b, a).cross(e2.subVectors(c, a)).z > 0;
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      const k = key(p, q);
      const s = seen.get(k);
      if (s) { if (front) s[3] = 1; } else seen.set(k, [p, q, tone, front ? 1 : 0]);
    }
  }
  // Tiny edges (dense details like the glasses) get fewer points, so they don't clot.
  return [...seen.values()].filter((s) => s[3]).map((s) => { s[3] = Math.min(1, (s[0].distanceTo(s[1]) / 0.05) ** 2); return s; });
}

// His rig: Blender-style octahedral bones between joints, joints circled in the accent colour.
export function rigSegs(bones: { name: string; pos: Vector3; parent: string | null }[]): { bones: Seg[]; joints: Seg[] } {
  const face = /^(brow|cheek|eye|glasses|jaw|lip|nose)/;
  const finger = /^(index|middle|ring|pinky|thumb)/;
  const at = new Map(bones.map((b) => [b.name, b]));
  const kids = new Map<string, number>();
  for (const b of bones) if (b.parent && !face.test(b.name)) kids.set(b.parent, (kids.get(b.parent) ?? 0) + 1);
  const out: Seg[] = [], joints: Seg[] = [];
  const bone = (p0: Vector3, p1: Vector3) => {
    const d = p1.clone().sub(p0);
    const L = d.length();
    if (L < 1e-3) return;
    d.normalize();
    const up = Math.abs(d.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0);
    const u = new Vector3().crossVectors(d, up).normalize().multiplyScalar(L * 0.11);
    const v = new Vector3().crossVectors(d, u).normalize().multiplyScalar(L * 0.11);
    const mid = p0.clone().addScaledVector(d, L * 0.18);
    const cs = [mid.clone().add(u), mid.clone().add(v), mid.clone().sub(u), mid.clone().sub(v)];
    cs.forEach((c, i) => out.push([p0, c, 0], [c, p1, 0], [c, cs[(i + 1) % 4], 0, 0.7]));
  };
  const joint = (c: Vector3, r: number) => joints.push(...curve((t) => new Vector3(c.x + Math.cos(t * TAU) * r, c.y + Math.sin(t * TAU) * r, c.z), 20, 1));
  for (const b of bones) {
    const P = b.parent ? at.get(b.parent) : undefined;
    if (face.test(b.name)) continue;
    if (!P || P.name === 'root') continue;
    bone(P.pos, b.pos);
    if (!finger.test(b.name)) joint(b.pos, 0.014);
    if (!kids.get(b.name)) {
      // A leaf (head, finger tip, toe): give it a tail along its parent's direction.
      const d = b.pos.clone().sub(P.pos);
      bone(b.pos, b.pos.clone().addScaledVector(d.normalize(), b.name === 'head' ? 0.24 : Math.max(0.012, P.pos.distanceTo(b.pos) * 0.7)));
    }
  }
  return { bones: out, joints };
}

function makeShape(shape: Shape, n: number, char: Record<string, Cloud>): Cloud {
  const c = 0.92; // centre height
  const frame = (rx: number, ry: number, rz = 0, s = 1, x = 0, y = 0) => M(x, c + y, 0, rx, ry, rz, s);
  const share = (f: number) => Math.floor(n * f);
  const segs = (list: Seg[], count = n): Cloud => ({ col: null, ...sampleSegs(list, count) });
  switch (shape) {
    case 'pad': {
      // A gamepad: body profile with the d-pad, face buttons and sticks cut through it.
      const b = new Outline();
      b.moveTo(0, 0.22); b.lineTo(0.3, 0.24);
      b.bezierCurveTo(0.45, 0.25, 0.56, 0.22, 0.6, 0.1);
      b.bezierCurveTo(0.66, -0.08, 0.7, -0.3, 0.58, -0.4);
      b.bezierCurveTo(0.48, -0.47, 0.38, -0.4, 0.32, -0.28);
      b.bezierCurveTo(0.27, -0.18, 0.2, -0.14, 0.12, -0.14);
      b.lineTo(-0.12, -0.14);
      b.bezierCurveTo(-0.2, -0.14, -0.27, -0.18, -0.32, -0.28);
      b.bezierCurveTo(-0.38, -0.4, -0.48, -0.47, -0.58, -0.4);
      b.bezierCurveTo(-0.7, -0.3, -0.66, -0.08, -0.6, 0.1);
      b.bezierCurveTo(-0.56, 0.22, -0.45, 0.25, -0.3, 0.24);
      b.lineTo(0, 0.22);
      const cx = -0.36, cy = 0.03, L = 0.1, W = 0.034;
      const cross = new Path();
      cross.moveTo(cx - W, cy + L); cross.lineTo(cx + W, cy + L); cross.lineTo(cx + W, cy + W); cross.lineTo(cx + L, cy + W); cross.lineTo(cx + L, cy - W);
      cross.lineTo(cx + W, cy - W); cross.lineTo(cx + W, cy - L); cross.lineTo(cx - W, cy - L); cross.lineTo(cx - W, cy - W); cross.lineTo(cx - L, cy - W);
      cross.lineTo(cx - L, cy + W); cross.lineTo(cx - W, cy + W); cross.lineTo(cx - W, cy + L);
      b.holes.push(cross, ...[[0.36, 0.12], [0.36, -0.06], [0.27, 0.03], [0.45, 0.03]].map(([x, y]) => ring(x, y, 0.038)),
        ring(-0.16, -0.04, 0.07), ring(0.16, -0.04, 0.07), ring(-0.06, 0.13, 0.018), ring(0.06, 0.13, 0.018), ring(0, 0.04, 0.028));
      const m = frame(-0.42, 0.42, 0.04, 1.15);
      const stick = (x: number): Seg[] => [
        ...loop(ring(x, -0.04, 0.058), 0.12, 0, m), ...loop(ring(x, -0.04, 0.032), 0.12, 0, m),
        [V(x - 0.058, -0.04, 0.055, m), V(x - 0.058, -0.04, 0.12, m), 0], [V(x + 0.058, -0.04, 0.055, m), V(x + 0.058, -0.04, 0.12, m), 0],
      ];
      return { anchors: { dpad: V(-0.36, 0.03, 0.055, m), stick: V(0.16, -0.04, 0.12, m), buttons: V(0.45, 0.03, 0.055, m) }, ...segs([
        ...edges(plate(b, 0.11), m),
        ...stick(-0.16), ...stick(0.16),
        ...[-1, 1].flatMap((s) => edges(plate(rrect(new Outline(), 0.24, 0.06, 0.03, s * 0.42, 0.265), 0.07), mul(m, M(0, 0, -0.012)), { back: (z) => z < -0.03 })),
        ...dim(V(-0.66, -0.56, 0.055), V(0.66, -0.56, 0.055), m),
      ]) };
    }
    case 'visor': {
      // A standalone VR headset: front shell, sensors, facial interface, lenses and the strap.
      const m = frame(0.18, -0.62, 0, 1.55, 0.08, 0.04);
      const strap = (dy: number): Seg[] => curve((t) => { const a = Math.PI * t; return new Vector3(0.4 * Math.cos(a), dy, -0.05 - 0.62 * Math.sin(a)); }, 60, 0, m, 0.8);
      const top = (dx: number): Seg[] => curve((t) => {
        const a = new Vector3(dx, 0.2, -0.1), b = new Vector3(dx, 0.5, -0.42), q = new Vector3(dx, 0.04, -0.67);
        return a.multiplyScalar((1 - t) ** 2).addScaledVector(b, 2 * t * (1 - t)).addScaledVector(q, t * t);
      }, 40, 3, m, 0.7);
      const sa = Math.PI * 0.62;
      return { anchors: { sensor: V(-0.3, 0.12, 0.112, m), lens: V(0.16, -0.05, -0.13, m), strap: V(0.4 * Math.cos(sa), 0.035, -0.05 - 0.62 * Math.sin(sa), m) }, ...segs([
        ...edges(plate(rrect(new Outline(), 0.8, 0.44, 0.17), 0.22), m),
        ...[[0.4, 0], [-0.4, 0], [0, 0.22], [0, -0.22]].map(([x, y]) => [V(x, y, 0.11, m), V(x, y, -0.11, m), 0, 1] as Seg),
        ...loop(rrect(new Path(), 0.7, 0.34, 0.12), 0.111, 0, m, 0.5),
        ...[[-0.3, 0.12], [0.3, 0.12], [-0.3, -0.12], [0.3, -0.12]].flatMap(([x, y]) => loop(ring(x, y, 0.026), 0.112, 1, m)),
        ...loop(rrect(new Path(), 0.72, 0.38, 0.15), -0.17, 3, m, 0.7),
        ...[[0.36, 0], [-0.36, 0], [0, 0.19], [0, -0.19]].map(([x, y]) => [V(x, y, -0.11, m), V(x, y, -0.17, m), 3, 0.7] as Seg),
        ...loop(ring(-0.16, 0, 0.09), -0.13, 3, m, 0.7), ...loop(ring(0.16, 0, 0.09), -0.13, 3, m, 0.7),
        ...strap(0.035), ...strap(-0.035), ...top(0.03), ...top(-0.03),
        ...dim(V(-0.4, -0.31, 0.11), V(0.4, -0.31, 0.11), m),
      ]) };
    }
    case 'phone': {
      // A phone with an augmented layer floating over it: anchor rings and a cube.
      const m = frame(0.12, -0.3, 0.08, 1.1, 0, -0.3);
      const top = V(0, 0.68, 0.25, m);
      return segs([
        ...phoneSegs(m),
        ...circleXZ(V(0, 0.68, 0.25), 0.3, 1, 1, m), ...circleXZ(V(0, 0.68, 0.25), 0.45, 3, 0.7, m),
        ...edges(new BoxGeometry(0.22, 0.22, 0.22), mul(m, M(0, 0.9, 0.25, 0.6, 0.8, 0)), { tone: 1 }),
        ...[[-0.215, 0.44], [0.215, 0.44]].flatMap(([x, y]) => dashed(V(x, y, 0.03, m), top, 1, 10, 0.7)),
      ]);
    }
    case 'ar': {
      // José himself, a third of his size, standing on an AR anchor that a phone projects.
      const jose = char.jose;
      const k = share(0.44);
      const S = 0.62, foot = new Vector3(0.3, 0.32, 0);
      const pos = new Float32Array(k * 3), col = new Float32Array(k * 3);
      for (let i = 0; i < k; i++) {
        pos[i * 3] = foot.x + jose.pos[i * 3] * S; pos[i * 3 + 1] = foot.y + jose.pos[i * 3 + 1] * S; pos[i * 3 + 2] = foot.z + jose.pos[i * 3 + 2] * S;
        if (jose.col) { col[i * 3] = jose.col[i * 3]; col[i * 3 + 1] = jose.col[i * 3 + 1]; col[i * 3 + 2] = jose.col[i * 3 + 2]; }
      }
      const m = M(-0.5, 1.2, 0.15, 0.1, 0.6, 0.12, 0.6);
      const ringPts = [0.25, 0.75, 1.25, 1.75].map((a) => new Vector3(foot.x + Math.cos(a * Math.PI) * 0.36, foot.y, foot.z + Math.sin(a * Math.PI) * 0.36));
      const corners = [[-0.215, 0.44], [0.215, 0.44], [0.215, -0.44], [-0.215, -0.44]].map(([x, y]) => V(x, y, 0.03, m));
      const rest = sampleSegs([
        ...phoneSegs(m),
        ...circleXZ(foot, 0.36, 0), ...circleXZ(foot, 0.5, 3, 0.6),
        [foot.clone().add(V(-0.07, 0, 0)), foot.clone().add(V(0.07, 0, 0)), 1], [foot.clone().add(V(0, 0, -0.07)), foot.clone().add(V(0, 0, 0.07)), 1],
        ...corners.flatMap((p, i) => dashed(p, ringPts[(i + 2) % 4], 1, 16, 0.6)),
      ], n - k);
      return { ...join({ pos, col: jose.col ? col : undefined, tone: new Uint8Array(k) }, rest),
        anchors: { phone: V(0.2, 0.3, 0.03, m), head: foot.clone().add(V(0, 1.62 * S, 0)), anchor: foot.clone().add(V(0.36, 0, 0.12)) } };
    }
    case 'code': {
      // An editor window: title bar, code lines, and </> set in the middle.
      const m = frame(-0.12, -0.38, 0, 1.12);
      const rows: [number, number[]][] = [[0, [0.16, 0.34]], [0.08, [0.22, 0.12, 0.28]], [0.16, [0.3, 0.2]], [0.16, [0.14, 0.36]], [0.08, [0.26]], [0, [0.08]]];
      const code: Seg[] = rows.flatMap(([indent, toks], r) => {
        let x = -0.64 + indent;
        const y = -0.1 - r * 0.07;
        return toks.map((len, i) => { const s: Seg = [V(x, y, 0.026, m), V(x + len, y, 0.026, m), i % 2 ? 1 : 0, 0.9]; x += len + 0.04; return s; });
      });
      const lines = sampleSegs([
        ...edges(plate(rrect(new Outline(), 1.5, 1.04, 0.06), 0.05), m),
        [V(-0.75, 0.39, 0.026, m), V(0.75, 0.39, 0.026, m), 0, 1],
        ...[0, 1, 2].flatMap((i) => loop(ring(-0.66 + i * 0.07, 0.455, 0.02), 0.026, i ? 0 : 1, m)),
        ...code,
      ], share(0.7));
      return { ...join(lines, toned(text('</>', n - share(0.7), 1.25, 0.15, '700 170px ui-monospace, Menlo, monospace', 0, mul(m, M(0, 0, 0.026)), 0.01), 0)),
        anchors: { window: V(-0.66, 0.455, 0.026, m), glyph: V(0.28, 0.2, 0.026, m), logic: V(0.05, -0.24, 0.026, m) } };
    }
    case 'name': return { col: null, pos: text('JLP', n, 1.9, 0.92, '400 210px Silkscreen, "Changa One", ui-monospace, monospace') };
    case 'pen': {
      // A hexagonal pencil mid-sketch, with its construction circle.
      const f = M(0.3, c, 0, 0.15, 0.35, -0.55, 1.1);
      const hex = { back: (z: number) => z < -0.03 };
      const tip = V(0, -0.42, 0, f);
      const stroke = [0, 1, 2].flatMap((k) => curve((t) => new Vector3(
        tip.x - 0.95 * (1 - t), tip.y + 0.075 * Math.sin(t * TAU * 1.5 + k * 0.4) + (k - 1) * 0.014 + 0.012 * Math.sin(t * 37 + k), 0,
      ), 90, k ? 3 : 0, undefined, k ? 0.6 : 1));
      const o = new Vector3(tip.x - 0.52, tip.y + 0.44, 0);
      return { anchors: { tip: tip.clone(), eraser: V(0, 0.7, 0, f), circle: o.clone().add(V(0.16, 0.16, 0)) }, ...segs([
        ...edges(new CylinderGeometry(0.055, 0.055, 0.8, 6, 1), mul(f, M(0, 0.15, 0)), hex),
        ...edges(new ConeGeometry(0.055, 0.17, 6, 1), mul(f, M(0, -0.335, 0, Math.PI)), hex),
        ...edges(new ConeGeometry(0.019, 0.055, 6, 1), mul(f, M(0, -0.3925, 0, Math.PI)), { ...hex, tone: 1 }),
        ...edges(new CylinderGeometry(0.058, 0.058, 0.09, 20, 1), mul(f, M(0, 0.595, 0)), { back: () => false }),
        ...circleXZ(V(0, 0.58, 0), 0.058, 0, 1, f), ...circleXZ(V(0, 0.61, 0), 0.058, 0, 1, f),
        ...edges(new CylinderGeometry(0.055, 0.055, 0.08, 20, 1), mul(f, M(0, 0.68, 0)), { back: () => false, tone: 1 }),
        ...stroke,
        ...curve((t) => new Vector3(o.x + Math.cos(t * TAU) * 0.22, o.y + Math.sin(t * TAU) * 0.22, 0), 80, 1, undefined, 0.7).filter((_, i) => i % 3 !== 2),
        [o.clone().add(V(-0.05, 0, 0)), o.clone().add(V(0.05, 0, 0)), 1], [o.clone().add(V(0, -0.05, 0)), o.clone().add(V(0, 0.05, 0)), 1],
        ...dashed(V(tip.x - 1.0, tip.y - 0.14, 0), V(tip.x + 0.1, tip.y - 0.14, 0), 3, 26, 0.6),
      ]) };
    }
    case 'cube': {
      // A wireframe cube with its vertices lit up, like an edit-mode viewport.
      const h = 0.5, m = frame(0.5, 0.75, 0, 1.3);
      const grid: Seg[] = [];
      for (const t of [-h / 2, 0, h / 2]) for (const s of [-h, h]) {
        grid.push([V(t, -h, s, m), V(t, h, s, m), 3, 0.5], [V(-h, t, s, m), V(h, t, s, m), 3, 0.5], [V(s, -h, t, m), V(s, h, t, m), 3, 0.5], [V(s, t, -h, m), V(s, t, h, m), 3, 0.5]);
      }
      const dots = new Float32Array((n - share(0.85)) * 3);
      for (let i = 0; i < dots.length / 3; i++) {
        const v = V((i >> 2) & 1 ? h : -h, (i >> 1) & 1 ? h : -h, i & 1 ? h : -h, m);
        dots[i * 3] = v.x + (Math.random() - 0.5) * 0.06; dots[i * 3 + 1] = v.y + (Math.random() - 0.5) * 0.06; dots[i * 3 + 2] = v.z + (Math.random() - 0.5) * 0.06;
      }
      return join(sampleSegs([...edges(new BoxGeometry(2 * h, 2 * h, 2 * h), m, { back: () => false }), ...grid], share(0.85)), toned(dots, 1));
    }
    default: {
      // A loose cloud (a breath between chapters)
      const out = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const r = Math.cbrt(Math.random()) * 1.1, th = Math.random() * TAU, ph = Math.acos(2 * Math.random() - 1);
        out[i * 3] = r * Math.sin(ph) * Math.cos(th); out[i * 3 + 1] = c + r * Math.cos(ph) * 0.9; out[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th) * 0.5;
      }
      return { col: null, pos: out };
    }
  }
}
