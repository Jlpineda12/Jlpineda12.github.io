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
  AdditiveBlending, AnimationMixer, BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, Color,
  ConeGeometry, CylinderGeometry, Euler, Matrix4, NormalBlending, PerspectiveCamera, Plane, Points, Quaternion, Raycaster, Scene,
  ShaderMaterial, SphereGeometry, TorusGeometry, Vector2, Vector3, WebGLRenderer, type Mesh, type MeshStandardMaterial,
  type Object3D, type SkinnedMesh,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { buildClips } from './clips';

export type Shape = 'jose' | 'wave' | 'run' | 'pad' | 'cube' | 'visor' | 'phone' | 'code' | 'pen' | 'name' | 'cloud';
export type Look = 'pixel' | 'blueprint' | 'neon';
export type Chapter = { shape: Shape; color: string; accent?: string; bg?: string };
export type Particles = {
  set: (p: number) => void; // 0 … chapters-1, fractional while flying between two
  align: (x: number) => void; // where he stands: 0 centre, ±1 moves him half the canvas width
  poke: () => void; // a burst
  ready: Promise<void>;
};

type Cloud = { pos: Float32Array; col: Float32Array | null; tone?: Uint8Array }; // tone: 0 colour, 1 accent, 2 dark, 3 light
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
    uRes: { value: new Vector2(1, 1) }, uGrid: { value: 6 }, uPixel: { value: look === 'pixel' ? 1 : 0 },
  };
  const material = new ShaderMaterial({
    uniforms,
    transparent: look !== 'pixel',
    depthWrite: look === 'pixel',
    blending: look === 'neon' ? AdditiveBlending : NormalBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aTo; attribute vec3 aColFrom; attribute vec3 aColTo; attribute vec4 aRnd;
      uniform float uT, uTime, uSize, uScatter, uMouseR, uBurst, uGrid, uPixel; uniform vec3 uMouse; uniform vec2 uRes;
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
          gl_PointSize = uSize * (.55 + aRnd.y * .9) / -mv.z;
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
    for (let i = 0; i < N; i++) {
      if (col && (opts.colorful ?? look !== 'blueprint')) {
        out[i * 3] = col[i * 3]; out[i * 3 + 1] = col[i * 3 + 1]; out[i * 3 + 2] = col[i * 3 + 2];
        continue;
      }
      if (col) {
        // One-ink drawing: dark parts of his texture (hair, glasses, jeans) get full ink, light parts fade toward the paper.
        const L = 0.2126 * col[i * 3] + 0.7152 * col[i * 3 + 1] + 0.0722 * col[i * 3 + 2];
        const w = 0.3 + 0.7 * (1 - L);
        out[i * 3] = bg.r + (pal[0].r - bg.r) * w; out[i * 3 + 1] = bg.g + (pal[0].g - bg.g) * w; out[i * 3 + 2] = bg.b + (pal[0].b - bg.b) * w;
        continue;
      }
      const k = rnd[i * 4 + 1];
      const tone = c?.tone ? c.tone[i] : k > 0.85 ? 1 : 0;
      const m = look === 'blueprint' && tone === 2 ? pal[0] : pal[tone];
      // Depth shading: the near side is lit, the far side falls off (gives the shapes volume).
      const z = c ? c.pos[i * 3 + 2] : 0;
      const v = look === 'blueprint' ? 1 : (0.7 + 0.5 * Math.min(1, Math.max(0, (z + 0.4) / 0.8))) * (0.93 + k * 0.14);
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
  new ResizeObserver(resize).observe(host);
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
    renderer.render(scene, camera);
    if (visible && !document.hidden && (!calm || burst > 0)) raf = requestAnimationFrame(loop);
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
    const char = await sampleCharacter(opts.base, N, chapters.some((c) => c.shape === 'wave'), chapters.some((c) => c.shape === 'run'));
    const yOf = (c: Cloud) => { for (let i = 0; i < N; i++) rnd[i * 4 + 3] = 0.7 * (1 - Math.min(1, Math.max(0, c.pos[i * 3 + 1] / 1.85))) + 0.3 * rnd[i * 4]; };
    yOf(char.jose);
    for (const ch of chapters) clouds.push(char[ch.shape as 'jose'] ?? makeShape(ch.shape, N));
    host.classList.add('pt-ready');
    apply();
  })();

  return {
    set: (v) => { p = Math.max(0, Math.min(chapters.length - 1, v)); apply(); },
    align: (x) => { alignX = x; kick(); },
    poke: () => { burst = 1; kick(); },
    ready,
  };
}

