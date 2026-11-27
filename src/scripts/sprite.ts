// Every drawing of José (<svg class="pp"> with <use href="#pp-…">) points into one sprite of pieces.
// It is fetched once the page has loaded and put in the document; the drawings fill in as soon as
// it lands (until then the face in the header shows a small picture of him).
export function loadSprite() {
  if (document.querySelector('.pp-sprite')) return;
  const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
  const go = () =>
    fetch(`${base}puppet-sprite.svg`)
      .then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
      .then((text) => {
        const holder = document.createElement('div');
        holder.innerHTML = text;
        const svg = holder.querySelector('svg');
        if (!svg) return;
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
        document.body.prepend(svg);
        document.documentElement.classList.add('has-sprite');
      })
      .catch(() => {});
  if (document.readyState === 'complete') go();
  else window.addEventListener('load', go, { once: true });
}
