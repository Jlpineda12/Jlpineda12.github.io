// Languages: Spanish lives at /, English at /en/. Components take a `lang` prop and read
// their data with getData(lang) and their interface words with t(lang).
import * as es from './data/site';
import { enSite, enProjects, enWorlds, enProcess, enTools, enLanguages } from './data/en';

export type Lang = 'es' | 'en';

export function getData(lang: Lang) {
  if (lang === 'es') return es;
  return {
    ...es,
    site: { ...es.site, ...enSite },
    projects: es.projects.map((p) => ({ ...p, ...(enProjects[p.slug] ?? {}) })),
    worlds: es.worlds.map((w) => ({ ...w, ...(enWorlds[w.id] ?? {}) })),
    process: es.process.map((s) => ({ ...s, ...(enProcess[s.island] ?? {}) })),
    tools: es.tools.map((t) => enTools[t.group] ?? t),
    languages: es.languages.map((l) => enLanguages[l.group] ?? l),
  };
}

const base = () => import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const homeUrl = (lang: Lang) => (lang === 'es' ? base() : `${base()}en/`);

// The colour that identifies each kind of work across the site (skills, project cards, filters).
export const WORLD_COLOR: Record<string, string> = {
  juegos: 'var(--sun)',
  vr: 'var(--tomato)',
  '3d': 'var(--azure)',
  software: 'var(--mint)',
  diseno: 'var(--lilac)',
};

// The five crafts. `anim` is the clip (or procedural move) the 3D character acts out
// while the skill is on screen; `projects` link straight to the matching project cards.
export type Skill = {
  id: string;
  anim: 'run' | 'turntable' | 'phone' | 'code' | 'laptop';
  title: string;
  text: string;
  tools: string[];
  projects: string[];
};

const skills: Record<Lang, Skill[]> = {
  es: [
    {
      id: 'juegos', anim: 'run', title: 'Videojuegos',
      text: 'Diseño y programo juegos en Unity y en la web: mecánicas, ritmo, audio procedural y ese momento en que alguien dice «una más».',
      tools: ['Unity', 'C#', 'Netcode', 'Web Audio', 'Canvas'],
      projects: ['kart-wars', 'arcade-station'],
    },
    {
      id: '3d', anim: 'turntable', title: 'Modelado 3D y animación',
      text: 'Modelo, esculpo, texturizo y rigueo personajes en Blender y Maya. El que ves aquí soy yo: lo modelé, lo rigueé y lo animé.',
      tools: ['Blender', 'Maya', 'Rigging', 'Three.js', 'Sketchfab'],
      projects: ['personajes-3d', 'rigging', 'threejs-lab'],
    },
    {
      id: 'vr', anim: 'phone', title: 'Realidad aumentada y virtual',
      text: 'Experiencias para Meta Quest y para el celular: mundos que se recorren con el cuerpo y personajes que aparecen en tu escritorio.',
      tools: ['Unity XR', 'Meta Quest', 'WebXR', 'AR Quick Look'],
      projects: ['ojos-del-planeta', 'misterios-trigonometricos'],
    },
    {
      id: 'software', anim: 'code', title: 'Software e IA',
      text: 'APIs, apps móviles y redes neuronales: lo que no se ve pero sostiene todo. Del modelo de deep learning a la interfaz que lo usa.',
      tools: ['TypeScript', 'React Native', 'Node.js', 'Python', 'TensorFlow'],
      projects: ['digital-human', 'lingopulse', 'neurotext'],
    },
    {
      id: 'diseno', anim: 'laptop', title: 'Diseño UI/UX',
      text: 'Interfaces claras y con personalidad, pensadas desde quien las usa. Del boceto en Procreate al prototipo jugable, sin perder accesibilidad.',
      tools: ['Figma', 'Photoshop', 'Procreate', 'Design thinking'],
      projects: ['lingopulse', 'melodia-ai'],
    },
  ],
  en: [
    {
      id: 'juegos', anim: 'run', title: 'Video games',
      text: 'I design and code games in Unity and on the web: mechanics, rhythm, procedural audio and that moment when someone says “one more”.',
      tools: ['Unity', 'C#', 'Netcode', 'Web Audio', 'Canvas'],
      projects: ['kart-wars', 'arcade-station'],
    },
    {
      id: '3d', anim: 'turntable', title: '3D modelling & animation',
      text: 'I model, sculpt, texture and rig characters in Blender and Maya. The one you see here is me: I modelled, rigged and animated him.',
      tools: ['Blender', 'Maya', 'Rigging', 'Three.js', 'Sketchfab'],
      projects: ['personajes-3d', 'rigging', 'threejs-lab'],
    },
    {
      id: 'vr', anim: 'phone', title: 'Augmented & virtual reality',
      text: 'Experiences for Meta Quest and for your phone: worlds you walk through with your body and characters that show up on your desk.',
      tools: ['Unity XR', 'Meta Quest', 'WebXR', 'AR Quick Look'],
      projects: ['ojos-del-planeta', 'misterios-trigonometricos'],
    },
    {
      id: 'software', anim: 'code', title: 'Software & AI',
      text: 'APIs, mobile apps and neural networks: what you don’t see but holds everything up. From the deep learning model to the interface that uses it.',
      tools: ['TypeScript', 'React Native', 'Node.js', 'Python', 'TensorFlow'],
      projects: ['digital-human', 'lingopulse', 'neurotext'],
    },
    {
      id: 'diseno', anim: 'laptop', title: 'UI/UX design',
      text: 'Clear interfaces with personality, designed around the people who use them. From a Procreate sketch to a playable prototype, accessible all the way.',
      tools: ['Figma', 'Photoshop', 'Procreate', 'Design thinking'],
      projects: ['lingopulse', 'melodia-ai'],
    },
  ],
};
export const getSkills = (lang: Lang) => skills[lang];

