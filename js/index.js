/*------------------------------------------------------------*\
 * index.js
 *   Se carga en todas las páginas (con defer), así que cada bloque
 *   comprueba que sus elementos existen antes de usarlos.
 *   Interacciones:
 *    - Cambiar entre tema claro y oscuro (botones de Apariencia)
 *    - Abrir y cerrar el menú lateral (botón hamburguesa y tecla Escape)
 *    - Pestañas de las eras (eras.html), también desde el hash de la URL
 *    - Filtro por categorías de la línea del tiempo (timeline.html)
 *    - Filtro por categorías del diccionario (dictionary.html)
 *    - Filtro por categorías de personajes (characters.html)
 *    - Reproducir el audio del reproductor
 *   Datos:
 *    - No usa ninguna API ni fetch
 *   Estructura:
 *    - Tema claro / oscuro
 *    - Menú lateral
 *    - Pestañas y hash
 *    - Filtros
 *    - Audio
\*------------------------------------------------------------*/

// TODO: `use strict` va entre comillas invertidas y así no activa el modo estricto; debería ir con comillas simples o dobles
`use strict`

/*---------- Tema claro / oscuro ----------*/

//cuando oprima el boton claro
//el tema light es ADD al html en su atributo
//cuando activo el tema light me desactiva appearanceIsActive en dark

// Botón "Claro" del bloque de Apariencia del menú lateral
const whiteTheme = document.querySelector(`.appearanceButtonLight`)
// Botón "Oscuro" del bloque de Apariencia del menú lateral
const darkTheme = document.querySelector(`.appearanceButtonDark`)
// Etiqueta <html>: en su atributo data-theme se guarda el tema que leen los tokens de color
const htmlTheme = document.documentElement
// TODO: quitar los console.log de prueba antes de entregar
console.log(whiteTheme)
console.log(htmlTheme)

/**
 * Activa el tema claro al pulsar el botón "Claro"
 * @param  {void}      No recibe parámetros
 * @return {undefined} No tiene return
 */
function addWhiteTheme() {

    /**
     * Click en el botón "Claro": pone data-theme="light" en <html>
     * y marca este botón como activo (y desmarca el oscuro)
     * @param  {Event}     e  Evento del click
     * @return {undefined}    No tiene return
     */
    whiteTheme.addEventListener(`click`, (e) => {
        console.log(`Haciendo CLICK en .appearanceButtonLight, para cambiar el tema`)
        htmlTheme.setAttribute(`data-theme`, `light`)
        whiteTheme.classList.add(`appearanceIsActive`)
        darkTheme.classList.remove(`appearanceIsActive`)
    }
    )
}
addWhiteTheme()

//cuando oprima el boton oscuro
//el tema dark es ADD al html en su atributo
//cuando activo el tema dark me desactiva appearanceIsActive en light

console.log(darkTheme)

/**
 * Activa el tema oscuro al pulsar el botón "Oscuro"
 * @param  {void}      No recibe parámetros
 * @return {undefined} No tiene return
 */
function addDarkTheme() {
    /**
     * Click en el botón "Oscuro": pone data-theme="dark" en <html>
     * y marca este botón como activo (y desmarca el claro)
     * @param  {Event}     e  Evento del click
     * @return {undefined}    No tiene return
     */
    darkTheme.addEventListener(`click`, (e) => {
        console.log(`Haciendo CLICK en .appearanceButtonDark, para cambiar el tema`)
        htmlTheme.setAttribute(`data-theme`, `dark`)
        darkTheme.classList.add(`appearanceIsActive`)
        whiteTheme.classList.remove(`appearanceIsActive`)
    }
    )
}
addDarkTheme()

// Valida en que tema esta la pagina y coloca la clase .appearanceIsActive en el boton correspondiente

// true si el sistema operativo del usuario está en modo oscuro
const esModoOscuro = window.matchMedia('(prefers-color-scheme: dark)').matches;


/**
 * Marca como activo el botón de Apariencia que coincide con el tema del sistema al cargar la página
 * @param  {void}      No recibe parámetros (usa la constante esModoOscuro)
 * @return {undefined} No tiene return
 */
function addIsActive() {
    if (esModoOscuro === true) {
        darkTheme.classList.add(`appearanceIsActive`);
        whiteTheme.classList.remove(`appearanceIsActive`)
    } else {
        darkTheme.classList.remove(`appearanceIsActive`);
        whiteTheme.classList.add(`appearanceIsActive`)
    }
}

console.log(`esModoOscuro`, esModoOscuro)

addIsActive()
/*---------- Tema claro / oscuro ----------*/

/*---------- Menú lateral ----------*/

// cuando oprimo el boton hamburguesa
// toggle la clase isOpen

// Botón hamburguesa de la cabecera que abre el menú
const menuButtonOpen = document.querySelector(`.headerSpanOpen`)
// Botón de cerrar que está dentro del menú lateral
const menuButtonClose = document.querySelector(`.headerSpanClose`)
// Menú lateral (<aside>) que se muestra u oculta con la clase isOpen
const sidebar = document.querySelector(`.sidebar`)

