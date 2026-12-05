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
  notes?: [string, string][]; // [anchor on the figure, label]
  pose: string; // what his 2D self acts out
  say: string; // and says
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
      projects: ['lingopulse', 'melodia-ai'], note: 'El que te habla junto al plano es mi versión 2D: la ilustré en Procreate y la animo con código, pieza por pieza.',
      fig: { name: 'Boceto', lines: ['Lápiz HB', 'Trazo a mano alzada', 'Círculo de construcción'] },
      notes: [['tip', 'Punta HB'], ['circle', 'Construcción'], ['eraser', 'Borrador (muy usado)']],
      pose: 'idea', say: 'Todo empieza con un lápiz… y muchas hojas arrugadas.',
    },
    {
      id: 'modelado', n: '02', shape: 'mesh', dark: true, kicker: 'Modelado 3D', title: 'Después, volumen.', skill: '3d',
      tools: ['Blender', 'Maya', 'Escultura', 'Texturizado', 'Topología'], projects: ['personajes-3d', 'threejs-lab'],
      text: 'Modelo, esculpo y texturizo personajes en Blender y Maya. Esta malla es la mía: cada línea que ves es una arista real del modelo que me representa en toda la página.',
      fig: { name: 'Topología', lines: ['5 672 triángulos', 'Aristas que miran al frente', 'Modo arista · tecla 2'] },
      notes: [['glasses', 'Lentes: malla aparte'], ['hair', 'Cabello: 1 120 triángulos'], ['shirt', 'Camisa: 600 triángulos']],
      pose: 'sculpt', say: 'Toca 1, 2 o 3: así me veo en Blender.',
    },
    {
      id: 'rig', n: '03', shape: 'rig', kicker: 'Rig y animación', title: 'Luego, huesos y movimiento.',
      text: 'Le puse 74 huesos, 18 formas de expresión y lip-sync, y lo animé a mano. El esqueleto que corre es el mismo rig que mueve al personaje que viste arriba.',
      tools: ['Rigging', 'Shape keys', 'Lip-sync', 'Stop motion'], projects: ['rigging', 'stop-motion'],
      fig: { name: 'Esqueleto', lines: ['74 huesos', '18 blendshapes', 'Pose: carrera · 0,3 s'] },
      notes: [['head', '23 huesos faciales'], ['hand', '15 huesos por mano'], ['pelvis', 'Pelvis: la raíz'], ['foot', 'Muslo · espinilla · pie · punta']],
      pose: 'build', say: '74 huesos y ninguno roto.',
    },
    {
      id: 'juegos', n: '04', shape: 'pad', dark: true, kicker: 'Programación de juegos', title: 'Y que se juegue.', skill: 'juegos',
      projects: ['kart-wars', 'arcade-station'], role: 'Kart Wars: programador y game design.',
      fig: { name: 'Control', lines: ['Unity · C#', 'Pantalla dividida 2–4P', 'En línea hasta 10 jugadores'] },
      notes: [['dpad', 'Cruceta'], ['stick', 'Sticks analógicos'], ['buttons', 'Botones de acción']],
      pose: 'play', say: '¿Una partida más? Bueno, solo una.',
    },
    {
      id: 'vr', n: '05', shape: 'visor', kicker: 'Realidad virtual', title: 'Que se recorra con el cuerpo.',
      text: 'Mundos educativos para Meta Quest que se aprenden caminando. En estos proyectos fui QA tester, programador de mecánicas y responsable de la integración con Meta Quest 3.',
      tools: ['Unity XR', 'Meta Quest 3', 'C#', 'QA'], projects: ['ojos-del-planeta', 'misterios-trigonometricos'],
      role: 'QA tester · mecánicas · integración con Meta Quest 3',
      fig: { name: 'Visor VR', lines: ['Meta Quest 3', '6DoF · manos y controles', 'Unity XR'] },
      notes: [['sensor', 'Cámaras de seguimiento'], ['lens', 'Lentes'], ['strap', 'Correa']],
      pose: 'vr', say: 'Cada mundo lo probé con el visor puesto.',
    },
    {
      id: 'ar', n: '06', shape: 'ar', dark: true, kicker: 'Realidad aumentada', title: 'Que salga de la pantalla.',
      text: 'El mismo personaje, exportado para AR: en Android abre Scene Viewer y en iPhone AR Quick Look. Escanea el código o toca el botón y aparezco en tu espacio a escala 1:1.',
      tools: ['WebXR', 'Scene Viewer', 'AR Quick Look', 'USDZ'], projects: [],
      fig: { name: 'Anclaje AR', lines: ['GLB + USDZ', 'Escala 1:1', 'Android · iPhone'] },
      notes: [['phone', 'Cámara del celular'], ['head', 'Yo, a escala'], ['anchor', 'Anclaje en el piso']],
      pose: 'happy', say: 'Escanea el código y me paro en tu mesa.',
    },
    {
      id: 'software', n: '07', shape: 'code', kicker: 'Software e IA', title: 'Y que funcione por dentro.', skill: 'software',
      projects: ['digital-human', 'neurotext', 'gamevault'],
      fig: { name: 'Editor', lines: ['TypeScript · Python', 'APIs · apps móviles', 'Redes neuronales'] },
      notes: [['window', 'TypeScript · Python'], ['glyph', 'Interfaz'], ['logic', 'Lógica y datos']],
      pose: 'code', say: 'Lo que no se ve también se diseña.',
    },
  ] as Sheet[],
  myRole: 'Mi rol',
  solo: 'Proyecto propio',
  sheetProjects: 'Proyectos de esta hoja',
  ar: { go: 'Verme en tu espacio', view: 'Girarme en 3D', loading: 'Cargando modelo…', noAr: 'Tu dispositivo no abre realidad aumentada: escanea el código con tu celular.', alt: 'José Luis en 3D: puedes girarlo y ponerlo en tu espacio' },
  register: {
    n: '08', kicker: 'Registro de entregas', title: '{n} proyectos entregados.', role: 'Rol', stack: 'Stack', bom: 'Lista de materiales',
    filter: 'Filtrar por mundo', all: 'Todos', shown: 'Mostrando {n} proyectos', open: 'Abrir ficha', live: 'En movimiento',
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
    notes: [['hand', '¡Hola!']] as [string, string][], pose: 'celebrate', say: '¿Hablamos? Respondo rápido.',
  },
  stamp: ['Hoja', 'Escala', 'Rev.'],
  newTab: '(abre en otra pestaña)',
  front: { name: 'Vista frontal', lines: ['Escala 1:1', 'Partículas de su propia malla', 'Mueve el cursor: se apartan'], pose: 'happy', say: '¡Hola! El de puntos azules soy yo. Baja y te cuento cómo me hice.' },
  modes: {
    label: 'Modo de selección', hint: 'Como en Blender: también con las teclas 1, 2 y 3.',
    items: [
      { key: 'verts', name: 'Vértices', lines: ['10 533 vértices', 'Cada punto de la malla', 'Modo vértice · tecla 1'] },
      { key: 'edges', name: 'Aristas', lines: ['5 672 triángulos', 'Aristas que miran al frente', 'Modo arista · tecla 2'] },
      { key: 'faces', name: 'Caras', lines: ['Textura 1 024 × 1 024', 'Colores reales del atlas', 'Modo cara · tecla 3'] },
    ],
  },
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
      projects: ['lingopulse', 'melodia-ai'], note: 'The one talking next to the drawing is my 2D self: illustrated in Procreate and animated with code, piece by piece.',
      fig: { name: 'Sketch', lines: ['HB pencil', 'Freehand stroke', 'Construction circle'] },
      notes: [['tip', 'HB tip'], ['circle', 'Construction'], ['eraser', 'Eraser (well used)']],
      pose: 'idea', say: 'It all starts with a pencil… and plenty of crumpled pages.',
    },
    {
      id: 'modelado', n: '02', shape: 'mesh', dark: true, kicker: '3D modelling', title: 'Then, volume.', skill: '3d',
      tools: ['Blender', 'Maya', 'Sculpting', 'Texturing', 'Topology'], projects: ['personajes-3d', 'threejs-lab'],
      text: 'I model, sculpt and texture characters in Blender and Maya. This mesh is mine: every line you see is a real edge of the model that stands in for me across this page.',
      fig: { name: 'Topology', lines: ['5,672 triangles', 'Edges facing you', 'Edge mode · key 2'] },
      notes: [['glasses', 'Glasses: separate mesh'], ['hair', 'Hair: 1,120 triangles'], ['shirt', 'Shirt: 600 triangles']],
      pose: 'sculpt', say: 'Press 1, 2 or 3: this is how I look in Blender.',
    },
    {
      id: 'rig', n: '03', shape: 'rig', kicker: 'Rigging & animation', title: 'Next, bones and motion.',
      text: 'I gave him 74 bones, 18 expression and lip-sync shapes, and animated him by hand. The running skeleton is the same rig that moves the character you saw above.',
      tools: ['Rigging', 'Shape keys', 'Lip-sync', 'Stop motion'], projects: ['rigging', 'stop-motion'],
      fig: { name: 'Skeleton', lines: ['74 bones', '18 blendshapes', 'Pose: run · 0.3 s'] },
      notes: [['head', '23 facial bones'], ['hand', '15 bones per hand'], ['pelvis', 'Pelvis: the root'], ['foot', 'Thigh · shin · foot · toe']],
      pose: 'build', say: '74 bones and not one broken.',
    },
    {
      id: 'juegos', n: '04', shape: 'pad', dark: true, kicker: 'Game programming', title: 'And make it playable.', skill: 'juegos',
      projects: ['kart-wars', 'arcade-station'], role: 'Kart Wars: programmer and game design.',
      fig: { name: 'Gamepad', lines: ['Unity · C#', '2–4P split screen', 'Online up to 10 players'] },
      notes: [['dpad', 'D-pad'], ['stick', 'Analog sticks'], ['buttons', 'Action buttons']],
      pose: 'play', say: 'One more round? Fine, just one.',
    },
    {
      id: 'vr', n: '05', shape: 'visor', kicker: 'Virtual reality', title: 'Walk through it.',
      text: 'Educational worlds for Meta Quest that you learn by walking. On these projects I was QA tester, mechanics programmer and in charge of the Meta Quest 3 integration.',
      tools: ['Unity XR', 'Meta Quest 3', 'C#', 'QA'], projects: ['ojos-del-planeta', 'misterios-trigonometricos'],
      role: 'QA tester · mechanics · Meta Quest 3 integration',
      fig: { name: 'VR headset', lines: ['Meta Quest 3', '6DoF · hands and controllers', 'Unity XR'] },
      notes: [['sensor', 'Tracking cameras'], ['lens', 'Lenses'], ['strap', 'Strap']],
      pose: 'vr', say: 'I tested every world with the headset on.',
    },
    {
      id: 'ar', n: '06', shape: 'ar', dark: true, kicker: 'Augmented reality', title: 'Step out of the screen.',
      text: 'The same character, exported for AR: on Android it opens Scene Viewer, on iPhone AR Quick Look. Scan the code or tap the button and I show up in your space at 1:1 scale.',
      tools: ['WebXR', 'Scene Viewer', 'AR Quick Look', 'USDZ'], projects: [],
      fig: { name: 'AR anchor', lines: ['GLB + USDZ', '1:1 scale', 'Android · iPhone'] },
      notes: [['phone', 'Phone camera'], ['head', 'Me, to scale'], ['anchor', 'Floor anchor']],
      pose: 'happy', say: 'Scan the code and I’ll stand on your desk.',
    },
    {
      id: 'software', n: '07', shape: 'code', kicker: 'Software & AI', title: 'And make it work inside.', skill: 'software',
      projects: ['digital-human', 'neurotext', 'gamevault'],
      fig: { name: 'Editor', lines: ['TypeScript · Python', 'APIs · mobile apps', 'Neural networks'] },
      notes: [['window', 'TypeScript · Python'], ['glyph', 'Interface'], ['logic', 'Logic & data']],
      pose: 'code', say: 'What you can’t see gets designed too.',
    },
  ],
  myRole: 'My role',
  solo: 'Solo project',
  sheetProjects: 'Projects on this sheet',
  ar: { go: 'See me in your space', view: 'Spin me in 3D', loading: 'Loading model…', noAr: 'Your device can’t open augmented reality: scan the code with your phone.', alt: 'José Luis in 3D: spin him and place him in your space' },
  register: {
    n: '08', kicker: 'Delivery register', title: '{n} projects delivered.', role: 'Role', stack: 'Stack', bom: 'Bill of materials',
    filter: 'Filter by world', all: 'All', shown: 'Showing {n} projects', open: 'Open datasheet', live: 'In motion',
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
    notes: [['hand', 'Hi!']], pose: 'celebrate', say: 'Shall we talk? I reply fast.',
  },
  stamp: ['Sheet', 'Scale', 'Rev.'],
  newTab: '(opens in a new tab)',
  front: { name: 'Front view', lines: ['Scale 1:1', 'Particles from his own mesh', 'Move your cursor: they shy away'], pose: 'happy', say: 'Hi! The one made of blue dots is me. Scroll and I’ll tell you how I was made.' },
  modes: {
    label: 'Selection mode', hint: 'Just like Blender: keys 1, 2 and 3 work too.',
    items: [
      { key: 'verts', name: 'Vertices', lines: ['10,533 vertices', 'Every point of the mesh', 'Vertex mode · key 1'] },
      { key: 'edges', name: 'Edges', lines: ['5,672 triangles', 'Edges facing you', 'Edge mode · key 2'] },
      { key: 'faces', name: 'Faces', lines: ['1,024 × 1,024 texture', 'Real colours from the atlas', 'Face mode · key 3'] },
    ],
  },
};

export const planoWords = { es, en };
