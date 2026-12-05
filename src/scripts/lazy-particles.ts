// Loads the particle engine (three.js + the model) only after the page is usable, and only
// where it makes sense: WebGL2 available and no data-saver. Until then, and if it never
// loads, the poster image stays. Calls made before it is ready are remembered.
import type { Anchor, Chapter, Look, Particles } from './particles';

export function lazyParticles(host: HTMLElement, chapters: Chapter[], opts: { base: string; look: Look; colorful?: boolean }) {
  let real: Particles | null = null;
  let p = 0, a = 0;
  let v: [number, string] | null = null;
  let cb: ((pts: Anchor[]) => void) | null = null;
  const ready = new Promise<void>((resolve, reject) => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const gl = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
    if (!gl || conn?.saveData) { reject(new Error('3D off')); return; }
    const go = () => import('./particles')
      .then((m) => {
        real = m.mountParticles(host, chapters, opts);
        real.align(a); real.set(p);
        if (v) real.variant(...v);
        if (cb) real.onAnchors(cb);
        return real.ready;
      })
      .then(resolve, reject);
    const idle = (cb: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(cb, { timeout: 1200 }) : setTimeout(cb, 200));
    if (document.readyState === 'complete') idle(go);
    else addEventListener('load', () => idle(go), { once: true });
  });
  ready.catch(() => {});
  return {
    set: (v: number) => { p = v; real?.set(v); },
    align: (x: number) => { a = x; real?.align(x); },
    poke: () => real?.poke(),
    variant: (i: number, k: string) => { v = [i, k]; real?.variant(i, k); },
    onAnchors: (f: (pts: Anchor[]) => void) => { cb = f; real?.onAnchors(f); },
    ready,
  };
}