// ── The character ──────────────────────────────────────────────────────────────────────────
// Particles are sampled once (triangle + barycentric weights, area-weighted) and evaluated on
// each pose, so particle #i is the same spot on his body in every pose.
async function sampleCharacter(base: string, n: number, wantWave: boolean, wantRun: boolean) {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(`${base}character/jose.glb`);
  const model = gltf.scene;
  const mixer = new AnimationMixer(model);
  const clips = [...gltf.animations, ...buildClips(model, mixer, gltf.animations)];

  const meshes: { m: SkinnedMesh; px: Uint8ClampedArray | null; w: number; h: number; color: Color }[] = [];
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
    meshes.push({ m, px, w, h, color: mat.color.clone() });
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
    // Colour from his texture at that spot.
    const t = tris[lo];
    const mesh = meshes[t.mi];
    const uv = mesh.m.geometry.attributes.uv;
    if (mesh.px && uv) {
      const w = 1 - u - v;
      const U = uv.getX(t.a) * w + uv.getX(t.b) * u + uv.getX(t.c) * v;
      const V = uv.getY(t.a) * w + uv.getY(t.b) * u + uv.getY(t.c) * v;
      const x = Math.min(mesh.w - 1, Math.max(0, Math.floor((U - Math.floor(U)) * mesh.w)));
      const y = Math.min(mesh.h - 1, Math.max(0, Math.floor((V - Math.floor(V)) * mesh.h)));
      const o = (y * mesh.w + x) * 4;
      col[i * 3] = mesh.px[o] / 255; col[i * 3 + 1] = mesh.px[o + 1] / 255; col[i * 3 + 2] = mesh.px[o + 2] / 255;
    } else {
      col[i * 3] = mesh.color.r; col[i * 3 + 1] = mesh.color.g; col[i * 3 + 2] = mesh.color.b;
    }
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
  const wave = wantWave ? evaluate(pose('Hello', 0.55)) : jose;
  const run = wantRun ? evaluate(pose('Anim_Corriendo_SpiderVerse', 0.3)) : jose;
  return { jose, wave, run };
}

// ── The other shapes, modelled in code ─────────────────────────────────────────────────────
type Part = { g: BufferGeometry; m?: Matrix4; w?: number; t?: number };
const quat = (rx: number, ry: number, rz: number) => new Quaternion().setFromEuler(new Euler(rx, ry, rz));
const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s: number | [number, number, number] = 1) =>
  new Matrix4().compose(new Vector3(x, y, z), quat(rx, ry, rz), Array.isArray(s) ? new Vector3(...s) : new Vector3(s, s, s));

function surface(parts: Part[], n: number, frame?: Matrix4): { pos: Float32Array; tone: Uint8Array } {
  // Area-weighted sampling across several primitive parts.
  const tri: number[] = [];
  const acc: number[] = [];
  const tt: number[] = [];
  let total = 0;
  const A = new Vector3(), B = new Vector3(), C = new Vector3(), e1 = new Vector3(), e2 = new Vector3();
  for (const part of parts) {
    const g = part.g.index ? part.g.toNonIndexed() : part.g;
    if (part.m) g.applyMatrix4(part.m);
    if (frame) g.applyMatrix4(frame);
    const p = g.attributes.position.array as Float32Array;
    for (let i = 0; i < p.length; i += 9) {
      A.fromArray(p, i); B.fromArray(p, i + 3); C.fromArray(p, i + 6);
      const area = e1.subVectors(B, A).cross(e2.subVectors(C, A)).length() / 2 * (part.w ?? 1);
      total += area; acc.push(total); tri.push(...p.slice(i, i + 9)); tt.push(part.t ?? 0);
    }
  }
  const out = new Float32Array(n * 3);
  const tone = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const r = Math.random() * total;
    let lo = 0, hi = acc.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (acc[mid] < r) lo = mid + 1; else hi = mid; }
    let u = Math.random(), v = Math.random();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const o = lo * 9, w = 1 - u - v;
    for (let k = 0; k < 3; k++) out[i * 3 + k] = tri[o + k] * w + tri[o + 3 + k] * u + tri[o + 6 + k] * v;
    tone[i] = tt[lo];
  }
  return { pos: out, tone };
}

function join(...parts: { pos: Float32Array; tone: Uint8Array }[]): Cloud {
  const n = parts.reduce((s, p) => s + p.tone.length, 0);
  const pos = new Float32Array(n * 3), tone = new Uint8Array(n);
  let o = 0;
  for (const p of parts) { pos.set(p.pos, o * 3); tone.set(p.tone, o); o += p.tone.length; }
  return { pos, tone, col: null };
}
const toned = (pos: Float32Array, t: number) => ({ pos, tone: new Uint8Array(pos.length / 3).fill(t) });

