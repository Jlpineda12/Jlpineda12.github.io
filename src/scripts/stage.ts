// José in 3D: his own rigged model (Blender → glTF, meshopt-compressed). One WebGL renderer
// for the whole page: its canvas moves into whichever [data-slot] is most on screen (hero,
// skills, contact), so there is never more than one GPU context. It renders only while a
// slot is visible and the tab is in front.
//
// Acts per slot come in as `jose:act` events ({ slot, act }); the skills section switches them
// as you scroll. Besides the baked clips, a few moves are procedural: blinking, looking at the
// pointer, a hop when you poke him, a 360° turntable and a wireframe view of the mesh.
import {
  AmbientLight, AnimationClip, AnimationMixer, AnimationUtils, Box3, Quaternion, QuaternionKeyframeTrack, Clock, Color, DataTexture, DirectionalLight, Group, HemisphereLight, LoopOnce,
  LoopRepeat, MathUtils, Mesh, MeshBasicMaterial, MeshToonMaterial, NearestFilter, PerspectiveCamera, RedFormat,
  Scene, SRGBColorSpace, Vector3, WebGLRenderer, type AnimationAction, type Bone, type Material, type Object3D,
  type MeshStandardMaterial,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OutlineEffect } from 'three/examples/jsm/effects/OutlineEffect.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export type Act = 'idle' | 'hello' | 'walk' | 'run' | 'turntable' | 'phone' | 'code' | 'laptop';
type Framing = 'full' | 'bust' | 'wide';

const CLIP: Record<Exclude<Act, 'turntable'>, string> = {
  idle: 'Rest', // built below: the baked idle keeps the arms in a T
  hello: 'Hello', // the clean middle of the baked wave
  walk: 'Anim_Caminando_SpiderVerse',
  run: 'Anim_Corriendo_SpiderVerse',
  phone: 'Anim_ContestarCelular_SpiderVerse',
  code: 'Anim_SentadoProgramar_SpiderVerse',
  laptop: 'Anim_SacarComputador_SpiderVerse',
};
const MOODS = ['EXP_Feliz', 'EXP_Riendo', 'EXP_Guino', 'EXP_Sorprendido'];
// The face each act wears (morph target → weight).
const FACE: Partial<Record<Act, Record<string, number>>> = {
  hello: { EXP_Feliz: 0.9 },
  run: { EXP_Esceptico: 0.35 },
  phone: { EXP_Sorprendido: 0.6 },
  code: { EXP_Feliz: 0.25 },
  laptop: { EXP_Feliz: 0.55 },
  turntable: { EXP_Feliz: 0.4 },
};

const mq = (q: string) => matchMedia(q);

