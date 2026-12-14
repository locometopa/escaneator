# Escaneator — resumen para continuar

Documento de traspaso: todo lo necesario para seguir el proyecto en otra conversación u otra herramienta.
Fecha: 14 de diciembre de 2026 · Versión actual: **1.1.0**

## Qué es

Programa de Windows para:

1. **Imprimir etiquetas**: se ponen las medidas de la hoja, se diseña la etiqueta y se imprimen todas o solo las elegidas.
2. **Rellenar impresos o folletos ya impresos**: se escanea la hoja, se escribe encima en pantalla y al imprimir sale
   solo lo escrito, colocado en su sitio sobre el original que se mete en la impresora.

## Dónde está

- Carpeta de trabajo: `C:\Proyectos\escaneator`
- Está en GitHub, **público**: `locometopa/escaneator`. El instalador de Windows se compila con **GitHub Actions**.

## Tecnología

- **Tauri 2** (Rust por dentro + interfaz web por fuera). Elegida por ser nueva frente a lo ya usado en otros
  proyectos (Python/PyQt6, Node, C#/.NET/WPF/WebView2, Android).
- Interfaz en HTML, CSS y JavaScript **sin paso de compilación** (sin frameworks ni bundler).
- Librerías incluidas en `src/lib`: SheetJS (`xlsx.mini.min.js`) para Excel y pdf.js (`pdf.min.mjs`,
  `pdf.worker.min.mjs`) para abrir PDF.
- Escáner: WIA de Windows, llamado desde Rust a través de un guion de PowerShell.

## Estructura

```
escaneator/
├─ src/                      Interfaz
│  ├─ index.html
│  ├─ estilo.css
│  ├─ app.js                 Toda la lógica de la interfaz
│  └─ lib/                   xlsx y pdf.js
├─ src-tauri/                Parte nativa
│  ├─ Cargo.toml
│  ├─ build.rs
│  ├─ tauri.conf.json        Ventana, instalador NSIS en español, dragDropEnabled: false
│  ├─ capabilities/default.json
│  ├─ icons/
│  └─ src/
│     ├─ main.rs
│     ├─ lib.rs              Comandos: listar/guardar/leer/borrar trabajos, listar_escaneres, escanear
│     └─ escaner.ps1         Guion WIA (va incrustado en el .exe)
├─ package.json              Solo trae @tauri-apps/cli
├─ compilar-github.yml       Receta de GitHub Actions (hay que copiarla a .github\workflows\compilar.yml)
├─ compilar.bat / probar.bat Para compilar o probar en el PC (necesita Node.js, Rust y Build Tools)
├─ LEEME.md
└─ CONTINUAR.md              Este documento
```

## Lo aprendido del mercado (1.1)

Se estudió Canon Easy-PhotoPrint Editor / My Image Garden, Epson Photo+, el asistente de fotos de Windows, Avery Design & Print y Rasterbator. Lo adaptado:

- **Fotos en tres pasos como Canon: Diseño → Fotos → Imprimir.**
  - Diseño es un catálogo por tipos (una foto por hoja, varias en un folio, collage, fotos de carné, hoja de contactos, paquete de fotos), dibujado con los huecos reales.
  - En Fotos, la hoja muestra los huecos (vacíos con «+») y debajo está la bandeja con tus fotos: se colocan solas en orden; arrastrar una foto de la bandeja a un hueco la cambia de sitio; clic en una foto de la hoja abre su edición en el panel.
  - Carné y paquete repiten la misma foto en todos los huecos («Copias de esta foto» = hojas).
  - Fecha de la cámara (EXIF, o la del archivo) en una esquina, nombre del archivo debajo y filtro sepia.
  - El modelo de huecos está en `rejillaFoto()` (devuelve `huecos` en mm): rejilla, tamaño exacto, collage libre (`f.libre`, fracciones) y medidas fijas (`f.mm`). Los diseños están en `DISENOS`.
- **Etiquetas:** buscador por código o medida del paquete (Avery L71xx/J81xx, APLI 1273/1279/1283/4719, Brother DK-11209, «70x37»…); más hojas habituales; orden de relleno por filas o por columnas (como Avery).
- **Póster:** mapa de folios en Imprimir para no imprimir algunos (como Epson), y guía de montaje.

## Organización de la pantalla (1.0)

Desde la 1.0 las cuatro partes de la pantalla tienen siempre el mismo papel:

- **Cabecera**: logo (vuelve al inicio), nombre del módulo, pasos y Guardar.
- **Mesa** (izquierda): lo que estás haciendo. La hoja sobre una alfombrilla de corte, o la bandeja de fotos (Fotos, paso 1) o la tabla (Etiquetas, Datos). Debajo, una barra fija con «Hoja X de N» y el zoom.
- **Panel** (derecha): título y explicación del paso, y sus opciones en secciones plegables que recuerdan si están abiertas.
- **Pie**: Atrás, resumen y Siguiente; en el último paso, **Imprimir**.

El último paso de los cuatro módulos es igual: la hoja a la izquierda y los ajustes de impresión en el panel (bordes, impresora y «Configurar la impresora», calidad y copias, «¿Sale desplazado?»). Ya no hay ventana emergente de imprimir.

Fotografías tiene tres pasos: Fotos (bandeja; se pueden soltar fotos desde una carpeta), Colocar (papel y colocación) e Imprimir. En Etiquetas · Hoja, las hojas habituales están en el panel y la hoja siempre en la mesa (se pueden arrastrar las etiquetas y tirar de su esquina).

Al elegir una hoja de etiquetas ya no se redondean sus posiciones a medio milímetro (antes desplazaba la impresión hasta 0,15 mm).

## Cómo funciona la interfaz (0.9)

Pantalla de inicio con cuatro tarjetas (etiquetas, impresos, fotografías y pósters) y trabajos guardados. Después, pasos guiados con «Atrás / Siguiente».

**Etiquetas**: Hoja → Diseño → Datos → Imprimir
- *Hoja*: una hoja puede tener varios tamaños de etiqueta, cada uno con sus columnas, filas, medidas y posición. Hay dos pestañas: «Elegir una plantilla» (galería con el dibujo de cada plantilla, A4 y rollo, y medidas editables en mm a la derecha; hay una de ejemplo, «Hojas con varios tamaños») y «Colocar las etiquetas a mano» (cada tamaño se arrastra a su sitio y se le da medida tirando de la esquina; botón «+ Añadir otro tamaño de etiqueta»). Se puede poner debajo una foto o un escaneo de la hoja para calcarla y colocar los tamaños encima.
  Hay botones de tamaños de página habituales (A4, A4 horizontal, A5, A5 horizontal, A3, A6, Carta, Oficio, B5) además del personalizado (ancho/alto a mano). Al cambiar de página, mover o teclear medidas, las etiquetas que se saldrían se recortan o se reducen en número para caber (encaje automático).
- *Diseño*: clic en un hueco y se escribe ahí mismo; arrastrar para mover; barrita flotante (tamaño, negrita,
  alineación, letra, duplicar, borrar). Los datos que cambian son **fichas de color** que se arrastran a la etiqueta.
  También imágenes o logo. Se elige qué tamaño se diseña, y un botón copia el diseño a los demás tamaños (adaptado en proporción).
  Ejemplos para empezar agrupados por categorías: Básicos; Cocina (especias, tarro/conserva, congelador, fecha de apertura); Hogar (caja de guardado, nombre para el colegio, cable/enchufe, archivador); Lavandería (cuidado de la ropa, nombre en ropa); Negocio (precio, envío, empresa/remite, talla, producto y fecha). Se adaptan a la medida de la etiqueta y traen datos de muestra.
- *Datos*: tabla (a mano, importar Excel/CSV, pegar desde Excel), casilla por fila y copias. Si el diseño no usa
  fichas, solo pregunta cuántas etiquetas.
- *Imprimir*: vista de la hoja; clic en las posiciones ya usadas para saltarlas (solo primera hoja); borde de prueba;
  ajuste de impresora en mm. Se marca qué tamaños se imprimen.

**Impresos**: Hoja → Rellenar → Imprimir
- *Hoja*: escanear (solo programa instalado) o abrir foto/PDF; tamaño de hoja (la lista también incluye esos tamaños de página habituales); girar; colocar la imagen.
- *Rellenar*: clic donde se quiera escribir; arrastrar; flechas mueven 0,5 mm.
- *Imprimir*: solo sale el texto; casilla para imprimir también la imagen (prueba en folio blanco); ajuste en mm.

**Fotografías**: Fotos → Imprimir (tercera tarjeta del inicio)
- *Fotos*: menús ordenados por secciones: **Hoja**, **Disposición**, **Separación y márgenes**, **Encuadre**, **Marco blanco (por foto)** y **Tus fotos**. Tamaño de papel (10×15, 13×18, 15×20, 9×13, cuadrada, carné, A4, Carta) y orientación Vertical/Horizontal; «rellenar (recorta)» o «entera (completa)»; añadir varias fotos a la vez; copias por foto; girar, reordenar o quitar cada foto.
- *Disposición*: «Collage (rellena la hoja)» con 1, 2, 3, 4, 6 o 9 fotos, o columnas×filas, y la rejilla llena todo el folio; o «Tamaño exacto» (10×15 y otros), para recortar cada foto a esa medida.
- *Separación y márgenes*: «Separación entre fotos» y «Margen de la hoja», en mm; a 0 no quedan huecos blancos y las fotos llegan al borde (impresión sin bordes). Antes aparecían huecos blancos.
- *Encuadre por foto*: cada foto tiene `enc` {zoom, ox, oy, flip}. Se arrastra con el ratón dentro de su hueco, en la hoja y en el editor, y hay zoom. «Rellenar» recorta; «Entera» entra completa.
- *Marco blanco*: la hoja tiene `marco` {arriba, abajo, izq, der} en vez de un borde único; cada lado es independiente, con botones «Los 4 iguales» y «Sin marco». Líneas de corte.
- *Editor por foto*: el botón «Editar» abre un editor dedicado con botón «Volver»: vista grande para encuadrar arrastrando, zoom, Centrar, Girar 90°, Espejo; color y luz (brillo, contraste, color, nitidez, Auto‑arreglo, Blanco y negro, Restablecer); mejora con IA (local Real-ESRGAN y Gemini); y «Aplicar color y marco a todas».
- *Imprimir*: imprime en papel del tamaño elegido.
  - Ventana única «Imprimir…» (función `ventanaImprimir`): elige impresora, calidad y copias. Los niveles de calidad están en `OPC_CALIDAD` (dpi y formato JPEG/PNG). Genera el PDF a tamaño exacto (`generarPdfFoto`, con `canvasFotoPagina`) y lo envía a la impresora con SumatraPDF.
- Mejora local (sin conexión) desde el editor: brillo, contraste, color (saturación), nitidez, «Auto‑arreglo» (niveles automáticos), Blanco y negro y «Restablecer». Se guarda a máxima resolución y sin destruir el original (salvo con IA, que lo reemplaza).
- Mejora con IA (solo en el programa instalado):
  - «Agrandar y limpiar»: IA local Real-ESRGAN, sin conexión, sin clave y sin coste; agranda x4 y limpia. Necesita GPU compatible con Vulkan. Si el motor no está incluido, el botón sale desactivado.
  - «Mejorar con Gemini»: IA de Google por internet; clave de API propia (en «Ajustes», solo en ese equipo); coste por foto. Modelo por defecto gemini-2.5-flash-image (configurable).
  - Ambas reemplazan el original por la versión mejorada; los ajustes manuales siguen encima.
  - DeepSeek descartado: no tiene API para imágenes, solo texto.
- Modelo interno: `st.foto` con hoja, foto `{w,h}`, modo cover/contain, `marco` {arriba, abajo, izq, der} en la hoja, guias y `fotos[]`. Cada foto lleva `enc` {zoom, ox, oy, flip}. La rejilla se calcula con `rejillaFoto`.
- Modelo de la mejora: cada foto guarda `original` + `src` procesado + `aj` {brillo,contraste,color,nitidez,auto}. Funciones: `procesarFoto`, `autoNiveles`, `enfocar`.

**Pósters**: Imagen → Montaje → Imprimir y pegar (cuarta tarjeta del inicio)
- *Imagen*: foto o PDF.
- *Montaje*: por folios (2×2, 3×3, 2×1, 3×4… o columnas×filas) o por tamaño final (ancho en cm); el programa calcula cuántos folios y el tamaño final. Imagen «Rellenar (recorta)» o «Entera». «Solape» en mm. «Marcas de corte y pegado»: línea de puntos y número de folio F·C (fila·columna).
- *Imprimir*: salen todos los folios, cada uno con su número; se recorta por la línea y se pegan solapando.
  Misma ventana única «Imprimir…» que en fotos (`ventanaImprimir`), con los mismos niveles de `OPC_CALIDAD`; genera el PDF con `generarPdfPoster` y `canvasPosterTile`.
- Modelo interno: `st.poster` con hoja, img, modo (`folios` | `tamaño`), cols/filas, anchoObj, ajuste (`cover` | `contain`), solape y marcas. Funciones: `posterGrid`, `imgEnPoster`, `pintarTileEn`.

**Detalles internos útiles**
- Por dentro los datos se guardan en el texto como `{Columna}`; en pantalla se pintan como fichas y al imprimir se
  sustituyen. El usuario nunca ve las llaves.
- La misma función dibuja en pantalla y en papel, en milímetros reales; se imprime con `window.print()` y
  `@page { size: ANCHO ALTO; margin: 0 }`.
- Trabajos guardados como `.json` en `Documentos\Escaneator` (en navegador, en `localStorage`).
- Encaje automático de las etiquetas en la página con las funciones `encajarZona` y `encajarHoja`. El modo foto (`st.foto`) tiene su propio modelo (ver Fotografías).
- Pósters: el reparto en folios con solape se calcula con `posterGrid`.
- Fotografías: `framing()` y `celdaFoto()` dibujan la foto con el mismo código en pantalla y en impresión; `habilitarEncuadre()` activa el arrastre con el ratón.
- `app.js` detecta si corre dentro de Tauri (`window.__TAURI__`); si no, funciona en modo prueba de navegador.
- La hoja guarda sus tamaños en `hoja.zonas[]`: cada zona tiene x, y, cols, filas, w, h, sepH, sepV, campos[] y activo. Los trabajos guardados con el formato anterior se convierten solos al abrirlos.
- Comandos nativos nuevos de la mejora con IA (en Rust, `lib.rs`):
  - `ia_local_disponible`: indica si el motor local está disponible.
  - `mejorar_ia_local`: Real-ESRGAN empaquetado en `resources/realesrgan`, descargado por GitHub Actions al compilar.
  - `mejorar_ia_gemini`: HTTP a `generativelanguage.googleapis.com` con reqwest + native-tls. La clave de Gemini se guarda en `localStorage` con la clave `esc:ia`.
- Comandos nativos de impresión directa (0.9, en Rust, `lib.rs`):
  - `imprimir_disponible`: comprueba si la impresión directa está disponible.
  - `listar_impresoras`: lista las impresoras del equipo.
  - `imprimir_pdf`: envía el PDF a la impresora con SumatraPDF.
  - SumatraPDF va empaquetado en `resources/sumatra`, descargado por GitHub Actions al compilar.
  - En la vista de prueba del navegador, el botón guarda el PDF (tamaño exacto) en vez de imprimir.
- Limitación de Windows: un programa no puede forzar al 100 % un papel no estándar. Los tamaños estándar (A4, A5, A6, A3, Carta) se fuerzan solos; para 10×15 hay que dejarlo como predeterminado de la impresora una sola vez.
- Calidad de impresión (0.9.1): la calidad controla los ppp del PDF. «Máxima» usa PNG sin pérdida para que el color cambie menos. El color exacto depende del perfil de color y de la impresora; no se puede igualar del todo a la pantalla.

## Estado: qué está probado y qué no

| Parte | Estado |
|---|---|
| Interfaz completa (los dos flujos) | Probada en navegador de principio a fin |
| Medidas de impresión | Comprobadas en PDF: los textos caen en su milímetro |
| Importar CSV, guardar y abrir | Probado en navegador |
| Código Rust (`lib.rs`) | Compila correctamente en GitHub Actions |
| Escáner (WIA / `escaner.ps1`) | **Sin probar** con un escáner real |
| Guardado en Documentos | **Sin probar** (depende de Rust) |
| Arrastrar fichas dentro de Tauri | Sin probar en WebView2 (por eso `dragDropEnabled: false`) |
| Impresora de rollo | Sin probar con impresora real |
| Impresión directa sin diálogo | Sin probar en Windows real |

Para probar hoy sin instalar nada: doble clic en `src\index.html` (no funcionan el escáner ni los PDF).

## Siguientes pasos

1. Instalar y probar con escáner e impresora reales; afinar `escaner.ps1` si el escáner no responde.
2. Probar etiquetas en un folio normal con «Dibujar el borde» y ajustar medidas de las plantillas.
3. Probar la mejora con IA en Windows real: con GPU compatible con Vulkan (Real-ESRGAN) y con una clave de Gemini.
4. Probar la impresión directa sin diálogo en Windows real (con 10×15 puesto como predeterminado en la impresora).

## Ideas apuntadas, sin hacer

- Códigos de barras y QR en las etiquetas.
- Rellenar impresos con una lista de datos (un impreso por fila).
- Varias páginas en un impreso (ahora solo la primera del PDF).
- Actualizaciones automáticas desde GitHub.
- Deshacer (Ctrl+Z).

## Decisiones ya tomadas

- Nombre: Escaneator. Tecnología: Tauri 2.
- Escaneo: desde el programa y también abriendo imagen o PDF.
- Impresoras: de folios y de rollo.
- Datos de etiquetas: a mano y desde lista (Excel/CSV).
- Interfaz: asistente paso a paso, escribir directamente sobre la hoja, sin textos con llaves.
- Idioma de todo: español.

## Texto para pegar al empezar en otro sitio

> Sigo con mi programa Escaneator (Tauri 2, Rust + web) en `C:\Proyectos\escaneator`. Lee `CONTINUAR.md` y
> `LEEME.md` de esa carpeta para ver cómo está. La interfaz (versión 1.1.0) funciona en navegador y el inicio tiene cuatro opciones (etiquetas, impresos, fotografías y pósters). Está en GitHub y el
> instalador de Windows se compila con GitHub Actions; falta probar con escáner, impresora e impresión directa reales. Respóndeme en español.
