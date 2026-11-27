// José as a vector puppet (his own PSD layers, drawn by Puppet.astro). Each animation is a GSAP
// timeline over the real parts: lids (lens frames), pupils, the 14 mouths, headphones and hands.
import { gsap } from 'gsap';
import { POSES, type Pose, type PoseDef } from './poses';
import { whenInside } from './gate';

export type Anim = 'idle' | 'happy' | 'sleep' | 'travel' | 'listen' | 'think' | 'idea' | 'build' | 'celebrate' | 'story' | 'learn' | 'play' | 'pose' | 'vr' | 'wake' | 'wait' | 'code' | 'sculpt';
export type Puppet = {
  play: (a: Anim) => void;
  current: () => Anim;
  intro: () => Promise<void>;
  replay: () => Promise<void>;
};

const HEAD = '838 1525';
const FEET = '840 1779';
const HANDS = '834 1763';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const FACE: Record<Anim, Pose> = {
  idle: 'calm', happy: 'happy', sleep: 'sleep', travel: 'travel', listen: 'listen',
  think: 'think', idea: 'think', build: 'build', celebrate: 'celebrate', story: 'story', learn: 'learn',
  play: 'play', pose: 'pose', vr: 'vr', wake: 'sleep', wait: 'wait', code: 'code', sculpt: 'sculpt',
};

// The items each animation brings along (only on puppets drawn with props).
const PROPS: Partial<Record<Anim, string[]>> = {
  play: ['coin'], vr: ['visor'], sculpt: ['cube'], code: ['laptop'], build: ['gear', 'wrench'],
  listen: ['talk'], think: ['thought'], idea: ['bulb'], celebrate: ['confetti', 'check'],
};
const PROP_PARTS = '.pr-in, .pr-b1, .pr-heart, .pr-dot, .pr-t1, .pr-t2, .pr-t3, .pr-rays, .pr-glass, .pr-bit, .pr-led, .pr-code';

