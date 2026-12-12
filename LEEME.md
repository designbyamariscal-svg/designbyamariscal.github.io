# Design by A. Mariscal — sitio web

Sitio estático (HTML + CSS + JS). Se sube tal cual a cualquier hosting: Netlify, Vercel, GitHub Pages, Hostinger, etc.

## Archivos
- `index.html`: estructura de la página
- `styles.css`: diseño
- `main.js`: animaciones (intro, blur, visor estilo macOS, firma)
- `proyectos.js`: **lista de imágenes de la galería (es lo único que se edita para agregar proyectos)**
- `assets/hero.jpg`: imagen de fondo / portada del video
- `assets/hero.mp4` y `assets/hero.webm`: video del inicio (avanza con el scroll)
- `assets/proyectos/`: renders de la galería
- `assets/firma.mp4` y `assets/firma.webm`: video de la firma

## Agregar o cambiar un render
1. Copia la imagen a `assets/proyectos/`.
2. Agrega una línea en `proyectos.js`:
   `{ src: "assets/proyectos/mi-render.jpg", proyecto: "Casa X", colaboracion: "Colaboración: Estudio Y" },`
   El contador de proyectos se calcula solo con los nombres de `proyecto`.
3. Usa imágenes .jpg de máximo ~2200 px de lado para que la página cargue rápido.

## Probar en tu computadora
Abre una terminal en esta carpeta y ejecuta `python3 -m http.server`; luego entra a http://localhost:8000

## Recorridos virtuales (servicio 01)

- Cada recorrido vive en su carpeta dentro de `recorridos/` (por ejemplo `recorridos/bosque/`), con su propio `index.html`.
- Las tarjetas se generan desde `window.RECORRIDOS` al final de `proyectos.js` (titulo, tipo, src, portada). Para agregar otro recorrido, copia su carpeta y añade un objeto a esa lista.
- Al hacer clic en «Ver recorrido» se abre a pantalla completa dentro de la página; se cierra con × o Esc.
- Importante: la carpeta `recorridos/bosque/video/` (12 videos, ~38 MB) está en la vista previa publicada, pero no en esta copia local. Antes de subir el sitio a tu dominio, copia ahí los videos originales del recorrido: logo, entrada_al_recorrido, entrada_dia, entrada_noche, entrada_interiores, entrada_interiores_reversa, plantas_ida, plantas_vuelta, sala_video, cocina_video, recamara_video y bano_video (.mp4).

## Renders 360 (servicio 02)

- Las panorámicas se definen en `window.PANORAMAS`, al final de `proyectos.js`. Si hay más de una, aparecen botones para cambiar de escena.
- Usa imágenes equirectangulares en proporción 2:1: una grande (3840 x 1920) y una ligera (2048 x 1024) para que cargue rápido. Guárdalas en `assets/360/`.
- Si abres `index.html` con doble clic desde tu computadora, el 360 se ve como imagen fija (el navegador lo bloquea en archivos locales). Ya en tu dominio funciona interactivo.
- El código del visualizador está en `v360.js`. `vr360.html` es la versión a pantalla completa que se abre para usar el movimiento del celular cuando el sitio va dentro de otro sitio (como la vista previa de claude.ai). En tu dominio el movimiento funciona directo en la página.
- El movimiento del celular necesita que el sitio abra con https://.
