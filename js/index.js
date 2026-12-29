`use strict`
//cuando oprima el boton claro
//el tema light es ADD al html en su atributo
//cuando activo el tema light me desactiva appearanceIsActive en dark 

const whiteTheme = document.querySelector(`.appearanceButtonLight`)
const darkTheme = document.querySelector(`.appearanceButtonDark`)
const htmlTheme = document.documentElement
console.log(whiteTheme)
console.log(htmlTheme)

function addWhiteTheme() {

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
//cuando activo el tema light me desactiva appearanceIsActive en dark 

console.log(darkTheme)

function addDarkTheme() {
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

const esModoOscuro = window.matchMedia('(prefers-color-scheme: dark)').matches;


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

// cuando oprimo el boton hamburguesa 
// toggle la clase isOpen

const menuButtonOpen = document.querySelector(`.headerSpanOpen`)
const menuButtonClose = document.querySelector(`.headerSpanClose`)
const sidebar = document.querySelector(`.sidebar`)

if (menuButtonOpen && menuButtonClose && sidebar) {
    const setMenuOpen = (isOpen) => {
        sidebar.classList.toggle(`isOpen`, isOpen)
        menuButtonOpen.setAttribute(`aria-expanded`, String(isOpen))
    }

    menuButtonOpen.addEventListener(`click`, () => {
        setMenuOpen(!sidebar.classList.contains(`isOpen`))
    })

    menuButtonClose.addEventListener(`click`, () => {
        setMenuOpen(false)
        menuButtonOpen.focus()
    })

    document.addEventListener(`keydown`, (event) => {
        if (event.key === `Escape` && sidebar.classList.contains(`isOpen`)) {
            event.preventDefault()
            event.stopPropagation()
            setMenuOpen(false)
            menuButtonOpen.focus()
        }
    })
}

// cuando oprimo el boton de tabs oculta el contenido de los tabs y muestra el contenido del tab correspondiente al boton que oprimo

const buttons = document.querySelectorAll(`.tabButton`)
const textos = document.querySelectorAll(`.tabContent`)

console.log(buttons)
console.log(textos)

buttons.forEach((_, i) => {
    buttons[i].addEventListener(`click`, (e) => {

        buttons.forEach((_, i) => {
            buttons[i].classList.remove(`isActive`)
        });

        buttons[i].classList.add(`isActive`);

        textos.forEach((_, i) => {
            textos[i].classList.remove(`isVisible`)
        });

        textos[i].classList.add(`isVisible`);

    });

});

// si llego desde el home con /eras.html#ejemplo
// muestro la pestaña de esa era
const openTabHash = () => {
    const hash = window.location.hash

    if (hash) {
        const seccion = document.querySelector(hash)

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

// Cuando hago CLICK en un .filterButton
    // quito ButtonIsActive a todos y se lo pongo al pulsado
    // averiguo la categoría del botón
    // recorro todos los .timelineItem add isInvisible
        // si tiene la categoria todos le remove isInvisible
        // si no, reviso que categoria tiene y le remove isInvisible  

const filterButtons = document.querySelectorAll(`.filterButton`)
const filterItems = document.querySelectorAll(`.filterItem`)
const categorias = ["todos", "dema", "trench", "rebelion", "recap", "lugares", "personajes", "facciones"]

filterButtons.forEach((_, i) => {
    filterButtons[i].addEventListener(`click`, (e) => {

        filterButtons.forEach((_, i) => {
            filterButtons[i].classList.remove(`buttonIsActive`)
        });

        filterButtons[i].classList.add(`buttonIsActive`);

    filterItems.forEach((_, j) =>{

        filterItems[j].classList.add(`isInvisible`);

        if (categorias[i] === `todos`){

            filterItems[j].classList.remove(`isInvisible`);
        }

        else if (filterItems[j].classList.contains(categorias[i])) {
                filterItems[j].classList.remove(`isInvisible`);
            }
        })
    })
        

});

const filterButtonsD = document.querySelectorAll(`.filterButtonD`)
const filterItemsD = document.querySelectorAll(`.filterItemD`)
const categoriasD = ["todos", "lugares", "personajes", "facciones"]

filterButtonsD.forEach((_, i) => {
    filterButtonsD[i].addEventListener(`click`, (e) => {

        filterButtonsD.forEach((_, i) => {
            filterButtonsD[i].classList.remove(`buttonIsActive`)
        });

        filterButtonsD[i].classList.add(`buttonIsActive`);

    filterItemsD.forEach((_, j) =>{

        filterItemsD[j].classList.add(`isInvisible`);

        if (categoriasD[i] === `todos`){

            filterItemsD[j].classList.remove(`isInvisible`);
        }

        else if (filterItemsD[j].classList.contains(categoriasD[i])) {
                filterItemsD[j].classList.remove(`isInvisible`);
            }
        })
    })
        

});

// cuando oprimo el boton de audio reproduce el audio

const botonAudio = document.querySelector(`.playerButton`)
const playerAudio = document.querySelector(`.playerAudio`)

if (botonAudio && playerAudio) {
    botonAudio.addEventListener(`click`, () => {
        playerAudio.play()
    })
}
