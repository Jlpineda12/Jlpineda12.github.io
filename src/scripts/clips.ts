import { AnimationClip, AnimationUtils, Quaternion, QuaternionKeyframeTrack, type AnimationMixer, type Bone, type Object3D } from 'three';

// New clips made in code from José's own animation data:
// • Rest — arms and torso taken from a relaxed frame of his walk, legs straight from the bind
//   pose, plus a slow breathing loop (spine, shoulders, arms, head).
// • Hello — the clean middle of the baked wave (it starts and ends in a T-pose).
const FACE_BONES = /brow|cheek|eye|glasses|jaw|lip|nose/;
const UPPER = /spine|clavicle|arm|hand|index|middle|pinky|ring|thumb|neck|head/;
export function buildClips(model: Object3D, mixer: AnimationMixer, baked: AnimationClip[]): AnimationClip[] {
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
