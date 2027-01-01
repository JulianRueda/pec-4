/* =====================================================================
   HECHO CON IA (Claude)
   Todo este archivo está generado con IA: el motor 3D (WebGL), el
   laberinto, el minijuego y la interacción del hero de index.html.
   Conversación: https://claude.ai/share/1e62f8ef-0bdd-44e3-9b9d-482952642224
   Detalle de partes y cambios: README.md, "Elementos hechos con IA".
   ===================================================================== */

/* =====================================================================
   DEMA — PROGRAMA PRINCIPAL
   ---------------------------------------------------------------------
   Todo en JavaScript "a pelo": el 3D se dibuja con WebGL, la API gráfica
   que trae el propio navegador. No se usa ninguna librería.

   Índice (busca el número para saltar):
     §1  Arranque y configuración
     §2  Utilidades (matemáticas, aleatorio)
     §3  Matrices 4×4 (cámara y transformaciones)
     §4  Interfaz estática (roster y reloj)
     §5  Laberinto polar (generación)
     §6  Constructor de geometría (cajas, prismas, toros, esferas)
     §7  Motor WebGL (shaders, buffers, texturas)
     §8  Escena fija (suelo, muralla, núcleo, torres, flores)
     §9  Ciudad-laberinto (se reconstruye con cada laberinto nuevo)
     §10 Estado global (cámara, modo, jugador)
     §11 Torres y panel de distrito
     §12 Flujo del juego (instrucciones → partida → victoria)
     §13 Colisiones
     §14 Entrada: ratón, táctil y teclado
     §15 Tamaño de pantalla y proyección
     §16 Minimapa
     §17 Actualización por frame (lógica)
     §18 Dibujado por frame (render)
     §19 Bucle principal
     §20 Ganchos de depuración (?debug en la URL)

   Sistema de coordenadas del mundo:
     x → derecha, y → arriba, z → hacia la cámara inicial.
     Un ángulo "a" en el suelo corresponde a (cos a, sin a) en (x, z).
     El ángulo -90° (A0) apunta "arriba" en el mapa (z negativa): ahí está la torre 01.

   Modos (variable "mode"):
     'overview' → portada; la cámara gira sola y responde al scroll
     'focus'    → una torre seleccionada
     'brief'    → tarjeta de instrucciones del juego
     'play'     → partida en curso
     'won'      → fuga completada
   ===================================================================== */