export async function mountStage(base: string) {
  const slots = [...document.querySelectorAll<HTMLElement>('[data-slot]')];
  if (!slots.length) return;

  const reducedQ = mq('(prefers-reduced-motion: reduce)');
  const still = () => reducedQ.matches || document.documentElement.classList.contains('paused');
  const fine = mq('(hover: hover) and (pointer: fine)').matches;

  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setPixelRatio(Math.min(devicePixelRatio, fine ? 2 : 1.6));
  const canvas = renderer.domElement;
  canvas.className = 'stage-canvas';
  canvas.setAttribute('aria-hidden', 'true');

  // Cel shading + ink outline, like the Blender renders: two flat tones per colour.
  const outline = new OutlineEffect(renderer, { defaultThickness: 0.0042, defaultColor: [0.08, 0.08, 0.08], defaultAlpha: 1 });
  const ramp = new DataTexture(new Uint8Array([200, 255]), 2, 1, RedFormat);
  ramp.minFilter = ramp.magFilter = NearestFilter;
  ramp.needsUpdate = true;

  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 0.05, 50);
  scene.add(new HemisphereLight(0xffffff, 0xe6dfd2, 1.15));
  scene.add(new AmbientLight(0xffffff, 0.3));
  const key = new DirectionalLight(0xffffff, 1.2);
  key.position.set(2.4, 3.2, 3.4);
  scene.add(key);

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(`${base}character/jose.glb`);
  const model = gltf.scene;
  const rig = new Group(); // what we spin and hop; the clips own the model's own transform
  rig.add(model);
  scene.add(rig);

  // Face morphs live on several meshes (head, brows, mouth…): drive them together.
  const morphMeshes: Mesh[] = [];
  const originals = new Map<Mesh, Material | Material[]>();
  let headBone: Bone | null = null;
  let neckBone: Bone | null = null;
  model.traverse((o: Object3D) => {
    const m = o as Mesh;
    if (m.isMesh) {
      m.frustumCulled = false;
      const src = m.material as MeshStandardMaterial;
      m.material = new MeshToonMaterial({ map: src.map, color: src.color, gradientMap: ramp, transparent: src.transparent, alphaTest: src.alphaTest });
      src.dispose();
      originals.set(m, m.material);
      if (m.morphTargetDictionary && m.morphTargetInfluences) morphMeshes.push(m);
    }
    const b = o as Bone;
    if (b.isBone) {
      const n = b.name.toLowerCase();
      if (!headBone && /head|cabeza/.test(n) && !/end|top|tip/.test(n)) headBone = b;
      if (!neckBone && /neck|cuello/.test(n)) neckBone = b;
    }
  });

  const faceNow: Record<string, number> = {};
  const faceGoal: Record<string, number> = {};
  const setMorph = (name: string, v: number) => {
    for (const m of morphMeshes) {
      const i = m.morphTargetDictionary![name];
      if (i !== undefined) m.morphTargetInfluences![i] = v;
    }
  };
  const wear = (face: Record<string, number> = {}) => {
    for (const k of Object.keys(faceGoal)) faceGoal[k] = 0;
    Object.assign(faceGoal, face);
  };

  // Clips
  const mixer = new AnimationMixer(model);
  const clips = [...gltf.animations, ...buildClips(model, mixer, gltf.animations)];
  const actions = new Map<string, AnimationAction>();
  for (const clip of clips) actions.set(clip.name, mixer.clipAction(clip));
  let current: AnimationAction | null = null;
  const fadeTo = (name: string, once = false, fade = 0.35) => {
    const next = actions.get(name);
    if (!next) return;
    next.reset();
    next.setLoop(once ? LoopOnce : LoopRepeat, Infinity);
    next.clampWhenFinished = once;
    if (current && current !== next) next.crossFadeFrom(current, fade, false);
    next.play();
    current = next;
    if (still()) {
      // Reduced motion: a single representative pose, no loop.
      mixer.setTime(0);
      next.time = next.getClip().duration * 0.45;
      next.paused = true;
      mixer.update(0);
    } else next.paused = false;
  };

  // Framing: measured once from the rest pose.
  const box = new Box3().setFromObject(model);
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  model.position.sub(new Vector3(center.x, box.min.y, center.z)); // feet at the origin
  const H = size.y;
  const FRAMES: Record<Framing, { y: number; h: number }> = {
    full: { y: 0.5, h: 1.12 },
    wide: { y: 0.48, h: 1.32 },
    bust: { y: 0.74, h: 0.62 },
  };
  let framing: Framing = 'full';
  const frame = () => {
    const f = FRAMES[framing];
    const fov = MathUtils.degToRad(camera.fov);
    // Fit the height; on narrow slots make sure the width (arms out) fits too.
    const dH = (H * f.h) / 2 / Math.tan(fov / 2);
    const dW = (H * 0.7) / 2 / Math.tan(fov / 2) / camera.aspect;
    const d = Math.max(dH, dW);
    camera.position.set(0, H * f.y + H * 0.02, d);
    camera.lookAt(0, H * f.y, 0);
  };

  // Slots: the canvas lives in the one most on screen.
  const ratios = new Map<HTMLElement, number>();
  const acts = new Map<string, Act>();
  for (const s of slots) acts.set(s.dataset.slot!, (s.dataset.act as Act) || 'idle');
  let active: HTMLElement | null = null;
  let act: Act = 'idle';
  let spin = 0;
  let wire = false;

  const wireMat = new MeshBasicMaterial({ color: new Color('#141414'), wireframe: true });
  const setWire = (on: boolean) => {
    wire = on;
    for (const [m, mat] of originals) m.material = on ? wireMat : mat;
    outline.enabled = !on;
    renderOnce();
  };

  const play = (a: Act) => {
    act = a;
    if (a !== 'turntable') spin = 0;
    fadeTo(CLIP[a === 'turntable' ? 'hello' : a] ?? CLIP.idle, a === 'hello');
    if (a === 'turntable') fadeTo(CLIP.idle);
    wear(FACE[a]);
    if (wire && a !== 'turntable') setWire(false);
    renderOnce();
  };
  mixer.addEventListener('finished', () => {
    if (act === 'hello') { act = 'idle'; fadeTo(CLIP.idle, false, 0.5); wear({ EXP_Feliz: 0.35 }); }
  });

  const resize = () => {
    if (!active) return;
    const r = active.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
    frame();
    renderOnce();
  };
  const ro = new ResizeObserver(resize);

  const choose = () => {
    let best: HTMLElement | null = null;
    let max = 0;
    for (const [el, r] of ratios) if (r > max) { max = r; best = el; }
    if (best && best !== active) {
      if (active) { ro.unobserve(active); active.classList.remove('has-stage'); }
      active = best;
      active.append(canvas);
      active.classList.add('has-stage');
      ro.observe(active);
      framing = (active.dataset.frame as Framing) || 'full';
      rig.rotation.y = 0;
      resize();
      play(acts.get(active.dataset.slot!) || 'idle');
      if (active.dataset.slot !== 'skills' || act !== 'turntable') setWire(false);
    }
    run(max > 0);
  };
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) ratios.set(e.target as HTMLElement, e.isIntersecting ? e.intersectionRatio : 0);
    choose();
  }, { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] });
  slots.forEach((s) => io.observe(s));

  // Look at the pointer (hero and contact).
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => {
    look.tx = (e.clientX / innerWidth) * 2 - 1;
    look.ty = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  // Poke: hop + a random mood + the wave.
  let hop = 0;
  const poke = () => {
    if (!active) return;
    hop = still() ? 0 : 1;
    const mood = MOODS[Math.floor(Math.random() * MOODS.length)];
    act = 'hello';
    fadeTo(CLIP.hello, true, 0.2);
    wear({ [mood]: 1 });
    renderOnce();
  };
  canvas.addEventListener('click', poke);

  document.addEventListener('jose:act', (e) => {
    const { slot, act: a } = (e as CustomEvent<{ slot: string; act: Act }>).detail;
    acts.set(slot, a);
    if (active?.dataset.slot === slot) play(a);
  });
  document.addEventListener('jose:poke', poke);
  document.addEventListener('jose:wire', (e) => setWire((e as CustomEvent<boolean>).detail));

  // Blinks
  let blink = 0;
  let nextBlink = 1.5;

  const clock = new Clock();
  let raf = 0;
  let running = false;
  const tick = () => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    if (!still()) mixer.update(dt);

    // face: ease every morph toward its goal; blinks on top
    for (const k of new Set([...Object.keys(faceGoal), ...Object.keys(faceNow)])) {
      const v = MathUtils.damp(faceNow[k] ?? 0, faceGoal[k] ?? 0, 8, dt);
      faceNow[k] = v;
      if (k !== 'EXP_Parpadeo') setMorph(k, v);
    }
    if (!still()) {
      nextBlink -= dt;
      if (nextBlink <= 0) { blink = 1; nextBlink = 2.4 + Math.random() * 3.2; }
      blink = Math.max(0, blink - dt * 7);
      setMorph('EXP_Parpadeo', Math.sin(blink * Math.PI));
    }

    // procedural moves
    const following = active && active.dataset.slot !== 'skills' && (act === 'idle' || act === 'hello');
    look.x = MathUtils.damp(look.x, following ? look.tx : 0, 4, dt);
    look.y = MathUtils.damp(look.y, following ? look.ty : 0, 4, dt);
    if (headBone) {
      headBone.rotation.y += look.x * 0.45;
      headBone.rotation.x += look.y * 0.22;
    }
    if (neckBone) neckBone.rotation.y += look.x * 0.15;
    if (act === 'turntable' && !still()) spin += dt * 0.7;
    rig.rotation.y = MathUtils.damp(rig.rotation.y, act === 'turntable' ? spin : look.x * 0.25, 6, dt);
    if (hop > 0) {
      hop = Math.max(0, hop - dt * 2.2);
      rig.position.y = Math.sin((1 - hop) * Math.PI) * H * 0.08;
      rig.scale.setScalar(1 + Math.sin((1 - hop) * Math.PI * 2) * 0.03);
    } else {
      rig.position.y = 0;
      rig.scale.setScalar(1 + (still() ? 0 : Math.sin(t * 1.6) * 0.004));
    }
    outline.render(scene, camera);
    if (still() && Math.abs(look.x - (following ? look.tx : 0)) < 0.001 && hop === 0) stop();
  };
  const run = (on: boolean) => {
    if (on && !document.hidden) start();
    else stop();
  };
  function start() {
    if (running) return;
    running = true;
    clock.getDelta();
    raf = requestAnimationFrame(tick);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }
  function renderOnce() {
    if (!running) { mixer.update(0); outline.render(scene, camera); }
  }
  document.addEventListener('visibilitychange', () => run(!!active && (ratios.get(active) ?? 0) > 0));
  reducedQ.addEventListener('change', () => { play(act); run(true); });
  document.addEventListener('jose:pause', () => { play(act); run(true); });
  addEventListener('pointermove', () => { if (still() && active) run(true); }, { passive: true });

  if (import.meta.env.DEV) (window as any).__jose = { mixer, actions, play, fadeTo, renderOnce, stop, start, model, outline, scene, camera, renderer, rig, wear, setMorph,
    setView: (w: number, h: number, f: Framing) => { framing = f; renderer.setPixelRatio(1); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); frame(); } };
  play('hello');
  choose();
  document.documentElement.classList.add('stage-ready');
}