// Solo se ejecuta si la página tiene los tres elementos del menú
if (menuButtonOpen && menuButtonClose && sidebar) {
    /**
     * Abre o cierra el menú lateral y avisa a los lectores de pantalla con aria-expanded
     * @param  {Boolean}   isOpen  true para abrir el menú, false para cerrarlo
     * @return {undefined}         No tiene return
     */
    const setMenuOpen = (isOpen) => {
        sidebar.classList.toggle(`isOpen`, isOpen)
        menuButtonOpen.setAttribute(`aria-expanded`, String(isOpen))
    }

    // Click en la hamburguesa: si el menú está cerrado lo abre y si está abierto lo cierra
    menuButtonOpen.addEventListener(`click`, () => {
        setMenuOpen(!sidebar.classList.contains(`isOpen`))
    })

    // Click en cerrar: cierra el menú y devuelve el foco a la hamburguesa para quien navega con teclado
    menuButtonClose.addEventListener(`click`, () => {
        setMenuOpen(false)
        menuButtonOpen.focus()
    })

    /**
     * Tecla Escape: cierra el menú si está abierto
     * @param  {KeyboardEvent} event  Evento de la tecla pulsada
     * @return {undefined}            No tiene return
     */
    document.addEventListener(`keydown`, (event) => {
        if (event.key === `Escape` && sidebar.classList.contains(`isOpen`)) {
            // stopPropagation evita que otros scripts (como el juego del hero) reciban también el Escape
            event.preventDefault()
            event.stopPropagation()
            setMenuOpen(false)
            menuButtonOpen.focus()
        }
    })
}
/*---------- Menú lateral ----------*/

/*---------- Pestañas y hash ----------*/

// cuando oprimo el boton de tabs oculta el contenido de los tabs y muestra el contenido del tab correspondiente al boton que oprimo

// Botones de las pestañas: el botón en la posición i abre el contenido en la posición i
const buttons = document.querySelectorAll(`.tabButton`)
// Contenidos de las pestañas, en el mismo orden que los botones
const textos = document.querySelectorAll(`.tabContent`)

console.log(buttons)
console.log(textos)

// Recorro los botones y a cada uno le asigno su click
buttons.forEach((_, i) => {
    /**
     * Click en una pestaña: deja activo solo ese botón y visible solo su contenido
     * @param  {Event}     e  Evento del click
     * @return {undefined}    No tiene return
     */
    buttons[i].addEventListener(`click`, (e) => {

        // Quito isActive a todos los botones
        buttons.forEach((_, i) => {
            buttons[i].classList.remove(`isActive`)
        });

        // Activo el botón pulsado
        buttons[i].classList.add(`isActive`);

        // Oculto todos los contenidos
        textos.forEach((_, i) => {
            textos[i].classList.remove(`isVisible`)
        });

        // Muestro el contenido que está en la misma posición que el botón
        textos[i].classList.add(`isVisible`);

    });

});

// si llego desde el home con /eras.html#ejemplo
// muestro la pestaña de esa era

/**
 * Abre la pestaña cuyo id coincide con el hash de la URL (por ejemplo eras.html#trench)
 * @param  {void}      No recibe parámetros (lee window.location.hash)
 * @return {undefined} No tiene return
 */
const openTabHash = () => {
    // Parte de la URL desde el # (por ejemplo "#trench"), o "" si no hay
    const hash = window.location.hash

    if (hash) {
        // El hash funciona como selector de id, así que busca el elemento con ese id
        const seccion = document.querySelector(hash)

        // Busco en qué posición está ese contenido para activar el botón de la misma posición
        textos.forEach((_, i) => {
            if (textos[i] === seccion) {

                buttons.forEach((_, i) => {
                    buttons[i].classList.remove(`isActive`)
                });

                buttons[i].classList.add(`isActive`);

                textos.forEach((_, i) => {
                    textos[i].classList.remove(`isVisible`)
                });

                textos[i].classList.add(`isVisible`);
            }
        });
    }
}

openTabHash()
/*---------- Pestañas y hash ----------*/

/*---------- Filtros ----------*/

// Cuando hago CLICK en un .filterButton
// quito ButtonIsActive a todos y se lo pongo al pulsado
// averiguo la categoría del botón
// recorro todos los .timelineItem add isInvisible
// si tiene la categoria todos le remove isInvisible
// si no, reviso que categoria tiene y le remove isInvisible

// Botones del filtro de la línea del tiempo
const filterButtons = document.querySelectorAll(`.filterButton`)
// Elementos que se filtran: cada uno lleva como clase su categoría
const filterItems = document.querySelectorAll(`.filterItem`)
// Categoría de cada botón, en el mismo orden que los botones del HTML ("todos" muestra todo)
// timeline.html solo tiene 5 botones, así que solo se usan las 5 primeras; "lugares", "personajes" y "facciones" no tienen botón
const categorias = ["todos", "dema", "trench", "rebelion", "recap", "lugares", "personajes", "facciones"]

