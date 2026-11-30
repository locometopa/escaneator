# Escaneator

Programa para imprimir **etiquetas** y para **rellenar impresos o folletos ya impresos**: se escanea la hoja,
se escribe encima en pantalla y al imprimir solo sale lo escrito, colocado en su sitio sobre el original.

Versión 0.4.0 · Hecho con **Tauri 2** (Rust por dentro, interfaz web por fuera).

## Cómo se maneja

Pantalla de inicio con tres opciones (etiquetas, impresos y fotografías) y, a partir de ahí, pasos guiados (Hoja → Diseño → Datos → Imprimir).
Se escribe haciendo clic directamente sobre la etiqueta o la hoja, y se coloca arrastrando.
Los datos que cambian en cada etiqueta son fichas de color que se arrastran al diseño.

## Qué hace

**Etiquetas**
- Medidas de la hoja y de las etiquetas en milímetros, con plantillas habituales (A4 y rollo).
- Las etiquetas se ajustan solas a la página: las que se saldrían se recortan o se reducen en número para caber.
- Botones de tamaños de página habituales (A4, A4 horizontal, A5, A5 horizontal, A3, A6, Carta, Oficio, B5), además del tamaño personalizado.
- Diseño de la etiqueta con textos e imágenes; `{Nombre}` se sustituye por el dato de esa columna.
- Datos a mano, importados de Excel/CSV o pegados desde Excel. Casilla para elegir cuáles se imprimen y copias de cada una.
- Hojas empezadas: se marcan las posiciones ya usadas y se saltan.
- Hojas con varios tamaños de etiqueta: una hoja puede tener varios grupos, cada uno con sus columnas, filas y medidas. En «Colocar las etiquetas a mano» cada tamaño se arrastra a su sitio y se mide tirando de la esquina («+ Añadir otro tamaño de etiqueta»). Hay una plantilla de ejemplo, «Hojas con varios tamaños».
- Calcar la hoja: se puede poner debajo una foto o un escaneo de la hoja de etiquetas para colocar los tamaños encima.
- Diseño propio para cada tamaño, con un botón para copiar el diseño a los demás (adaptado en proporción).
- Ejemplos de diseño para empezar, agrupados por categorías: Básicos; Cocina (especias, tarro/conserva, congelador, fecha de apertura); Hogar (caja de guardado, nombre para el colegio, cable/enchufe, archivador); Lavandería (cuidado de la ropa, nombre en ropa); Negocio (precio, envío, empresa/remite, talla, producto y fecha). Se adaptan a la medida de la etiqueta y traen datos de muestra.
- Al imprimir se marca qué tamaños se imprimen.

**Impresos y folletos**
- Escanear desde el programa (escáner de Windows, WIA) o abrir una imagen o un PDF.
- Doble clic sobre la hoja para escribir; se arrastra y se ajusta al milímetro.
- Al imprimir sale solo el texto. Hay una casilla para imprimir también la imagen y probar en un folio en blanco.
- Ajuste de la impresora en milímetros por si todo sale desplazado.

**Fotografías**
- Elegir el tamaño del papel (10×15, 13×18, 15×20, 9×13, cuadrada, carné, A4, Carta) y el de cada foto.
- Varias fotos por página en una rejilla automática centrada, o una foto por hoja. Se puede girar el tamaño.
- Ajuste de la imagen «rellenar (recorta)» o «entera (con bordes)», borde blanco en mm y líneas de corte.
- Añadir varias fotos a la vez, copias por foto, y girar, reordenar o quitar cada una.
- Se imprime en papel del tamaño elegido.

Los trabajos se guardan en `Documentos\Escaneator`.

## Carpetas

- `src/` — la interfaz (HTML, CSS y JavaScript, sin pasos de compilación).
- `src-tauri/` — la parte nativa en Rust: guardar trabajos y manejar el escáner (`src/escaner.ps1`).
- `compilar-github.yml` — receta para compilar el instalador de Windows en GitHub. Para activarla hay que copiarla a `.github\workflows\compilar.yml`.

## Probar sin instalar nada

Abre `src\index.html` con doble clic. Funciona todo menos el escáner y los PDF (eso necesita el programa instalado).

## Compilar

- **En GitHub**: subir el proyecto y lanzar la acción «Compilar Escaneator». El instalador queda como descarga de la acción;
  si se sube una etiqueta `v0.1.0`, se publica además como versión.
- **En el PC**: con Node.js, Rust y las «Build Tools» de Visual Studio instalados, `compilar.bat`.

## Al imprimir

En la ventana de impresión: márgenes **Ninguno** y escala **100 %** (tamaño real). El tamaño de papel lo propone el programa.
En impresoras de rollo, el tamaño de la etiqueta tiene que existir también en el controlador de la impresora.