(function(){
'use strict';

/* ---------------------------------------------------------------------
   ARRANQUE SEGURO PARA INCRUSTAR
   · Si el <script> está en el <head> (antes del HTML), esperamos a que
     el documento termine de cargarse antes de buscar los elementos.
   · Si algo falla al iniciar, se quita la pantalla de carga (para que no
     se quede en negro) y se explica el problema en la consola.
   --------------------------------------------------------------------- */
function boot(){
  var root = document.getElementById('dema-hero');
  // Las páginas sin hero también cargan este archivo: ahí no hacemos nada
  // (ni WebGL, ni reloj, ni errores en la consola).
  if (!root) return;
  // DEMA_MAIN es async (se pausa entre trozos, ver pause()): sus errores llegan por el .catch
  DEMA_MAIN().catch(function(err){
    console.error('[DEMA] Error al iniciar el hero:', err);
    root.classList.add('ready', 'no3D');
  });
}
/* Arrancar el 3D tarda unos 250 ms con el procesador ocupado (texturas, shaders,
   geometría). Si se hiciera nada más cargar el HTML, el navegador no podría pintar
   la página hasta terminar y parecería que la web no carga. Por eso esperamos a
   que pinte el primer frame (se ve la página y la pantalla de carga del hero) y
   arrancamos justo después. */
function bootAfterPaint(){
  if (!document.getElementById('dema-hero')) return;     // página sin hero: nada que esperar
  requestAnimationFrame(function(){ setTimeout(boot, 0); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAfterPaint);
else bootAfterPaint();

/* Pausa breve para devolver el control al navegador durante el arranque.
   Arrancar el 3D de una sola vez era una tarea de ~200–500 ms: mientras dura, la
   página no responde a clics ni a scroll, y Lighthouse lo cuenta entero como
   "Total Blocking Time" (en móvil simula un procesador 4 veces más lento).
   DEMA_MAIN hace "await pause()" entre los pasos pesados (shaders, texturas,
   geometría): cada trozo es una tarea corta y entre medias el navegador puede
   pintar y atender al usuario. scheduler.yield() devuelve el control y vuelve
   enseguida; donde no existe, setTimeout(0) hace lo mismo. */
function pause(){
  if (window.scheduler && typeof scheduler.yield === 'function') return scheduler.yield();
  return new Promise(function(resolve){ setTimeout(resolve, 0); });
}

async function DEMA_MAIN(){

/* =====================================================================
   §1  ARRANQUE Y CONFIGURACIÓN
   Copiamos los valores de config.js a constantes cortas.
   ===================================================================== */
var ROOT = document.getElementById('dema-hero');   // contenedor del hero (estado y estilos)
if (!ROOT){
  console.error('[DEMA] No encuentro <div class="demaHero" id="dema-hero">. Copia el bloque completo del index.html (desde "copia desde aquí" hasta "hasta aquí").');
  return;
}
/* El .stage del hero es sticky y va después del <aside class="sidebar"> en el HTML,
   así que se pintaría encima del menú. Sin z-index y sin mover el aside: el sidebar pasa
   a la "top layer" del navegador como popover manual siempre abierto. Tu CSS
   (transform / .isOpen) y tu index.js siguen decidiendo si se ve o no.
   Se abre en el siguiente frame: pasar el menú a la top layer obliga a recalcular
   el layout de la página, y si se hiciera aquí, las lecturas de estilos y medidas
   del arranque (tokens, fuentes, tamaño del stage) forzarían ese cálculo en mitad
   del arranque ("forced reflow" en Lighthouse). En el frame siguiente se junta
   con el resto de cambios y el navegador lo calcula una sola vez. */
(function(){
  var sb = document.querySelector('.sidebar');
  if (!sb || !sb.showPopover) return;          // navegador sin popover: el menú queda como antes
  requestAnimationFrame(function(){
    sb.setAttribute('popover', 'manual');
    sb.showPopover();
  });
})();

var C = window.DEMA_CONFIG;
if (!C){
  console.error('[DEMA] Falta js/config.js. Debe cargarse ANTES que js/main.js.');
  ROOT.classList.add('ready', 'no3D');
  return;
}
var BISHOPS = C.bishops;

/* Colores: se leen de los tokens CSS (alias --dh-* en styles.css) para que el 3D
   use exactamente la misma paleta que tu web. Si no se pueden leer, se usan
   los de config.js. Formato interno: [r, g, b] de 0 a 1. */
function parseColor(str){
  str = (str || '').trim(); var m;
  if ((m = str.match(/^#([0-9a-f]{3,8})$/i))){
    var h = m[1]; if (h.length <= 4) h = h.split('').map(function(c){ return c + c; }).join('');
    return [parseInt(h.slice(0,2),16)/255, parseInt(h.slice(2,4),16)/255, parseInt(h.slice(4,6),16)/255];
  }
  if ((m = str.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i))) return [m[1]/255, m[2]/255, m[3]/255];
  return null;
}
var RGB = {};
// Fuentes de tus tokens (--font-display y --font-body vía los alias --dh-*) para
// las texturas del canvas. Se leen aquí, junto a los colores, en una sola lectura
// de estilos: más abajo el arranque ya ha modificado el DOM y leer los estilos
// entonces obligaría al navegador a recalcularlos otra vez.
var FONT_DISPLAY = '"Dela Gothic One", sans-serif', FONT_BODY = '"Nunito Sans", sans-serif';
(function readTokens(){
  var cs = ROOT ? getComputedStyle(ROOT) : null;
  [['red','--dh-red'],['blue','--dh-cyan'],['yellow','--dh-yellow'],['white','--dh-white']].forEach(function(pair){
    RGB[pair[0]] = (cs && parseColor(cs.getPropertyValue(pair[1]))) || C.colors[pair[0]];
  });
  if (cs){
    FONT_DISPLAY = cs.getPropertyValue('--dh-display').trim() || FONT_DISPLAY;
    FONT_BODY = cs.getPropertyValue('--dh-body').trim() || FONT_BODY;
  }
})();
// Convierte [r,g,b] (0–1) en un color CSS para el canvas 2D (minimapa, texturas)
function css(c, a){ return 'rgba(' + Math.round(c[0]*255) + ',' + Math.round(c[1]*255) + ',' + Math.round(c[2]*255) + ',' + (a == null ? 1 : a) + ')'; }

var TAU = Math.PI * 2;
var A0 = -Math.PI / 2;                       // ángulo de inicio: "arriba" en el mapa

var B = C.city.rings;                        // radios de las fronteras entre anillos
var S = C.city.sectors;                      // celdas por anillo
var NR = S.length;                           // número de anillos jugables
var OFF = [];                                // índice de la primera celda de cada anillo
var NC = 0;                                  // número total de celdas
S.forEach(function(n, i){ OFF[i] = NC; NC += n; });

var R_WALL = B[NR];                          // radio de la muralla exterior
var WALL_H = C.city.wallHeight;
var CORE_H = C.city.coreHeight;
var R_TOWER = B[C.city.towerRing];           // las torres están en esta frontera
var EXIT_SEC = C.city.exitSector;
var GAP_HALF = TAU / S[NR - 1] / 2;          // medio ancho angular de la grieta (una celda)
var GAP_A = A0 + (EXIT_SEC + .5) * TAU / S[NR - 1];   // ángulo central de la grieta
function TOWER_ANG(i){ return A0 + i * TAU / BISHOPS.length; }

/* =====================================================================
   §2  UTILIDADES
   ===================================================================== */
/* Busca elementos SOLO dentro del hero, así un id repetido en tu página
   (#hero, #time, #panel, #msg…) no interfiere. Si un elemento opcional no
   existe, devuelve uno "de mentira" (no visible) para que el código siga
   funcionando, y al final se avisa en la consola de lo que falta. */
var MISSING = [];
var REQUIRED = ['#stage', '#hero', '#dema'];   // sin estos no se puede dibujar nada
function $(s){
  var e = ROOT.querySelector(s);
  if (!e){
    MISSING.push(s);
    e = document.createElement(s === '#minimap' || s === '#dema' ? 'canvas' : 'div');
  }
  return e;
}
function clamp(v, a, b){ return v < a ? a : v > b ? b : v; }
function lerp(a, b, t){ return a + (b - a) * t; }
// Aproximación suave e independiente de los FPS: "damp(actual, objetivo, rapidez, dt)"
function damp(a, b, l, dt){ return lerp(a, b, 1 - Math.exp(-l * dt)); }
// Diferencia entre ángulos en el rango (-π, π]
function angDiff(a, b){ return Math.atan2(Math.sin(a - b), Math.cos(a - b)); }
function angDist(a, b){ return Math.abs(angDiff(a, b)); }
// Ángulo medido desde A0, normalizado a [0, 2π)
function wrapA(a){ a = (a - A0) % TAU; return a < 0 ? a + TAU : a; }
// Generador aleatorio con semilla (mismo número → mismo resultado)
function mulberry32(a){ return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
var rand = mulberry32(15398642);             // semilla fija para el decorado (siempre igual)
var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
var DEBUG = /[?&]debug/.test(location.search);

/* =====================================================================
   §3  MATRICES 4×4
   Formato "column-major" (el que espera WebGL): el elemento de la fila r,
   columna c está en m[c*4 + r].
   ===================================================================== */
var m4 = {
  ident: function(){ var m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; },

  // Proyección en perspectiva (fovy en radianes)
  persp: function(o, fovy, asp, n, f){
    var t = 1 / Math.tan(fovy / 2); o.fill(0);
    o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o;
  },

  // Matriz de vista: cámara en "e" mirando hacia "c"
  lookAt: function(o, e, c, up){
    var zx = e[0]-c[0], zy = e[1]-c[1], zz = e[2]-c[2], l = Math.hypot(zx,zy,zz); zx/=l; zy/=l; zz/=l;
    var xx = up[1]*zz - up[2]*zy, xy = up[2]*zx - up[0]*zz, xz = up[0]*zy - up[1]*zx; l = Math.hypot(xx,xy,xz); xx/=l; xy/=l; xz/=l;
    var yx = zy*xz - zz*xy, yy = zz*xx - zx*xz, yz = zx*xy - zy*xx;
    o[0]=xx; o[1]=yx; o[2]=zx; o[3]=0; o[4]=xy; o[5]=yy; o[6]=zy; o[7]=0; o[8]=xz; o[9]=yz; o[10]=zz; o[11]=0;
    o[12]=-(xx*e[0]+xy*e[1]+xz*e[2]); o[13]=-(yx*e[0]+yy*e[1]+yz*e[2]); o[14]=-(zx*e[0]+zy*e[1]+zz*e[2]); o[15]=1; return o;
  },

  // o = a × b
  mul: function(o, a, b){
    var r = new Float32Array(16);
    for (var c = 0; c < 4; c++) for (var i = 0; i < 4; i++)
      r[c*4+i] = a[i]*b[c*4] + a[4+i]*b[c*4+1] + a[8+i]*b[c*4+2] + a[12+i]*b[c*4+3];
    o.set(r); return o;
  },

  // Matriz de modelo: traslación (tx,ty,tz) · rotación Y (ry) · rotación X (rx) · escala (sx,sy,sz)
  trs: function(o, tx, ty, tz, ry, rx, sx, sy, sz){
    var cy = Math.cos(ry), sny = Math.sin(ry), cx = Math.cos(rx || 0), snx = Math.sin(rx || 0);
    o[0] = cy*sx;           o[1] = 0;         o[2] = -sny*sx;        o[3] = 0;
    o[4] = sny*snx*sy;      o[5] = cx*sy;     o[6] = cy*snx*sy;      o[7] = 0;
    o[8] = sny*cx*sz;       o[9] = -snx*sz;   o[10] = cy*cx*sz;      o[11] = 0;
    o[12] = tx; o[13] = ty; o[14] = tz; o[15] = 1; return o;
  }
};

// Matriz que estira un cono unitario (vértice en el origen, base en y=-1 de radio 1)
// para que vaya del punto A (vértice) al punto Bp (centro de la base) con radio r.
// Se usa para los haces de los focos.
function coneModel(o, A, Bp, r){
  var dx = Bp[0]-A[0], dy = Bp[1]-A[1], dz = Bp[2]-A[2], L = Math.hypot(dx,dy,dz);
  var d = [dx/L, dy/L, dz/L];
  var ref = Math.abs(d[1]) < .9 ? [0,1,0] : [1,0,0];
  var u = [d[1]*ref[2]-d[2]*ref[1], d[2]*ref[0]-d[0]*ref[2], d[0]*ref[1]-d[1]*ref[0]], ul = Math.hypot(u[0],u[1],u[2]);
  u = [u[0]/ul, u[1]/ul, u[2]/ul];
  var v = [d[1]*u[2]-d[2]*u[1], d[2]*u[0]-d[0]*u[2], d[0]*u[1]-d[1]*u[0]];
  o[0]=u[0]*r; o[1]=u[1]*r; o[2]=u[2]*r; o[3]=0;
  o[4]=-d[0]*L; o[5]=-d[1]*L; o[6]=-d[2]*L; o[7]=0;
  o[8]=v[0]*r; o[9]=v[1]*r; o[10]=v[2]*r; o[11]=0;
  o[12]=A[0]; o[13]=A[1]; o[14]=A[2]; o[15]=1; return o;
}

/* =====================================================================
   §4  INTERFAZ ESTÁTICA
   ===================================================================== */
var api = {};   // funciones que otras partes (roster) llaman más tarde

// Roster de la sección de obispos: una tarjeta por obispo (se omite si no existe #roster).
// Se busca en toda la página porque en el home la sección va fuera del hero.
var roster = document.getElementById('roster');
if (roster) BISHOPS.forEach(function(b, i){
  var el = document.createElement('button');
  el.style.setProperty('--c', 'var(--' + b.c + ')');
  el.innerHTML = '<span>' + b.id + '</span><b>' + b.name + '</b><small>DISTRITO ' + b.id + ' · ' + b.status + '</small>';
  // Al pulsar: sube al hero y selecciona la torre (scrollIntoView funciona aunque tu página use otro contenedor de scroll)
  el.addEventListener('click', function(){ $('#hero').scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(function(){ if (api.select) api.select(i); }, 500); });
  roster.appendChild(el);
});

// Reloj de la barra superior
var clockEl = $('#clock');
// ("running" se define en §15; mientras el hero está fuera de pantalla no se actualiza)
setInterval(function(){ if (running === false) return; clockEl.textContent = new Date().toLocaleTimeString('es-ES', { hour12: false }); }, 1000);

/* =====================================================================
   §5  LABERINTO POLAR
   Cada celda tiene un número "c". Una celda está en el anillo i, sector j.
   Dos celdas vecinas están conectadas si su par está en el conjunto "pass".
   ===================================================================== */
function cid(i, j){ return OFF[i] + ((j % S[i]) + S[i]) % S[i]; }      // (anillo, sector) → id
function ringOf(c){ for (var i = NR - 1; i >= 0; i--) if (c >= OFF[i]) return i; return 0; }
function secA(i, j){ return A0 + j * TAU / S[i]; }                      // ángulo donde empieza el sector j
// Centro de una celda → [x, z, radio, ángulo]
function cellCenter(c){ var i = ringOf(c), j = c - OFF[i], a = secA(i, j + .5), r = (B[i] + B[i+1]) / 2; return [Math.cos(a)*r, Math.sin(a)*r, r, a]; }
// Celda en la que está un punto del suelo (o -1 si está en la plaza o fuera)
function cellAt(x, z){
  var r = Math.hypot(x, z); if (r < B[0] || r >= B[NR]) return -1;
  var i = 0; while (i < NR - 1 && r >= B[i+1]) i++;
  return cid(i, Math.floor(wrapA(Math.atan2(z, x)) / (TAU / S[i])));
}
// Vecinos de una celda: izquierda, derecha, la de dentro y las de fuera
function neighbors(c){
  var i = ringOf(c), j = c - OFF[i], out = [cid(i, j-1), cid(i, j+1)];
  if (i > 0) out.push(cid(i-1, Math.floor(j * S[i-1] / S[i])));
  if (i < NR - 1){ var k = S[i+1] / S[i]; for (var t = 0; t < k; t++) out.push(cid(i+1, j*k + t)); }
  return out;
}
function pkey(a, b){ return a < b ? a * 1000 + b : b * 1000 + a; }    // clave única para un par de celdas
var ENTRY = cid(0, 0);           // celda de entrada desde la plaza
var EXIT = cid(NR - 1, EXIT_SEC); // celda junto a la grieta

/* Genera un laberinto perfecto (un único camino entre dos celdas cualesquiera)
   con el algoritmo "recursive backtracker" y elige dónde van las cintas. */
function makeMaze(seed){
  var rng = mulberry32(seed), pass = new Set(), seen = new Uint8Array(NC), stack = [EXIT];
  seen[EXIT] = 1;
  while (stack.length){
    var c = stack[stack.length - 1], nb = neighbors(c).filter(function(n){ return !seen[n]; });
    if (!nb.length){ stack.pop(); continue; }                    // sin salida: retrocede
    var n = nb[Math.floor(rng() * nb.length)];
    pass.add(pkey(c, n)); seen[n] = 1; stack.push(n);             // abre el muro y avanza
  }
  // Lista de adyacencia (solo conexiones abiertas)
  var adj = []; for (var c2 = 0; c2 < NC; c2++) adj.push(neighbors(c2).filter(function(n){ return pass.has(pkey(c2, n)); }));
  // Distancia (en celdas) desde la entrada a cada celda
  var dist = new Int16Array(NC).fill(-1), q = [ENTRY]; dist[ENTRY] = 0;
  while (q.length){ var a = q.shift(); adj[a].forEach(function(n){ if (dist[n] < 0){ dist[n] = dist[a] + 1; q.push(n); } }); }
  // Marca el camino directo entrada → salida (las cintas nunca van ahí)
  var onPath = new Uint8Array(NC), cur = EXIT; onPath[cur] = 1;
  while (cur !== ENTRY){ cur = adj[cur].filter(function(n){ return dist[n] === dist[cur] - 1; })[0]; onPath[cur] = 1; }
  // Cintas: callejones sin salida, los más lejanos primero, separados entre sí.
  // Si no hay suficientes, se relaja la separación ("sep") poco a poco.
  var dead = []; for (var d = 0; d < NC; d++) if (adj[d].length === 1 && d !== ENTRY && d !== EXIT && !onPath[d]) dead.push(d);
  dead.sort(function(x, y){ return dist[y] - dist[x]; });
  var keys = [];
  [1.7, 1.1, .5, 0].forEach(function(sep){
    dead.forEach(function(c){
      if (keys.length >= 3 || keys.indexOf(c) >= 0) return;
      var ca = cellCenter(c)[3];
      if (keys.every(function(k){ return angDist(cellCenter(k)[3], ca) > sep; }) && ringOf(c) > 0) keys.push(c);
    });
  });
  for (var e = 0; keys.length < 3 && e < NC; e++) if (keys.indexOf(e) < 0 && e !== ENTRY && e !== EXIT && !onPath[e]) keys.push(e);
  return { pass: pass, adj: adj, dist: dist, keys: keys, onPath: onPath };
}

/* =====================================================================
   §6  CONSTRUCTOR DE GEOMETRÍA
   Acumula triángulos en un array plano. Cada vértice ocupa 10 números:
     posición (3) · normal (3) · color RGB (3) · emisión (1)
   "Emisión" > 0.5 hace que el objeto brille con su color sin depender de la luz.
   ===================================================================== */
function Geo(){ this.d = []; }
Geo.prototype.v = function(p, n, c, e){ this.d.push(p[0],p[1],p[2], n[0],n[1],n[2], c[0],c[1],c[2], e); };
Geo.prototype.tri = function(a,b,c,n,col,e){ this.v(a,n,col,e); this.v(b,n,col,e); this.v(c,n,col,e); };
Geo.prototype.quad = function(a,b,c,d,n,col,e){ this.tri(a,b,c,n,col,e); this.tri(a,c,d,n,col,e); };

// Caja con base en y0, centrada en (cx,cz), girada "rot" radianes sobre el eje Y.
// w = ancho (eje local x), h = alto, d = fondo (eje local z). No tiene cara inferior.
Geo.prototype.box = function(cx,y0,cz,w,h,d,rot,col,e){
  e = e || 0; var co = Math.cos(rot), si = Math.sin(rot), hw = w/2, hd = d/2;
  function P(lx,ly,lz){ return [cx + lx*co - lz*si, y0 + ly, cz + lx*si + lz*co]; }
  function N(lx,lz){ return [lx*co - lz*si, 0, lx*si + lz*co]; }
  var a=P(-hw,0,-hd), b=P(hw,0,-hd), c=P(hw,0,hd), dd=P(-hw,0,hd), A=P(-hw,h,-hd), Bq=P(hw,h,-hd), Cq=P(hw,h,hd), D=P(-hw,h,hd);
  this.quad(A,Bq,Cq,D,[0,1,0],col,e);   // techo
  this.quad(dd,c,Cq,D,N(0,1),col,e);    // frente
  this.quad(b,a,A,Bq,N(0,-1),col,e);    // fondo
  this.quad(c,b,Bq,Cq,N(1,0),col,e);    // derecha
  this.quad(a,dd,D,A,N(-1,0),col,e);    // izquierda
};

// Prisma / cono truncado de n lados: radio r0 abajo, r1 arriba, altura h.
// Con r1 = 0 es un cono. "cap" = tapa superior (por defecto sí).
Geo.prototype.prism = function(cx,y0,cz,r0,r1,h,n,col,e,cap,rot){
  e = e || 0; rot = rot || 0;
  for (var k = 0; k < n; k++){
    var a0 = rot + k/n*TAU, a1 = rot + (k+1)/n*TAU, am = (a0 + a1) / 2;
    var b0=[cx+Math.cos(a0)*r0,y0,cz+Math.sin(a0)*r0], b1=[cx+Math.cos(a1)*r0,y0,cz+Math.sin(a1)*r0];
    var t0=[cx+Math.cos(a0)*r1,y0+h,cz+Math.sin(a0)*r1], t1=[cx+Math.cos(a1)*r1,y0+h,cz+Math.sin(a1)*r1];
    var sl = (r0 - r1) / h, nl = Math.hypot(1, sl);
    this.quad(b0,b1,t1,t0,[Math.cos(am)/nl, sl/nl, Math.sin(am)/nl],col,e);
    if (cap !== false && r1 > 0) this.tri([cx,y0+h,cz],t0,t1,[0,1,0],col,e);
  }
};

// Toro (anillo) tumbado en el plano XZ: radio mayor R, grosor r
Geo.prototype.torus = function(cx,cy,cz,R,r,seg,tube,col,e){
  function P(u,v){ return [cx+(R+r*Math.cos(v))*Math.cos(u), cy+r*Math.sin(v), cz+(R+r*Math.cos(v))*Math.sin(u)]; }
  for (var i = 0; i < seg; i++) for (var k = 0; k < tube; k++){
    var u0=i/seg*TAU, u1=(i+1)/seg*TAU, v0=k/tube*TAU, v1=(k+1)/tube*TAU, um=(u0+u1)/2, vm=(v0+v1)/2;
    this.quad(P(u0,v0),P(u1,v0),P(u1,v1),P(u0,v1),[Math.cos(vm)*Math.cos(um),Math.sin(vm),Math.cos(vm)*Math.sin(um)],col,e);
  }
};

// Esfera centrada en el origen (se coloca luego con una matriz de modelo)
Geo.prototype.sphere = function(r,lat,lon,col,e){
  function P(a,b){ return [r*Math.sin(a)*Math.cos(b), r*Math.cos(a), r*Math.sin(a)*Math.sin(b)]; }
  for (var i = 0; i < lat; i++) for (var k = 0; k < lon; k++){
    var a0=i/lat*Math.PI, a1=(i+1)/lat*Math.PI, b0=k/lon*TAU, b1=(k+1)/lon*TAU, am=(a0+a1)/2, bm=(b0+b1)/2;
    this.quad(P(a0,b0),P(a0,b1),P(a1,b1),P(a1,b0),[Math.sin(am)*Math.cos(bm),Math.cos(am),Math.sin(am)*Math.sin(bm)],col,e);
  }
};

// Disco horizontal (para el suelo y la tapa del núcleo)
Geo.prototype.disc = function(cx,y,cz,r,n,col,e){
  for (var k = 0; k < n; k++){ var a0=k/n*TAU, a1=(k+1)/n*TAU;
    this.tri([cx,y,cz],[cx+Math.cos(a1)*r,y,cz+Math.sin(a1)*r],[cx+Math.cos(a0)*r,y,cz+Math.sin(a0)*r],[0,1,0],col,e); }
};

/* =====================================================================
   §7  MOTOR WEBGL
   Tres programas de shaders:
     LIT  → objetos sólidos con luz, niebla y (opcional) textura de suelo
     PTS  → puntos brillantes (ventanas, ceniza, halos) con mezcla aditiva
     BEAM → haces de luz translúcidos (conos de focos, columnas)
   ===================================================================== */
// 'body' es el contenedor .demaHero: ahí se ponen las clases de estado (.ready, .game, .play…)
var canvas = $('#dema'), stage = $('#stage'), hero = $('#hero'), body = ROOT;
// Sin escenario, canvas o sección del hero no podemos dibujar: lo explicamos y salimos
var fatal = REQUIRED.filter(function(sel){ return MISSING.indexOf(sel) >= 0; });
if (fatal.length){
  console.error('[DEMA] Faltan elementos imprescindibles dentro de #dema-hero: ' + fatal.join(', ') + '. Copia el bloque HTML completo.');
  body.classList.add('ready', 'no3D');
  return;
}
var gl = null;
try { gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' }) || canvas.getContext('experimental-webgl'); } catch (err) {}
// Sin WebGL: mostramos el texto y un aviso, y salimos
if (!gl){ body.classList.add('no3D'); setTimeout(function(){ body.classList.add('ready'); }, 300); return; }
await pause();   // crear el contexto WebGL ya es caro: pausa antes de los shaders

var PR = Math.min(window.devicePixelRatio || 1, C.render.maxPixelRatio);  // resolución del canvas
var MAXPT = 64;                                                            // tamaño máximo de punto (se consulta abajo)
// Precisión de los shaders: alta si el dispositivo la soporta
var PREC = 'precision ' + (gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision > 0 ? 'highp' : 'mediump') + ' float;\n';

function compile(type, src){
  var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  return s;
}
/* Crea un programa. Los atributos se fijan a las posiciones 0,1,2… en el orden de "attrs".
   Devuelve { p: programa, u(nombre): localización de un uniform (con caché) }.
   No comprueba aquí si ha compilado: preguntar el resultado (COMPILE_STATUS /
   LINK_STATUS) obliga a esperar a que termine la compilación, que es lo más lento
   del arranque. Se comprueba después en checkPrograms(), cuando los tres ya están
   en marcha y la GPU ha podido compilarlos a la vez. */
function program(vs, fs, attrs){
  var p = gl.createProgram();
  var v = compile(gl.VERTEX_SHADER, PREC + vs), f = compile(gl.FRAGMENT_SHADER, PREC + fs);
  gl.attachShader(p, v); gl.attachShader(p, f);
  attrs.forEach(function(a, i){ gl.bindAttribLocation(p, i, a); });
  gl.linkProgram(p);
  var cache = {};
  return { p: p, vs: v, fs: f, n: attrs.length, u: function(name){ if (!(name in cache)) cache[name] = gl.getUniformLocation(p, name); return cache[name]; } };
}
/* Espera a que los programas terminen de compilar y avisa si alguno falla.
   Con la extensión KHR_parallel_shader_compile (Chrome, Edge, Firefox…) el navegador
   compila en segundo plano y aquí solo preguntamos "¿ya está?" entre pausas, sin
   bloquear la página. Sin la extensión, la comprobación espera como antes. */
async function checkPrograms(list){
  var ext = gl.getExtension('KHR_parallel_shader_compile');
  if (ext){
    var pending = list.slice();
    while (pending.length){
      pending = pending.filter(function(pr){ return !gl.getProgramParameter(pr.p, ext.COMPLETION_STATUS_KHR); });
      if (pending.length) await pause();
    }
  }
  list.forEach(function(pr){
    if (gl.getProgramParameter(pr.p, gl.LINK_STATUS)) return;
    var log = gl.getShaderInfoLog(pr.vs) || gl.getShaderInfoLog(pr.fs) || gl.getProgramInfoLog(pr.p);
    throw new Error('[DEMA] Error en un shader: ' + log);
  });
}
// Activa los atributos 0..n-1 y desactiva el resto (evita errores al cambiar de programa)
function attribs(n){ for (var i = 0; i < 6; i++){ if (i < n) gl.enableVertexAttribArray(i); else gl.disableVertexAttribArray(i); } }

var NL = 16;   // número de luces puntuales que admite el shader LIT (ver §18 para su reparto)

/* ---------- Shader LIT: sólidos iluminados ----------
   Luz = ambiente + luna (azulada) + contraluz rojo + 16 luces puntuales.
   uTexMode = 1 → usa una textura proyectada desde arriba (suelo y tapa del núcleo).
   La niebla mezcla hacia uFog según la distancia a la cámara. */
var LIT = program(
  'attribute vec3 aPos; attribute vec3 aNor; attribute vec3 aCol; attribute float aEmi;\n' +
  'uniform mat4 uVP; uniform mat4 uModel;\n' +
  'varying vec3 vW; varying vec3 vN; varying vec3 vC; varying float vE;\n' +
  'void main(){ vec4 w = uModel * vec4(aPos,1.0); vW = w.xyz; vN = (uModel * vec4(aNor,0.0)).xyz; vC = aCol; vE = aEmi; gl_Position = uVP * w; }',

  'uniform vec3 uCam; uniform vec3 uFog; uniform vec2 uFogR;\n' +
  'uniform vec3 uLP[' + NL + ']; uniform vec3 uLC[' + NL + ']; uniform float uLR[' + NL + '];\n' +
  'uniform float uTexMode; uniform vec4 uTexRect; uniform float uTexEm; uniform sampler2D uTex;\n' +
  'varying vec3 vW; varying vec3 vN; varying vec3 vC; varying float vE;\n' +
  'void main(){\n' +
  '  vec3 base = vC; float em = vE;\n' +
  '  vec3 n = normalize(vN);\n' +
  '  if (uTexMode > 0.5){ vec2 uv = (vW.xz - uTexRect.xy) / uTexRect.z; base = texture2D(uTex, uv).rgb; em = 0.0; n = vec3(0.0,1.0,0.0); }\n' +
  /* luz ambiente + hemisférica */
  '  vec3 lit = vec3(0.13,0.12,0.14) + vec3(0.07,0.07,0.09)*(n.y*0.5+0.5);\n' +
  /* luna (azulada) */
  '  lit += vec3(0.42,0.47,0.58) * max(dot(n, normalize(vec3(-0.45,0.8,0.35))), 0.0);\n' +
  /* contraluz rojo */
  '  lit += vec3(0.42,0.08,0.08) * max(dot(n, normalize(vec3(0.6,0.25,-0.6))), 0.0);\n' +
  /* luces puntuales con caída cuadrática hasta su radio uLR */
  '  for (int i = 0; i < ' + NL + '; i++){ vec3 d = uLP[i] - vW; float dl = length(d); float at = max(0.0, 1.0 - dl / max(uLR[i], 0.001)); at *= at; lit += uLC[i] * at * (0.35 + 0.65*max(dot(n, d / max(dl,0.001)), 0.0)); }\n' +
  '  vec3 col = em > 0.5 ? base * em : base * lit;\n' +
  '  if (uTexMode > 0.5) col = base * (lit * 0.55 + uTexEm);\n' +
  '  float f = clamp((length(vW - uCam) - uFogR.x) / (uFogR.y - uFogR.x), 0.0, 1.0);\n' +
  '  gl_FragColor = vec4(mix(col, uFog, f), 1.0);\n' +
  '}', ['aPos','aNor','aCol','aEmi']);

/* ---------- Shader PTS: puntos brillantes ----------
   Cada punto: posición, color, tamaño (en unidades de mundo) y un valor aleatorio.
   El tamaño en píxeles se limita entre uMin y uMax.
   uBlink = 1 → parpadeo on/off (luces de azotea); si no, centelleo suave. */
var PTS = program(
  'attribute vec3 aPos; attribute vec3 aCol; attribute float aSize; attribute float aRnd;\n' +
  'uniform mat4 uVP; uniform float uScale; uniform float uMin; uniform float uMax; uniform float uTime; uniform float uBlink;\n' +
  'varying vec3 vC; varying float vA;\n' +
  'void main(){ gl_Position = uVP * vec4(aPos,1.0); gl_PointSize = clamp(aSize * uScale / max(gl_Position.w, 0.01), uMin, uMax);\n' +
  '  vC = aCol; vA = uBlink > 0.5 ? step(0.62, fract(uTime*0.55 + aRnd)) : 0.75 + 0.25*sin(uTime*(0.4+aRnd*1.6) + aRnd*40.0); }',
  'uniform float uOpacity; varying vec3 vC; varying float vA;\n' +
  'void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float a = pow(1.0 - r, 2.2) * 0.7 + smoothstep(0.35, 0.0, r) * 0.6;\n' +
  '  gl_FragColor = vec4(vC * a * vA * uOpacity, 0.0); }', ['aPos','aCol','aSize','aRnd']);

/* ---------- Shader BEAM: haces translúcidos ----------
   aT va de 0 (extremo brillante) a 1 (extremo que se desvanece). */
var BEAM = program(
  'attribute vec3 aPos; attribute float aT; uniform mat4 uVP; uniform mat4 uModel; varying float vT;\n' +
  'void main(){ vT = aT; gl_Position = uVP * uModel * vec4(aPos,1.0); }',
  'uniform vec3 uColor; uniform float uOpacity; uniform float uPow; varying float vT;\n' +
  'void main(){ float a = pow(clamp(1.0 - vT, 0.0, 1.0), uPow) * uOpacity; gl_FragColor = vec4(uColor * a, 0.0); }', ['aPos','aT']);
await checkPrograms([LIT, PTS, BEAM]);   // los tres shaders se compilan a la vez, sin bloquear

// Sube un array a la GPU
function buffer(arr, dynamic){ var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); return b; }
// Convierte un Geo en malla lista para dibujar ({ b: buffer, n: nº de vértices })
function mesh(geo){ var a = new Float32Array(geo.d); return { b: buffer(a), n: a.length / 10 }; }

// Mallas unitarias para los haces: cono (vértice arriba), disco y cilindro (de y=0 a y=1)
function beamMesh(kind){
  var d = [], n = 28, k, a0, a1;
  for (k = 0; k < n; k++){ a0 = k/n*TAU; a1 = (k+1)/n*TAU;
    if (kind === 'cone') d.push(0,0,0,0, Math.cos(a0),-1,Math.sin(a0),1, Math.cos(a1),-1,Math.sin(a1),1);
    else if (kind === 'disc') d.push(0,0,0,0, Math.cos(a0),0,Math.sin(a0),1, Math.cos(a1),0,Math.sin(a1),1);
    else d.push(Math.cos(a0),0,Math.sin(a0),0, Math.cos(a1),0,Math.sin(a1),0, Math.cos(a1),1,Math.sin(a1),1,
                Math.cos(a0),0,Math.sin(a0),0, Math.cos(a1),1,Math.sin(a1),1, Math.cos(a0),1,Math.sin(a0),1);
  }
  var arr = new Float32Array(d); return { b: buffer(arr), n: arr.length / 4 };
}
MAXPT = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1] || 64;
var CONE = beamMesh('cone'), DISC = beamMesh('disc'), CYL = beamMesh('cyl');

// Nube de puntos: 8 números por punto (pos 3, color 3, tamaño 1, aleatorio 1)
function Points(){ this.d = []; }
Points.prototype.add = function(x,y,z,c,size,k){ k = k == null ? 1 : k; this.d.push(x,y,z,c[0]*k,c[1]*k,c[2]*k,size,rand()); };
function pointsBuf(p, dynamic){ var a = new Float32Array(p.d); return { b: buffer(a, dynamic), n: a.length / 8, arr: a }; }

/* ---------- Texturas dibujadas con <canvas> 2D ---------- */
function texture(cv){
  var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  gl.generateMipmap(gl.TEXTURE_2D);   // requiere tamaño potencia de 2 (512, 1024, 2048…)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  var ext = gl.getExtension('EXT_texture_filter_anisotropic');   // suelo más nítido en ángulo
  if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  return t;
}

/* Textura del suelo (2048×2048 cubriendo 140×140 unidades).
   Píxel (x, y) del canvas ↔ punto (x, z) del mundo. Aquí se dibujan:
   Trench con motas amarillas, el suelo de la ciudad, guías de calles,
   los anillos exteriores blanco y rojo, y el camino desde la grieta. */
async function groundCanvas(){   // async: se pausa entre las dos tandas de motas (son 16.500 rectángulos)
  var SZ = 2048, W = 70, k = SZ / 2 / W, cx = SZ / 2, cv = document.createElement('canvas'); cv.width = cv.height = SZ;
  var g = cv.getContext('2d'), i, r, a, q;
  function P(r, a){ return [cx + Math.cos(a)*r*k, cx + Math.sin(a)*r*k]; }
  // Trench (exterior)
  var gr = g.createRadialGradient(cx,cx,R_WALL*k, cx,cx,W*k);
  gr.addColorStop(0,'#1a180e'); gr.addColorStop(.45,'#0c0b07'); gr.addColorStop(1,'#050505');
  g.fillStyle = gr; g.fillRect(0,0,SZ,SZ);
  /* Las motas se agrupan por color y transparencia (8 niveles) y se dibujan por
     grupos: así fillStyle (que el navegador tiene que interpretar como texto)
     se cambia 16 veces en lugar de 16.500. El aspecto es el mismo y la textura
     se genera varias veces más rápido. Se mantiene el orden de rand() para que
     el decorado salga igual. */
  var LV = 8, motes = [];
  function bucket(list, idx, x, y, w, h){ (list[idx] || (list[idx] = [])).push(x, y, w, h); }
  function drawBuckets(list, style){
    for (var b = 0; b < list.length; b++){ var L = list[b]; if (!L) continue; g.fillStyle = style(b); for (var n = 0; n < L.length; n += 4) g.fillRect(L[n], L[n+1], L[n+2], L[n+3]); }
  }
  for (i = 0; i < 4500; i++){ r = R_WALL + 2 + Math.pow(rand(), .8) * (W - R_WALL - 4); a = rand()*TAU; q = P(r,a);
    var yel = rand() < .5, lv = Math.min(LV - 1, Math.floor(rand() * LV));
    bucket(motes, (yel ? 0 : LV) + lv, q[0], q[1], 2 + rand()*3, 2 + rand()*3); }
  drawBuckets(motes, function(b){ var al = .05 + ((b % LV) + .5) / LV * .13; return b < LV ? css(RGB.yellow, al) : 'rgba(120,110,60,' + al + ')'; });
  await pause();
  // Suelo de la ciudad
  gr = g.createRadialGradient(cx,cx,0,cx,cx,R_WALL*k);
  gr.addColorStop(0,'#2a2323'); gr.addColorStop(.5,'#1a1616'); gr.addColorStop(1,'#121010');
  g.fillStyle = gr; g.beginPath(); g.arc(cx,cx,R_WALL*k,0,TAU); g.fill();
  var specks = [];
  for (i = 0; i < 12000; i++){ r = Math.sqrt(rand()) * R_WALL; a = rand()*TAU; q = P(r,a); bucket(specks, Math.min(LV - 1, Math.floor(rand() * LV)), q[0], q[1], 2, 2); }
  await pause();
  drawBuckets(specks, function(b){ return 'rgba(255,255,255,' + ((b + .5) / LV * .04) + ')'; });
  // Líneas guía por el centro de cada anillo (las "calles")
  g.strokeStyle = css(RGB.white, .07); g.lineWidth = 2;
  for (i = 0; i < NR; i++){ g.beginPath(); g.arc(cx,cx,(B[i]+B[i+1])/2*k,0,TAU); g.stroke(); }
  g.strokeStyle = css(RGB.white, .12); g.lineWidth = 2.5; g.beginPath(); g.arc(cx,cx,(B[0]-.6)*k,0,TAU); g.stroke();
  // Anillos exteriores: blanco grueso + rojo fino (como la referencia)
  g.strokeStyle = css(RGB.white, .55); g.lineWidth = 1.1*k; g.beginPath(); g.arc(cx,cx,(R_WALL+2.1)*k,0,TAU); g.stroke();
  g.strokeStyle = css(RGB.red, .95); g.lineWidth = .28*k; g.beginPath(); g.arc(cx,cx,(R_WALL+4.6)*k,0,TAU); g.stroke();
  g.strokeStyle = css(RGB.red, .3); g.lineWidth = 2; g.beginPath(); g.arc(cx,cx,(R_WALL+5.6)*k,0,TAU); g.stroke();
  // Camino discontinuo desde la grieta hacia Trench + marca amarilla
  g.strokeStyle = css(RGB.yellow, .55); g.lineWidth = 3; g.setLineDash([14,18]);
  g.beginPath(); var s0 = P(R_WALL+.8, GAP_A), s1 = P(R_WALL+16, GAP_A); g.moveTo(s0[0], s0[1]); g.lineTo(s1[0], s1[1]); g.stroke(); g.setLineDash([]);
  g.strokeStyle = css(RGB.yellow, .9); g.lineWidth = .3*k; g.beginPath(); g.arc(cx,cx,(R_WALL+1)*k, GAP_A-.1, GAP_A+.1); g.stroke();
  return cv;
}

// Textura de la tapa del núcleo: disco blanco con "DEMA / CORE"
// Usa las fuentes de tus tokens (FONT_DISPLAY para DEMA, FONT_BODY para CORE), leídas en readTokens()
var coreCv = document.createElement('canvas'); coreCv.width = coreCv.height = 512;
function drawCore(){
  var g = coreCv.getContext('2d'); g.clearRect(0,0,512,512);
  g.fillStyle = '#050505'; g.fillRect(0,0,512,512);
  g.fillStyle = css(RGB.white); g.beginPath(); g.arc(256,256,226,0,TAU); g.fill();
  g.strokeStyle = '#050505'; g.lineWidth = 6; g.beginPath(); g.arc(256,256,200,0,TAU); g.stroke();
  g.fillStyle = '#050505'; g.textAlign = 'center';
  g.font = '400 96px ' + FONT_DISPLAY; g.fillText('DEMA', 256, 285);
  g.font = '900 26px ' + FONT_BODY; g.fillText('C O R E', 256, 336);
}
drawCore();
await pause();
// Dibujar el suelo y subirlo a la GPU (con sus mipmaps) son pasos pesados: van separados
var groundCv = await groundCanvas();
await pause();
var groundTex = texture(groundCv);
await pause();
var coreTex = texture(coreCv);
// Cuando terminen de cargar las fuentes, redibujamos la tapa con la tipografía buena
if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){
  drawCore(); gl.bindTexture(gl.TEXTURE_2D, coreTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, coreCv); gl.generateMipmap(gl.TEXTURE_2D);
});

/* =====================================================================
   §8  ESCENA FIJA (no cambia con el laberinto)
   ===================================================================== */
var I4 = m4.ident();
var towers = [];                                     // datos de cada torre (posición, color, etiqueta…)
var staticGeo = new Geo(), staticPts = new Points();
function scale3(c, k){ return [c[0]*k, c[1]*k, c[2]*k]; }

(function buildStatic(){
  var g = staticGeo, dark = [.13,.115,.115], darker = [.09,.08,.08], wallC = [.15,.13,.13];

  // Plano enorme bajo todo (más allá del disco texturizado)
  g.quad([-450,-.03,-450],[450,-.03,-450],[450,-.03,450],[-450,-.03,450],[0,1,0],[.012,.012,.012],0);

  // Muralla exterior: 240 bloques alrededor, saltando los que caen en la grieta.
  // Cada bloque lleva encima una franja roja emisiva; cada 12 hay un contrafuerte.
  var SEG = 240, segLen = TAU * R_WALL / SEG * 1.06, a, i;
  for (i = 0; i < SEG; i++){
    a = (i + .5) / SEG * TAU;
    if (angDist(a, GAP_A) < GAP_HALF + .004) continue;
    var x = Math.cos(a) * R_WALL, z = Math.sin(a) * R_WALL, rot = a + Math.PI / 2;
    g.box(x, 0, z, segLen, WALL_H, .9, rot, wallC, 0);
    g.box(x, WALL_H, z, segLen, .08, .16, rot, scale3(RGB.red, 1.7), 1);
    if (i % 12 === 6 && angDist(a, GAP_A) > GAP_HALF + .06) g.box(Math.cos(a)*(R_WALL+.35), 0, Math.sin(a)*(R_WALL+.35), .9, WALL_H + 1.1, 1.5, rot, [.17,.15,.15], 0);
  }

  // Postes amarillos a los lados de la grieta
  [-1, 1].forEach(function(s){ var pa = GAP_A + s * (GAP_HALF + .01);
    g.prism(Math.cos(pa)*R_WALL, 0, Math.sin(pa)*R_WALL, .14, .14, WALL_H + 1.6, 8, scale3(RGB.yellow, 1.9), 1); });

  // Núcleo DEMA: plaza, torre blanca y franjas rojas verticales
  g.prism(0, 0, 0, 4.45, 4.3, .14, 64, [.17,.15,.15], 0);
  g.prism(0, 0, 0, 2.15, 1.7, CORE_H, 40, [.88,.86,.82], 0, false);
  for (i = 0; i < 8; i++){ a = i / 8 * TAU; g.box(Math.cos(a)*1.9, 1.2, Math.sin(a)*1.9, .07, CORE_H * .78, .07, a, scale3(RGB.red, 1.5), 1); }

  // Torres de los obispos (en los nodos de la frontera "towerRing")
  BISHOPS.forEach(function(b, idx){
    var ta = TOWER_ANG(idx), tx = Math.cos(ta) * R_TOWER, tz = Math.sin(ta) * R_TOWER, col = RGB[b.c];
    var h = 7.2 + (idx === 0 ? 2.6 : 0) + rand() * 1.6;   // la 01 (Nico) es la más alta
    var emc = scale3(col, 1.4);
    g.prism(tx, 0, tz, 1.35, 1.2, .6, 8, darker, 0);       // base
    g.prism(tx, .6, tz, .8, .44, h, 6, dark, 0);           // fuste
    g.prism(tx, .6 + h, tz, .5, .88, .55, 6, dark, 0);     // corona
    g.prism(tx, 1.15 + h, tz, .18, 0, 2.1, 6, dark, 0);    // aguja
    g.torus(tx, .6 + h + .1, tz, 1.1, .05, 40, 5, emc, 1.6); // aro brillante arriba
    g.torus(tx, .08, tz, 1.75, .035, 48, 4, emc, 1.2);       // aro en el suelo
    for (var s = 0; s < 3; s++){ var sa = s / 3 * TAU + ta; g.box(tx + Math.cos(sa)*.6, .6 + h*.14, tz + Math.sin(sa)*.6, .06, h*.72, .06, sa, emc, 1.3); }
    towers.push({ i: idx, x: tx, z: tz, h: h, a: ta, col: col, top: [tx, 1.6 + h, tz], label: null, sel: 0 });
  });

  // Flores amarillas de Trench (puntos fuera de la muralla)
  for (i = 0; i < 1000; i++){ var r = R_WALL + 6 + Math.pow(rand(), .7) * 34; a = rand() * TAU; staticPts.add(Math.cos(a)*r, .08, Math.sin(a)*r, RGB.yellow, .12, .25 + rand()*.6); }
})();
await pause();   // geometría de la escena fija calculada: pausa antes de subirla a la GPU

var staticMesh = mesh(staticGeo);
var groundGeo = new Geo(); groundGeo.disc(0, 0, 0, 70, 128, [1,1,1], 0); var groundMesh = mesh(groundGeo);
var capGeo = new Geo(); capGeo.disc(0, CORE_H + .01, 0, 1.7, 64, [1,1,1], 0); var capMesh = mesh(capGeo);
// Aros que giran sobre el núcleo
var haloA = new Geo(); haloA.torus(0, 0, 0, 2.7, .05, 96, 5, [1.6,1.6,1.6], 1.4); var haloAMesh = mesh(haloA);
var haloB = new Geo(); haloB.torus(0, 0, 0, 3.3, .03, 96, 4, scale3(RGB.red, 1.8), 1.2); var haloBMesh = mesh(haloB);
// Jugador (esfera amarilla)
var orbGeo = new Geo(); orbGeo.sphere(.27, 12, 18, scale3(RGB.yellow, 2), 1.3); var orbMesh = mesh(orbGeo);
// Cinta (octaedro amarillo que gira)
var keyGeo = new Geo(); (function(){
  var c = scale3(RGB.yellow, 1.8), s = .38, t = [0,s,0], bt = [0,-s,0], q = [[s,0,0],[0,0,s],[-s,0,0],[0,0,-s]];
  for (var i = 0; i < 4; i++){ var a = q[i], b = q[(i+1)%4]; keyGeo.tri(t, a, b, [0,1,0], c, 1.2); keyGeo.tri(bt, b, a, [0,-1,0], c, 1.2); }
})(); var keyMesh = mesh(keyGeo);
// Barrera roja que tapa la grieta (caja unitaria que se escala al dibujar)
var barGeo = new Geo(); barGeo.box(0, 0, 0, 1, 1, 1, 0, scale3(RGB.red, 1.6), 1); var barMesh = mesh(barGeo);
var staticPtsBuf = pointsBuf(staticPts);
await pause();

// Ceniza que cae (se actualiza cada frame en §18)
var ASH = reduceMotion ? Math.round(C.render.ashParticles / 3) : C.render.ashParticles, ashP = new Points(), ashVel = new Float32Array(ASH);
for (var ai = 0; ai < ASH; ai++){ var ar = Math.sqrt(rand()) * 48, aa = rand() * TAU, av = .25 + rand() * .3; ashP.add(Math.cos(aa)*ar, rand()*32, Math.sin(aa)*ar, [av, av*.92, av*.9], .05, 1); ashVel[ai] = .35 + rand() * .9; }
var ashBuf = pointsBuf(ashP, true);

// Halos dinámicos: se rellenan de nuevo en cada frame.
// glow*()    → respetan la profundidad (los tapan los edificios)
// glowTop*() → siempre visibles (jugador y su estela)
var GLOW_MAX = 200, glowArr = new Float32Array(GLOW_MAX * 8), glowBuf = buffer(glowArr, true), glowN = 0;
var topArr = new Float32Array(GLOW_MAX * 8), topBuf = buffer(topArr, true), topN = 0;
function glow(x,y,z,c,size,k){ if (glowN >= GLOW_MAX) return; var o = glowN++ * 8; glowArr[o]=x; glowArr[o+1]=y; glowArr[o+2]=z; glowArr[o+3]=c[0]*k; glowArr[o+4]=c[1]*k; glowArr[o+5]=c[2]*k; glowArr[o+6]=size; glowArr[o+7]=.5; }
function glowTop(x,y,z,c,size,k){ if (topN >= GLOW_MAX) return; var o = topN++ * 8; topArr[o]=x; topArr[o+1]=y; topArr[o+2]=z; topArr[o+3]=c[0]*k; topArr[o+4]=c[1]*k; topArr[o+5]=c[2]*k; topArr[o+6]=size; topArr[o+7]=.5; }
await pause();   // escena fija terminada: pausa antes de construir la ciudad

/* =====================================================================
   §9  CIUDAD-LABERINTO
   Convierte el laberinto en edificios. Cada muro cerrado se trocea en
   bloques de ~1.25 unidades con alturas variables (skyline más alto
   hacia el centro). También genera:
     segs     → segmentos de colisión [x1, z1, x2, z2]
     wallsMap → muros para el minimapa (con las celdas a las que pertenecen)
   ===================================================================== */
var maze, segs = [], wallsMap = [], cityMesh = null, cityPts = null, roofPts = null, lampPts = null;

function buildCity(seed){
  maze = makeMaze(seed);
  segs = []; wallsMap = [];
  var g = new Geo(), wp = new Points(), rp = new Points(), lp = new Points(), nodes = {};
  var warm = [1, .89, .72], red = RGB.red, cold = [.62, .85, .93];

  // Altura base según la distancia al centro
  function hFor(r){ var t = 1 - (r - B[0]) / (R_WALL - B[0]); return C.city.buildingMinHeight + t * t * C.city.buildingExtraHeight; }

  // Un tramo recto de muro: lo trocea en edificios y añade ventanas
  function wallPiece(x1, z1, x2, z2){
    var dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz), n = Math.max(1, Math.round(L / 1.25)), rot = Math.atan2(dz, dx);
    segs.push([x1, z1, x2, z2]);
    for (var k = 0; k < n; k++){
      var t = (k + .5) / n, cx = x1 + dx * t, cz = z1 + dz * t, cr = Math.hypot(cx, cz);
      var h = hFor(cr) * (.7 + rand() * .55); if (rand() < .07) h += 1.4 + rand() * 1.8;   // algún rascacielos
      var v = .085 + rand() * .07;
      g.box(cx, 0, cz, L / n + .04, h, .9, rot, [v*1.05, v*.95, v*.95], 0);
      // Ventanas en las dos caras largas: cálidas, algunas rojas y algunas frías
      var nw = Math.floor(h * 1.6 * rand()) + 1;
      for (var w = 0; w < nw; w++){
        var side = rand() < .5 ? 1 : -1, along = (rand() - .5) * (L / n) * .8, y = .25 + rand() * (h - .4);
        var px = cx + Math.cos(rot) * along - Math.sin(rot) * .47 * side, pz = cz + Math.sin(rot) * along + Math.cos(rot) * .47 * side;
        var pk = rand(); wp.add(px, y, pz, pk < .13 ? red : pk < .22 ? cold : warm, .08, .3 + rand() * .6);
      }
      if (h > 4.2) rp.add(cx, h + .08, cz, scale3(red, 1.7), .2, 1);   // luz roja de azotea
    }
  }
  // Muro en arco (frontera entre anillos). render=false → solo colisión (muralla exterior)
  function arcWall(r, a0, a1, cells, render){
    var L = r * (a1 - a0), n = Math.max(1, Math.round(L / 1.25));
    for (var k = 0; k < n; k++){
      var b0 = a0 + (a1 - a0) * k / n, b1 = a0 + (a1 - a0) * (k + 1) / n;
      var x1 = Math.cos(b0)*r, z1 = Math.sin(b0)*r, x2 = Math.cos(b1)*r, z2 = Math.sin(b1)*r;
      if (render) wallPiece(x1, z1, x2, z2); else segs.push([x1, z1, x2, z2]);
    }
    wallsMap.push({ kind: 'arc', r: r, a0: a0, a1: a1, cells: cells });
  }
  // Muro radial (entre dos sectores del mismo anillo)
  function radWall(a, r0, r1, cells){
    var c = Math.cos(a), s = Math.sin(a);
    wallPiece(c*r0, s*r0, c*r1, s*r1);
    wallsMap.push({ kind: 'rad', a: a, r0: r0, r1: r1, cells: cells });
  }

  var i, j, c;
  // 1) Borde de la plaza central: cerrado salvo en la entrada
  for (j = 0; j < S[0]; j++) if (cid(0, j) !== ENTRY) arcWall(B[0], secA(0, j), secA(0, j + 1), [cid(0, j)], true);
  // 2) Fronteras entre anillos: muro donde la celda y su "padre" no están conectados
  for (i = 1; i < NR; i++) for (j = 0; j < S[i]; j++){
    c = cid(i, j); var p = cid(i - 1, Math.floor(j * S[i-1] / S[i]));
    if (!maze.pass.has(pkey(c, p))) arcWall(B[i], secA(i, j), secA(i, j + 1), [c, p], true);
  }
  // 3) Muralla exterior (solo colisión; el dibujo es parte de la escena fija). Sin muro en la grieta.
  for (j = 0; j < S[NR-1]; j++) if (cid(NR-1, j) !== EXIT) arcWall(B[NR] - .02, secA(NR-1, j), secA(NR-1, j + 1), [cid(NR-1, j)], false);
  // 4) Muros radiales entre sectores vecinos no conectados
  for (i = 0; i < NR; i++) for (j = 0; j < S[i]; j++){
    c = cid(i, j); var n2 = cid(i, j + 1);
    if (!maze.pass.has(pkey(c, n2))) radWall(secA(i, j + 1), B[i], i === NR - 1 ? B[NR] - .45 : B[i+1], [c, n2]);
  }
  // 5) Pilares en los extremos de los muros para cerrar las esquinas
  segs.slice().forEach(function(sg){
    [[sg[0], sg[1]], [sg[2], sg[3]]].forEach(function(pt){
      var key = pt[0].toFixed(1) + ',' + pt[1].toFixed(1); if (nodes[key]) return; nodes[key] = 1;
      var r = Math.hypot(pt[0], pt[1]); if (r > R_WALL - .6) return;
      var v = .1 + rand() * .05; g.box(pt[0], 0, pt[1], .95, hFor(r) * (.8 + rand() * .5), .95, Math.atan2(pt[1], pt[0]), [v, v*.92, v*.92], 0);
    });
  });
  // 6) Farolas: un charco de luz cálida en el centro de cada celda
  for (c = 0; c < NC; c++){ var cc = cellCenter(c); lp.add(cc[0], .12, cc[1], [1, .78, .5], .7, .35); }

  // Liberar los buffers del laberinto anterior y subir los nuevos
  if (cityMesh){ gl.deleteBuffer(cityMesh.b); gl.deleteBuffer(cityPts.b); gl.deleteBuffer(roofPts.b); gl.deleteBuffer(lampPts.b); }
  cityMesh = mesh(g); cityPts = pointsBuf(wp); roofPts = pointsBuf(rp); lampPts = pointsBuf(lp);
}

// Semilla del laberinto: distinta en cada visita (en modo debug se puede fijar con ?debug&seed=42)
var mazeSeed = (Date.now() ^ 0x5bd1e995) >>> 0;
if (DEBUG && /seed=(\d+)/.test(location.search)) mazeSeed = +RegExp.$1;
buildCity(mazeSeed);
await pause();   // ciudad lista: pausa antes de preparar la interfaz y los eventos

/* =====================================================================
   §10 ESTADO GLOBAL
   ===================================================================== */
var W = 1, H = 1, isMobile = false, FOV = C.camera.fovDesktop;
var mode = 'overview';
var selected = -1, hovered = -1;           // torre seleccionada / bajo el ratón (-1 = ninguna)
var userTheta = .42, userPhi = 0;          // giro (horizontal) y ajuste vertical de la cámara por el usuario
var thetaGoal = null;                      // si no es null, la cámara gira suavemente hasta este ángulo
// Cámara: objetivo (tx,ty,tz), distancia, inclinación y desplazamiento en pantalla
var cam = { tx: 0, ty: 2, tz: 0, radius: 110, phi: .95, offX: .2, offY: 0 };
var camPos = [0, 50, 100];
var par = { x: 0, y: 0, tx: 0, ty: 0 };    // parallax con el ratón
var sp = 0;                                // progreso de scroll suavizado (0 → 1)
var keys = {};                             // teclas pulsadas (por e.code)
var joy = { x: 0, y: 0, fast: false };     // joystick táctil: x/y de -1 a 1; fast = empujado hasta el borde
var rotBtn = 0;                            // botones de giro en móvil (-1, 0, 1)
var runOn = false;                         // botón CORRER en móvil
var VP = new Float32Array(16), PROJ = new Float32Array(16), VIEW = new Float32Array(16), MODEL = new Float32Array(16);
// Color de fondo/niebla: normal, alarma (rojizo) y libertad (amarillento)
var fogCol = [.024, .016, .016], FOG_BASE = [.024, .016, .016], FOG_NEAR = [.11, .016, .016], FOG_FREE = [.07, .062, .03];

// Focos que patrullan (copiados de config.js; x, z y src se calculan cada frame)
var patrols = C.game.patrols.map(function(p){ return { ring: p.ring, a: p.a, w: p.w, ph: p.ph, x: 0, z: 0, src: 0 }; });

// Estado de la partida
var game = {
  t: 0,                         // tiempo de partida (s)
  have: 0, got: [false, false, false], keyPos: [],   // cintas
  unlocked: false, bar: 1,      // grieta abierta / altura de la barrera (1 = arriba, 0 = escondida)
  caught: 0, invul: 0, detect: 0,                    // detecciones, gracia, tiempo bajo un foco
  x: 0, z: 0, vx: 0, vz: 0,     // posición y velocidad del jugador
  cpx: 0, cpz: 0,               // último punto de control
  visited: new Uint8Array(NC),  // celdas descubiertas (minimapa)
  trail: [], won: false
};
// Punto de salida: plaza central, frente a la entrada del laberinto
var START_A = secA(0, .5), START = [Math.cos(START_A) * 3.3, Math.sin(START_A) * 3.3];

// Reinicia la partida. newMaze = true → genera otro laberinto
function resetGame(newMaze){
  if (newMaze){ mazeSeed = (mazeSeed * 1664525 + 1013904223) >>> 0; buildCity(mazeSeed); }
  game.t = 0; game.have = 0; game.got = [false, false, false]; game.unlocked = false; game.bar = 1; game.caught = 0;
  game.invul = C.game.invulnAtStart; game.detect = 0;
  game.x = START[0]; game.z = START[1]; game.vx = game.vz = 0; game.cpx = game.x; game.cpz = game.z; game.won = false;
  game.visited = new Uint8Array(NC); game.trail = [];
  game.keyPos = maze.keys.map(function(c){ var cc = cellCenter(c); return [cc[0], cc[1]]; });
  // Cámara detrás del jugador, mirando hacia el núcleo
  userTheta = Math.atan2(Math.cos(START_A), Math.sin(START_A)); thetaGoal = null; userPhi = 0;
  updateHud(true);
}

/* =====================================================================
   §11 TORRES Y PANEL DE DISTRITO
   ===================================================================== */
var pName = $('#pName'), pBishop = $('#pBishop'), pStatus = $('#pStatus'), pSector = $('#pSector'), pNote = $('#pNote'), panel = $('#panel');
var labelsEl = $('#labels');

// Crea la etiqueta HTML circular de cada torre
towers.forEach(function(t, i){
  var b = BISHOPS[i], el = document.createElement('button');
  el.className = 'tl c' + b.c.charAt(0).toUpperCase() + b.c.slice(1); el.innerHTML = b.id + '<em>' + b.name + '</em>'; el.setAttribute('aria-label', 'Torre ' + b.id + ', obispo ' + b.name);
  el.addEventListener('click', function(e){ e.stopPropagation(); select(i); });
  el.addEventListener('mouseenter', function(){ setHover(i); }); el.addEventListener('mouseleave', function(){ setHover(-1); });
  labelsEl.appendChild(el); t.label = el;
});

function inGame(){ return mode === 'brief' || mode === 'play' || mode === 'won'; }
function setHover(i){ hovered = i; towers.forEach(function(t, k){ t.label.classList.toggle('hover', k === i); }); canvas.classList.toggle('hovering', i >= 0); }

// Selecciona una torre: la cámara vuela hasta ella y el panel muestra sus datos
function select(i){
  if (inGame()) return;
  selected = i; mode = 'focus';
  var t = towers[i], b = BISHOPS[i];
  thetaGoal = Math.atan2(Math.cos(t.a), Math.sin(t.a)) + .38;   // mirar la torre desde fuera, un poco en diagonal
  body.classList.add('focus', 'hasSel');
  towers.forEach(function(tt, k){ tt.label.classList.toggle('active', k === i); });
  panel.style.setProperty('--pc', 'var(--' + b.c + ')');
  pName.textContent = 'TORRE ' + b.id + ' — ' + b.name;
  pBishop.textContent = b.name; pStatus.textContent = b.status;
  pSector.textContent = b.id + ' · ' + String(Math.round((t.a * 180 / Math.PI + 450) % 360)).padStart(3, '0') + '°';
  pNote.textContent = b.note;
}
function deselect(){
  if (mode !== 'focus') return;
  selected = -1; mode = 'overview'; thetaGoal = null;
  body.classList.remove('focus', 'hasSel');
  towers.forEach(function(t){ t.label.classList.remove('active'); });
  panel.style.removeProperty('--pc'); pName.textContent = 'SELECCIONA UNA TORRE';
}
api.select = select;
$('#pBack').addEventListener('click', deselect);
$('#pPrev').addEventListener('click', function(){ select((selected + BISHOPS.length - 1) % BISHOPS.length); });
$('#pNext').addEventListener('click', function(){ select((selected + 1) % BISHOPS.length); });

/* =====================================================================
   §12 FLUJO DEL JUEGO
   openBrief() → instrucciones · startPlay() → partida · winGame() → victoria
   abortGame() vuelve a la portada desde cualquier fase.
   ===================================================================== */
var msgEl = $('#msg'), msgT = 0;
// Muestra un mensaje temporal (rojo si red = true)
function say(text, red){ msgEl.textContent = text; msgEl.classList.toggle('red', !!red); msgEl.classList.add('show'); msgT = 2.8; }

/* Coloca el hero justo en lo alto de la pantalla antes de bloquear el scroll.
   · Se calcula la posición exacta en vez de usar scrollIntoView: con el .stage
     sticky, en móvil scrollIntoView se quedaba corto o se pasaba, y los
     controles táctiles quedaban fuera de la pantalla.
   · 'instant' porque si la página usa scroll-behavior: smooth, el bloqueo de
     scroll (demaLocked) cortaría la animación a mitad.
   · stage.scrollTop = 0: el .stage tiene overflow hidden, pero el navegador
     puede desplazarlo por dentro (al enfocar un botón, por ejemplo). */
function showHeroFull(){
  var top = hero.getBoundingClientRect().top + window.pageYOffset;
  window.scrollTo({ top: top, behavior: 'instant' });
  if (Math.abs(hero.getBoundingClientRect().top) > 2) hero.scrollIntoView({ block: 'start', behavior: 'instant' });   // por si tu página usa otro contenedor de scroll
  stage.scrollTop = 0;
}

function openBrief(){
  if (inGame()) return;
  deselect(); mode = 'brief';
  showHeroFull();
  document.documentElement.classList.add('demaLocked');      // bloquea el scroll de la página
  body.classList.add('game', 'brief'); body.classList.remove('won', 'play', 'near', 'caught');
  resetGame(false);
  setTimeout(function(){ $('#btnStart').focus({ preventScroll: true }); }, 50);
}
function startPlay(){
  if (mode !== 'brief') return;
  mode = 'play'; body.classList.remove('brief'); body.classList.add('play');
  canvas.focus({ preventScroll: true });
  say('ENCUENTRA LAS 3 CINTAS AMARILLAS');
}
function abortGame(){
  if (!inGame()) return;
  mode = 'overview';
  body.classList.remove('game', 'brief', 'play', 'won', 'near', 'caught');
  joyEnd(); rotBtn = 0;
  document.documentElement.classList.remove('demaLocked');
  userTheta = .42; msgEl.classList.remove('show');
}
function winGame(){
  mode = 'won'; game.won = true;
  body.classList.remove('play', 'near'); body.classList.add('won');
  // Mejor tiempo guardado en el navegador (si localStorage está disponible)
  var best = null; try { best = +localStorage.getItem('dema-best') || null; } catch (e) {}
  if (!best || game.t < best){ best = game.t; try { localStorage.setItem('dema-best', String(best)); } catch (e) {} }
  $('#winTime').textContent = fmt(game.t); $('#winBest').textContent = fmt(best); $('#winCaught').textContent = game.caught;
}

// Botones
document.querySelectorAll('[data-escape]').forEach(function(b){ b.addEventListener('click', openBrief); });
document.querySelectorAll('[data-abort]').forEach(function(b){ b.addEventListener('click', abortGame); });
$('#btnStart').addEventListener('click', startPlay);
$('#btnNew').addEventListener('click', function(){ body.classList.remove('won'); resetGame(true); mode = 'brief'; body.classList.add('brief'); });
/* ---------- Controles táctiles ----------
   1) Detección: si el dispositivo es táctil, .demaHero recibe la clase .touch
      (eso muestra el joystick y los botones durante la partida, ver CSS §8).
   2) Joystick: cada dedo tiene su propio pointerId, así puedes mover con el pulgar
      izquierdo y girar la cámara arrastrando con el derecho a la vez.
   3) Botones: ⟲ ⟳ giran mientras se mantienen pulsados; CORRER se activa/desactiva. */
function setTouch(on){ body.classList.toggle('touch', !!on); }
setTouch(matchMedia('(pointer: coarse)').matches);
// Si alguien toca la pantalla en un portátil táctil, también activamos los controles
window.addEventListener('pointerdown', function(e){ if (e.pointerType === 'touch') setTouch(true); }, { passive: true });

var joyEl = $('#joy'), joyKnob = $('#joyKnob'), joyId = null;
var JOY_DEAD = .15;     // zona muerta (fracción del radio) para que no se mueva solo
var JOY_FAST = .92;     // a partir de aquí (casi en el borde) el jugador corre
function joyRadius(){ return joyEl.clientWidth / 2 - 14; }   // recorrido máximo del mando en px
function joyUpdate(e){
  var r = joyEl.getBoundingClientRect(), R = joyRadius();
  var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy);
  if (d > R){ dx *= R / d; dy *= R / d; d = R; }              // el mando no sale del aro
  joyKnob.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
  var m = d / R;
  if (m < JOY_DEAD){ joy.x = joy.y = 0; }
  else {
    // reescalamos para que justo fuera de la zona muerta empiece en 0 (movimiento suave)
    var k = (m - JOY_DEAD) / (1 - JOY_DEAD) / m;
    joy.x = dx / R * k; joy.y = -dy / R * k;                   // y de pantalla hacia arriba = avanzar
  }
  joy.fast = m > JOY_FAST;
  joyEl.classList.toggle('fast', joy.fast || runOn);
}
function joyEnd(){
  joyId = null; joy.x = joy.y = 0; joy.fast = false;
  joyKnob.style.transform = '';                                // vuelve al centro con transición
  joyEl.classList.remove('on', 'fast');
}
joyEl.addEventListener('pointerdown', function(e){
  if (joyId !== null) return;
  e.preventDefault(); joyId = e.pointerId;
  try { joyEl.setPointerCapture(e.pointerId); } catch (er) {}
  joyEl.classList.add('on'); joyUpdate(e);
  hideTouchHint();
});
joyEl.addEventListener('pointermove', function(e){ if (e.pointerId === joyId) joyUpdate(e); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function(ev){
  joyEl.addEventListener(ev, function(e){ if (e.pointerId === joyId) joyEnd(); });
});

// Botones de giro: giran mientras se mantienen pulsados
function holdRot(el, dir){
  el.addEventListener('pointerdown', function(e){ e.preventDefault(); rotBtn = dir; });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function(ev){ el.addEventListener(ev, function(){ rotBtn = 0; }); });
}
holdRot($('#rotL'), 1); holdRot($('#rotR'), -1);

// Botón CORRER: interruptor
var runEl = $('#btnRun');
runEl.addEventListener('click', function(){
  runOn = !runOn; runEl.classList.toggle('on', runOn); runEl.setAttribute('aria-pressed', runOn);
  joyEl.classList.toggle('fast', runOn || joy.fast);
});

// La ayuda táctil desaparece la primera vez que se usa el joystick
var touchHint = $('.touchHint');
function hideTouchHint(){ if (touchHint) touchHint.classList.add('hide'); }

// Vibración corta (solo Android; en iOS no hace nada)
function buzz(pattern){ if (navigator.vibrate && body.classList.contains('touch')) try { navigator.vibrate(pattern); } catch (e) {} }

// HUD
function fmt(t){ var m = Math.floor(t / 60), s = Math.floor(t % 60); return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0'); }
var pipsEl = $('#pips').children, timeEl = $('#time'), gapEl = $('#gapState'), caughtEl = $('#caughtN');
// full !== undefined → actualiza también cintas, grieta y detecciones
function updateHud(full){
  timeEl.textContent = fmt(game.t);
  if (full !== undefined){
    for (var i = 0; i < pipsEl.length; i++) pipsEl[i].classList.toggle('on', i < game.have);
    gapEl.textContent = game.unlocked ? 'ABIERTA' : 'SELLADA'; gapEl.classList.toggle('open', game.unlocked);
    caughtEl.textContent = game.caught;
  }
}

/* =====================================================================
   §13 COLISIONES
   El jugador es un círculo. Los muros son segmentos con grosor (cápsulas).
   Si el círculo se mete en un muro, se le empuja fuera por la normal.
   ===================================================================== */
var PLAYER_R = C.game.playerRadius, WALL_T = .45;   // WALL_T = medio grosor de los edificios-muro
// Segmento que cierra la grieta mientras está sellada
var gapBar = (function(){ var a0 = GAP_A - GAP_HALF, a1 = GAP_A + GAP_HALF, r = R_WALL; return [Math.cos(a0)*r, Math.sin(a0)*r, Math.cos(a1)*r, Math.sin(a1)*r]; })();

// Empuja el punto p fuera del segmento s si está a menos de R
function pushSeg(p, s, R){
  var ax = s[0], az = s[1], bx = s[2], bz = s[3], dx = bx - ax, dz = bz - az;
  var t = clamp(((p[0] - ax) * dx + (p[1] - az) * dz) / (dx * dx + dz * dz), 0, 1);
  var cx = ax + dx * t, cz = az + dz * t, ex = p[0] - cx, ez = p[1] - cz, d = Math.hypot(ex, ez);
  if (d < R){
    if (d < 1e-5){ ex = -dz; ez = dx; d = Math.hypot(ex, ez); var k0 = R / d; p[0] = cx + ex * k0; p[1] = cz + ez * k0; return true; }
    var k = (R - d) / d; p[0] += ex * k; p[1] += ez * k; return true;
  }
  return false;
}
// Empuja el punto p fuera de un círculo (núcleo, torres)
function pushCircle(p, cx, cz, R){
  var ex = p[0] - cx, ez = p[1] - cz, d = Math.hypot(ex, ez);
  if (d < R && d > 1e-5){ var k = (R - d) / d; p[0] += ex * k; p[1] += ez * k; }
}
// Resuelve todas las colisiones de p = [x, z] (3 pasadas para esquinas)
function resolve(p){
  var R = PLAYER_R + WALL_T;
  for (var it = 0; it < 3; it++){
    for (var i = 0; i < segs.length; i++){
      var s = segs[i];
      // descarte rápido por caja envolvente
      if (Math.min(s[0], s[2]) - R > p[0] || Math.max(s[0], s[2]) + R < p[0] || Math.min(s[1], s[3]) - R > p[1] || Math.max(s[1], s[3]) + R < p[1]) continue;
      pushSeg(p, s, R);
    }
    if (!game.unlocked) pushSeg(p, gapBar, PLAYER_R + .2);
    pushCircle(p, 0, 0, 2.15 + PLAYER_R);                                       // núcleo
    for (var k = 0; k < towers.length; k++) pushCircle(p, towers[k].x, towers[k].z, .85 + PLAYER_R);
    // límite exterior (no alejarse demasiado en Trench)
    var r = Math.hypot(p[0], p[1]); if (r > R_WALL + 14){ p[0] *= (R_WALL + 14) / r; p[1] *= (R_WALL + 14) / r; }
  }
}

/* =====================================================================
   §14 ENTRADA: RATÓN, TÁCTIL Y TECLADO
   - Arrastrar gira la cámara (en el juego con ratón; con el dedo mueve al jugador)
   - Clic corto sobre una torre la selecciona
   ===================================================================== */
var down = null;   // información del arrastre en curso

// Devuelve la torre más cercana a un punto de pantalla (o -1).
// Mide la distancia a la línea vertical proyectada de cada torre.
function towerAtScreen(mx, my){
  var best = -1, bd = 26;
  towers.forEach(function(t, i){
    var a = project(t.x, .6, t.z), b = project(t.x, t.h + 1.6, t.z); if (!a || !b) return;
    var dx = b[0] - a[0], dy = b[1] - a[1], tt = clamp(((mx - a[0]) * dx + (my - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    var d = Math.hypot(mx - a[0] - dx * tt, my - a[1] - dy * tt); if (d < bd){ bd = d; best = i; }
  });
  return best;
}
canvas.addEventListener('pointerdown', function(e){
  down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), moved: 0 };
  if (canvas.setPointerCapture) try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
});
canvas.addEventListener('pointermove', function(e){
  var r = canvas.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
  par.tx = mx / r.width * 2 - 1; par.ty = my / r.height * 2 - 1;
  if (down){
    var dx = e.clientX - down.lx, dy = e.clientY - down.ly; down.lx = e.clientX; down.ly = e.clientY; down.moved += Math.abs(dx) + Math.abs(dy);
    // Arrastrar gira la cámara (con ratón o con el dedo, también durante la partida)
    if (down.moved > 4){
      canvas.classList.add('dragging'); thetaGoal = null;
      userTheta -= dx * (e.pointerType === 'touch' ? .008 : .0055);
      if (!inGame()) userPhi = clamp(userPhi - dy * .003, -.45, .3);
    }
  } else if (e.pointerType === 'mouse' && !inGame()) setHover(towerAtScreen(mx, my));
});
function endPointer(e){
  if (!down) return;
  // clic corto (poco movimiento, menos de 450 ms) → seleccionar torre
  if (down.moved < 6 && performance.now() - down.t < 450 && !inGame()){
    var r = canvas.getBoundingClientRect(), i = towerAtScreen(e.clientX - r.left, e.clientY - r.top);
    if (i >= 0) select(i); else if (mode === 'focus') deselect();
  }
  down = null; canvas.classList.remove('dragging');
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('pointerleave', function(){ par.tx = par.ty = 0; if (!down) setHover(-1); });

// Teclado
var MOVE_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '];
window.addEventListener('keydown', function(e){
  // No interferir con formularios ni atajos del navegador de tu página
  if (e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (inGame()){
    if (e.key === 'Escape'){ abortGame(); return; }
    if (mode === 'brief' && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); startPlay(); return; }
    if (mode === 'play' && (e.key === 'r' || e.key === 'R')){ resetGame(false); say('REINICIADO'); return; }
    if (MOVE_KEYS.indexOf(e.key) >= 0) e.preventDefault();   // que las flechas no hagan scroll
    keys[e.code] = true; return;
  }
  // Portada: solo si el hero está en pantalla (así no roba teclas al resto de tu web)
  if (!running) return;
  // 1–9 selecciona torre, Esc deselecciona, E abre el juego, flechas cambian de torre
  if (/^[1-9]$/.test(e.key) && +e.key <= BISHOPS.length) select(+e.key - 1);
  else if (e.key === 'Escape') deselect();
  else if (e.key === 'e' || e.key === 'E') openBrief();
  else if (mode === 'focus' && e.key === 'ArrowRight'){ e.preventDefault(); select((selected + 1) % BISHOPS.length); }
  else if (mode === 'focus' && e.key === 'ArrowLeft'){ e.preventDefault(); select((selected + BISHOPS.length - 1) % BISHOPS.length); }
});
window.addEventListener('keyup', function(e){ keys[e.code] = false; });
window.addEventListener('blur', function(){ for (var k in keys) keys[k] = false; });   // suelta todo al cambiar de ventana

/* =====================================================================
   §15 TAMAÑO DE PANTALLA Y PROYECCIÓN
   ===================================================================== */
var pointScale = 400;   // factor para convertir tamaño de punto (mundo) a píxeles
function resize(){
  W = stage.clientWidth; H = stage.clientHeight; isMobile = W < 820;
  FOV = isMobile ? C.camera.fovMobile : C.camera.fovDesktop;
  canvas.width = Math.round(W * PR); canvas.height = Math.round(H * PR);
  gl.viewport(0, 0, canvas.width, canvas.height);
  pointScale = canvas.height / 2 / Math.tan(FOV * Math.PI / 360);
}
window.addEventListener('resize', resize); resize();

/* Posición del hero en la página, para calcular el progreso del scroll en update().
   Antes se medía con getBoundingClientRect() en cada frame, y eso obligaba al
   navegador a recalcular el layout si algo había cambiado (forced reflow). Ahora
   se mide solo cuando puede cambiar (al redimensionar, cuando cambia el tamaño del
   hero, al terminar de cargar la página y las fuentes) y en cada frame se usa
   window.pageYOffset, que no obliga a recalcular nada. */
var heroTop = 0, heroH = 1;
function measureHero(){
  var r = hero.getBoundingClientRect();
  heroTop = r.top + window.pageYOffset; heroH = r.height;
}
measureHero();
window.addEventListener('resize', measureHero);
window.addEventListener('load', measureHero);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureHero);
if ('ResizeObserver' in window) new ResizeObserver(measureHero).observe(hero);

// Si el hero no está en pantalla, no dibujamos (ahorra batería).
// La clase .paused congela también las animaciones CSS del hero (sección 12 de styles.css).
var running = true;
if ('IntersectionObserver' in window) new IntersectionObserver(function(en){
  running = en[0].isIntersecting;
  ROOT.classList.toggle('paused', !running);
}).observe(stage);

/* Resolución adaptativa: si el equipo no llega a ~40 fps de forma sostenida,
   bajamos la resolución del canvas por pasos (hasta render.minPixelRatio).
   Es lo que más pesa en la GPU (16 luces por píxel). Solo baja, nunca sube,
   para que la imagen no esté cambiando de nitidez. */
var adapt = { on: C.render.adaptive !== false, min: C.render.minPixelRatio || 1, n: 0, sum: 0, warm: 1.5 };
function adaptResolution(rawDt){
  if (!adapt.on || PR <= adapt.min) return;
  if (adapt.warm > 0){ adapt.warm -= rawDt; return; }          // ignoramos el arranque (subida de texturas)
  if (rawDt > .25){ adapt.n = adapt.sum = 0; return; }          // pausa larga (pestaña oculta, etc.): no cuenta
  adapt.sum += rawDt; adapt.n++;
  if (adapt.n < 90) return;
  var avg = adapt.sum / adapt.n; adapt.n = adapt.sum = 0;
  if (avg > 1 / 40){
    PR = Math.max(adapt.min, PR - .25); resize();
    adapt.warm = .5;                                            // damos medio segundo para estabilizar
    if (DEBUG) console.info('[DEMA] Resolución adaptativa: pixelRatio → ' + PR + ' (media ' + (avg * 1000).toFixed(1) + ' ms/frame)');
  }
}

// Proyecta un punto 3D a píxeles de pantalla → [x, y, ndcX, ndcY] o null si está detrás
function project(x, y, z){
  var cw = VP[3]*x + VP[7]*y + VP[11]*z + VP[15]; if (cw <= .01) return null;
  var cx = (VP[0]*x + VP[4]*y + VP[8]*z + VP[12]) / cw, cy = (VP[1]*x + VP[5]*y + VP[9]*z + VP[13]) / cw;
  return [(cx * .5 + .5) * W, (-cy * .5 + .5) * H, cx, cy];
}
// Distancia de cámara en la portada para que la ciudad ocupe ~la mitad derecha
function overviewRadius(){
  var t = Math.tan(FOV * Math.PI / 360), asp = W / H;
  return isMobile ? clamp(29 / (.92 * t * asp), 60, 200) : clamp(27 / (.5 * t * asp), 62, 150);
}

/* =====================================================================
   §16 MINIMAPA
   Dibujado con canvas 2D. Gira con la cámara: "arriba" = hacia donde miras.
   Solo se ven los muros de las celdas visitadas (niebla de guerra).
   ===================================================================== */
var mm = $('#minimap'), mc = mm.getContext('2d');
function drawMinimap(fx, fz){
  var S2 = mm.width, k = S2 / 2 / (R_WALL + 1.5), vis = game.visited;
  mc.setTransform(1, 0, 0, 1, 0, 0); mc.clearRect(0, 0, S2, S2);
  mc.translate(S2 / 2, S2 / 2);
  mc.rotate(-Math.PI / 2 - Math.atan2(fz, fx));   // orienta según la dirección de la cámara
  mc.scale(k, k);                                  // a partir de aquí, unidades de mundo
  mc.lineCap = 'round';
  mc.fillStyle = 'rgba(255,255,255,.03)'; mc.beginPath(); mc.arc(0, 0, R_WALL, 0, TAU); mc.fill();
  // Celdas visitadas
  mc.fillStyle = css(RGB.blue, .13);
  for (var c = 0; c < NC; c++) if (vis[c]){
    var i = ringOf(c), j = c - OFF[i];
    mc.beginPath(); mc.arc(0, 0, B[i+1], secA(i, j), secA(i, j + 1)); mc.arc(0, 0, B[i], secA(i, j + 1), secA(i, j), true); mc.fill();
  }
  // Muros conocidos (los de la plaza se ven desde el principio)
  mc.strokeStyle = css(RGB.white, .85); mc.lineWidth = .45;
  wallsMap.forEach(function(w){
    var known = (w.kind === 'arc' && w.r === B[0]) || w.cells.some(function(cc){ return vis[cc]; }); if (!known) return;
    mc.beginPath();
    if (w.kind === 'arc') mc.arc(0, 0, w.r, w.a0, w.a1);
    else { mc.moveTo(Math.cos(w.a) * w.r0, Math.sin(w.a) * w.r0); mc.lineTo(Math.cos(w.a) * w.r1, Math.sin(w.a) * w.r1); }
    mc.stroke();
  });
  // Núcleo, muralla y grieta
  mc.fillStyle = css(RGB.white); mc.beginPath(); mc.arc(0, 0, 2.1, 0, TAU); mc.fill();
  mc.strokeStyle = css(RGB.red, .9); mc.lineWidth = .6; mc.beginPath(); mc.arc(0, 0, R_WALL + .6, GAP_A + GAP_HALF, GAP_A - GAP_HALF + TAU); mc.stroke();
  mc.strokeStyle = css(RGB.yellow, game.unlocked ? 1 : .45); mc.lineWidth = 1.1; mc.beginPath(); mc.arc(0, 0, R_WALL + .6, GAP_A - GAP_HALF, GAP_A + GAP_HALF); mc.stroke();
  // Cintas: solo si ya pisaste su celda
  maze.keys.forEach(function(c, i){
    if (game.got[i] || !vis[c]) return; var p = game.keyPos[i];
    mc.fillStyle = css(RGB.yellow); mc.beginPath(); mc.arc(p[0], p[1], .9, 0, TAU); mc.fill();
  });
  // Focos cercanos (radio 9)
  patrols.forEach(function(p){
    if (Math.hypot(p.x - game.x, p.z - game.z) > 9) return;
    mc.fillStyle = css(RGB.red, .55); mc.beginPath(); mc.arc(p.x, p.z, C.game.spotRadius, 0, TAU); mc.fill();
  });
  // Jugador
  mc.fillStyle = css(RGB.yellow); mc.shadowColor = css(RGB.yellow); mc.shadowBlur = 8;
  mc.beginPath(); mc.arc(game.x, game.z, .75, 0, TAU); mc.fill(); mc.shadowBlur = 0;
}

/* =====================================================================
   §17 ACTUALIZACIÓN POR FRAME (lógica, sin dibujar)
   ===================================================================== */
var last = performance.now(), time = 0, ready = false, hudT = 0;
var frameDt = 1 / 60;        // duración del último frame (la usa render() para la ceniza y el brillo de torres)
var lastP = '';              // último valor escrito en --p (evita recalcular estilos si no cambia)
var scrolledOn = false;      // estado actual de la clase .scrolled
// Elementos que leen --p y --p2 (si no existen, uno de mentira para no fallar)
var introEl = ROOT.querySelector('.intro') || document.createElement('div');
var layer2El = ROOT.querySelector('.layer2') || document.createElement('div');
// Luces puntuales para el shader LIT (posición, color×intensidad, radio)
var lightPos = new Float32Array(NL * 3), lightCol = new Float32Array(NL * 3), lightR = new Float32Array(NL);
function setLight(i, x, y, z, c, k, r){ lightPos[i*3] = x; lightPos[i*3+1] = y; lightPos[i*3+2] = z; lightCol[i*3] = c[0]*k; lightCol[i*3+1] = c[1]*k; lightCol[i*3+2] = c[2]*k; lightR[i] = r; }

function update(dt){
  /* --- Scroll: progreso 0→1 dentro del hero (ignorado durante el juego) --- */
  // Misma cuenta que con getBoundingClientRect(): la parte superior del hero respecto
  // a la pantalla es heroTop - pageYOffset (ver measureHero)
  var p = clamp((window.pageYOffset - heroTop) / Math.max(1, heroH - window.innerHeight), 0, 1);
  if (inGame()) p = 0;
  sp = damp(sp, p, 6, dt);
  // Solo tocamos el CSS cuando el valor cambia: así el navegador no recalcula
  // los estilos del hero en cada frame mientras no haces scroll.
  // Las variables se escriben solo en los dos elementos que las usan (.intro y
  // .layer2): si se escribieran en .stage, el navegador recalcularía los estilos
  // de todo el hero en cada frame de scroll (~7 ms) y el scroll iría a tirones.
  var pTxt = sp.toFixed(3);
  if (pTxt !== lastP){
    lastP = pTxt;
    introEl.style.setProperty('--p', pTxt);
    layer2El.style.setProperty('--p2', clamp((sp - .42) / .3, 0, 1).toFixed(3));   // la capa 2 aparece entre 42% y 72%
    var sc = sp > .35;
    if (sc !== scrolledOn){ scrolledOn = sc; stage.classList.toggle('scrolled', sc); }
  }
  par.x = damp(par.x, par.tx, 2.5, dt); par.y = damp(par.y, par.ty, 2.5, dt);
  if (msgT > 0){ msgT -= dt; if (msgT <= 0) msgEl.classList.remove('show'); }

  /* --- Focos: avanzan por su anillo con un vaivén radial; "src" = torre más cercana --- */
  patrols.forEach(function(pt){
    pt.a += pt.w * dt * (reduceMotion ? .5 : 1);
    var mid = (B[pt.ring] + B[pt.ring + 1]) / 2, r = mid + Math.sin(time * .6 + pt.ph) * 1.1;
    pt.x = Math.cos(pt.a) * r; pt.z = Math.sin(pt.a) * r;
    var bi = 0, bd = 9; towers.forEach(function(t, i){ var d = angDist(t.a, pt.a); if (d < bd){ bd = d; bi = i; } }); pt.src = bi;
  });

  /* --- Juego --- */
  var near = false;
  if (mode === 'play' || mode === 'won'){
    // Dirección "adelante" y "derecha" de la cámara, proyectadas en el suelo
    var fx = cam.tx - camPos[0], fz = cam.tz - camPos[2], fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
    var rx = -fz, rz = fx;
    // Entrada: teclado + joystick táctil (f = adelante/atrás, s = lateral)
    var f = ((keys.KeyW || keys.ArrowUp) ? 1 : 0) - ((keys.KeyS || keys.ArrowDown) ? 1 : 0) + joy.y;
    var s = ((keys.KeyD || keys.ArrowRight) ? 1 : 0) - ((keys.KeyA || keys.ArrowLeft) ? 1 : 0) + joy.x;
    if (api.auto){ var ax = api.auto[0] - game.x, az = api.auto[1] - game.z, al = Math.hypot(ax, az) || 1; f = (ax * fx + az * fz) / al; s = (ax * rx + az * rz) / al; }   // piloto automático (solo pruebas)
    var spd = (keys.ShiftLeft || keys.ShiftRight || runOn || joy.fast || api.auto) ? C.game.runSpeed : C.game.walkSpeed;
    var wx = fx * f + rx * s, wz = fz * f + rz * s, wl = Math.hypot(wx, wz); if (wl > 1){ wx /= wl; wz /= wl; }
    game.vx = damp(game.vx, wx * spd, 9, dt); game.vz = damp(game.vz, wz * spd, 9, dt);
    // Movimiento en sub-pasos de máx. 0.12 unidades para no atravesar muros
    var steps = Math.max(1, Math.ceil(Math.hypot(game.vx, game.vz) * dt / .12)), pos = [game.x, game.z];
    for (var st = 0; st < steps; st++){ pos[0] += game.vx * dt / steps; pos[1] += game.vz * dt / steps; resolve(pos); }
    game.x = pos[0]; game.z = pos[1];
    // Giro de cámara con Q/E o botones de móvil
    var turn = (keys.KeyQ ? 1 : 0) - (keys.KeyE ? 1 : 0) + rotBtn; userTheta += turn * C.game.cameraTurnSpeed * dt;

    // Niebla de guerra y estela
    var cNow = cellAt(game.x, game.z); if (cNow >= 0) game.visited[cNow] = 1;
    game.trail.unshift([game.x, game.z]); if (game.trail.length > 46) game.trail.pop();

    if (mode === 'play'){
      game.t += dt;
      // Recoger cintas
      maze.keys.forEach(function(c, i){
        if (game.got[i]) return; var kp = game.keyPos[i];
        if (Math.hypot(kp[0] - game.x, kp[1] - game.z) < C.game.keyPickupRadius){
          game.got[i] = true; game.have++; game.cpx = kp[0]; game.cpz = kp[1];   // nuevo punto de control
          buzz(game.have === maze.keys.length ? [40, 60, 40, 60, 120] : 40);
          if (game.have === maze.keys.length){ game.unlocked = true; say('LA GRIETA SE HA ABIERTO · BUSCA LA LUZ AMARILLA'); }
          else say('CINTA ' + game.have + '/' + maze.keys.length + ' RECUPERADA · PUNTO DE CONTROL');
          updateHud(true);
        }
      });
      // Focos: aviso si están cerca, detección si te iluminan durante detectTime
      game.invul -= dt;
      var lit = false;
      patrols.forEach(function(pt){ var d = Math.hypot(pt.x - game.x, pt.z - game.z); if (d < C.game.spotWarnRadius) near = true; if (d < C.game.spotRadius) lit = true; });
      if (lit && game.invul <= 0 && !api.god) game.detect += dt; else game.detect = Math.max(0, game.detect - dt * 2);
      if (game.detect > C.game.detectTime){
        game.detect = 0; game.caught++; game.invul = C.game.invulnAfterCaught;
        var nearest = patrols.reduce(function(b, pt){ return Math.hypot(pt.x - game.x, pt.z - game.z) < Math.hypot(b.x - game.x, b.z - game.z) ? pt : b; });
        say('DETECTADO POR ' + BISHOPS[nearest.src].name + ' · VUELVES AL PUNTO DE CONTROL', true);
        game.x = game.cpx; game.z = game.cpz; game.vx = game.vz = 0; game.trail = [];
        body.classList.add('caught'); setTimeout(function(){ body.classList.remove('caught'); }, 450);
        buzz([90, 50, 90]);
        updateHud(true);
      }
      // Victoria: cruzar la grieta abierta
      if (game.unlocked && Math.hypot(game.x, game.z) > R_WALL + 1.4) winGame();
      hudT -= dt; if (hudT <= 0){ hudT = .2; updateHud(); }
    }
    if (game.unlocked) game.bar = damp(game.bar, 0, 2.5, dt);   // la barrera se hunde
    body.classList.toggle('near', near && mode === 'play');
    drawMinimap(fx, fz);
  }
  // Color de la niebla según la situación
  var fogT = near ? FOG_NEAR : (mode === 'won' ? FOG_FREE : FOG_BASE);
  for (var q = 0; q < 3; q++) fogCol[q] = damp(fogCol[q], fogT[q], 2.5, dt);

  /* --- Cámara: calculamos un objetivo según el modo y nos acercamos suavemente --- */
  var CC = C.camera, dR, dPhi, oX, oY, tx, ty, tz, rate = 2.4;
  if (mode === 'overview'){
    var R0 = overviewRadius(); tx = 0; ty = lerp(1.2, .4, sp); tz = 0;
    dR = lerp(R0, R0 * CC.scrollZoom, sp); dPhi = lerp(CC.heroTilt, CC.scrollTilt, sp);
    oX = isMobile ? 0 : lerp(CC.heroOffsetX, .05, sp); oY = isMobile ? lerp(.17, .02, sp) : 0;
    if (!down && !reduceMotion) userTheta += dt * CC.autoRotate;
  } else if (mode === 'focus'){
    var tw = towers[selected]; tx = tw.x; ty = tw.h * .55; tz = tw.z;
    dR = isMobile ? CC.focusDistance + 7 : CC.focusDistance; dPhi = 1.1; oX = isMobile ? 0 : .15; oY = isMobile ? .16 : 0;
  } else {
    tx = game.x; ty = .4; tz = game.z; dR = isMobile ? CC.gameDistanceMobile : CC.gameDistance; dPhi = CC.gameTilt; oX = 0; oY = 0;
    rate = mode === 'brief' ? 2.4 : 10;                         // en partida la cámara sigue rápido
    if (mode === 'brief'){ dR = isMobile ? 26 : 22; dPhi = .75; oX = isMobile ? 0 : .2; oY = isMobile ? .22 : 0; }
    if (mode === 'won'){ dR = 30; dPhi = .9; rate = 2; userTheta += dt * .1; }
  }
  if (!down) userPhi = damp(userPhi, 0, .5, dt);
  if (thetaGoal !== null){ var dd = angDiff(thetaGoal, userTheta); userTheta += dd * (1 - Math.exp(-dt * 2.2)); if (Math.abs(dd) < .002) thetaGoal = null; }
  var kk = 1 - Math.exp(-dt * rate);
  cam.tx += (tx - cam.tx) * kk; cam.ty += (ty - cam.ty) * kk; cam.tz += (tz - cam.tz) * kk;
  cam.radius = damp(cam.radius, dR, 2.2, dt); cam.phi = damp(cam.phi, dPhi, 2.2, dt);
  cam.offX = damp(cam.offX, oX, 2.5, dt); cam.offY = damp(cam.offY, oY, 2.5, dt);
  // Posición final en coordenadas esféricas alrededor del objetivo (+ parallax del ratón fuera del juego)
  var free = !inGame(), th = userTheta + (free ? par.x * .07 : 0), ph = clamp(cam.phi + userPhi + (free ? par.y * .04 : 0), .3, 1.4);
  camPos[0] = cam.tx + cam.radius * Math.sin(ph) * Math.sin(th);
  camPos[1] = cam.ty + cam.radius * Math.cos(ph);
  camPos[2] = cam.tz + cam.radius * Math.sin(ph) * Math.cos(th);
  m4.persp(PROJ, FOV * Math.PI / 180, W / H, .1, 600);
  // Desplazamiento de la imagen en pantalla (la ciudad a la derecha del texto)
  for (var c4 = 0; c4 < 4; c4++){ PROJ[c4*4] += 2 * cam.offX * PROJ[c4*4+3]; PROJ[c4*4+1] += 2 * cam.offY * PROJ[c4*4+3]; }
  m4.lookAt(VIEW, camPos, [cam.tx, cam.ty, cam.tz], [0, 1, 0]);
  m4.mul(VP, PROJ, VIEW);
}

/* =====================================================================
   §18 DIBUJADO POR FRAME
   Orden: 1) sólidos (con profundidad) → 2) puntos y haces aditivos
          → 3) jugador encima de todo → 4) etiquetas HTML
   ===================================================================== */
// Dibuja una malla con el shader LIT (texMode = usar textura proyectada)
function drawLit(m, model, texMode, tex, rect, em){
  gl.uniformMatrix4fv(LIT.u('uModel'), false, model || I4);
  gl.uniform1f(LIT.u('uTexMode'), texMode ? 1 : 0);
  if (texMode){ gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(LIT.u('uTex'), 0); gl.uniform4f(LIT.u('uTexRect'), rect[0], rect[1], rect[2], 0); gl.uniform1f(LIT.u('uTexEm'), em); }
  gl.bindBuffer(gl.ARRAY_BUFFER, m.b);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 40, 0);    // posición
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 40, 12);   // normal
  gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 40, 24);   // color
  gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 40, 36);   // emisión
  gl.drawArrays(gl.TRIANGLES, 0, m.n);
}
// Dibuja una nube de puntos (min/max = tamaño en px)
function drawPts(buf, n, min, max, blink, op){
  if (!n) return;
  gl.uniform1f(PTS.u('uMin'), min * PR); gl.uniform1f(PTS.u('uMax'), Math.min(max * PR, MAXPT)); gl.uniform1f(PTS.u('uBlink'), blink ? 1 : 0); gl.uniform1f(PTS.u('uOpacity'), op == null ? 1 : op);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12);
  gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 24);
  gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 32, 28);
  gl.drawArrays(gl.POINTS, 0, n);
}
// Dibuja un haz (cono, disco o cilindro) con color y opacidad
function drawBeam(m, model, col, op, pw){
  if (op <= .002) return;
  gl.uniformMatrix4fv(BEAM.u('uModel'), false, model);
  gl.uniform3f(BEAM.u('uColor'), col[0], col[1], col[2]); gl.uniform1f(BEAM.u('uOpacity'), op); gl.uniform1f(BEAM.u('uPow'), pw || 1.6);
  gl.bindBuffer(gl.ARRAY_BUFFER, m.b);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0);
  gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12);
  gl.drawArrays(gl.TRIANGLES, 0, m.n);
}