// Recorro los botones del filtro y a cada uno le asigno su click
filterButtons.forEach((_, i) => {
    /**
     * Click en un botón del filtro: lo marca como activo y deja visibles
     * solo los elementos de su categoría (o todos si es "todos")
     * @param  {Event}     e  Evento del click
     * @return {undefined}    No tiene return
     */
    filterButtons[i].addEventListener(`click`, (e) => {

        filterButtons.forEach((_, i) => {
            filterButtons[i].classList.remove(`buttonIsActive`)
        });

        filterButtons[i].classList.add(`buttonIsActive`);

        // j es la posición del elemento; i sigue siendo la posición del botón pulsado
        filterItems.forEach((_, j) => {

            // Primero oculto el elemento y después lo muestro si coincide
            filterItems[j].classList.add(`isInvisible`);

            if (categorias[i] === `todos`) {

                filterItems[j].classList.remove(`isInvisible`);
            }

            // El elemento tiene la clase de la categoría del botón
            else if (filterItems[j].classList.contains(categorias[i])) {
                filterItems[j].classList.remove(`isInvisible`);
            }
        })
    })


});

// Filtro del diccionario: funciona igual que el anterior, con sus propios botones y categorías

// Botones del filtro del diccionario
const filterButtonsD = document.querySelectorAll(`.filterButtonD`)
// Filas de la tabla del diccionario que se filtran
const filterItemsD = document.querySelectorAll(`.filterItemD`)
// Categoría de cada botón del diccionario, en el mismo orden que en el HTML
const categoriasD = ["todos", "lugares", "personajes", "facciones"]

// Recorro los botones del diccionario y a cada uno le asigno su click
filterButtonsD.forEach((_, i) => {
    /**
     * Click en un botón del diccionario: lo marca como activo y deja visibles
     * solo las filas de su categoría (o todas si es "todos")
     * @param  {Event}     e  Evento del click
     * @return {undefined}    No tiene return
     */
    filterButtonsD[i].addEventListener(`click`, (e) => {

        filterButtonsD.forEach((_, i) => {
            filterButtonsD[i].classList.remove(`buttonIsActive`)
        });

        filterButtonsD[i].classList.add(`buttonIsActive`);

        filterItemsD.forEach((_, j) => {

            filterItemsD[j].classList.add(`isInvisible`);

            if (categoriasD[i] === `todos`) {

                filterItemsD[j].classList.remove(`isInvisible`);
            }

            else if (filterItemsD[j].classList.contains(categoriasD[i])) {
                filterItemsD[j].classList.remove(`isInvisible`);
            }
        })
    })


});

// Filtro de Personajes: funciona igual que el de timeline, con sus propios botones y categorías

// Botones del filtro de Personajes
const filterButtonsC = document.querySelectorAll(`.filterButtonC`)
// Tarjetas de personajes que se filtran (la principal y las .blogCard); una tarjeta puede tener dos categorías, por ejemplo "banditos facciones"
const filterItemsC = document.querySelectorAll(`.filterItemC`)
// Categoría de cada botón de Personajes, en el mismo orden que en el HTML (Todos, Banditos, Los 9 Obispos, Facciones)
const categoriasC = ["todos", "banditos", "obispos", "facciones"]

// Recorro los botones de Personajes y a cada uno le asigno su click
filterButtonsC.forEach((_, i) => {
    /**
     * Click en un botón de Personajes: lo marca como activo y deja visibles
     * solo las tarjetas de su categoría (o todas si es "todos")
     * @param  {Event}     e  Evento del click
     * @return {undefined}    No tiene return
     */
    filterButtonsC[i].addEventListener(`click`, (e) => {

        filterButtonsC.forEach((_, i) => {
            filterButtonsC[i].classList.remove(`buttonIsActive`)
        });

        filterButtonsC[i].classList.add(`buttonIsActive`);

        filterItemsC.forEach((_, j) => {

            filterItemsC[j].classList.add(`isInvisible`);

            if (categoriasC[i] === `todos`) {

                filterItemsC[j].classList.remove(`isInvisible`);
            }

            else if (filterItemsC[j].classList.contains(categoriasC[i])) {
                filterItemsC[j].classList.remove(`isInvisible`);
            }
        })
    })


});
/*---------- Filtros ----------*/

/*---------- Audio ----------*/

// cuando oprimo el boton de audio reproduce el audio

// Botón de reproducir del reproductor
const botonAudio = document.querySelector(`.playerButton`)
// Etiqueta <audio> que se reproduce
const playerAudio = document.querySelector(`.playerAudio`)

// Solo se ejecuta en las páginas que tienen reproductor
if (botonAudio && playerAudio) {
    // Click en el botón: alterna entre reproducir y pausar el audio
    botonAudio.addEventListener(`click`, () => {
        if (playerAudio.paused) {
            playerAudio.play()
            botonAudio.textContent = `Pausa El Audio Oculto`
        } else {
            playerAudio.pause()
            botonAudio.textContent = `Reproducir El Audio Oculto`
        }
    })
}
/*---------- Audio ----------*/
