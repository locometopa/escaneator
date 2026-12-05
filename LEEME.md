# Escaneator

Programa para imprimir **etiquetas** y para **rellenar impresos o folletos ya impresos**: se escanea la hoja,
se escribe encima en pantalla y al imprimir solo sale lo escrito, colocado en su sitio sobre el original.

Versión 0.9.1 · Hecho con **Tauri 2** (Rust por dentro, interfaz web por fuera).

## Cómo se maneja

Pantalla de inicio con cuatro opciones (etiquetas, impresos, fotografías y pósters) y, a partir de ahí, pasos guiados (Hoja → Diseño → Datos → Imprimir).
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
- Menús ordenados por secciones: **Hoja**, **Disposición**, **Separación y márgenes**, **Encuadre**, **Marco blanco (por foto)** y **Tus fotos**.
- Tamaño de papel (10×15, 13×18, 15×20, 9×13, cuadrada, carné, A4, Carta) y orientación **Vertical** u **Horizontal**.
- **Disposición** con dos modos:
  - **Collage (rellena la hoja)**: eliges 1, 2, 3, 4, 6 o 9 fotos, o columnas×filas, y la rejilla llena todo el folio.
  - **Tamaño exacto** (10×15 y otros): para recortar cada foto a esa medida.
- **Separación entre fotos** y **Margen de la hoja**, en mm: a 0 no quedan huecos blancos y las fotos llegan al borde (impresión sin bordes). Antes aparecían huecos blancos.
- Encuadre con el ratón: se arrastra la foto dentro de su hueco, en la hoja y en el editor, y hay zoom. «Rellenar» recorta; «Entera» la muestra completa.
- Marco blanco independiente en Arriba, Abajo, Izquierda y Derecha, con «Los 4 iguales» y «Sin marco». Líneas de corte.
- Añadir varias fotos a la vez, copias por foto, y girar, reordenar o quitar cada una.
- Se imprime en papel del tamaño elegido.
- **Un solo botón «Imprimir…»** en el paso Imprimir. Abre una ventana propia con:
  - Impresora.
  - Calidad: **Normal** (200 ppp), **Alta** (300 ppp, por defecto, recomendada para fotos) y **Máxima** (300 ppp sin compresión, PNG).
  - Número de copias.
  - En el programa instalado, un botón «Diálogo de Windows» para usar el diálogo de siempre.
- A más calidad, más nitidez. «Máxima» no comprime la imagen.
- El color y la nitidez en papel dependen también del tipo de papel y del modo que se elija en las preferencias de la impresora: papel fotográfico y modo Alta o Foto. Aun así, el color nunca es idéntico al de la pantalla; la ventana lo avisa.
- Usa SumatraPDF, que va incluido en el instalador.
- En A4, A5, A6, A3 y Carta el tamaño se fuerza solo.
- En 10×15 y otros tamaños no estándar, hay que dejar ese tamaño como predeterminado de la impresora una sola vez (sobre todo en impresoras de fotos). Es una limitación de Windows.
- Botón «Editar» en una foto: abre un editor propio con botón «Volver».
  - Vista grande para encuadrar arrastrando, con zoom, Centrar, Girar 90°, Espejo.
  - Color y luz: brillo, contraste, color, nitidez, «Auto‑arreglo», Blanco y negro y Restablecer. Los ajustes manuales son locales (sin conexión).
  - «Restablecer»: vuelve a la foto original.
  - «Aplicar color y marco a todas»: pasa el mismo color y marco al resto de fotos.
  - Se guarda a máxima resolución; sin IA, el original se conserva y los ajustes se aplican encima.
  - Mejora con IA (solo en el programa instalado):
    - «Agrandar y limpiar»: IA local (Real-ESRGAN). Sin conexión, sin clave y sin coste. Agranda x4 y limpia la foto. Necesita tarjeta gráfica compatible con Vulkan.
    - «Mejorar con Gemini»: IA de Google por internet. Necesita clave de API propia (se pone en «Ajustes» y se guarda solo en ese equipo) y tiene coste por foto.
    - Las dos reemplazan el original por la versión mejorada; los ajustes manuales se mantienen encima.
    - DeepSeek no sirve para esto: no tiene API para imágenes, solo texto.

**Pósters y pancartas**
- Imprime una imagen grande repartida en varios folios A4, para pegarlos después. Se elige en la pantalla de inicio.
- Pasos: Imagen (foto o PDF) → Montaje → Imprime y pega.
- Montaje por folios (2×2, 3×3, 2×1, 3×4… o columnas×filas) o por tamaño final (ancho en cm): el programa calcula cuántos folios salen y el tamaño final.
- Imagen: «Rellenar (recorta)» o «Entera». «Solape» en mm para pegar los folios.
- «Marcas de corte y pegado»: línea de puntos y un número de folio F·C (fila·columna).
- Al imprimir salen todos los folios, cada uno con su número para saber el orden. Se recorta por la línea y se pegan solapando.
- Mismo botón «Imprimir…» y misma ventana que en Fotografías (impresora, calidad y copias). Los folios A4 salen con el tamaño forzado por SumatraPDF.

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