export function mountPuppet(svg: SVGSVGElement, start: Anim = 'idle', opts: { follow?: boolean } = {}): Puppet {
  const $ = <T extends Element>(s: string) => svg.querySelector(s) as T;
  const rig = $<SVGGElement>('.pp-rig');
  const body = $<SVGGElement>('.pp-body');
  const head = $<SVGGElement>('.pp-head');
  const eyes = $<SVGGElement>('.pp-eyes');
  const lens = $<SVGGElement>('.pp-lens');
  const pupils = $<SVGGElement>('.pp-look');
  const pupilClip = $<SVGGElement>('.pp-pupils');
  const mouth = $<SVGGElement>('.pp-mouth');
  const closedEyes = $<SVGGElement>('.pp-closed');
  const phones = $<SVGGElement>('.pp-phones');
  const hands = $<SVGGElement>('.pp-hands');
  const parts = [rig, body, head, eyes, pupils, phones, hands];
  const propGroups = [...svg.querySelectorAll<SVGGElement>('[data-prop]')];
  const propParts = [...svg.querySelectorAll<SVGElement>(PROP_PARTS)];
  // Puppets drawn without props get a stand-in, so the shared timelines still run quietly.
  const spare = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  const pr = (id: string, sel = '.pr-in') => svg.querySelector(`[data-prop="${id}"] ${sel}`) || spare;
  const prAll = (id: string, sel: string) => {
    const all = [...svg.querySelectorAll(`[data-prop="${id}"] ${sel}`)];
    return all.length ? all : [spare];
  };

  let state: Anim = start;
  let tl: gsap.core.Timeline | null = null;
  let blinkTimer = 0;
  let eyesClosed = false;
  let lensNow = 0;
  let visible = false;
  let following = false;

  const frame = (g: Element, i: number) => {
    g.querySelectorAll('[data-f]').forEach((u) => u.setAttribute('display', Number((u as SVGElement).dataset.f) === i ? 'inline' : 'none'));
    // The pupil hides behind whichever eyelid position is showing.
    if (g === lens) {
      lensNow = i;
      pupilClip.setAttribute('clip-path', `url(#pp-lens-clip-${i})`);
    }
  };
  const showEl = (g: Element, on: boolean) => g.setAttribute('display', on ? 'inline' : 'none');

  const setFace = (p: PoseDef, keepLook = false) => {
    eyesClosed = p.lens === 'closed';
    frame(lens, eyesClosed ? 0 : (p.lens as number));
    gsap.set(eyes, { scaleY: 1 });
    showEl(eyes, !eyesClosed);
    showEl(closedEyes, eyesClosed);
    frame(mouth, p.mouth);
    showEl(phones, p.phones);
    showEl(hands, p.hands);
    if (!keepLook && !following) gsap.to(pupils, { x: p.look?.[0] ?? 0, y: p.look?.[1] ?? 0, duration: 0.25 });
  };

  const reset = () => {
    tl?.kill();
    gsap.killTweensOf(parts);
    gsap.set([rig, body, hands, phones], { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 });
    gsap.set(head, { rotation: 0, y: 0, svgOrigin: HEAD });
    if (propParts.length) {
      gsap.killTweensOf(propParts);
      gsap.set(propParts, { clearProps: 'all' });
    }
  };

  const showProps = (a: Anim) => {
    const list = PROPS[a] || [];
    propGroups.forEach((g) => showEl(g, list.includes(g.dataset.prop || '')));
  };

  // Blinks use José's own lid frames: the lid drops, the eye shuts for a beat, then opens again.
  const scheduleBlink = () => {
    clearTimeout(blinkTimer);
    blinkTimer = window.setTimeout(() => {
      if (!eyesClosed && visible && !reduced()) {
        const from = lensNow;
        const down = [3, 5].filter((f) => f > from);
        const t = gsap.timeline();
        // Each step checks eyesClosed, in case he falls asleep mid-blink.
        const lid = (f: number) => () => !eyesClosed && frame(lens, f);
        down.forEach((f, i) => t.call(lid(f), [], i * 0.035));
        t.call(() => { if (!eyesClosed) { showEl(eyes, false); showEl(closedEyes, true); } }, [], down.length * 0.035)
          .call(() => { if (!eyesClosed) { showEl(closedEyes, false); showEl(eyes, true); } }, [], '+=0.09');
        [...down].reverse().slice(1).concat(from).forEach((f) => t.call(lid(f), [], '+=0.04'));
      }
      scheduleBlink();
    }, 2200 + Math.random() * 3200);
  };

  const talk = (seq: number[], step = 0.09) => {
    const t = gsap.timeline();
    seq.forEach((f, i) => t.call(() => frame(mouth, f), [], i * step));
    return t;
  };

  const build = (a: Anim): gsap.core.Timeline => {
    const t = gsap.timeline({ repeat: -1 });
    const breathe = (amt = 0.012, dur = 2) =>
      gsap.to(body, { scaleY: 1 + amt, svgOrigin: FEET, duration: dur, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    switch (a) {
      case 'idle':
        breathe();
        t.to(head, { rotation: 1.5, svgOrigin: HEAD, duration: 1.6, ease: 'sine.inOut' })
          .to(pupils, { x: following ? '+=0' : -14, duration: 0.25 }, '+=1.2')
          .to(head, { rotation: -2, svgOrigin: HEAD, duration: 0.5, ease: 'power2.out' }, '<')
          .to(pupils, { x: following ? '+=0' : 0, duration: 0.25 }, '+=1')
          .to(head, { rotation: 0, svgOrigin: HEAD, duration: 1.4, ease: 'sine.inOut' })
          .to(pupils, { x: following ? '+=0' : 14, y: following ? '+=0' : -4, duration: 0.25 }, '+=1.2')
          .to(pupils, { x: following ? '+=0' : 0, y: following ? '+=0' : 0, duration: 0.3 }, '+=0.9');
        break;
      case 'happy':
      case 'travel':
        breathe(0.01, 0.5);
        t.to(head, { rotation: 4, svgOrigin: HEAD, duration: 0.5, ease: 'sine.inOut' })
          .to(head, { rotation: -4, svgOrigin: HEAD, duration: 0.5, ease: 'sine.inOut' })
          .add(talk([0, 1, 2, 1, 0, 3, 0]), 0.2)
          .to(hands, { y: -10, duration: 0.25, ease: 'power2.out', yoyo: true, repeat: 3 }, 0);
        if (a === 'travel') {
          t.to(rig, { y: -34, scaleY: 1.03, scaleX: 0.98, svgOrigin: FEET, duration: 0.22, ease: 'power2.out', yoyo: true, repeat: 3 }, 0);
        }
        break;
      case 'sleep':
        breathe(0.025, 2.5);
        t.to(head, { rotation: 6, svgOrigin: HEAD, duration: 2.5, ease: 'sine.inOut' })
          .to(head, { rotation: 4, svgOrigin: HEAD, duration: 2.5, ease: 'sine.inOut' })
          .add(talk([9, 10, 11, 10, 9], 0.5), 0.4);
        break;
      case 'listen':
        breathe();
        t.fromTo(pr('talk', '.pr-b1'), { scale: 0 }, { scale: 1, transformOrigin: '70% 100%', duration: 0.35, ease: 'back.out(2)' }, 0)
          .fromTo(prAll('talk', '.pr-dot'), { opacity: 0 }, { opacity: 1, duration: 0.1, stagger: 0.25 }, 0.3)
          .to(pr('talk', '.pr-heart'), { scale: 1.25, transformOrigin: '50% 50%', duration: 0.18, yoyo: true, repeat: 3, ease: 'power1.inOut' }, 1.2)
          .to(head, { rotation: -1, svgOrigin: HEAD, duration: 0.3, ease: 'sine.inOut', yoyo: true, repeat: 3 }, 0)
          .to(head, { rotation: -4, svgOrigin: HEAD, duration: 0.3 })
          .add(talk([7, 8, 7], 0.3), '+=0.6')
          .to({}, { duration: 1.4 });
        break;
      case 'think':
        breathe();
        t.fromTo([pr('thought', '.pr-t1'), pr('thought', '.pr-t2'), pr('thought', '.pr-t3')], { scale: 0 },
          { scale: 1, transformOrigin: '50% 50%', duration: 0.3, stagger: 0.2, ease: 'back.out(2)' }, 0)
          .to(pr('thought', '.pr-t3'), { rotation: 3, transformOrigin: '50% 50%', duration: 0.6, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 0.8)
          .to(head, { rotation: 5, svgOrigin: HEAD, duration: 1.8, ease: 'sine.inOut' }, 0)
          .to(pupils, { x: -10, y: -10, duration: 0.6, ease: 'sine.inOut' }, 0.4)
          .to(head, { rotation: 3, svgOrigin: HEAD, duration: 1.8, ease: 'sine.inOut' })
          .to(pupils, { x: 12, y: -2, duration: 0.6, ease: 'sine.inOut' }, '<');
        break;
      case 'idea':
        breathe();
        t.call(() => setFace(POSES.think))
          .set(pr('bulb', '.pr-glass'), { attr: { fill: '#e6e6ea' } }, 0)
          .set(pr('bulb', '.pr-rays'), { scale: 0, opacity: 0, transformOrigin: '50% 100%' }, 0)
          .to(head, { rotation: 7, svgOrigin: HEAD, duration: 0.9, ease: 'sine.inOut' })
          .call(() => setFace(POSES.idea))
          .set(pr('bulb', '.pr-glass'), { attr: { fill: '#ffe27a' } })
          .to(pr('bulb', '.pr-rays'), { scale: 1, opacity: 1, duration: 0.35, ease: 'back.out(3)' }, '<')
          .to(head, { rotation: -2, y: -26, svgOrigin: HEAD, duration: 0.18, ease: 'power3.out' })
          .to(head, { y: 0, duration: 0.35, ease: 'bounce.out' })
          .call(() => setFace({ ...POSES.celebrate, phones: false, hands: false }))
          .add(talk([0, 1, 2, 1, 0], 0.1))
          .to(head, { rotation: 3, svgOrigin: HEAD, duration: 0.4, ease: 'sine.inOut', yoyo: true, repeat: 1 })
          .to({}, { duration: 0.6 });
        break;
      case 'build':
        breathe();
        // Prototyping: the wrench taps, the gear turns, his eyes go from one to the other.
        t.to(pr('gear'), { rotation: '+=120', transformOrigin: '50% 50%', duration: 2, ease: 'none' }, 0)
          .to(pr('wrench'), { rotation: -28, transformOrigin: '50% 100%', duration: 0.16, yoyo: true, repeat: 5, ease: 'power2.inOut' }, 0)
          .to(head, { y: 5, duration: 0.16, yoyo: true, repeat: 5, ease: 'power1.inOut' }, 0)
          .to(pupils, { x: 14, y: 4, duration: 0.3, ease: 'power2.out' }, 1)
          .to(head, { rotation: 4, svgOrigin: HEAD, duration: 0.4, ease: 'sine.inOut' }, 1)
          .call(() => frame(mouth, 8), [], 1.2)
          .to(pupils, { x: -12, y: 12, duration: 0.3, ease: 'power2.out' }, 1.7)
          .to(head, { rotation: 2, svgOrigin: HEAD, duration: 0.3, ease: 'sine.inOut' }, 1.7)
          .call(() => frame(mouth, 10), [], 1.7);
        break;
      case 'story':
        // He narrates: talks with his whole head, glances away to remember, comes back to you.
        breathe(0.014, 1.2);
        t.add(talk([2, 10, 4, 11, 1, 9, 3, 10, 2, 11, 4, 9], 0.13), 0)
          .to(head, { rotation: -5, svgOrigin: HEAD, duration: 0.45, ease: 'sine.inOut' }, 0)
          .to(head, { rotation: 2, svgOrigin: HEAD, duration: 0.5, ease: 'sine.inOut' }, 0.45)
          .to(head, { y: 8, duration: 0.12, yoyo: true, repeat: 1, ease: 'power1.inOut' }, 0.95)
          .to(pupils, { x: -12, y: -6, duration: 0.25, ease: 'power2.out' }, 0.6)
          .to(pupils, { x: 0, y: 0, duration: 0.25, ease: 'power2.out' }, 1.25)
          .to(head, { rotation: -3, svgOrigin: HEAD, duration: 0.4, ease: 'sine.inOut' }, 1.2)
          .call(() => frame(mouth, 7), [], 1.6)
          .to(head, { rotation: -2, svgOrigin: HEAD, duration: 0.6, ease: 'sine.inOut' }, 1.6)
          .to({}, { duration: 0.5 });
        break;
      case 'learn': {
        // He reads two lines, then looks up with an "aha" (the page hears about it to show "+1 level").
        breathe(0.01, 2);
        const line = (y: number, at: number) => {
          t.set(pupils, { x: -14, y }, at).to(pupils, { x: 12, duration: 0.8, ease: 'none' }, at);
        };
        t.call(() => setFace(POSES.learn, true), [], 0);
        line(14, 0);
        line(19, 0.95);
        t.call(() => {
          setFace({ ...POSES.idea, mouth: 0 }, true);
          svg.dispatchEvent(new CustomEvent('pp-beat', { detail: 'aha' }));
        }, [], 1.9)
          .to(pupils, { x: 0, y: -6, duration: 0.15, ease: 'power2.out' }, 1.9)
          .to(head, { rotation: -2, y: -24, svgOrigin: HEAD, duration: 0.18, ease: 'power3.out' }, 1.9)
          .to(head, { rotation: 3, y: 0, svgOrigin: HEAD, duration: 0.4, ease: 'bounce.out' }, 2.08)
          .add(talk([0, 1, 2, 1, 7], 0.1), 2.1)
          .to({}, { duration: 0.9 }, 2.6);
        break;
      }
      case 'play':
        // Gaming: leans into the turns, mashes buttons, a quick grin when he scores.
        breathe(0.01, 0.6);
        t.to([head, hands], { rotation: -5, svgOrigin: HEAD, duration: 0.35, ease: 'sine.inOut' }, 0)
          .to(hands, { y: -6, duration: 0.06, yoyo: true, repeat: 5, ease: 'power1.inOut' }, 0.1)
          .to([head, hands], { rotation: 5, svgOrigin: HEAD, duration: 0.45, ease: 'sine.inOut' }, 0.4)
          .to(pupils, { x: 8, duration: 0.3 }, 0.4)
          .to(hands, { y: -6, duration: 0.06, yoyo: true, repeat: 7, ease: 'power1.inOut' }, 0.6)
          .to([head, hands], { rotation: 0, svgOrigin: HEAD, duration: 0.3, ease: 'sine.inOut' }, 0.95)
          .to(pupils, { x: 0, duration: 0.2 }, 0.95)
          .call(() => { frame(mouth, 0); frame(lens, 3); }, [], 1.3)
          .to(head, { y: -14, duration: 0.15, yoyo: true, repeat: 1, ease: 'power2.out' }, 1.3)
          .fromTo(pr('coin'), { y: 80, opacity: 0, scale: 0.5 }, { y: -10, opacity: 1, scale: 1, transformOrigin: '50% 50%', duration: 0.3, ease: 'back.out(2)' }, 1.3)
          .to(pr('coin'), { y: -70, opacity: 0, duration: 0.35, ease: 'power1.in' }, 1.75)
          .call(() => { frame(mouth, 10); frame(lens, 1); }, [], 1.9)
          .to({}, { duration: 0.3 }, 1.9);
        break;
      case 'pose':
        // Player-card photo: looks at you, "cheese!" squint, holds the pose, relaxes.
        breathe();
        t.to(pupils, { x: 0, y: 0, duration: 0.2 }, 0)
          .to(head, { rotation: -4, svgOrigin: HEAD, duration: 0.3, ease: 'back.out(2)' }, 0)
          .call(() => { frame(mouth, 0); frame(lens, 3); svg.dispatchEvent(new CustomEvent('pp-beat', { detail: 'flash' })); }, [], 0.35)
          .to(rig, { scaleY: 1.03, scaleX: 0.99, svgOrigin: FEET, duration: 0.12, yoyo: true, repeat: 1 }, 0.35)
          .call(() => { frame(mouth, 7); frame(lens, 0); }, [], 1.4)
          .to(head, { rotation: 0, svgOrigin: HEAD, duration: 0.6, ease: 'sine.inOut' }, 1.4)
          .to({}, { duration: 1.6 }, 2);
        break;
      case 'vr':
        // Inside a virtual world: turns his head to look around, controllers up, in wonder.
        breathe(0.012, 1.5);
        t.to(hands, { y: -18, duration: 0.4, ease: 'power2.out' }, 0)
          .to(head, { rotation: -7, svgOrigin: HEAD, duration: 1.1, ease: 'sine.inOut' }, 0)
          .to(pupils, { x: -16, y: -8, duration: 1.1, ease: 'sine.inOut' }, 0)
          .to(head, { rotation: 7, svgOrigin: HEAD, duration: 1.4, ease: 'sine.inOut' }, 1.1)
          .to(pupils, { x: 16, y: -4, duration: 1.4, ease: 'sine.inOut' }, 1.1)
          .call(() => frame(mouth, 2), [], 1.6)
          .call(() => frame(mouth, 3), [], 2.3)
          .to(head, { rotation: 0, svgOrigin: HEAD, duration: 0.8, ease: 'sine.inOut' }, 2.5)
          .to(pupils, { x: 0, y: -6, duration: 0.8, ease: 'sine.inOut' }, 2.5)
          .to(hands, { y: 0, duration: 0.5, ease: 'power2.inOut' }, 2.8)
          .to(pr('visor', '.pr-led'), { opacity: 0.15, duration: 0.25, yoyo: true, repeat: 5 }, 0);
        break;
      case 'sculpt':
        // Sculpting in 3D: the model spins beside him and he follows it with his eyes.
        breathe();
        t.to(pr('cube'), { rotation: '+=360', transformOrigin: '50% 50%', duration: 3.2, ease: 'none' }, 0)
          .to(pr('cube'), { y: -24, duration: 0.8, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 0)
          .to(pupils, { x: 16, y: 6, duration: 0.8, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 0)
          .to(head, { rotation: 4, svgOrigin: HEAD, duration: 1.6, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 0)
          .call(() => frame(mouth, 2), [], 1.4)
          .call(() => frame(mouth, 8), [], 2);
        break;
      case 'wake':
        // Woken up: a big yawn with eyes shut, the lids open, then he looks over at the email.
        t.repeat(0);
        t.call(() => frame(mouth, 0), [], 0)
          .to(head, { rotation: -6, y: -10, svgOrigin: HEAD, duration: 0.7, ease: 'sine.out' }, 0)
          .to(rig, { scaleY: 1.04, svgOrigin: FEET, duration: 0.7, ease: 'sine.out' }, 0)
          .to(head, { rotation: 0, y: 0, svgOrigin: HEAD, duration: 0.4, ease: 'sine.inOut' }, 0.8)
          .to(rig, { scaleY: 1, svgOrigin: FEET, duration: 0.4 }, 0.8)
          .call(() => setFace({ ...POSES.calm, lens: 5, mouth: 9 }), [], 1)
          .call(() => frame(lens, 3), [], 1.15)
          .call(() => frame(lens, 5), [], 1.3)
          .call(() => frame(lens, 1), [], 1.45)
          .call(() => { frame(lens, 0); frame(mouth, 7); }, [], 1.6)
          .to(pupils, { x: 12, y: 12, duration: 0.3, ease: 'power2.out' }, 1.7)
          .call(() => {
            if (state !== 'wake') return;
            breathe();
            tl = gsap.timeline({ repeat: -1 })
              .to(head, { rotation: 2, svgOrigin: HEAD, duration: 1.4, ease: 'sine.inOut' })
              .to(head, { rotation: -1, svgOrigin: HEAD, duration: 1.4, ease: 'sine.inOut' });
          }, [], 2.1);
        break;
      case 'wait':
        // Waiting for an answer: taps along with the countdown and keeps glancing at the number.
        breathe();
        t.to(head, { y: 6, duration: 0.12, yoyo: true, repeat: 1, ease: 'power1.inOut' }, 0)
          .to(head, { y: 6, duration: 0.12, yoyo: true, repeat: 1, ease: 'power1.inOut' }, 0.5)
          .to(pupils, { x: 0, y: 0, duration: 0.2 }, 0.9)
          .call(() => frame(mouth, 13), [], 0.9)
          .to(head, { rotation: -3, svgOrigin: HEAD, duration: 0.3, ease: 'sine.inOut' }, 0.9)
          .to(head, { y: 6, duration: 0.12, yoyo: true, repeat: 1, ease: 'power1.inOut' }, 1)
          .to(head, { y: 6, duration: 0.12, yoyo: true, repeat: 1, ease: 'power1.inOut' }, 1.5)
          .to(pupils, { x: 14, y: -4, duration: 0.2 }, 1.8)
          .call(() => frame(mouth, 12), [], 1.8)
          .to(head, { rotation: 1, svgOrigin: HEAD, duration: 0.3, ease: 'sine.inOut' }, 1.8)
          .to({}, { duration: 0.2 }, 1.8);
        break;
      case 'code':
        // Writing code: reads line after line, nods along, smiles when it compiles.
        breathe();
        [0, 0.45, 0.9, 1.35].forEach((at, i) => {
          t.set(pupils, { x: -12, y: 8 + i * 3 }, at).to(pupils, { x: 6, duration: 0.38, ease: 'none' }, at);
          t.call(() => frame(mouth, i % 2 ? 10 : 11), [], at);
        });
        t.to(head, { y: 5, duration: 0.1, yoyo: true, repeat: 1 }, 0.9)
          .call(() => { frame(mouth, 7); frame(lens, 0); }, [], 1.9)
          .to(pupils, { x: 0, y: 0, duration: 0.2 }, 1.9)
          .to(head, { rotation: -3, svgOrigin: HEAD, duration: 0.25, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 1.9)
          .to(pr('laptop', '.pr-code'), { opacity: 0.35, duration: 0.15, yoyo: true, repeat: 3 }, 1.9)
          .call(() => { frame(mouth, 11); frame(lens, 1); }, [], 2.8)
          .to({}, { duration: 0.1 }, 2.8);
        break;
      case 'celebrate':
        t.to(rig, { y: -46, scaleY: 1.04, scaleX: 0.97, svgOrigin: FEET, duration: 0.26, ease: 'power2.out' })
          .to(hands, { y: -26, duration: 0.26, ease: 'power2.out' }, '<')
          .to(rig, { y: 0, scaleY: 0.95, scaleX: 1.04, svgOrigin: FEET, duration: 0.24, ease: 'power2.in' })
          .to(hands, { y: 0, duration: 0.24, ease: 'power2.in' }, '<')
          .to(rig, { scaleY: 1, scaleX: 1, svgOrigin: FEET, duration: 0.12 })
          .add(talk([0, 1, 0, 2, 0], 0.08), 0)
          .to(head, { rotation: 5, svgOrigin: HEAD, duration: 0.31, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 0)
          .fromTo(prAll('confetti', '.pr-bit'), { y: -140, opacity: 1, rotation: 0 },
            { y: () => 220 + Math.random() * 260, x: () => Math.random() * 80 - 40, rotation: () => Math.random() * 540 - 270, transformOrigin: '50% 50%', opacity: 0, duration: 0.86, ease: 'power1.in', stagger: 0.015 }, 0)
          .fromTo(pr('check'), { scale: 0 }, { scale: 1, transformOrigin: '50% 50%', duration: 0.35, ease: 'back.out(3)' }, 0);
        break;
    }
    return t;
  };

  const apply = () => {
    reset();
    const pose = POSES[FACE[state]];
    setFace(pose);
    showProps(state);
    if (pose.tilt) gsap.set(head, { rotation: pose.tilt, svgOrigin: HEAD });
    if (reduced()) return;
    tl = build(state);
    if (!visible) tl.pause();
  };

  // Only animate while on screen.
  new IntersectionObserver((e) => {
    visible = e[0].isIntersecting;
    if (visible) tl?.resume(); else tl?.pause();
  }, { rootMargin: '100px' }).observe(svg);

  if (opts.follow && !reduced() && matchMedia('(pointer: fine)').matches) {
    window.addEventListener('pointermove', (ev) => {
      if (!visible || eyesClosed) return;
      following = true;
      const r = svg.getBoundingClientRect();
      const cx = r.left + r.width * 0.5;
      const cy = r.top + r.height * 0.42;
      const dx = Math.max(-1, Math.min(1, (ev.clientX - cx) / (window.innerWidth * 0.5)));
      const dy = Math.max(-1, Math.min(1, (ev.clientY - cy) / (window.innerHeight * 0.5)));
      gsap.to(pupils, { x: dx * 16, y: dy * 10, duration: 0.35, ease: 'power2.out', overwrite: 'auto' });
    });
  }

  // The original animation: bored face, headphones drop from the sky, the controller rises, a big laugh.
  const intro = () =>
    new Promise<void>((resolve) => {
      reset();
      state = 'happy';
      setFace(POSES.bored);
      if (reduced()) {
        setFace(POSES.happy);
        resolve();
        return;
      }
      showEl(phones, true);
      showEl(hands, true);
      gsap.set(phones, { y: -1600 });
      gsap.set(hands, { y: 760 });
      const t = gsap.timeline({ onComplete: () => { apply(); resolve(); } });
      t.to(head, { rotation: -2, svgOrigin: HEAD, duration: 0.6, ease: 'sine.inOut' })
        .to(phones, { y: 0, duration: 0.75, ease: 'bounce.out' }, 0.25)
        .to(hands, { y: 0, duration: 0.6, ease: 'back.out(1.6)' }, 0.45)
        .to(head, { rotation: 0, y: 10, svgOrigin: HEAD, duration: 0.12, ease: 'power2.out' }, 0.62)
        .to(head, { y: 0, duration: 0.3, ease: 'back.out(3)' }, 0.74);
      [4, 3, 2, 1, 0].forEach((f, i) => t.call(() => frame(lens, f), [], 0.62 + i * 0.05));
      [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].forEach((f, i) => t.call(() => frame(mouth, f), [], 0.62 + i * 0.035));
    });

  // Headphones fly off, then the intro plays again.
  const replay = async () => {
    if (reduced()) return;
    reset();
    await new Promise<void>((r) => {
      gsap.timeline({ onComplete: r })
        .to(phones, { y: -1600, duration: 0.35, ease: 'power2.in' })
        .to(hands, { y: 760, duration: 0.3, ease: 'power2.in' }, 0)
        .call(() => setFace(POSES.bored), [], 0.2);
    });
    await intro();
  };

  // Puppets below the hero start once the visitor is through the entrance gate: until then they
  // can't be seen, and setting them up would make the browser lay out the hidden page. Meanwhile
  // they show the still pose drawn in the markup.
  let started = false;
  const begin = () => {
    started = true;
    apply();
    scheduleBlink();
  };
  if (svg.closest('.hero')) begin();
  else whenInside(begin);

  return {
    play(a) {
      if (a === state) return;
      state = a;
      if (started) apply();
    },
    current: () => state,
    intro,
    replay,
  };
}