const ui = {
  es: {
    skip: 'Saltar al contenido',
    nav: { work: 'Trabajo', skills: 'Habilidades', about: 'Sobre mí', contact: 'Contacto' },
    menu: 'Menú',
    close: 'Cerrar',
    switchTo: 'English',
    switchShort: 'EN',
    marquee: ['Abierto a trabajo', 'Bogotá, Colombia', 'Videojuegos', 'Modelado 3D', 'Realidad aumentada', 'Software e IA', 'Diseño UI/UX'],
    pause: 'Pausar animaciones',
    play: 'Reanudar animaciones',
    hero: {
      kicker: 'Portafolio · 2026',
      lede: 'Ingeniero en multimedia. Hago <b>videojuegos</b>, <b>mundos 3D</b> y experiencias de <b>realidad aumentada</b> que se sienten como jugar.',
      work: 'Ver mi trabajo',
      talk: 'Hablemos',
      open: 'Abierto a trabajo',
      poke: '¡Salúdame!',
      pokeAgain: ['¡Otra vez!', '¡Hola de nuevo!', 'Jaja, ¡me haces cosquillas!', '¿Jugamos?'],
      charLabel: 'José Luis en 3D: lentes, saco rojo y jean, saludándote. Lo modeló y animó él mismo.',
    },
    skills: {
      kicker: 'Lo que hago',
      title: 'Cinco oficios, un mismo jugador.',
      lead: 'Baja despacio: mi personaje te muestra cada uno.',
      tools: 'Herramientas',
      see: 'Mira',
      wire: 'Ver la malla',
      solid: 'Ver con textura',
      ar: 'Ponme en tu espacio',
    },
    work: {
      kicker: 'Trabajo seleccionado',
      title: 'Proyectos que se juegan, se exploran y se usan.',
      count: '{n} proyectos',
      filter: 'Filtrar proyectos',
      all: 'Todo',
      open: 'Ver proyecto',
      isNew: 'Nuevo',
      stack: 'Con qué lo hice',
      role: 'Mi rol',
      solo: 'Proyecto propio',
      team: 'En equipo',
      playHere: 'Reproducir aquí',
      try3d: 'Explorar en 3D',
      models: 'Elige un modelo',
      showing: 'Mostrando {n} proyectos',
    },
    ar: {
      kicker: 'Realidad aumentada',
      title: 'Llévame a tu mundo.',
      text: 'Soy un modelo 3D de verdad. Ábreme con tu celular y ponme sobre tu escritorio, tu mesa o tu piso con realidad aumentada.',
      btn: 'Verme en realidad aumentada',
      btn3d: 'Girarme en 3D',
      scan: 'Escanea con la cámara de tu celular',
      unsupported: 'Tu dispositivo no tiene realidad aumentada, pero puedes girarme aquí.',
      loading: 'Cargando modelo…',
      viewer: 'Visor 3D de José Luis. Arrastra para girarlo.',
    },
    about: {
      kicker: 'Sobre mí',
      bio: 'Soy José Luis, ingeniero en multimedia de la UMNG. Crecí entre controles, cuadernos de dibujo y tutoriales de Blender, y hoy junto las tres cosas: diseño la experiencia, la programo y la hago ver bien.',
      bio2: 'También soy QA Tester: pruebo, rompo y documento para encontrar los bugs antes que los jugadores.',
      facts: 'Datos',
      toolbox: 'Caja de herramientas',
      idAlt: 'Creative ID de José Pineda: su retrato dibujado con lentes, nacido en Chía, estado: soñador.',
      langs: 'Idiomas',
      qa: 'Experiencia',
      qaValue: 'QA Tester · desarrollo de videojuegos',
    },
    process: {
      kicker: 'Cómo trabajo',
      title: 'Pienso como diseñador, construyo como ingeniero y pruebo como jugador.',
      puppet: 'José Luis en 2D, dibujado por él, actuando cada fase del proceso.',
    },
    contact: {
      kicker: 'Contacto',
      title: '¿Hacemos algo juntos?',
      text: 'Cuéntame tu idea, tu juego o tu mundo raro. Respondo en uno o dos días.',
      copy: 'Copiar correo',
      copied: '¡Correo copiado!',
      subject: 'Hola José, vi tu portafolio',
      find: 'También estoy en',
    },
    footer: {
      made: 'Diseñado y programado por mí con Astro, Three.js, GSAP y Blender.',
      top: 'Volver arriba',
    },
  },
  en: {
    skip: 'Skip to content',
    nav: { work: 'Work', skills: 'Skills', about: 'About', contact: 'Contact' },
    menu: 'Menu',
    close: 'Close',
    switchTo: 'Español',
    switchShort: 'ES',
    marquee: ['Open to work', 'Bogotá, Colombia', 'Video games', '3D modelling', 'Augmented reality', 'Software & AI', 'UI/UX design'],
    pause: 'Pause animations',
    play: 'Resume animations',
    hero: {
      kicker: 'Portfolio · 2026',
      lede: 'Multimedia engineer. I make <b>video games</b>, <b>3D worlds</b> and <b>augmented reality</b> experiences that feel like playing.',
      work: 'See my work',
      talk: 'Let’s talk',
      open: 'Open to work',
      poke: 'Say hi!',
      pokeAgain: ['Again!', 'Hi again!', 'Haha, that tickles!', 'Wanna play?'],
      charLabel: 'José Luis in 3D: glasses, red sweater and jeans, waving at you. He modelled and animated it himself.',
    },
    skills: {
      kicker: 'What I do',
      title: 'Five crafts, one player.',
      lead: 'Scroll slowly: my character acts out each one.',
      tools: 'Tools',
      see: 'See',
      wire: 'Show the mesh',
      solid: 'Show textured',
      ar: 'Put me in your space',
    },
    work: {
      kicker: 'Selected work',
      title: 'Projects you play, explore and use.',
      count: '{n} projects',
      filter: 'Filter projects',
      all: 'All',
      open: 'View project',
      isNew: 'New',
      stack: 'Built with',
      role: 'My role',
      solo: 'Solo project',
      team: 'Team project',
      playHere: 'Play here',
      try3d: 'Explore in 3D',
      models: 'Pick a model',
      showing: 'Showing {n} projects',
    },
    ar: {
      kicker: 'Augmented reality',
      title: 'Take me into your world.',
      text: 'I’m a real 3D model. Open me on your phone and place me on your desk, your table or your floor with augmented reality.',
      btn: 'See me in augmented reality',
      btn3d: 'Spin me in 3D',
      scan: 'Scan with your phone camera',
      unsupported: 'Your device doesn’t support AR, but you can spin me here.',
      loading: 'Loading model…',
      viewer: '3D viewer of José Luis. Drag to rotate.',
    },
    about: {
      kicker: 'About',
      bio: 'I’m José Luis, a multimedia engineer from UMNG. I grew up between controllers, sketchbooks and Blender tutorials, and today I bring the three together: I design the experience, code it and make it look good.',
      bio2: 'I’m also a QA Tester: I test, break and document to find the bugs before the players do.',
      facts: 'Facts',
      toolbox: 'Toolbox',
      idAlt: 'José Pineda’s Creative ID: his drawn portrait with glasses, born in Chía, status: dreamer.',
      langs: 'Languages',
      qa: 'Experience',
      qaValue: 'QA Tester · game development',
    },
    process: {
      kicker: 'How I work',
      title: 'I think like a designer, build like an engineer and test like a player.',
      puppet: 'José Luis in 2D, drawn by him, acting out each phase of the process.',
    },
    contact: {
      kicker: 'Contact',
      title: 'Shall we make something?',
      text: 'Tell me your idea, your game or your weird world. I reply within a day or two.',
      copy: 'Copy email',
      copied: 'Email copied!',
      subject: 'Hi José, I saw your portfolio',
      find: 'Also on',
    },
    footer: {
      made: 'Designed and coded by me with Astro, Three.js, GSAP and Blender.',
      top: 'Back to top',
    },
  },
};

export type Ui = (typeof ui)['es'];
export const t = (lang: Lang): Ui => ui[lang] as Ui;
export const fill = (s: string, n: string | number) => s.replace(/\{(name|n)\}/, String(n));
