# Lore TØP — Web de apoyo

Web estática (HTML + CSS + JS) sobre el lore de **Dema**, el universo narrativo de Twenty One Pilots.

## Diseño en Figma

🔗 **[Ver el diseño en Figma](https://www.figma.com/design/3HeNfjjdMkVA1IHiB9JfbQ/Lore-TOP-Web-Apoyo-con-IA?node-id=29-4667&t=92XKnrzfw7WoDGx1-1)**

| Modo claro | Modo oscuro |
|---|---|
| ![Home - modo claro](docs/figma-home-light.png) | ![Home - modo oscuro](docs/figma-home-dark.png) |

## Mapa del sitio

```mermaid
flowchart TD
    Home["index.html<br/>Inicio - Dema"]
    Home --> Timeline["timeline.html<br/>Línea de tiempo"]
    Home --> Archives["archives.html<br/>Archivos de Dema"]
    Archives --> Doc["archives-document.html<br/>Documento del archivo"]
    Home --> Dict["dictionary.html<br/>Diccionario del Lore"]
    Home --> Chars["characters.html<br/>Personajes y Facciones"]
    Home --> Eras["eras.html<br/>Eras de la historia"]
    Home --> Disco["Discografía completa"]
    Home --> Theories["theories.html<br/>Teorías"]
    Home --> Contact["Contacto"]
```

## Estructura de cada página

```mermaid
flowchart LR
    Page[Página] --> Sidebar
    Page --> Main
    Page --> Footer
    Sidebar --> Menu["Menú de navegación"]
    Sidebar --> Theme["Apariencia: claro / oscuro"]
    Main --> Hero
    Main --> Secciones["Secciones de contenido"]
```

## Hero con minijuego (hecho con IA)

El hero 3D solo está en `index.html`, que es la única página que carga sus archivos (`css/styles.css`, `js/config.js` y `js/main.js`). El resto de páginas no los cargan.

- Los scripts se cargan en el `<head>` de `index.html` con `defer`.
- El hero se ve siempre en modo oscuro, aunque el resto de la página esté en tema claro.
- El menú lateral usa la Popover API, por eso queda por encima del hero sin usar `z-index`.
- Funciona en móvil con controles táctiles.
- La sección "Los nueve obispos" solo está en el home, fuera del hero.
- Link a la conversación: https://claude.ai/share/1e62f8ef-0bdd-44e3-9b9d-482952642224

## Elementos hechos con IA

### Archivos completos

| Archivo | Qué es |
|---|---|
| `css/styles.css` | Estilos del hero 3D y del minijuego (por eso está en una hoja aparte) |
| `js/config.js` | Configuración del hero: obispos, textos, colores, ciudad, cámara, dificultad y rendimiento |
| `js/main.js` | Motor 3D (WebGL), laberinto, minijuego e interacción |

El hero salió de un prototipo hecho con IA (`dema-hero-v5/`), que eliminé del repositorio el 2026-12-23 junto con su `.zip`.

### Partes de archivos

| Archivo | Líneas | Qué es |
|---|---|---|
| `index.html` | 213–504 | Bloque del hero (`<div class="demaHero" id="dema-hero">`), con sus comentarios de inicio y fin |
| `index.html` | 717–725 | Sección "Los nueve obispos" (`<section class="next">`), la rellena `main.js` |

Los números de línea cambiaron el 2026-12-29 al añadir los comentarios del código (antes eran 118–404 y 586–594) y el 2026-12-31 al cambiar las fuentes y la cabecera (antes eran 201–487 y 695–703), y el 2027-01-01 al pasar los iconos a `<symbol>` y las imágenes a `<picture>` (antes eran 201–492 y 700–708).

### Cambios de la IA en esos archivos (2026-12-23)

Solo se tocaron `css/styles.css`, `js/config.js` y `js/main.js`:

- **Resolución adaptativa:** si el hero va a menos de ~40 fps, el canvas baja de resolución solo. Se ajusta en `js/config.js` → `render.adaptive` y `render.minPixelRatio`.
- **Pausa fuera de pantalla:** cuando el hero no se ve, además del 3D se paran las animaciones CSS (clase `.paused` y variable `--dh-play`) y el reloj.
- **Páginas sin hero:** `main.js` ya no hace nada ni muestra errores en la consola.
- **Pantallas de 120/144 Hz:** la ceniza y el brillo de las torres van a la misma velocidad que a 60 Hz.
- **Sin `!important`:** se quitaron todos y se resolvió con especificidad y orden de las reglas.

### Cambios de la IA para móvil (2026-12-23)

Se tocaron `css/styles.css`, `js/main.js` y el bloque del hero de `index.html`:

- **Controles táctiles más grandes:** en móvil crecen con el ancho del hero (joystick de 96 a 140px, botones de 46 a 60px) y caben en una fila desde 320px; en tablets táctiles, joystick de 150px y botones de 60px.
- **Botón SALIR:** arriba a la derecha, solo en pantallas táctiles y durante la partida (en escritorio se sale con `[ESC]`). Usa `data-abort`, como los botones "Volver".
- **Minimapa cuadrado en móvil:** ya no se estira en óvalo; mide de 96 a 120px según el ancho.
- **Controles fuera de la pantalla:** al entrar al juego en móvil, el scroll se quedaba corto (por el `scroll-behavior: smooth` de la página y el `.stage` sticky) y el joystick quedaba por debajo del borde. Ahora el hero se coloca exactamente arriba antes de bloquear el scroll.

### Cambios de la IA para el rendimiento del hero (2026-12-26)

Se tocaron `css/styles.css` y `js/main.js`:

- **Carga más rápida:** el hero arranca después del primer pintado de la página, así el contenido aparece antes (primer pintado de 476 ms a 144 ms).
- **Textura del suelo:** se dibuja agrupando los puntos por color, con muchos menos cambios de color en el canvas.
- **Scroll más fluido:** las variables `--p` y `--p2` se escriben solo en `.intro` y `.layer2`, y las etiquetas de las torres solo se actualizan si cambian (frames de scroll de unos 14 ms a 7 ms).
- **Menú del home:** con `bottom: 0` y `height: auto` en `.sidebar:popover-open`, el menú ocupa todo el alto de la pantalla y se puede hacer scroll hasta el final.

### Cambios de la IA para Lighthouse (2026-12-31)

Se tocaron `js/main.js` y `css/styles.css`:

- **Forced reflow:** `main.js` ya no lee medidas justo después de escribir en el DOM. La posición del hero se guarda en `measureHero()` (al cargar, al cambiar el tamaño y con un `ResizeObserver`) y el scroll calcula el progreso con esos valores guardados. Las fuentes se leen junto con los colores en `readTokens()`, y el menú del home se abre en el siguiente frame.
- **Total Blocking Time:** el arranque del hero (`DEMA_MAIN`) se divide en trozos con pausas (`scheduler.yield()` o `setTimeout`), y los shaders se comprueban con `KHR_parallel_shader_compile` sin bloquear. Antes era una sola tarea de 180–470 ms; ahora son trozos de 5–25 ms.
- **Colores del hero:** el rojo del hero usa `--color-red-bright` y, en el tema claro, el cian y el amarillo usan `--color-signal` y `--color-highlight`, para que sus textos pasen el contraste. "Archivo // Siguiente sección" usa `--color-signal`.
- **Sin `white-space`:** se quitaron los tres `white-space: nowrap` de las etiquetas del mapa y del aviso.

### Cambios de la IA en "Los nueve obispos" (2026-12-31)

Se tocó solo `css/styles.css`. La IA (Claude) hizo el ajuste:

- **Textos más grandes, como el resto del sitio:** nombre del obispo de 11px a 18px (`--font-size-xl`), distrito y estado de 7px a 12,8px (`--font-size-base`) y número de 8px a 11px (`--font-size-md`), con el círculo de 30px a 40px.
- **Cuadrícula de 3×3 siempre:** antes, en pantallas de más de 1100px los nueve obispos iban en una sola fila y los nombres largos no cabían.
- **Móvil (hasta 520px):** los textos bajan a 11px y 9px, sin espaciado extra entre letras y con menos margen lateral, para que quepan los nombres largos como SACARVER.

### Cambios de la IA en los enlaces, los iconos y las imágenes (2027-01-01)

- **Enlaces de las 15 páginas:** la IA (Claude) añadió `title` a todos y `rel="noreferrer"` a los externos.
- **Iconos:** la IA pasó los iconos del menú y del reproductor a `<symbol>` y `<use>`; cada dibujo está una sola vez al principio del `<body>`.
- **Imágenes:** la IA las pasó a `<picture>` con una versión móvil en `assets/mobile/`, ajustó `loading="lazy"` y escribió el texto alternativo de las cartas.
- **Revisión:** la IA también revisó el sitio con la rúbrica de entrega, sin modificar archivos.

## Estructura del proyecto

```
├── index.html               # Inicio (el hero fue desarrollado enteramente por IA: líneas 213–504 y 717–725)
├── archives.html            # Archivos de Dema
├── archives-document.html   # Documento individual
├── characters.html          # Personajes y facciones
├── dictionary.html          # Diccionario del lore
├── eras.html                # Eras de la historia
├── timeline.html            # Línea de tiempo
├── theories.html            # Teorías
├── template-structure.html  # Plantilla base
├── css/
│   ├── tokens.css           # Design tokens (colores, tipografía, espacios)
│   ├── styles.css           # Hero 3D con minijuego, solo lo carga index.html (los estilos del hero también fueron desarrollados por IA en su totalidad, por eso está en un documento aparte)
│   └── <página>.css         # Un CSS por página
├── js/
│   ├── index.js             # Tema claro / oscuro, menú lateral, pestañas, filtros y audio
│   ├── config.js            # Configuración del hero (obispos, textos, colores) (desarrollado entero por IA)
│   └── main.js              # Lógica del hero 3D y del minijuego (desarrollado entero por IA)
├── assets/                  # Imágenes .webp de la web, iconos del menú e icono de la página
│   └── fonts/               # Fuentes alojadas en el proyecto (Dela Gothic One y Nunito Sans, .woff2 solo latino)
└── docs/                    # Capturas del diseño

```

## Convención de desarrollo

Las clases CSS y los atributos `class` de HTML usan **lower camelCase**:

- Bloque: `sidebar`, `mainToolbar`, `footerContainer`
- Elemento dentro de un bloque: `brandName`, `menuItem`, `heroTitle`
- Modificador o estado: `appearanceButtonLight`, `appearanceButtonDark`

No se usan guiones, doble guion ni guiones bajos en los nombres de clases. La estructura del proyecto se organiza en bloques independientes por página, manteniendo una sola hoja CSS por HTML.

## Comentarios en el código

El código está comentado siguiendo la presentación *Comentarios en Código* de Edu: los comentarios explican el porqué, van siempre antes del código y no usan abreviaciones.

| Tipo | Qué lleva cada archivo |
|---|---|
| **HTML** (las 9 páginas) | Estructura general antes del `<!DOCTYPE>`; inicio, descripción y `Fin de …` en cada bloque (Head, menú lateral, contenido principal, secciones de la página, footer y barra de colores); notas en atributos que pueden confundir (`defer`, `aria-expanded`, `role="search"`, `aria-hidden`, los `id` de las eras) |
| **CSS** (un archivo por página) | Estructura general con la lista de bloques; cada bloque con `/*---------- Nombre ----------*/`, descripción, clases principales y cierre; notas en selectores complejos (`:where()`, modificadores de estado, pseudoelementos, `nth-child`, selectores descendientes y cada `@media`) |
| **`css/tokens.css`** | Estructura general; cada variable ya tenía su comentario |
| **JS** (`index.js`) | Estructura general (interacciones, datos y bloques); descripción de cada constante y JSDoc (`@param`, `@return`) en funciones y eventos |

Los archivos hechos con IA (`css/styles.css`, `js/config.js` y `js/main.js`) ya estaban comentados y no se tocaron.

### Etiquetas de tareas pendientes

Siguiendo la presentación, lo que falta por terminar o corregir se marca dentro del código:

- `TODO:` algo por hacer (por ejemplo, quitar los `console.log`, usar `transition` solo con las propiedades que cambian, unir selectores repetidos o cambiar textos de ejemplo).
- `BUG:` algo que no funciona como debería (por ejemplo, `flex-direction: row wrap` en `dictionary.css`, que no es un valor válido).

Para encontrarlos todos, busca `TODO:` y `BUG:` en el editor.

## Rendimiento y accesibilidad

Cambios hechos para mejorar la puntuación de Lighthouse:

### Fuentes

- Dela Gothic One y Nunito Sans se alojan en `assets/fonts/` y se declaran con `@font-face` en `css/tokens.css` (`font-display: swap` y solo el alfabeto latino). Antes venían de Google Fonts, que bloqueaba el primer pintado.
- Cada HTML las precarga en el `<head>` con `<link rel="preload" as="font" type="font/woff2" crossorigin>`.
- El vídeo de YouTube del home usa `loading="lazy"` y el dominio `youtube-nocookie.com`.

### Accesibilidad

- **Títulos:** en el menú lateral, "Lore TØP" ya no es un título (es un enlace al inicio) y "Menu" y "Apariencia" son `<h2>`, para que el orden de títulos sea correcto. El logo de la cabecera móvil también enlaza a `index.html`.
- **Breadcrumbs:** son un `<nav aria-label="Ruta de navegación">` con la ruta de cada página (Página / Inicio / página actual). Todos los pasos son enlaces, y el de la página actual lleva `aria-current="page"`.
- **Vídeo:** el `iframe` tiene un `title` descriptivo ("Videoclip de Nico and the Niners de Twenty One Pilots").
- **`aria-label`** en los botones y enlaces que solo tienen icono.
- **Contraste (WCAG AA):** todos los textos de las 9 páginas pasan en los dos temas.
  - El `body` tiene un `background-color` y un `color` explícitos. Antes el fondo lo ponía el navegador y Lighthouse suponía que era blanco.
  - Tokens nuevos o cambiados en `css/tokens.css`: `--color-red` más oscuro (fondo de botones con texto blanco), `--color-red-bright` y `--color-red-text` (rojo para texto), `--color-text-muted` más claro en el tema oscuro, `--color-signal` (cian para texto) y `--color-highlight` (amarillo para texto). Los dos últimos se oscurecen en el tema claro.
  - Los CSS de página usan esos tokens en lugar de los colores de la paleta base cuando el color es de texto.
- **Colores con variables:** fuera de `tokens.css` no queda ningún color hex suelto; todos usan `var()`. Se añadió `--color-surface-hover` para el gris de los hover y de los huecos de imagen. Dentro de `tokens.css`, cada variable tiene su valor directo (sin variables dentro de otras variables).

## Cómo verlo

Abre `index.html` en el navegador. 

## Funcionalidades de `js/index.js`

Script compartido por todas las páginas. Se carga en el `<head>` con `defer`, así que se ejecuta cuando el HTML ya está listo.

### Tema claro / oscuro

- Los botones `.appearanceButtonLight` y `.appearanceButtonDark` del menú lateral cambian el atributo `data-theme` del `<html>` a `light` o `dark`.
- El CSS lee ese atributo (`[data-theme="light"]`) para cambiar los colores de la página.
- El botón elegido recibe la clase `appearanceIsActive` y el otro la pierde, para marcar cuál está activo.
- El hero con el minijuego se mantiene siempre en modo oscuro.

### Menú lateral

- El botón de abrir (`.headerSpanOpen`) muestra el menú; el de cerrar (`.headerSpanClose`) y la tecla `Escape` lo ocultan.
- El estado del menú se refleja en `aria-expanded`; cuando está cerrado, sus controles no reciben el foco.
- Los enlaces internos usan rutas relativas (`timeline.html`, sin `/` delante) para funcionar tanto en local como en GitHub Pages, donde la web está dentro de `/pec-4/`.

### Pestañas de las eras (`eras.html`)

- Cada tarjeta de era (`.tabButton`) está vinculada por su posición a una sección de contenido (`.tabContent`): el botón 1 con la sección 1, el 2 con la 2, etc.
- Al hacer clic en una tarjeta:
  - se quita `isActive` de todas las tarjetas y se añade a la pulsada;
  - se quita `isVisible` de todas las secciones y se añade a la que corresponde.
- El CSS muestra solo la sección con `isVisible` y resalta la tarjeta con `isActive`.
- Cada tarjeta es además un enlace (`#beforeBlurryface`, `#trench`…) que baja hasta su era con scroll suave.
- Si se llega desde el home con un hash (por ejemplo `eras.html#trench`), la función `openTabHash()` abre directamente esa pestaña.

### Filtros por categoría (`timeline.html`, `dictionary.html` y `characters.html`)

- Cada elemento que se filtra lleva su categoría como clase: `filterItem dema` en la línea del tiempo, `filterItemD lugares` en las filas del diccionario y `filterItemC obispos` en las tarjetas de personajes. Una tarjeta puede tener dos categorías (por ejemplo `banditos facciones`) y aparece en los dos filtros.
- Los botones (`.filterButton`, `.filterButtonD` y `.filterButtonC`) están en el mismo orden que las listas `categorias`, `categoriasD` y `categoriasC` de `js/index.js`, así que la posición del botón dice qué categoría buscar.
  - Línea del tiempo: Todos, Dema, Trench, La Rebelión y Recap. La lista `categorias` tiene tres categorías más (`lugares`, `personajes`, `facciones`) que no tienen botón.
  - Diccionario: Todos, Lugares, Personajes y Facciones.
  - Personajes: Todos, Banditos, Los 9 Obispos y Facciones.
- Al pulsar un botón:
  - se mueve la clase `buttonIsActive` al botón pulsado;
  - se ocultan todos los elementos con `isInvisible` y se vuelven a mostrar los que tienen la clase de la categoría (o todos, si el botón es "Todos").

### Audio

- El botón `.playerButton` reproduce el `<audio class="playerAudio">` del reproductor. Solo se activa en las páginas que tienen los dos elementos.

## Bitácora

De lo más reciente a lo más antiguo, según el historial de `main`.

### 2026-12-31

- Eliminado `js/archives.js`: estaba vacío, no estaba enlazado en ningún HTML y finalmente no se va a usar.
- Comentarios actualizados: filtro de personajes en `js/index.js` y descripción de las secciones de `characters.html`; README con el filtro de personajes.
- Enlaces del menú sin `/` inicial para que funcionen en GitHub Pages; el "Contacto" del pie de `archives-document.html` ya no apunta a `contact.html`, que no existe (arreglo hecho por la IA). (`b59981d`)
- Sección "Los nueve obispos" con textos más grandes y cuadrícula de 3×3 en todas las pantallas (ajuste hecho por la IA en `css/styles.css`). README actualizado con los cambios del día.
- Arreglo de la rotura del sitio: al editar los CSS con un script se borraron por error cuatro líneas del reset (el cierre de la regla `form, input, textarea…`), y el navegador ignoraba el resto de cada CSS. La IA me ayudó a encontrarlo y restaurarlas. (`980f804`)
- Breadcrumbs con la ruta de cada página y accesibilidad de color: fondo explícito en el `body`, tokens de contraste para los dos temas y colores hex sustituidos por variables. (`1ed32a8`)
- El logo enlaza al inicio en el menú y en la cabecera móvil, y cambio de niveles de los títulos del menú lateral. (`67730a3`)
- `aria-label` en botones y enlaces. (`e895df5`)
- Rendimiento del hero con IA: sin forced reflow y arranque dividido en trozos para bajar el Total Blocking Time. (`9ff4ab1`, `b7a129f`)
- Fuentes alojadas en el proyecto con precarga, en lugar de Google Fonts. (`edde485`, `b7a129f`)
- Optimización de fuentes e imágenes, página de personajes terminada con su filtro por categorías (`filterButtonC` en `js/index.js`) e imágenes de los archivos. (`2cfff8f`)

### 2026-12-29 (tarde)

- Página de teorías terminada. (`6c1790a`)
- README: ajustes en la sección de comentarios. (`bd9187f`, `6c63cc2`)

### 2026-12-29

- Comentarios en todo el código según la presentación de Edu. (`b3c643a`)
- Pestañas y filtro por categorías en el diccionario. (`2b62a3f`)
- README: sección de comentarios, filtros, audio y bitácora actualizada. (`204e374`)

### 2026-12-28

- Estilos del diccionario casi terminados, corrección de la función `addIsActive` y filtro de la línea del tiempo funcionando. (`59c2e42`)
- Filtro por categorías en la línea del tiempo, nuevas imágenes de *I Am Clancy* e *I Am Torchbearer* y ajuste del menú activo en Archivos. (`a6b34a6`)

### 2026-12-26

- Títulos con `clamp()` para que no se salgan en móvil y meta tags (descripción y Open Graph) en todas las páginas. (`7f91b24`)
- Imagen de Open Graph optimizada: de un JPEG de 2 MB a un WebP de 26 KB (`top-lore.webp`). (`650f8bf`)
- Icono de la web, rendimiento del hero (con IA), correcciones en móvil, medidas de `tokens.css` de px a rem, `z-index` del menú y scroll completo del menú en todas las páginas. (`cef0c9e`)

### 2026-12-23

- Hero en móvil (con IA): controles táctiles más grandes, botón SALIR durante la partida, minimapa sin estirar y arreglo de los controles que quedaban fuera de la pantalla.
- El hero queda solo en `index.html`: quité su bloque de `characters.html` y `dictionary.html`, y en el resto de páginas dejé de cargar `css/styles.css`, `js/config.js` y `js/main.js`.
- Hero optimizado con IA para móviles (resolución adaptativa, pausa fuera de pantalla, sin errores en páginas sin hero) y sin `!important` en el código hecho con IA. (`cbef89a`)
- Eliminé la carpeta de pruebas del hero `dema-hero-v5/` y su `.zip`. (`cbef89a`)
- README: lista detallada de los archivos y líneas hechos con IA. (`cbef89a`)

### 2026-12-22

- Cambié el tamaño del título del hero. (`3151ce4`)

### 2026-12-21

- Eliminé el hero en varias páginas, ajusté estilos y actualicé el menú.
- Añadí imágenes, el icono de la página y estilos basados en el reset CSS. (`0b0bb1a`)
- README: cambios recientes del proyecto. (`45138ca`)

### 2026-12-18

- README: notas sobre qué partes del proyecto se desarrollaron con IA (hero 3D y estructura). (`0d93e3f`, `c78e5ad`)

### 2026-12-16

- Añadí imágenes (faltan los atributos `alt`) y empecé el código del reproductor. (`f35e4ee`)
- Cambios en el reset CSS. (`7fb2f15`)

### 2026-12-14

- JavaScript: tabs de Eras, tema claro/oscuro y menú lateral. Estilos de Eras y Timeline, y cambios en clases CSS. (`2538e98`)
- README: funcionalidades de `js/index.js` y formato de la estructura del proyecto. (`96c0051`, `558d7e4`)

### 2026-12-13

- Index terminado, con detalles del apartado de Archivos. (`c8b7068`)
- CSS y responsive de Archivos; estilos de Archivo-documento y Timeline. (`335d30e`, `63eee79`)
- README: hero 3D con minijuego y estructura del proyecto. (`6b8a5cf`)

### 2026-12-12

- Nuevo hero 3D con minijuego, añadido a todos los HTML con su JS y CSS (desarrollado con IA). (`412a84d`)
- Correcciones en el funcionamiento del header. (`c3077f7`)

### 2026-12-07

- Menú lateral con botones de abrir y cerrar y selector de tema en `js/index.js`; primeros estilos responsive y header móvil. (`64673fd`)
- Actualización de los HTML para el menú y el responsive. (`b9623ff`)

### 2026-12-06

- Estilos del menú y del footer en las páginas. (`9885f81`)
- Pruebas del header hechas con IA (carpetas `dema-hero-*` y sus `.zip`). (`9885f81`)

### 2026-12-05

- Correcciones menores e inicio de los estilos de la página; ajustes en `tokens.css`. (`6559246`)
- Se añadió `preguntas-a-edu.md` con las dudas pendientes. (`6559246`)

### 2026-12-01

- Se añadieron los design tokens (`css/tokens.css`) y se enlazaron en las páginas. (`4f11bf1`)
- Cambio menor en `archives.html`. (`c9c8646`)

### 2026-11-30

- Los nombres de clases pasaron a lower camelCase. (`74fedd4`)

### 2026-11-28

- Terminadas las páginas de Diccionario y Eras. (`322268f`)

### 2026-11-26 y 27

- Correcciones menores y desarrollo de la página de Línea de tiempo. (`d3c23b1`)
- Creación y desarrollo de la página de Diccionario. (`6a250eb`, `4d7f37f`)

### 2026-11-24

- Eduardo Fierro (Escuela CEI) ajustó el título del README. (`ab8ae43`, `347482f`)

### 2026-11-22

- Primera versión: páginas, estilos, README con diagramas Mermaid y capturas de Figma. (`6f0a51b`)