function render(){
  var i;
  gl.clearColor(fogCol[0], fogCol[1], fogCol[2], 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);

  /* --- Luces puntuales (16 huecos) ---
     0 núcleo · 1 grieta · 2 jugador · 3-5 cintas · 6-14 torres · 15 libre */
  var pulse = .5 + .5 * Math.sin(time * 2.2);
  setLight(0, 0, CORE_H + 1.5, 0, [1, .95, .88], 1.6 + pulse * .8, 30);
  var gx = Math.cos(GAP_A) * R_WALL, gz = Math.sin(GAP_A) * R_WALL;
  setLight(1, gx, 2, gz, game.unlocked ? RGB.yellow : RGB.red, 1.6 + Math.sin(time * 9) * .2, 9);
  var showOrb = inGame();
  setLight(2, game.x, 1, game.z, RGB.yellow, showOrb ? 1.7 : 0, 7);
  for (i = 0; i < 3; i++){ var kp = game.keyPos[i] || [0, 0], on = showOrb && !game.got[i]; setLight(3 + i, kp[0], 1.2, kp[1], RGB.yellow, on ? 1.3 : 0, 5.5); }
  towers.forEach(function(t, k){
    t.sel = damp(t.sel, k === selected ? 1 : 0, 4, frameDt);  // brillo extra de la torre seleccionada
    if (6 + k < 15) setLight(6 + k, t.x, t.h * .75, t.z, t.col, .9 + t.sel * 1.6 + (k === hovered ? .6 : 0), 11);
  });
  setLight(15, 0, 0, 0, [0, 0, 0], 0, 1);

  /* --- 1) Sólidos --- */
  gl.useProgram(LIT.p); attribs(4);
  gl.uniformMatrix4fv(LIT.u('uVP'), false, VP);
  gl.uniform3f(LIT.u('uCam'), camPos[0], camPos[1], camPos[2]);
  gl.uniform3f(LIT.u('uFog'), fogCol[0], fogCol[1], fogCol[2]);
  gl.uniform2f(LIT.u('uFogR'), cam.radius * .8, cam.radius * 1.2 + 50);   // la niebla empieza/acaba según la distancia de cámara
  gl.uniform3fv(LIT.u('uLP'), lightPos); gl.uniform3fv(LIT.u('uLC'), lightCol); gl.uniform1fv(LIT.u('uLR'), lightR);
  drawLit(groundMesh, null, true, groundTex, [-70, -70, 140], .5);           // suelo texturizado
  drawLit(capMesh, null, true, coreTex, [-1.7, -1.7, 3.4], 1.1);             // tapa "DEMA CORE"
  drawLit(staticMesh); drawLit(cityMesh);
  drawLit(haloAMesh, m4.trs(MODEL, 0, CORE_H + .5, 0, time * .25, 0, 1, 1, 1));
  drawLit(haloBMesh, m4.trs(MODEL, 0, CORE_H + .5, 0, time * .3, Math.sin(time * .4) * .5 + 1.2, 1, 1, 1));
  if (showOrb) drawLit(orbMesh, m4.trs(MODEL, game.x, .45 + Math.sin(time * 3) * .07, game.z, 0, 0, 1, 1, 1));
  if (showOrb) maze.keys.forEach(function(c, k){ if (game.got[k]) return; var kp = game.keyPos[k]; drawLit(keyMesh, m4.trs(MODEL, kp[0], .9 + Math.sin(time * 2 + k) * .15, kp[1], time * 1.5 + k, 0, 1, 1.4, 1)); });
  // Barrera de la grieta (baja bajo el suelo al abrirse)
  if (game.bar > .01) drawLit(barMesh, m4.trs(MODEL, gx, -.1 + (game.bar - 1) * 3.2, gz, -GAP_A - Math.PI / 2, 0, 2 * R_WALL * Math.sin(GAP_HALF) * .98, 3.1, .28));

  /* --- 2) Capa aditiva (luces): no escribe profundidad --- */
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
  gl.useProgram(PTS.p); attribs(4);
  gl.uniformMatrix4fv(PTS.u('uVP'), false, VP); gl.uniform1f(PTS.u('uScale'), pointScale); gl.uniform1f(PTS.u('uTime'), time);
  drawPts(staticPtsBuf.b, staticPtsBuf.n, 1, 4, false);    // flores de Trench
  drawPts(cityPts.b, cityPts.n, 1, 4, false);              // ventanas
  drawPts(lampPts.b, lampPts.n, 1, 60, false, .55);        // farolas
  drawPts(roofPts.b, roofPts.n, 2, 9, true);               // luces rojas de azotea (parpadean)
  // Ceniza: baja y vuelve a aparecer arriba
  var a = ashBuf.arr;
  // (frameDt en lugar de 1/60: misma velocidad en pantallas de 60, 120 o 144 Hz)
  var ashK = frameDt * (reduceMotion ? .3 : 1), ashDrift = .0025 * frameDt * 60;
  for (i = 0; i < ASH; i++){ var o = i * 8; a[o+1] -= ashVel[i] * ashK; a[o] += Math.sin(time * .3 + i) * ashDrift; if (a[o+1] < 0) a[o+1] = 30 + rand() * 2; }
  gl.bindBuffer(gl.ARRAY_BUFFER, ashBuf.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, a);
  drawPts(ashBuf.b, ashBuf.n, 1, 3, false, .8);

  // Halos de este frame
  glowN = 0; topN = 0;
  glow(0, CORE_H + 1.6, 0, [1, 1, 1], 3.2 + pulse * 1.6, .9);                                           // baliza del núcleo
  towers.forEach(function(t, k){ glow(t.x, t.h + .7, t.z, t.col, 1.6 + t.sel * 2 + (k === hovered ? 1 : 0), .9); });   // cima de torres
  glow(gx, 1.8, gz, game.unlocked ? RGB.yellow : RGB.red, 6, .55 + Math.sin(time * 3) * .15);         // grieta
  patrols.forEach(function(pt){ glow(pt.x, .2, pt.z, [1, .95, .85], 3.2, .25); });                     // suelo iluminado por focos
  if (showOrb){
    maze.keys.forEach(function(c, k){ if (!game.got[k]){ var kp = game.keyPos[k]; glow(kp[0], .9, kp[1], RGB.yellow, 1.3, .9); } });
    glowTop(game.x, .5, game.z, RGB.yellow, .75, 1);
    game.trail.forEach(function(p, k){ var f = Math.pow(1 - k / 46, 1.6); glowTop(p[0], .45, p[1], RGB.yellow, .28 * f + .06, .8 * f); });
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, glowBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, glowArr.subarray(0, glowN * 8));
  drawPts(glowBuf, glowN, 2, 200, false);

  // Haces de luz
  gl.useProgram(BEAM.p); attribs(2);
  gl.uniformMatrix4fv(BEAM.u('uVP'), false, VP);
  patrols.forEach(function(pt){                                          // focos de los obispos
    var tw = towers[pt.src], col = [1, .96, .88];
    drawBeam(CONE, coneModel(MODEL, tw.top, [pt.x, 0, pt.z], C.game.spotRadius + .05), col, .11, 1.3);
    drawBeam(DISC, m4.trs(MODEL, pt.x, .04, pt.z, 0, 0, C.game.spotRadius + .05, 1, C.game.spotRadius + .05), col, .45, .8);
  });
  for (i = 0; i < 2; i++){                                               // dos barridos decorativos desde el núcleo
    var ca = time * .12 + i * Math.PI, far = [Math.cos(ca) * 36, 0, Math.sin(ca) * 36];
    drawBeam(CONE, coneModel(MODEL, [0, CORE_H + 1.2, 0], far, 3.6), [1, 1, 1], .06, 1.5);
  }
  towers.forEach(function(t){ drawBeam(CYL, m4.trs(MODEL, t.x, t.h + .6, t.z, 0, 0, .6, 70, .6), t.col, t.sel * .4, 1.6); });   // columna de la torre seleccionada
  if (showOrb){
    maze.keys.forEach(function(c, k){ if (!game.got[k]){ var kp = game.keyPos[k]; drawBeam(CYL, m4.trs(MODEL, kp[0], 0, kp[1], 0, 0, .22, 16, .22), RGB.yellow, .5, 1.2); } });   // haz de cada cinta
    if (game.unlocked) drawBeam(CYL, m4.trs(MODEL, gx, 0, gz, 0, 0, 1.2, 30, 1.2), RGB.yellow, .35, 1.4);   // haz de la grieta abierta
  }

  /* --- 3) Jugador y estela: sin prueba de profundidad (siempre visibles) --- */
  gl.disable(gl.DEPTH_TEST);
  gl.useProgram(PTS.p); attribs(4);
  gl.bindBuffer(gl.ARRAY_BUFFER, topBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, topArr.subarray(0, topN * 8));
  drawPts(topBuf, topN, 2, 140, false);
  gl.depthMask(true); gl.enable(gl.DEPTH_TEST);

  /* --- 4) Etiquetas HTML de las torres --- */
  // Solo se toca el DOM si algo cambió (clase o posición redondeada a 0,5 px)
  towers.forEach(function(t){
    var pr = project(t.x, t.h + 3.6, t.z), vis = !!(pr && Math.abs(pr[2]) < 1.2 && Math.abs(pr[3]) < 1.2);
    if (vis !== t.labelVis){ t.labelVis = vis; t.label.classList.toggle('off', !vis); }
    if (vis){
      var tr = 'translate3d(' + (Math.round(pr[0] * 2) / 2) + 'px,' + (Math.round(pr[1] * 2) / 2) + 'px,0)';
      if (tr !== t.labelTr){ t.labelTr = tr; t.label.style.transform = tr; }
    }
  });
}