function lines(segs: [Vector3, Vector3][], n: number, jitter = 0.006): Float32Array {
  const lens = segs.map(([a, b]) => a.distanceTo(b));
  const total = lens.reduce((s, l) => s + l, 0);
  const out = new Float32Array(n * 3);
  const v = new Vector3();
  for (let i = 0; i < n; i++) {
    let r = Math.random() * total, k = 0;
    while (r > lens[k] && k < lens.length - 1) { r -= lens[k]; k++; }
    v.lerpVectors(segs[k][0], segs[k][1], r / lens[k]);
    out[i * 3] = v.x + (Math.random() - 0.5) * jitter; out[i * 3 + 1] = v.y + (Math.random() - 0.5) * jitter; out[i * 3 + 2] = v.z + (Math.random() - 0.5) * jitter;
  }
  return out;
}

function text(str: string, n: number, width: number, cy = 0.92, font = '700 160px ui-monospace, Menlo, monospace', dx = 0): Float32Array {
  const cv = Object.assign(document.createElement('canvas'), { width: 512, height: 256 });
  const cx = cv.getContext('2d', { willReadFrequently: true })!;
  cx.font = font; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#fff';
  cx.fillText(str, 256 + dx, 128);
  const d = cx.getImageData(0, 0, 512, 256).data;
  const pts: number[] = [];
  for (let y = 0; y < 256; y += 2) for (let x = 0; x < 512; x += 2) if (d[(y * 512 + x) * 4 + 3] > 128) pts.push(x, y);
  const out = new Float32Array(n * 3);
  const s = width / 512;
  for (let i = 0; i < n; i++) {
    const k = (Math.random() * (pts.length / 2)) | 0;
    out[i * 3] = (pts[k * 2] - 256 + Math.random() * 2) * s;
    out[i * 3 + 1] = cy - (pts[k * 2 + 1] - 128 + Math.random() * 2) * s;
    out[i * 3 + 2] = (Math.random() - 0.5) * 0.16;
  }
  return out;
}

