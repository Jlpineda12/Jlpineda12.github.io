// Small interface behaviours, no dependencies: mobile menu, the global animation pause,
// reveal-on-scroll, current section in the nav, poking the character, copy-to-clipboard.
export function initUi() {
  const root = document.documentElement;

  // Mobile menu
  const menuBtn = document.querySelector<HTMLButtonElement>('[data-menu]');
  const menu = document.getElementById('nav-menu');
  if (menuBtn && menu) {
    const label = menuBtn.querySelector<HTMLElement>('[data-menu-text]')!;
    const set = (open: boolean) => {
      menuBtn.setAttribute('aria-expanded', String(open));
      menu.classList.toggle('open', open);
      label.textContent = open ? label.dataset.close! : label.dataset.open!;
    };
    menuBtn.addEventListener('click', () => set(menuBtn.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) set(false); });
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.classList.contains('open')) { set(false); menuBtn.focus(); }
    });
  }

  // Pause every decorative loop (WCAG 2.2.2). Remembered for the visit.
  const pauseBtn = document.querySelector<HTMLButtonElement>('[data-pause]');
  if (pauseBtn) {
    const text = pauseBtn.querySelector<HTMLElement>('[data-pause-text]')!;
    const set = (on: boolean) => {
      root.classList.toggle('paused', on);
      pauseBtn.setAttribute('aria-pressed', String(on));
      text.textContent = on ? pauseBtn.dataset.labelPlay! : pauseBtn.dataset.labelPause!;
      pauseBtn.title = text.textContent;
      document.dispatchEvent(new CustomEvent('jose:pause', { detail: on }));
    };
    set(sessionStorage.getItem('paused') === '1');
    pauseBtn.addEventListener('click', () => {
      const on = !root.classList.contains('paused');
      sessionStorage.setItem('paused', on ? '1' : '0');
      set(on);
    });
  }

  // Reveal on scroll
  const reveal = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('[data-reveal]').forEach((el) => reveal.observe(el));

  // Current section in the nav
  const links = new Map<string, HTMLAnchorElement>();
  document.querySelectorAll<HTMLAnchorElement>('.nav-links a[href^="#"]').forEach((a) => links.set(a.hash.slice(1), a));
  const spy = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const a = links.get(e.target.id);
      if (a && e.isIntersecting) {
        links.forEach((l) => l.removeAttribute('aria-current'));
        a.setAttribute('aria-current', 'true');
      }
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });

  // Poke the character (works before the 3D loads too: the bubble just changes its line)
  document.querySelectorAll<HTMLButtonElement>('[data-poke]').forEach((btn) => {
    const lines: string[] = JSON.parse(btn.dataset.lines || '[]');
    const text = btn.querySelector<HTMLElement>('[data-poke-text]')!;
    let i = 0;
    btn.addEventListener('click', () => {
      document.dispatchEvent(new Event('jose:poke'));
      if (lines.length) text.textContent = lines[i++ % lines.length];
    });
  });

  // Copy to clipboard with a polite announcement
  document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((btn) => {
    const status = document.getElementById(btn.dataset.status!);
    const label = btn.querySelector<HTMLElement>('[data-copy-label]');
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy!);
      } catch {
        const ta = Object.assign(document.createElement('textarea'), { value: btn.dataset.copy! });
        document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove();
      }
      if (status) status.textContent = btn.dataset.done!;
      if (label) {
        const prev = label.textContent;
        label.textContent = btn.dataset.done!;
        setTimeout(() => { label.textContent = prev; if (status) status.textContent = ''; }, 2400);
      }
    });
  });
}
