// Scroll position → a continuous chapter index. Chapter i is "on" when its centre crosses the
// middle of the viewport; between two centres the value runs from i to i+1.
export function trackChapters(els: HTMLElement[], cb: (p: number, active: number) => void, anchor = 0.5, each?: (p: number, active: number) => void) {
  let centres: number[] = [];
  const measure = () => {
    centres = els.map((el) => {
      const r = el.getBoundingClientRect();
      return r.top + scrollY + Math.min(r.height, innerHeight) / 2;
    });
  };
  let raf = 0;
  const update = () => {
    raf = 0;
    const y = scrollY + innerHeight * anchor;
    let p = 0;
    if (y <= centres[0]) p = 0;
    else if (y >= centres[centres.length - 1]) p = centres.length - 1;
    else {
      for (let i = 0; i < centres.length - 1; i++) {
        if (y < centres[i + 1]) { p = i + (y - centres[i]) / (centres[i + 1] - centres[i]); break; }
      }
    }
    cb(p, Math.round(p));
    each?.(p, Math.round(p));
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
  measure();
  update();
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', () => { measure(); queue(); });
  new ResizeObserver(() => { measure(); queue(); }).observe(document.body);
}

// The global pause button (WCAG 2.2.2): stops every decorative loop on the page.
export function pauseButton(btn: HTMLButtonElement | null) {
  if (!btn) return;
  const root = document.documentElement;
  const set = (on: boolean) => {
    root.classList.toggle('paused', on);
    btn.setAttribute('aria-pressed', String(on));
    const label = btn.querySelector('[data-label]');
    if (label) label.textContent = on ? btn.dataset.play! : btn.dataset.pause!;
    sessionStorage.setItem('paused', on ? '1' : '');
    dispatchEvent(new Event('jose:pause'));
  };
  set(sessionStorage.getItem('paused') === '1');
  btn.addEventListener('click', () => set(!root.classList.contains('paused')));
}
