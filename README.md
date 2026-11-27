# Portafolio de José Luis Pineda

Un viaje por mi mundo: videojuegos, realidad virtual, 3D y software. Sitio estático hecho con
[Astro](https://astro.build), animado con GSAP y con mi personaje en vector, sacado capa por capa de
`Personaje.psd`. En español en `/` y en inglés en `/en/`.

## Ver el sitio en tu computador

```bash
npm install
npm run build
npm run preview
```

Abre http://localhost:4321. (Con Node 26 el modo `npm run dev` falla por una incompatibilidad de Vite;
`build` + `preview` funciona siempre. Con Node 22 también sirve `npm run dev`.)

## Dónde cambiar las cosas

| Qué | Dónde |
| --- | --- |
| Textos, proyectos, mundos, fases, herramientas (español) | `src/data/site.ts` |
| Los mismos textos en inglés | `src/data/en.ts` |
| Botones, títulos y frases de la interfaz (ES y EN) y los logros | `src/i18n.ts` |
| Tu correo, GitHub y LinkedIn | `src/data/site.ts` → `email`, `socials` |
| Imágenes de proyectos | `public/img/` |
| Portadas animadas | `public/video/` |
| Islas y nubes (Blender) | `public/world/` |

Para agregar un proyecto, copia uno en `projects` (`site.ts`), elige su `world` (`juegos`, `vr`, `3d`
o `software`), pon su imagen en `public/img/` y su texto en inglés en `en.ts`.

## El personaje

- `Personaje.psd` → `scripts/psd-extract.py` saca cada capa y cada cuadro de animación como SVG en
  `character-src/` (necesita `pip install psd-tools`).
- `scripts/build-puppet.py` arma `src/components/PuppetSprite.astro`: todas las piezas una sola vez.
- `src/components/Puppet.astro` dibuja al personaje con una pose; `src/scripts/poses.ts` define las
  expresiones (párpados, boca, audífonos, control) y `src/scripts/puppet.ts` las animaciones
  (parpadeo, mirar, reír, pensar, idea, construir, celebrar, dormir, viajar y la intro original).

Si cambias el PSD, vuelve a correr los dos scripts. Las piezas del personaje no van dentro del HTML:
`src/pages/puppet-sprite.svg.ts` las publica como `/puppet-sprite.svg` y `src/scripts/sprite.ts` las carga
cuando la página termina de cargar.

## Rendimiento y accesibilidad

- **Fuentes** en `public/fonts/` (licencia SIL OFL), recortadas con fontTools a los caracteres del sitio y
  a los grosores y anchos que usa. Las dos caras de cada familia en `global.css` deben declarar los mismos
  rangos de `font-weight`/`font-stretch`, o Chrome no las combina y usa una fuente del sistema.
- **Imágenes de cartuchos**: miniaturas en `public/img/cart/` (480 y 240 px). Al agregar un proyecto, crea
  las suyas con el mismo nombre que su póster.
- **La puerta del inicio**: mientras está cerrada, lo de abajo no se dibuja (`content-visibility`) y las
  escenas de scroll, la consola y los personajes esperan a la entrada (`whenInside` en `src/scripts/gate.ts`).

## Mundo en Blender

`blender/world2d.py` dibuja las islas en 2D plano y `blender/covers2d.py` las portadas animadas:

```bash
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P blender/world2d.py -- "$PWD"
```

## Publicar en GitHub Pages

El flujo `.github/workflows/deploy.yml` construye y publica cada vez que subes cambios a `main`.
Si el repositorio se llama `Jlpineda12.github.io`, el sitio queda en https://jlpineda12.github.io/;
con cualquier otro nombre queda en https://jlpineda12.github.io/<nombre-del-repo>/.
En GitHub: Settings → Pages → Source: **GitHub Actions**.
