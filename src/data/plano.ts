// Words of the home page (the "Plano" drawing set), in Spanish and English.
// Projects, skills and contact details come from site.ts / en.ts; this file holds the story.
import type { Shape } from '../scripts/particles';

export type Sheet = {
  id: string;
  n: string;
  shape: Shape;
  dark?: boolean;
  kicker: string;
  title: string;
  text?: string; // falls back to the matching skill's text
  skill?: string;
  tools?: string[];
  projects: string[];
  role?: string;
  note?: string;
  fig: { name: string; lines: string[] };
};

const es = {
  skip: 'Saltar al contenido',
  brand: 'Plano general',
  sheetsLabel: 'Hojas',
  sheet: 'Hoja',
  layers: 'Capas',
  layersTitle: 'Capas del plano',
  layerDims: 'Cotas y anotaciones',
  layerGrid: 'Rejilla',
  layerPoints: 'Figura',
  layerPause: 'Pausar animaciones',
  lang: { label: 'English', short: 'EN', code: 'en' },
  figAria: 'José Luis dibujado con puntos azules, como un plano técnico. Al bajar se redibuja como lápiz, malla 3D, esqueleto, control, visor de realidad virtual, celular con realidad aumentada y editor de código.',
  callouts: ['1 790 mm', 'Lentes · 18 blendshapes', 'Rig · 74 huesos', 'Malla · 5 672 tris', '7 animaciones'],
  cmd: 'REDIBUJAR',
  hero: {
    kicker: 'Plano N.º 00 · Ingeniero en multimedia · Bogotá',
    lede: 'Diseño, modelo, animo y programo experiencias: <b>videojuegos</b>, <b>3D</b>, <b>realidad virtual y aumentada</b> y <b>software con IA</b>. Esta es mi especificación técnica: baja y mira cómo se construye, pieza por pieza.',
    process: 'Ver el proceso',
    write: 'Escribirme',
    caption: 'Datos generales',
    rows: [['Formación', 'Ingeniería en Multimedia, UMNG'], ['Experiencia', 'QA tester en proyectos VR · {n} proyectos'], ['Idiomas', 'Español nativo · inglés B2']] as [string, string][],
    status: ['Estado', 'Abierto a trabajo'],
  },
  sheets: [
    {
      id: 'concepto', n: '01', shape: 'pen', kicker: 'Concepto y diseño', title: 'Primero, un boceto.', skill: 'diseno',
      projects: ['lingopulse', 'melodia-ai'], note: 'Mi versión 2D: la ilustré en Procreate y la animo con código, pieza por pieza.',
      fig: { name: 'Boceto', lines: ['Lápiz HB', 'Trazo a mano alzada', 'Círculo de construcción'] },
    },
    {
      id: 'modelado', n: '02', shape: 'mesh', dark: true, kicker: 'Modelado 3D', title: 'Después, volumen.', skill: '3d',
      tools: ['Blender', 'Maya', 'Escultura', 'Texturizado', 'Topología'], projects: ['personajes-3d', 'threejs-lab'],
      text: 'Modelo, esculpo y texturizo personajes en Blender y Maya. Esta malla es la mía: cada línea que ves es una arista real del modelo que me representa en toda la página.',
      fig: { name: 'Topología', lines: ['5 672 triángulos', '10 533 vértices', 'Busto · vista 3/4'] },
    },
    {
      id: 'rig', n: '03', shape: 'rig', kicker: 'Rig y animación', title: 'Luego, huesos y movimiento.',
      text: 'Le puse 74 huesos, 18 formas de expresión y lip-sync, y lo animé a mano. El esqueleto que corre es el mismo rig que mueve al personaje que viste arriba.',
      tools: ['Rigging', 'Shape keys', 'Lip-sync', 'Stop motion'], projects: ['rigging', 'stop-motion'],
      fig: { name: 'Esqueleto', lines: ['74 huesos', '18 blendshapes', 'Pose: carrera · 0,3 s'] },
    },
    {
      id: 'juegos', n: '04', shape: 'pad', dark: true, kicker: 'Programación de juegos', title: 'Y que se juegue.', skill: 'juegos',
      projects: ['kart-wars', 'arcade-station'], role: 'Kart Wars: programador y game design.',
      fig: { name: 'Control', lines: ['Unity · C#', 'Pantalla dividida 2–4P', 'En línea hasta 10 jugadores'] },
    },
    {
      id: 'vr', n: '05', shape: 'visor', kicker: 'Realidad virtual', title: 'Que se recorra con el cuerpo.',
      text: 'Mundos educativos para Meta Quest que se aprenden caminando. En estos proyectos fui QA tester, programador de mecánicas y responsable de la integración con Meta Quest 3.',
      tools: ['Unity XR', 'Meta Quest 3', 'C#', 'QA'], projects: ['ojos-del-planeta', 'misterios-trigonometricos'],
      role: 'QA tester · mecánicas · integración con Meta Quest 3',
      fig: { name: 'Visor VR', lines: ['Meta Quest 3', '6DoF · manos y controles', 'Unity XR'] },
    },
    {
      id: 'ar', n: '06', shape: 'ar', dark: true, kicker: 'Realidad aumentada', title: 'Que salga de la pantalla.',
      text: 'El mismo personaje, exportado para AR: en Android abre Scene Viewer y en iPhone AR Quick Look. Escanea el código o toca el botón y aparezco en tu espacio a escala 1:1.',
      tools: ['WebXR', 'Scene Viewer', 'AR Quick Look', 'USDZ'], projects: [],
      fig: { name: 'Anclaje AR', lines: ['GLB + USDZ', 'Escala 1:1', 'Android · iPhone'] },
    },
    {
      id: 'software', n: '07', shape: 'code', kicker: 'Software e IA', title: 'Y que funcione por dentro.', skill: 'software',
      projects: ['digital-human', 'neurotext', 'gamevault'],
      fig: { name: 'Editor', lines: ['TypeScript · Python', 'APIs · apps móviles', 'Redes neuronales'] },
    },
  ] as Sheet[],
  myRole: 'Mi rol',
  solo: 'Proyecto propio',
  sheetProjects: 'Proyectos de esta hoja',
  ar: { go: 'Verme en tu espacio', view: 'Girarme en 3D', loading: 'Cargando modelo…', noAr: 'Tu dispositivo no abre realidad aumentada: escanea el código con tu celular.', alt: 'José Luis en 3D: puedes girarlo y ponerlo en tu espacio' },
  register: {
    n: '08', kicker: 'Registro de entregas', title: '{n} proyectos entregados.', role: 'Rol', stack: 'Stack', bom: 'Lista de materiales',
    notesTitle: 'Notas generales',
    notes: [
      'Pienso como diseñador, construyo como ingeniero y pruebo como jugador.',
      'En los proyectos en equipo, cada ficha dice qué hice yo.',
      'Como QA tester pruebo, rompo y documento para encontrar los bugs antes que los jugadores.',
      'Accesibilidad y rendimiento no son extras: esta misma página se usa con teclado, en celular y sin animaciones.',
    ],
  },
  sign: {
    n: '09', kicker: 'Aprobación', title: '¿Lo construimos juntos?', text: 'Busco equipos de videojuegos, XR y producto digital. Escríbeme: respondo en uno o dos días.',
    box: 'Firma del cliente', copy: 'Copiar correo', copied: '¡Copiado!', copiedSr: 'Correo copiado', subject: '¡Hola José! Vi tu portafolio',
    foot: '© 2026 José Luis Pineda · Dibujado por mí con Astro, Three.js y Blender',
    fig: { name: 'Saludo', lines: ['Animación «Hello»', 'Hecha a mano'] },
  },
  stamp: ['Hoja', 'Escala', 'Rev.'],
  newTab: '(abre en otra pestaña)',
  front: { name: 'Vista frontal', lines: ['Escala 1:1', 'Partículas de su propia malla', 'Mueve el cursor: se apartan'] },
};