/* =====================================================================
   §19 BUCLE PRINCIPAL
   ===================================================================== */
function frame(now){
  requestAnimationFrame(frame);
  var rawDt = (now - last) / 1000, dt = Math.min(rawDt, .05); last = now;   // dt limitado para evitar saltos tras pausas
  if (!running && ready) return;
  adaptResolution(rawDt);
  time += dt; frameDt = dt;
  update(dt);
  render();
  // Tras el primer frame, quitamos la pantalla de carga
  if (!ready){ ready = true; requestAnimationFrame(function(){ body.classList.add('ready'); }); }
}
resetGame(false);
userTheta = .42;          // ángulo inicial de la portada (la grieta queda de frente)
requestAnimationFrame(frame);

/* =====================================================================
   §20 DEPURACIÓN
   Abre index.html?debug para tener window.__DEMA en la consola:
     __DEMA.api.god = true      → los focos no te detectan
     __DEMA.api.auto = [x, z]   → el jugador camina solo hacia ese punto
     index.html?debug&seed=42   → siempre el mismo laberinto
   No tiene ningún efecto sin ?debug en la URL.
   ===================================================================== */
if (DEBUG){
  window.__DEMA = {
    api: api, game: game, get maze(){ return maze; }, get mode(){ return mode; }, cellCenter: cellCenter, cellAt: cellAt, B: B, S: S, secA: secA, ringOf: ringOf,
    ENTRY: ENTRY, EXIT: EXIT, patrols: patrols, GAP_A: GAP_A, START: START, segs: function(){ return segs.length; },
    open: openBrief, start: startPlay, step: function(dt){ time += dt; update(dt); }, tick: function(n, dt){ for (var i = 0; i < n; i++){ time += dt; update(dt); } render(); }
  };
}

// Aviso de elementos que no están en tu HTML (el hero funciona igual sin ellos)
if (MISSING.length) console.warn('[DEMA] Elementos opcionales que no encontré dentro de #dema-hero (sus funciones quedan desactivadas): ' + MISSING.join(', '));

} // fin de DEMA_MAIN
})();
