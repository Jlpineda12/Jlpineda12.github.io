// "See me in your room": model-viewer loads only when asked, then hands off to the phone's AR
// (Scene Viewer on Android, Quick Look on iPhone, WebXR where available).
type MV = HTMLElement & { canActivateAR: boolean; activateAR: () => Promise<void>; updateComplete?: Promise<unknown> };
let mv: MV | null = null;

export async function mountViewer(host: HTMLElement, base: string, status?: HTMLElement | null) {
  if (mv) return mv;
  const say = (k: 'loading' | 'noar' | 'alt', es: string) => host.dataset[`msg${k[0].toUpperCase()}${k.slice(1)}`] ?? es;
  if (status) status.textContent = say('loading', 'Cargando modelo…');
  await import('@google/model-viewer');
  const el = document.createElement('model-viewer') as MV;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  Object.entries({
    src: `${base}character/jose-ar.glb`, 'ios-src': `${base}character/jose.usdz`, alt: say('alt', 'José Luis en 3D: puedes girarlo y ponerlo en tu espacio'),
    ar: '', 'ar-modes': 'webxr scene-viewer quick-look', 'ar-scale': 'auto', 'ar-placement': 'floor',
    'camera-controls': '', 'touch-action': 'pan-y', 'interaction-prompt': 'none',
    'shadow-intensity': '0.6', exposure: '1.05', 'camera-orbit': '0deg 80deg auto',
    'animation-name': 'Anim_Caminando_SpiderVerse', ...(calm ? {} : { autoplay: '', 'auto-rotate': '' }),
  }).forEach(([k, v]) => el.setAttribute(k, v));
  el.style.cssText = 'width:100%;height:100%;--poster-color:transparent;background:transparent';
  el.addEventListener('load', () => { if (status) status.textContent = ''; host.classList.add('mv-ready'); }, { once: true });
  host.append(el);
  mv = el;
  await customElements.whenDefined('model-viewer');
  await el.updateComplete;
  return el;
}

export async function launchAR(host: HTMLElement, base: string, status?: HTMLElement | null) {
  const el = await mountViewer(host, base, status);
  if (el.canActivateAR) el.activateAR();
  else if (status) status.textContent = host.dataset.msgNoar ?? 'Tu dispositivo no abre realidad aumentada: escanea el código con tu celular.';
}
