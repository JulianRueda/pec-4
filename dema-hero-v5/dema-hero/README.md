# DEMA — Hero 3D + minijuego de laberinto

Hecho solo con HTML, CSS y JavaScript. No usa ninguna librería ni framework: el 3D se dibuja con WebGL, que viene incluido en el navegador.

## Cómo abrirlo

Haz doble clic en `index.html`. No necesita servidor ni instalación.

## Cómo incrustarlo en tu página

1. **Tokens:** tu web ya carga los tokens, así que no incluyas `css/tokens.css`.
2. **Estilos:** añade `<link rel="stylesheet" href="css/styles.css">`. Todas las reglas van dentro de `.dema-hero`, de modo que no cambian el resto de tu página.
3. **HTML:** copia el bloque `<div class="dema-hero" id="dema-hero"> … </div>` de `index.html`. Están marcados el comienzo y el final.
4. **Scripts:** antes de `</body>`, añade `js/config.js` y después `js/main.js`, en ese orden.

Detalles útiles al incrustarlo:
- El hero es una zona siempre oscura. Usa `--color-chrome-*` y las versiones *bright* del cian y del amarillo, así que no cambia con `[data-theme="light"]`.
- El 3D lee los colores de tus tokens al arrancar (`--color-red`, `--color-cyan-bright`, `--color-yellow-bright` y `--color-white`). Si cambias un token, la ciudad cambia con él.
- Durante el juego, el scroll se bloquea con la clase `dema-locked` en `<html>`.
- Los atajos de teclado (1–9, E y Esc) solo funcionan mientras el hero está en pantalla. Se ignoran dentro de formularios y cuando se pulsa Ctrl, Cmd o Alt.

## Si se queda en negro al incrustarlo

Abre la consola del navegador (F12). Todos los mensajes del hero empiezan por **[DEMA]** y explican qué falta:

| Mensaje | Solución |
|---|---|
| `No encuentro <div class="dema-hero" id="dema-hero">` | Copia el bloque completo, incluido el `<div>` que lo envuelve |
| `Falta js/config.js` | Carga `config.js` antes que `main.js` |
| `Faltan elementos imprescindibles…` | Te falta parte del HTML: el canvas, `.stage` o `.hero` |
| `Elementos opcionales que no encontré…` | Es solo un aviso: esas partes (reloj, roster…) quedan desactivadas y el resto funciona |
| Error 404 en `main.js` o `styles.css` | La ruta del `<script>` o del `<link>` no apunta a donde subiste los archivos |

Otros detalles:
- **Los scripts pueden ir en el `<head>` o al final del `<body>`.** El hero espera a que el HTML esté cargado.
- **Ids repetidos:** el hero busca sus elementos solo dentro de `#dema-hero`, así que no choca con ids de tu web como `#hero`, `#time` o `#panel`.
- **Efecto sticky:** si algún contenedor padre tiene `overflow: hidden`, el scroll del hero no se queda fijo. Usa `overflow: clip`, o quita el overflow de ese contenedor.

## Estructura

```
dema-hero/
├── index.html        Estructura de la página (textos del hero, HUD, tarjetas)
├── css/tokens.css    Tus design tokens (copia para que la demo funcione sola)
├── css/styles.css    Estilo del hero, dividido en 12 secciones y basado en los tokens
├── js/config.js      Datos y ajustes: obispos, colores, ciudad, cámara, dificultad
└── js/main.js        Motor 3D, laberinto, juego e interacción (20 secciones §1–§20)
```

Cada archivo empieza con un índice. En `main.js` busca `§` seguido del número para saltar a una sección.

## Cambios habituales

| Quiero cambiar… | Dónde |
|---|---|
| Textos del hero (título, párrafos, botones) | `index.html`, bloque `.intro` |
| Texto que aparece al hacer scroll | `index.html`, bloque `.layer2` |
| Nombres, estados o notas de los obispos | `js/config.js` → `bishops` |
| Colores (web y 3D) | Tus tokens en `tokens.css`. Si quieres otro color solo para el hero, cambia los alias `--dh-*` en la sección 0 de `styles.css` |
| Tipografías | Tokens `--font-display` y `--font-body` |
| Tamaño del título DEMA | Token `--font-size-display` (en pantallas estrechas se reduce solo) |
| Dificultad (velocidad, focos, tiempo de detección) | `js/config.js` → `game` |
| Quitar o añadir focos que patrullan | `js/config.js` → `game.patrols` |
| Tamaño o número de anillos del laberinto | `js/config.js` → `city.rings` y `city.sectors` |
| Posición de la salida | `js/config.js` → `city.exitSector` |
| Ángulo, zoom o giro automático de la cámara | `js/config.js` → `camera` |
| Cuánto scroll dura el hero | `css/styles.css` → `.hero{height:230vh}` |
| Va lento en algunos equipos | `js/config.js` → `render.maxPixelRatio: 1` y menos `ashParticles` |
| Instrucciones o textos de victoria del juego | `index.html`, tarjetas `#brief` y `#win` |
| Quitar la sección "Los nueve obispos" de abajo | Borra `<section class="next">` en `index.html` (el JS lo detecta solo) |

## Reglas a tener en cuenta

- **Sectores del laberinto:** cada valor de `city.sectors` debe ser igual al anterior o un múltiplo de él. Conviene que sean múltiplos del número de obispos (9), para que cada torre caiga en una esquina del laberinto.
- **Número de cintas:** el juego usa 3. Si lo cambias en `makeMaze` (§5 de `main.js`), añade o quita `<i>` dentro de `#pips` en `index.html`.
- **Luces:** el shader admite 16 luces puntuales (`NL` en §7). Hay 9 torres y 6 luces más; si añades obispos, sube `NL`.
- **Fuentes en el 3D:** la tapa "DEMA CORE" se dibuja con las fuentes de tus tokens. Si las cambias, la tapa se actualiza sola.

## Controles

- **Portada:** arrastra para girar, haz clic en una torre o pulsa 1–9, haz scroll para descender, y pulsa E para escapar.
- **Juego:** WASD o las flechas para moverte, Q/E para girar la cámara, Shift para correr, R para reiniciar y Esc para salir.
- **Pantalla táctil:** el joystick de abajo a la izquierda mueve al jugador, y si lo empujas hasta el borde, corre. Mantén pulsados ⟲ ⟳ para girar la cámara, o arrastra con otro dedo en cualquier parte de la pantalla. CORRER se activa y se desactiva con un toque. En Android el móvil vibra al recoger una cinta o al ser detectado.

### Ajustar los controles táctiles

| Quiero cambiar… | Dónde |
|---|---|
| Tamaño del joystick | `css/styles.css`, sección 8: `--joy-size` (132px, o 120px en móvil) |
| Zona muerta o umbral para correr | `js/main.js`, §12: `JOY_DEAD` y `JOY_FAST` |
| Sensibilidad al girar arrastrando el dedo | `js/main.js`, §14: el valor `.008` dentro de `pointermove` |
| Cuándo aparecen los controles | Clase `.touch`, que pone `setTouch()` en §12. Se activa con `(pointer: coarse)` o con el primer toque |
| Quitar la vibración | `js/main.js`, §12: deja vacía la función `buzz()` |

## Depuración

Abre `index.html?debug` y usa `window.__DEMA` en la consola:

- `__DEMA.api.god = true`: los focos no te detectan.
- `index.html?debug&seed=42`: genera siempre el mismo laberinto.