function makeShape(shape: Shape, n: number): Cloud {
  const c = 0.92; // centre height
  const frame = (rx: number, ry: number, rz = 0, s = 1) => M(0, c, 0, rx, ry, rz, s);
  const share = (f: number) => Math.floor(n * f);
  switch (shape) {
    case 'pad': {
      return { col: null, ...surface([
        { g: new CapsuleGeometry(0.3, 0.62, 6, 20), m: M(0, 0, 0, 0, 0, Math.PI / 2, [1, 1, 0.45]) },
        { g: new CapsuleGeometry(0.17, 0.3, 6, 16), m: M(-0.46, -0.22, 0, 0, 0, -0.5, [1, 1, 0.55]) },
        { g: new CapsuleGeometry(0.17, 0.3, 6, 16), m: M(0.46, -0.22, 0, 0, 0, 0.5, [1, 1, 0.55]) },
        { g: new BoxGeometry(0.22, 0.07, 0.06), m: M(-0.36, 0.03, 0.13), w: 4, t: 2 },
        { g: new BoxGeometry(0.07, 0.22, 0.06), m: M(-0.36, 0.03, 0.13), w: 4, t: 2 },
        ...[[0.36, 0.12], [0.36, -0.06], [0.27, 0.03], [0.45, 0.03]].map(([x, y]) => ({ g: new SphereGeometry(0.045, 10, 8), m: M(x, y, 0.13), w: 5, t: 3 })),
        { g: new CylinderGeometry(0.075, 0.075, 0.05, 16), m: M(-0.15, -0.14, 0.13, Math.PI / 2), w: 4, t: 2 },
        { g: new CylinderGeometry(0.075, 0.075, 0.05, 16), m: M(0.15, -0.14, 0.13, Math.PI / 2), w: 4, t: 2 },
        { g: new BoxGeometry(0.1, 0.03, 0.03), m: M(0, 0.1, 0.14), w: 4, t: 1 },
      ], n, frame(-0.35, 0.35, 0.08, 1.25)) };
    }
    case 'cube': {
      // A wireframe cube with its vertices lit up, like an edit-mode viewport.
      const h = 0.5;
      const V = [-h, h];
      const pts: Vector3[] = [];
      for (const x of V) for (const y of V) for (const z of V) pts.push(new Vector3(x, y, z));
      const segs: [Vector3, Vector3][] = [];
      for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) if (pts[i].distanceTo(pts[j]) === 2 * h) segs.push([pts[i], pts[j]]);
      const loops: [Vector3, Vector3][] = [];
      for (const t of [-h / 2, 0, h / 2]) {
        for (const s of V) {
          loops.push([new Vector3(t, -h, s), new Vector3(t, h, s)], [new Vector3(-h, t, s), new Vector3(h, t, s)]);
          loops.push([new Vector3(s, -h, t), new Vector3(s, h, t)], [new Vector3(s, t, -h), new Vector3(s, t, h)]);
        }
      }
      const m = frame(0.5, 0.75, 0, 1.3);
      const tf = (l: [Vector3, Vector3][]) => l.map(([p, q]) => [p.clone().applyMatrix4(m), q.clone().applyMatrix4(m)] as [Vector3, Vector3]);
      const dots = new Float32Array((n - share(0.85)) * 3);
      for (let i = 0; i < dots.length / 3; i++) {
        const v = pts[i % 8].clone().applyMatrix4(m);
        dots[i * 3] = v.x + (Math.random() - 0.5) * 0.07; dots[i * 3 + 1] = v.y + (Math.random() - 0.5) * 0.07; dots[i * 3 + 2] = v.z + (Math.random() - 0.5) * 0.07;
      }
      return join(toned(lines(tf(segs), share(0.45), 0.012), 0), toned(lines(tf(loops), share(0.4), 0.006), 3), toned(dots, 1));
    }
    case 'visor': {
      return { col: null, ...surface([
        { g: new CapsuleGeometry(0.26, 0.6, 6, 20), m: M(0, 0, 0, 0, 0, Math.PI / 2, [1, 1, 0.75]) },
        { g: new CylinderGeometry(0.15, 0.15, 0.05, 24), m: M(-0.21, 0, 0.2, Math.PI / 2), w: 3, t: 2 },
        { g: new CylinderGeometry(0.15, 0.15, 0.05, 24), m: M(0.21, 0, 0.2, Math.PI / 2), w: 3, t: 2 },
        { g: new TorusGeometry(0.05, 0.012, 6, 16), m: M(-0.21, 0, 0.23), w: 4, t: 3 },
        { g: new TorusGeometry(0.05, 0.012, 6, 16), m: M(0.21, 0, 0.23), w: 4, t: 3 },
        { g: new TorusGeometry(0.5, 0.035, 8, 48, Math.PI * 1.1), m: M(0, 0.02, -0.22, Math.PI / 2, 0, Math.PI * 0.95, [1, 0.8, 1]), w: 1.4, t: 1 },
        { g: new TorusGeometry(0.38, 0.035, 8, 40, Math.PI), m: M(0, 0.12, -0.2, 0.2, 0, 0), w: 1.4, t: 1 },
      ], n, frame(0.15, -0.55, 0, 1.25)) };
    }
    case 'phone': {
      const m = frame(0.12, -0.28, 0.1, 1.3);
      return join(
        surface([
          { g: new BoxGeometry(0.5, 0.96, 0.05), m: M(0, -0.2, 0), t: 3 },
          { g: new BoxGeometry(0.42, 0.8, 0.01), m: M(0, -0.18, 0.03), w: 2.2, t: 0 },
        ], share(0.55), m),
        // The augmented layer: rings and a cube floating above the screen.
        surface([
          { g: new TorusGeometry(0.3, 0.014, 6, 64), m: M(0, 0.42, 0.25, Math.PI / 2), t: 1 },
          { g: new TorusGeometry(0.45, 0.012, 6, 72), m: M(0, 0.38, 0.25, Math.PI / 2), t: 3 },
          { g: new BoxGeometry(0.2, 0.2, 0.2), m: M(0, 0.62, 0.25, 0.6, 0.8, 0), w: 2.5, t: 1 },
        ], n - share(0.55), m),
      );
    }
    case 'code': return join(toned(text('<', share(0.38), 2.0, c, '700 160px ui-monospace, Menlo, monospace', -100), 0), toned(text('/', share(0.24), 2.0, c, '700 160px ui-monospace, Menlo, monospace', 0), 1), toned(text('>', n - share(0.62), 2.0, c, '700 160px ui-monospace, Menlo, monospace', 100), 0));
    case 'name': return { col: null, pos: text('JLP', n, 1.9, 0.92, '400 210px Silkscreen, "Changa One", ui-monospace, monospace') };
    case 'pen': {
      const f = frame(0.2, 0.4, -0.6, 1.1);
      const segs: [Vector3, Vector3][] = [];
      let prev = new Vector3();
      for (let i = 0; i <= 80; i++) {
        const t = i / 80;
        const v = new Vector3(-0.85 + t * 1.3, c - 0.55 + Math.sin(t * TAU * 1.3) * 0.16, 0.05);
        if (i) segs.push([prev, v]);
        prev = v;
      }
      return join(
        surface([
          { g: new CylinderGeometry(0.06, 0.06, 0.95, 16), m: M(0, 0.15, 0) },
          { g: new ConeGeometry(0.06, 0.2, 16), m: M(0, -0.425, 0, Math.PI), w: 1.5, t: 3 },
          { g: new ConeGeometry(0.02, 0.06, 8), m: M(0, -0.52, 0, Math.PI), w: 6, t: 2 },
          { g: new CylinderGeometry(0.065, 0.065, 0.14, 16), m: M(0, 0.55, 0), w: 1.5, t: 1 },
        ], share(0.55), f),
        toned(lines(segs, n - share(0.55), 0.03), 1),
      );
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
