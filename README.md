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
    Home --> Timeline["Línea de tiempo"]
    Home --> Archives["archives.html<br/>Archivos de Dema"]
    Archives --> Doc["archives-document.html<br/>Documento del archivo"]
    Home --> Dict["Diccionario del Lore"]
    Home --> Chars["characters.html<br/>Personajes y Facciones"]
    Home --> Eras["Eras de la historia"]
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

## Estructura del proyecto

```
├── index.html               # Inicio
├── archives.html            # Archivos de Dema
├── archives-document.html   # Documento individual
├── characters.html          # Personajes y facciones
├── theories.html            # Teorías
├── template-structure.html  # Plantilla base
├── css/                     # Un CSS por página
├── js/                      # Scripts
└── docs/                    # Capturas del diseño
```

## Convención de desarrollo

Las clases CSS y los atributos `class` de HTML usan **lower camelCase**:

- Bloque: `sidebar`, `mainToolbar`, `footerContainer`
- Elemento dentro de un bloque: `brandName`, `menuItem`, `heroTitle`
- Modificador o estado: `appearanceButtonLight`, `appearanceButtonDark`

No se usan guiones, doble guion ni guiones bajos en los nombres de clases. La estructura del proyecto se organiza en bloques independientes por página, manteniendo una sola hoja CSS por HTML.

## Cómo verlo

Abre `index.html` en el navegador. No necesita instalación.

## Bitácora

De lo más reciente a lo más antiguo, según el historial de `main`.

### En progreso (sin commit)

- Selector de tema claro / oscuro en `js/index.js`, con la clase `appearanceIsActive` en el botón elegido.
- Menú lateral que se abre y se cierra con dos botones (iconos en `assets/`) usando la clase `isOpen`.
- Ajustes de `css/index.css` e `index.html` para el menú, el separador del footer y el desbordamiento horizontal.
- Pendiente: guardar el tema, estado inicial del menú según el tamaño de pantalla, estilos responsive y accesibilidad de los botones.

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