type Words = typeof es;

const en: Words = {
  skip: 'Skip to content',
  brand: 'General drawing',
  sheetsLabel: 'Sheets',
  sheet: 'Sheet',
  layers: 'Layers',
  layersTitle: 'Drawing layers',
  layerDims: 'Dimensions & notes',
  layerGrid: 'Grid',
  layerPoints: 'Figure',
  layerPause: 'Pause animations',
  lang: { label: 'Español', short: 'ES', code: 'es' },
  figAria: 'José Luis drawn in blue points, like a technical drawing. As you scroll he is redrawn as a pencil, a 3D mesh, a skeleton, a gamepad, a VR headset, a phone with augmented reality and a code editor.',
  callouts: ['1,790 mm', 'Glasses · 18 blendshapes', 'Rig · 74 bones', 'Mesh · 5,672 tris', '7 animations'],
  cmd: 'REDRAW',
  hero: {
    kicker: 'Drawing No. 00 · Multimedia engineer · Bogotá',
    lede: 'I design, model, animate and code experiences: <b>video games</b>, <b>3D</b>, <b>virtual and augmented reality</b> and <b>AI software</b>. This is my technical spec: scroll down and watch it come together, part by part.',
    process: 'See the process',
    write: 'Email me',
    caption: 'General data',
    rows: [['Education', 'Multimedia Engineering, UMNG'], ['Experience', 'QA tester on VR projects · {n} projects'], ['Languages', 'Native Spanish · English B2']],
    status: ['Status', 'Open to work'],
  },
  sheets: [
    {
      id: 'concepto', n: '01', shape: 'pen', kicker: 'Concept & design', title: 'First, a sketch.', skill: 'diseno',
      projects: ['lingopulse', 'melodia-ai'], note: 'My 2D self: illustrated in Procreate and animated with code, piece by piece.',
      fig: { name: 'Sketch', lines: ['HB pencil', 'Freehand stroke', 'Construction circle'] },
    },
    {
      id: 'modelado', n: '02', shape: 'mesh', dark: true, kicker: '3D modelling', title: 'Then, volume.', skill: '3d',
      tools: ['Blender', 'Maya', 'Sculpting', 'Texturing', 'Topology'], projects: ['personajes-3d', 'threejs-lab'],
      text: 'I model, sculpt and texture characters in Blender and Maya. This mesh is mine: every line you see is a real edge of the model that stands in for me across this page.',
      fig: { name: 'Topology', lines: ['5,672 triangles', '10,533 vertices', 'Bust · 3/4 view'] },
    },
    {
      id: 'rig', n: '03', shape: 'rig', kicker: 'Rigging & animation', title: 'Next, bones and motion.',
      text: 'I gave him 74 bones, 18 expression and lip-sync shapes, and animated him by hand. The running skeleton is the same rig that moves the character you saw above.',
      tools: ['Rigging', 'Shape keys', 'Lip-sync', 'Stop motion'], projects: ['rigging', 'stop-motion'],
      fig: { name: 'Skeleton', lines: ['74 bones', '18 blendshapes', 'Pose: run · 0.3 s'] },
    },
    {
      id: 'juegos', n: '04', shape: 'pad', dark: true, kicker: 'Game programming', title: 'And make it playable.', skill: 'juegos',
      projects: ['kart-wars', 'arcade-station'], role: 'Kart Wars: programmer and game design.',
      fig: { name: 'Gamepad', lines: ['Unity · C#', '2–4P split screen', 'Online up to 10 players'] },
    },
    {
      id: 'vr', n: '05', shape: 'visor', kicker: 'Virtual reality', title: 'Walk through it.',
      text: 'Educational worlds for Meta Quest that you learn by walking. On these projects I was QA tester, mechanics programmer and in charge of the Meta Quest 3 integration.',
      tools: ['Unity XR', 'Meta Quest 3', 'C#', 'QA'], projects: ['ojos-del-planeta', 'misterios-trigonometricos'],
      role: 'QA tester · mechanics · Meta Quest 3 integration',
      fig: { name: 'VR headset', lines: ['Meta Quest 3', '6DoF · hands and controllers', 'Unity XR'] },
    },
    {
      id: 'ar', n: '06', shape: 'ar', dark: true, kicker: 'Augmented reality', title: 'Step out of the screen.',
      text: 'The same character, exported for AR: on Android it opens Scene Viewer, on iPhone AR Quick Look. Scan the code or tap the button and I show up in your space at 1:1 scale.',
      tools: ['WebXR', 'Scene Viewer', 'AR Quick Look', 'USDZ'], projects: [],
      fig: { name: 'AR anchor', lines: ['GLB + USDZ', '1:1 scale', 'Android · iPhone'] },
    },
    {
      id: 'software', n: '07', shape: 'code', kicker: 'Software & AI', title: 'And make it work inside.', skill: 'software',
      projects: ['digital-human', 'neurotext', 'gamevault'],
      fig: { name: 'Editor', lines: ['TypeScript · Python', 'APIs · mobile apps', 'Neural networks'] },
    },
  ],
  myRole: 'My role',
  solo: 'Solo project',
  sheetProjects: 'Projects on this sheet',
  ar: { go: 'See me in your space', view: 'Spin me in 3D', loading: 'Loading model…', noAr: 'Your device can’t open augmented reality: scan the code with your phone.', alt: 'José Luis in 3D: spin him and place him in your space' },
  register: {
    n: '08', kicker: 'Delivery register', title: '{n} projects delivered.', role: 'Role', stack: 'Stack', bom: 'Bill of materials',
    notesTitle: 'General notes',
    notes: [
      'I think like a designer, build like an engineer and test like a player.',
      'On team projects, each datasheet says what I did.',
      'As a QA tester I test, break and document to find the bugs before the players do.',
      'Accessibility and performance aren’t extras: this very page works by keyboard, on a phone and without animation.',
    ],
  },
  sign: {
    n: '09', kicker: 'Sign-off', title: 'Shall we build it together?', text: 'I’m looking for game, XR and digital product teams. Email me: I reply within a day or two.',
    box: 'Client signature', copy: 'Copy email', copied: 'Copied!', copiedSr: 'Email copied', subject: 'Hi José! I saw your portfolio',
    foot: '© 2026 José Luis Pineda · Drawn by me with Astro, Three.js and Blender',
    fig: { name: 'Wave', lines: ['“Hello” animation', 'Hand-keyed'] },
  },
  stamp: ['Sheet', 'Scale', 'Rev.'],
  newTab: '(opens in a new tab)',
  front: { name: 'Front view', lines: ['Scale 1:1', 'Particles from his own mesh', 'Move your cursor: they shy away'] },
};

export const planoWords = { es, en };
