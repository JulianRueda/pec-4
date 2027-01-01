/* =====================================================================
   HECHO CON IA (Claude)
   Todo este archivo está generado con IA: los datos y ajustes del hero
   de index.html (obispos, textos, colores, cámara y dificultad).
   Conversación: https://claude.ai/share/1e62f8ef-0bdd-44e3-9b9d-482952642224
   Detalle de partes y cambios: README.md, "Elementos hechos con IA".
   ===================================================================== */

/* =====================================================================
   DEMA — CONFIGURACIÓN
   ---------------------------------------------------------------------
   Aquí están los datos y ajustes que más probablemente quieras cambiar.
   main.js lee este objeto al arrancar; no hace falta tocar main.js para
   cambiar textos de obispos, colores 3D, tamaños de la ciudad, cámara
   o dificultad del juego.

   Unidades: las distancias están en "unidades de mundo". Como referencia,
   la muralla tiene un radio de 24 y una altura de 3.4.
   Ángulos en radianes salvo que se indique lo contrario.
   ===================================================================== */

window.DEMA_CONFIG = {

  /* -------------------------------------------------------------------
     OBISPOS
     Uno por torre, en orden de las agujas del reloj empezando arriba (01).
     - id:     número que aparece en la etiqueta circular
     - name:   nombre del obispo
     - c:      color del aro y de la torre: 'red' | 'blue' | 'yellow'
     - status: texto del campo ESTADO en el panel
     - note:   texto descriptivo del panel
     Si cambias cuántos hay, cambia también la estructura del laberinto
     (las torres se colocan en los nodos del anillo 3, cada 40°).
     ------------------------------------------------------------------- */
  bishops: [
    { id:'01', name:'NICO',     c:'red',    status:'ACTIVO',      note:'Líder de los nueve. En las cartas aparece con su nombre completo: Nicolas Bourbaki.' },
    { id:'02', name:'ANDRE',    c:'blue',   status:'VIGILANDO',   note:'Custodia el sector norte de la muralla. Registro parcialmente censurado.' },
    { id:'03', name:'LISDEN',   c:'yellow', status:'VIGILANDO',   note:'Su torre domina los canales por donde circula la doctrina de Vialism.' },
    { id:'04', name:'KEONS',    c:'red',    status:'DESCONOCIDO', note:'El obispo que mostró compasión. Su torre lleva demasiado tiempo en silencio.' },
    { id:'05', name:'REISDRO',  c:'blue',   status:'VIGILANDO',   note:'Sector oriental. Sus campanas marcan el ritmo de toda la ciudad.' },
    { id:'06', name:'SACARVER', c:'yellow', status:'ALERTA',      note:'Su distrito colinda con la grieta de la muralla. Patrullas dobles cada noche.' },
    { id:'07', name:'NILLS',    c:'red',    status:'VIGILANDO',   note:'Guarda el archivo de fugitivos recapturados. Acceso nivel 3.' },
    { id:'08', name:'VETOMO',   c:'blue',   status:'VIGILANDO',   note:'Controla el alumbrado de la ciudad. Las luces de DEMA nunca se apagan.' },
    { id:'09', name:'LISTO',    c:'yellow', status:'VIGILANDO',   note:'Supervisa la frecuencia del neon gospel. Transmisión constante.' }
  ],

  /* -------------------------------------------------------------------
     COLORES DEL 3D — SOLO RESPALDO
     El 3D lee los colores de tus tokens CSS al arrancar
     (--color-red, --color-cyan-bright, --color-yellow-bright, --color-white).
     Estos valores solo se usan si no se pueden leer. Formato RGB de 0 a 1:
     #e5252a → 229/255, 37/255, 42/255 → [.898, .145, .165]
     ("blue" es el cian de tu paleta; se llama así por compatibilidad)
     ------------------------------------------------------------------- */
  colors: {
    red:    [.898, .145, .165],   // --color-red          #e5252a
    blue:   [.373, .851, .933],   // --color-cyan-bright  #5fd9ee
    yellow: [.957, .871, 0],      // --color-yellow-bright #f4de00
    white:  [.953, .953, .953]    // --color-white        #f3f3f3
  },

  /* -------------------------------------------------------------------
     CIUDAD / LABERINTO
     El laberinto es circular: anillos concéntricos divididos en sectores.
     - rings:   radios de las fronteras entre anillos, de dentro hacia fuera.
                El primero es el borde de la plaza central; el último es la
                muralla. Hay (rings.length - 1) anillos jugables.
     - sectors: cuántas celdas tiene cada anillo. Cada valor debe ser igual
                al anterior o un múltiplo de él (9 → 18 → 18 → 36 → 36),
                y conviene que sean múltiplos de 9 para que las torres
                caigan en esquinas del laberinto.
     - towerRing: índice de la frontera (en "rings") donde se colocan las torres.
     - exitSector: celda del anillo exterior donde está la grieta de salida.
                   Con 36 sectores, el 18 queda justo frente a la cámara inicial.
     ------------------------------------------------------------------- */
  city: {
    rings:   [4.6, 8.48, 12.36, 16.24, 20.12, 24],
    sectors: [9, 18, 18, 36, 36],
    towerRing: 3,
    exitSector: 18,
    wallHeight: 3.4,          // altura de la muralla exterior
    coreHeight: 11,           // altura de la torre central DEMA
    buildingMinHeight: 1.5,   // altura de los edificios-muro en el anillo exterior
    buildingExtraHeight: 3.4  // altura extra que ganan hacia el centro (skyline)
  },

  /* -------------------------------------------------------------------
     JUEGO
     ------------------------------------------------------------------- */
  game: {
    walkSpeed: 4.8,           // velocidad normal
    runSpeed: 7.5,            // velocidad con Shift
    playerRadius: .28,        // tamaño de colisión del jugador
    keyPickupRadius: 1.0,     // distancia para recoger una cinta
    spotRadius: 1.3,          // radio del círculo de luz de cada foco
    spotWarnRadius: 3.6,      // a esta distancia se activa la alarma visual
    detectTime: .55,          // segundos bajo un foco antes de ser detectado
    invulnAfterCaught: 2.2,   // segundos de gracia tras ser detectado
    invulnAtStart: 1.5,       // segundos de gracia al empezar
    cameraTurnSpeed: 1.9,     // giro de cámara con Q/E (radianes/segundo)

    /* Focos que patrullan. Uno por entrada.
       - ring: anillo que recorre (0 = el más interior, 4 = el exterior)
       - a:    ángulo inicial
       - w:    velocidad angular (negativa = sentido contrario). Más alto = más difícil.
       - ph:   fase del vaivén radial (para que no se muevan sincronizados)
       Para hacerlo más fácil, borra entradas o baja "w". */
    patrols: [
      { ring: 1, a: 0.6, w:  .21,  ph: 0   },
      { ring: 2, a: 2.4, w: -.16,  ph: 1.3 },
      { ring: 3, a: 4.1, w:  .12,  ph: 2.1 },
      { ring: 4, a: 1.2, w: -.095, ph: .7  }
    ]
  },

  /* -------------------------------------------------------------------
     CÁMARA
     "tilt" es el ángulo desde la vertical: 0 = cenital, 1.57 = horizontal.
     ------------------------------------------------------------------- */
  camera: {
    fovDesktop: 36,           // campo de visión (grados)
    fovMobile: 48,
    autoRotate: .035,         // giro automático en la portada (rad/s). 0 = quieto
    heroOffsetX: .2,          // desplaza la ciudad a la derecha en escritorio (fracción de pantalla)
    heroTilt: .9,             // inclinación en la portada
    scrollTilt: 1.2,          // inclinación al final del scroll
    scrollZoom: .42,          // fracción de la distancia al final del scroll (más bajo = más cerca)
    focusDistance: 19,        // distancia al enfocar una torre (escritorio)
    gameDistance: 17,         // distancia durante el juego (escritorio)
    gameDistanceMobile: 21,
    gameTilt: .36             // casi cenital para leer bien el laberinto
  },

  /* -------------------------------------------------------------------
     RENDIMIENTO
     ------------------------------------------------------------------- */
  render: {
    maxPixelRatio: 1.75,      // bájalo a 1 si va lento en pantallas retina
    adaptive: true,           // si va a menos de ~40 fps, baja la resolución sola (false = desactivado)
    minPixelRatio: 1,         // hasta dónde puede bajar la resolución adaptativa
    ashParticles: 1400        // partículas de ceniza (se reducen solas con "reducir movimiento")
  }
};
