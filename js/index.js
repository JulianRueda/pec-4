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

// cuando oprimo el boton hamburguesa 
// toggle la clase isOpen

const menuButtonOpen = document.querySelector(`.headerSpanOpen`)
const menuOpen = document.querySelector(`.sidebar`)

console.log(menuButtonOpen)
console.log(menuOpen)

function menuBehaviorOpen() {
    menuButtonOpen.addEventListener(`click`, (e) => {
        console.log(`Haciendo CLICK en .headerSpan, pero estas cambiando el comportamiento del menu`)
        menuOpen.classList.toggle(`isOpen`)
    }
    )
}

menuBehaviorOpen()
// cuando oprimo el boton hamburguesa 
// toggle la clase isOpen
const menuButtonClose = document.querySelector(`.headerSpanClose`)
const menuClose = document.querySelector(`.sidebar`)

console.log(menuButtonClose)
console.log(menuClose)

function menuBehaviorClose() {
    menuButtonClose.addEventListener(`click`, (e) => {
        console.log(`Haciendo CLICK en .headerSpan, pero estas cambiando el comportamiento del menu`)
        menuClose.classList.toggle(`isOpen`)
    }
    )
}

menuBehaviorClose()


console.log(`js funciona`)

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


const botonAudio = document.querySelector( `.playerButton`)
const playerAudio = document.querySelector (`.playerAudio`) 

console.log(botonAudio)
console.log(playerAudio)

botonAudio.addEventListener(`click` , (e) => {
    playerAudio.play()
})

