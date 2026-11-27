// The entrance gate (see scanner.ts): html.gate is set in the head on a first visit and removed when
// the visitor scans in. Work that only matters below the hero waits for that moment.

/** Run `fn` once the visitor is past the gate: right away if they already are. */
export function whenInside(fn: () => void) {
  if (!document.documentElement.classList.contains('gate')) return fn();
  window.addEventListener('jlp-enter', () => requestAnimationFrame(fn), { once: true });
}