// New clips made in code from José's own animation data:
// • Rest — arms and torso taken from a relaxed frame of his walk, legs straight from the bind
//   pose, plus a slow breathing loop (spine, shoulders, arms, head).
// • Hello — the clean middle of the baked wave (it starts and ends in a T-pose).
const FACE_BONES = /brow|cheek|eye|glasses|jaw|lip|nose/;
const UPPER = /spine|clavicle|arm|hand|index|middle|pinky|ring|thumb|neck|head/;
function buildClips(model: Object3D, mixer: AnimationMixer, baked: AnimationClip[]): AnimationClip[] {
  const out: AnimationClip[] = [];
  const bones: Bone[] = [];
  model.traverse((o) => { if ((o as Bone).isBone) bones.push(o as Bone); });
  const bind = new Map(bones.map((b) => [b, b.quaternion.clone()]));

  const walk = baked.find((c) => c.name === 'Anim_Caminando_SpiderVerse');
  if (walk) {
    const a = mixer.clipAction(walk);
    a.play(); a.paused = true; a.time = 0.5; mixer.update(0);
    const pose = new Map(bones.map((b) => [b, b.quaternion.clone()]));
    a.stop(); mixer.uncacheAction(walk);
    bones.forEach((b) => b.quaternion.copy(bind.get(b)!));

    const P = 3.6;
    const times = [0, P / 4, P / 2, (3 * P) / 4, P];
    const wave = [0, 1, 0, -1, 0];
    const breath: Record<string, [number, number, number]> = {
      spine02: [0.018, 0, 0], spine03: [0.026, 0, 0], neck: [-0.02, 0.01, 0], head: [-0.015, 0.03, 0.012],
      clavicleL: [0, 0, 0.02], clavicleR: [0, 0, -0.02], upper_armL: [0.02, 0, 0.03], upper_armR: [0.02, 0, -0.03],
      forearmL: [0, 0, 0.04], forearmR: [0, 0, -0.04],
    };
    const tracks: QuaternionKeyframeTrack[] = [];
    const d = new Quaternion();
    for (const b of bones) {
      if (FACE_BONES.test(b.name)) continue;
      const base = UPPER.test(b.name) ? pose.get(b)! : bind.get(b)!;
      const amp = breath[b.name];
      const values: number[] = [];
      for (const w of wave) {
        const q = base.clone();
        if (amp) q.multiply(d.setFromEuler(new (b.rotation.constructor as any)(amp[0] * w, amp[1] * w, amp[2] * w)));
        values.push(q.x, q.y, q.z, q.w);
      }
      tracks.push(new QuaternionKeyframeTrack(`${b.name}.quaternion`, times, values));
    }
    out.push(new AnimationClip('Rest', P, tracks));
  }
  const hello = baked.find((c) => c.name === 'Anim_Saludo_SpiderVerse');
  if (hello) out.push(AnimationUtils.subclip(hello, 'Hello', 11, 40, 24));
  return out;
}
