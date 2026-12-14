/* Escaneator — interfaz por pasos. Funciona dentro de Tauri (programa instalado) y también en un navegador para pruebas. */
'use strict';

const MM = 96 / 25.4; // píxeles CSS por milímetro
const $ = (s, r = document) => r.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (v, d = 0) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : d; };
const r5 = (v) => Math.round(v * 2) / 2;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const altoLinea = (tam) => Math.ceil(tam * 0.3528 * 1.15 * 2) / 2; // mm que ocupa una línea de ese tamaño de letra

const esTauri = !!(window.__TAURI__ && window.__TAURI__.core);
const invoke = esTauri ? window.__TAURI__.core.invoke : null;

/* ---------- Hojas y plantillas ---------- */
const ZC = ['#ff8a3d', '#3da9ff', '#3fbf7f', '#c86bd6', '#d9b310', '#ff6b81']; // un color por tamaño de etiqueta
const zn = (x, y, cols, filas, w, h, sepH = 0, sepV = 0) => ({ x, y, cols, filas, w, h, sepH, sepV });
const hj = (ancho, alto, mSup, mIzq, cols, filas, w, h, sepH = 0, sepV = 0) => ({ ancho, alto, zonas: [zn(mIzq, mSup, cols, filas, w, h, sepH, sepV)] });
// Hojas habituales. «c» son los códigos que trae el paquete (Avery, APLI) para encontrarlas escribiéndolos.
const PLANTILLAS = [
  { g: 'Folio A4', n: '24 etiquetas', d: '70 × 37 mm', c: 'APLI 1273', h: hj(210, 297, 0.5, 0, 3, 8, 70, 37) },
  { g: 'Folio A4', n: '24 etiquetas', d: '63,5 × 33,9 mm', c: 'Avery L7159 J8159', h: hj(210, 297, 12.9, 7.2, 3, 8, 63.5, 33.9, 2.5) },
  { g: 'Folio A4', n: '21 etiquetas', d: '70 × 42,3 mm', c: '', h: hj(210, 297, 0.45, 0, 3, 7, 70, 42.3) },
  { g: 'Folio A4', n: '21 etiquetas', d: '63,5 × 38,1 mm', c: 'Avery L7160 J8160', h: hj(210, 297, 15.15, 7.2, 3, 7, 63.5, 38.1, 2.5) },
  { g: 'Folio A4', n: '18 etiquetas', d: '63,5 × 46,6 mm', c: 'Avery L7161 J8161', h: hj(210, 297, 8.7, 7.2, 3, 6, 63.5, 46.6, 2.5) },
  { g: 'Folio A4', n: '16 etiquetas', d: '99,1 × 33,9 mm', c: 'Avery L7162 J8162', h: hj(210, 297, 12.9, 4.65, 2, 8, 99.1, 33.9, 2.5) },
  { g: 'Folio A4', n: '14 etiquetas', d: '99,1 × 38,1 mm', c: 'Avery L7163 J8163', h: hj(210, 297, 15.15, 4.65, 2, 7, 99.1, 38.1, 2.5) },
  { g: 'Folio A4', n: '10 etiquetas', d: '99,1 × 57 mm', c: 'Avery L7173 J8173', h: hj(210, 297, 6, 4.65, 2, 5, 99.1, 57, 2.5) },
  { g: 'Folio A4', n: '8 etiquetas', d: '99,1 × 67,7 mm', c: 'Avery L7165 J8165', h: hj(210, 297, 13.1, 4.65, 2, 4, 99.1, 67.7, 2.5) },
  { g: 'Folio A4', n: '8 etiquetas', d: '105 × 74 mm', c: 'APLI 1279', h: hj(210, 297, 0.5, 0, 2, 4, 105, 74) },
  { g: 'Folio A4', n: '6 etiquetas', d: '99,1 × 93,1 mm', c: 'Avery L7166 J8166', h: hj(210, 297, 8.85, 4.65, 2, 3, 99.1, 93.1, 2.5) },
  { g: 'Folio A4', n: '4 etiquetas', d: '99,1 × 139 mm', c: 'Avery L7169 J8169', h: hj(210, 297, 9.5, 4.65, 2, 2, 99.1, 139, 2.5) },
  { g: 'Folio A4', n: '4 etiquetas', d: '105 × 148,5 mm', c: '', h: hj(210, 297, 0, 0, 2, 2, 105, 148.5) },
  { g: 'Folio A4', n: '2 etiquetas', d: '199,6 × 143,5 mm', c: 'Avery L7168 J8168', h: hj(210, 297, 5, 5.2, 1, 2, 199.6, 143.5) },
  { g: 'Folio A4', n: '1 etiqueta', d: '199,6 × 289,1 mm', c: 'Avery L7167 J8167', h: hj(210, 297, 3.95, 5.2, 1, 1, 199.6, 289.1) },
  { g: 'Folio A4', n: '40 etiquetas', d: '52,5 × 29,7 mm', c: 'APLI 4719', h: hj(210, 297, 0, 0, 4, 10, 52.5, 29.7) },
  { g: 'Folio A4', n: '65 etiquetas', d: '38,1 × 21,2 mm', c: 'Avery L7651 J8651 APLI 1283', h: hj(210, 297, 10.7, 4.75, 5, 13, 38.1, 21.2, 2.5) },
  { g: 'Impresora de rollo', n: 'Rollo', d: '62 × 29 mm', c: 'Brother DK-11209', h: hj(62, 29, 0, 0, 1, 1, 62, 29) },
  { g: 'Impresora de rollo', n: 'Rollo', d: '50 × 30 mm', c: '', h: hj(50, 30, 0, 0, 1, 1, 50, 30) },
  { g: 'Impresora de rollo', n: 'Rollo', d: '100 × 50 mm', c: '', h: hj(100, 50, 0, 0, 1, 1, 100, 50) },
  { g: 'Impresora de rollo', n: 'Rollo de envíos', d: '100 × 150 mm', c: '', h: hj(100, 150, 0, 0, 1, 1, 100, 150) },
  { g: 'Hojas con varios tamaños', n: '13 etiquetas', d: '3 tamaños distintos', c: '', h: { ancho: 110, alto: 150, zonas: [zn(3, 2, 1, 8, 33, 16, 0, 2.3), zn(39, 2, 1, 3, 66, 28, 0, 5.5), zn(39, 102, 2, 1, 34, 40, 1.5, 0)] } },
];
/* Texto de búsqueda: «70x37», «70 × 37 mm», «L7160» o «apli 1273» se encuentran igual. */
const normBusca = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/×/g, 'x').replace(/,/g, '.').replace(/mm/g, '').replace(/\s+/g, '');
// Tamaños de página habituales en impresoras, aparte del personalizado (medidas en mm).
const PAPELES = [
  { n: 'A4', ancho: 210, alto: 297 }, { n: 'A4 horizontal', ancho: 297, alto: 210 },
  { n: 'A5', ancho: 148, alto: 210 }, { n: 'A5 horizontal', ancho: 210, alto: 148 },
  { n: 'A3', ancho: 297, alto: 420 }, { n: 'A6', ancho: 105, alto: 148 },
  { n: 'Carta', ancho: 216, alto: 279 }, { n: 'Oficio', ancho: 216, alto: 356 }, { n: 'B5', ancho: 176, alto: 250 },
];
const HOJAS = [...PAPELES, { n: 'Sobre DL', ancho: 220, alto: 110 }];
// Tamaños de foto habituales (mm).
const FOTOS_TAM = [
  { n: '10 × 15', w: 102, h: 152 }, { n: '13 × 18', w: 127, h: 178 }, { n: '15 × 20', w: 152, h: 203 },
  { n: '9 × 13', w: 89, h: 127 }, { n: 'Cuadrada 10', w: 100, h: 100 }, { n: 'Carné 3,5 × 4,5', w: 35, h: 45 },
];
const FUENTES = ['Arial', 'Times New Roman', 'Courier New', 'Verdana', 'Georgia', 'Calibri'];
const COLORES = ['#ffd9a8', '#b8e0ff', '#c9f2c7', '#f6c6ea', '#fff1a8', '#d5ccff', '#ffc9c9', '#bfeee6'];
const colorCol = (i) => COLORES[i % COLORES.length];
const PASOS = { etq: ['Hoja', 'Diseño', 'Datos', 'Imprimir'], imp: ['Hoja', 'Rellenar', 'Imprimir'], foto: ['Diseño', 'Fotos', 'Imprimir'], poster: ['Imagen', 'Montaje', 'Imprimir'] };

/* ---------- Estado ---------- */
const GEO = ['x', 'y', 'cols', 'filas', 'w', 'h', 'sepH', 'sepV'];
const geoHoja = (h) => JSON.stringify([h.ancho, h.alto, h.zonas.map((z) => GEO.map((k) => +(+z[k]).toFixed(2)))]);
const fmt = (n) => String(+(+n).toFixed(1)).replace('.', ',');
/* Pasa un diseño de una etiqueta a otra de distinta medida, encogiendo o estirando en proporción. */
function adaptarCampos(campos, de, a) {
  const fx = a.w / de.w, fy = a.h / de.h, f = Math.sqrt(fx * fy); // media de ambos: ir y volver entre plantillas no encoge la letra
  return campos.map((c) => ({ ...c, id: uid(), x: r5(c.x * fx), y: r5(c.y * fy), w: Math.max(3, r5(c.w * fx)), h: Math.max(2, r5(c.h * fy)), ...(c.tipo === 'texto' ? { tam: Math.max(5, Math.round(c.tam * f)) } : {}) }));
}
const anchoZona = (z) => z.cols * z.w + Math.max(0, z.cols - 1) * z.sepH;
const altoZona = (z) => z.filas * z.h + Math.max(0, z.filas - 1) * z.sepV;
/* Ajusta una zona para que su rejilla de etiquetas quepa dentro de la página, sin salirse. */
function encajarZona(z, h) {
  z.w = Math.max(2, Math.min(z.w, h.ancho));
  z.h = Math.max(2, Math.min(z.h, h.alto));
  while (z.cols > 1 && anchoZona(z) > h.ancho + 0.05) z.cols--;
  while (z.filas > 1 && altoZona(z) > h.alto + 0.05) z.filas--;
  // Solo se mueve si se sale de la hoja; si cabe, se respetan las medidas exactas.
  if (z.x + anchoZona(z) > h.ancho + 0.05) z.x = r5(h.ancho - anchoZona(z));
  if (z.y + altoZona(z) > h.alto + 0.05) z.y = r5(h.alto - altoZona(z));
  z.x = Math.max(0, z.x); z.y = Math.max(0, z.y);
}
const encajarHoja = (h) => h.zonas.forEach((z) => encajarZona(z, h));
/* Crea una hoja a partir de una plantilla, conservando (adaptado) el diseño que hubiera. */
function hojaDe(p, vieja) {
  const zonas = p.zonas.map((g, i) => {
    const o = vieja && (vieja.zonas[i] || vieja.zonas[0]);
    const igual = o && Math.abs(o.w - g.w) < 0.05 && Math.abs(o.h - g.h) < 0.05;
    return { id: uid(), activo: true, ...g, campos: !o ? [] : igual ? o.campos.map((c) => ({ ...c, id: uid() })) : adaptarCampos(o.campos, o, g) };
  });
  return { ancho: p.ancho, alto: p.alto, zonas, calco: null };
}
function nuevoEtq() {
  const hoja = hojaDe(PLANTILLAS[0].h);
  hoja.zonas[0].campos = [
    { id: uid(), tipo: 'texto', texto: '{Nombre}', x: 4, y: 5, w: 62, h: 7, tam: 14, negrita: true, alin: 'left', fuente: 'Arial' },
    { id: uid(), tipo: 'texto', texto: '{Dirección}', x: 4, y: 14, w: 62, h: 9, tam: 10, negrita: false, alin: 'left', fuente: 'Arial' },
  ];
  return {
    tipo: 'etiquetas', nombre: '', hoja,
    columnas: ['Nombre', 'Dirección'], filas: [{ sel: true, copias: 1, v: ['', ''] }],
    cantidad: 1, usadas: [], borde: false, ajusteX: 0, ajusteY: 0,
  };
}
/* Acepta trabajos guardados con versiones anteriores (una sola medida de etiqueta). */
function migrarEtq(o) {
  const e = { ...nuevoEtq(), ...o }, h = e.hoja;
  if (!h.zonas) e.hoja = { ancho: h.ancho, alto: h.alto, calco: null, zonas: [{ ...zn(h.mIzq || 0, h.mSup || 0, h.cols || 1, h.filas || 1, h.etqAncho, h.etqAlto, h.sepH || 0, h.sepV || 0), campos: o.campos || [] }] };
  e.hoja.zonas.forEach((z) => { z.id = z.id || uid(); z.campos = z.campos || []; if (z.activo === undefined) z.activo = true; });
  delete e.campos;
  return e;
}
function nuevoImp() {
  return { tipo: 'impresos', nombre: '', hoja: { ancho: 210, alto: 297 }, fondo: null, opFondo: 0.85, campos: [], ajusteX: 0, ajusteY: 0, conFondo: false };
}
function nuevoPoster() {
  return { tipo: 'poster', nombre: '', hoja: { ancho: 210, alto: 297 }, img: null, modo: 'folios', cols: 2, filas: 2, anchoObj: 60, ajuste: 'cover', solape: 10, marcas: true, ajusteX: 0, ajusteY: 0 };
}
function nuevoFoto() {
  return { tipo: 'fotos', nombre: '', diseno: 's1015', hoja: { ancho: 102, alto: 152 }, disp: 'collage', collage: { cols: 1, filas: 1 }, foto: { w: 102, h: 152 }, libre: null, mm: null, mmHoja: null, gap: 0, margen: 0, modo: 'cover', marco: { arriba: 0, abajo: 0, izq: 0, der: 0 }, guias: false, repetir: false, fecha: false, pie: false, fotos: [], ajusteX: 0, ajusteY: 0 };
}
const st = { pantalla: 'inicio', paso: 0, etq: nuevoEtq(), imp: nuevoImp(), sel: null, edit: false, caret: null, zf: 1, z: 1, pag: 0, filaPrev: 0, escaneres: null, guardados: null, zona: null, vistaHoja: 'galeria', foto: nuevoFoto(), fotoSel: null, iaLocal: null, poster: nuevoPoster(), impresoras: null, impresora: '', imprimirDir: false, calidad: 'alta', copiasImp: 1, bordes: 'sin' };
const actual = () => (st.pantalla === 'imp' ? st.imp : st.pantalla === 'foto' ? st.foto : st.pantalla === 'poster' ? st.poster : st.etq);
const zonaAct = () => { const zs = st.etq.hoja.zonas; return zs.find((z) => z.id === st.zona) || zs[0]; };
const cont = () => (st.pantalla === 'imp' ? st.imp : zonaAct()); // quién tiene los textos que se están editando
const todosCampos = (e) => e.hoja.zonas.flatMap((z) => z.campos);
const campoSel = () => (st.sel ? cont().campos.find((c) => c.id === st.sel) : null);

let tSesion = null;
function guardarSesion() {
  clearTimeout(tSesion);
  tSesion = setTimeout(() => {
    const datos = { etq: st.etq, imp: st.imp, foto: st.foto, poster: st.poster };
    try { localStorage.setItem('esc:sesion', JSON.stringify(datos)); }
    catch (e) { // las imágenes escaneadas pueden no caber: se guarda lo demás (se conservan al pulsar Guardar)
      try { localStorage.setItem('esc:sesion', JSON.stringify(datos, (k, v) => (k === 'calco' || k === 'fondo' ? null : v))); } catch (e2) { /* sin sitio */ }
    }
  }, 700);
}
function cargarSesion() {
  try {
    const s = JSON.parse(localStorage.getItem('esc:sesion') || 'null');
    if (s && s.etq && s.imp) { st.etq = migrarEtq(s.etq); st.imp = { ...nuevoImp(), ...s.imp }; if (s.foto) { st.foto = { ...nuevoFoto(), ...s.foto }; normalizarFotos(st.foto); } if (s.poster) st.poster = { ...nuevoPoster(), ...s.poster }; }
  } catch (e) { /* sesión dañada: se empieza de cero */ }
}

/* ---------- Avisos y diálogos ---------- */
function aviso(texto, error = false, ms = 3500) {
  const d = document.createElement('div');
  d.className = 'aviso' + (error ? ' error' : '');
  d.textContent = texto;
  $('#avisos').append(d);
  setTimeout(() => d.remove(), ms);
  return d;
}
function dialogo(html) {
  const d = $('#dlg');
  d.onclick = null; d.oncancel = null; d.onchange = null;
  d.innerHTML = html;
  if (!d.open) d.showModal();
  return d;
}
function confirmar(texto, si = 'Aceptar') {
  return new Promise((res) => {
    const d = dialogo(`<h2>${esc(texto)}</h2><div class="pie"><button data-r="0">Cancelar</button><button class="principal" data-r="1">${esc(si)}</button></div>`);
    d.onclick = (e) => { const r = e.target.dataset.r; if (r !== undefined) { d.close(); res(r === '1'); } };
    d.oncancel = () => res(false);
  });
}
function pedirTexto(titulo, valor = '') {
  return new Promise((res) => {
    const d = dialogo(`<h2>${esc(titulo)}</h2><input type="text" id="dlgTxt" value="${esc(valor)}"><div class="pie"><button data-r="0">Cancelar</button><button class="principal" data-r="1">Aceptar</button></div>`);
    const i = $('#dlgTxt', d); i.focus(); i.select();
    const fin = (ok) => { d.close(); res(ok ? i.value.trim() : null); };
    i.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); setTimeout(() => fin(true), 0); } };
    d.onclick = (e) => { const r = e.target.dataset.r; if (r !== undefined) fin(r === '1'); };
    d.oncancel = () => res(null);
  });
}

/* ---------- Textos con datos ---------- */
const indiceCol = (e, nombre) => e.columnas.findIndex((c) => c.trim().toLowerCase() === nombre.trim().toLowerCase());
function sustituir(texto, e, valores) {
  return texto.replace(/\{([^{}]+)\}/g, (todo, nombre) => { const i = indiceCol(e, nombre); return i < 0 ? todo : (valores[i] ?? ''); });
}
function usaDatos(e) {
  return e.hoja.zonas.some((z) => z.activo !== false && z.campos.some((c) => c.tipo === 'texto' && [...c.texto.matchAll(/\{([^{}]+)\}/g)].some((m) => indiceCol(e, m[1]) >= 0)));
}
function elFicha(e, i) {
  const s = document.createElement('span');
  s.className = 'ficha'; s.contentEditable = 'false'; s.dataset.col = e.columnas[i];
  s.style.background = colorCol(i); s.textContent = e.columnas[i];
  return s;
}
/* En el diseño, los datos se ven como fichas de color en lugar de {llaves}. */
function pintarConFichas(el, texto, e) {
  el.textContent = '';
  let ult = 0;
  for (const m of texto.matchAll(/\{([^{}]+)\}/g)) {
    const i = indiceCol(e, m[1]);
    if (i < 0) continue;
    if (m.index > ult) el.append(texto.slice(ult, m.index));
    el.append(elFicha(e, i));
    ult = m.index + m[0].length;
  }
  if (ult < texto.length) el.append(texto.slice(ult));
}
function serializar(el) {
  let s = '';
  el.childNodes.forEach((n) => {
    if (n.nodeType === 3) s += n.nodeValue;
    else if (n.nodeName === 'BR') s += '\n';
    else if (n.classList && n.classList.contains('ficha')) s += `{${n.dataset.col}}`;
    else { const t = serializar(n); s += (/^(DIV|P)$/.test(n.nodeName) && s && !s.endsWith('\n') ? '\n' : '') + t; }
  });
  return s.replace(/ /g, ' ');
}

/* ---------- Representación (igual en pantalla y en papel) ---------- */
function elCampo(c, e, valores) {
  const d = document.createElement('div');
  d.className = 'campo';
  d.style.left = c.x + 'mm'; d.style.top = c.y + 'mm'; d.style.width = c.w + 'mm'; d.style.height = c.h + 'mm';
  if (c.tipo === 'imagen') { const i = document.createElement('img'); i.src = c.src; d.append(i); return d; }
  d.style.fontSize = c.tam + 'pt';
  d.style.fontWeight = c.negrita ? '700' : '400';
  d.style.textAlign = c.alin || 'left';
  d.style.fontFamily = `"${c.fuente || 'Arial'}", Arial, sans-serif`;
  const t = document.createElement('div'); t.className = 'txt';
  if (valores && e) t.textContent = sustituir(c.texto, e, valores);
  else if (e && e.columnas) pintarConFichas(t, c.texto, e);
  else t.textContent = c.texto;
  d.append(t);
  return d;
}
function elFondo(f, opacidad) {
  const i = document.createElement('img');
  i.className = 'fondoEsc'; i.src = f.src; i.draggable = false;
  i.style.left = f.x + 'mm'; i.style.top = f.y + 'mm'; i.style.width = f.w + 'mm'; i.style.height = f.h + 'mm';
  i.style.opacity = opacidad;
  return i;
}
/* Todas las etiquetas de la hoja, en orden: tamaño a tamaño, de izquierda a derecha y de arriba abajo. */
function posiciones(h) {
  const out = [];
  const porCol = h.orden === 'columnas'; // como Avery: de arriba abajo, columna a columna
  h.zonas.forEach((z) => {
    const pon = (f, c) => out.push({ z, x: z.x + c * (z.w + z.sepH), y: z.y + f * (z.h + z.sepV) });
    if (porCol) { for (let c = 0; c < z.cols; c++) for (let f = 0; f < z.filas; f++) pon(f, c); }
    else { for (let f = 0; f < z.filas; f++) for (let c = 0; c < z.cols; c++) pon(f, c); }
  });
  return out;
}
const libresHoja = (e) => Math.max(1, posiciones(e.hoja).filter((p, i) => p.z.activo !== false && !e.usadas[i]).length);
function etiquetasAImprimir(e) {
  if (!usaDatos(e)) return Array.from({ length: Math.max(1, Math.min(9999, e.cantidad | 0)) }, () => []);
  const out = [];
  e.filas.forEach((f) => { if (f.sel) for (let i = 0; i < Math.max(1, Math.min(9999, f.copias | 0)); i++) out.push(f.v); });
  return out;
}
/* Reparte las etiquetas en hojas, saltando en la primera las posiciones marcadas como usadas. */
function paginar(e) {
  const pos = posiciones(e.hoja), cola = etiquetasAImprimir(e), pags = [];
  if (!pos.some((p) => p.z.activo !== false)) return pags;
  let k = 0;
  while (k < cola.length && pags.length < 2000) {
    const pag = new Array(pos.length).fill(null);
    for (let i = 0; i < pos.length && k < cola.length; i++) {
      if (pos[i].z.activo === false || (pags.length === 0 && e.usadas[i])) continue;
      pag[i] = cola[k++];
    }
    pags.push(pag);
  }
  return pags;
}
function contenidoHoja(e, pag, guia) {
  const frag = document.createDocumentFragment();
  posiciones(e.hoja).forEach((p, i) => {
    const valores = pag ? pag[i] : null;
    if (!guia && !valores) return;
    const d = document.createElement('div');
    d.className = 'etq' + (!guia && e.borde ? ' borde' : '') + (guia && p.z.activo === false ? ' apagada' : '');
    d.style.left = p.x + 'mm'; d.style.top = p.y + 'mm'; d.style.width = p.z.w + 'mm'; d.style.height = p.z.h + 'mm';
    d.dataset.i = i;
    if (valores) p.z.campos.forEach((c) => d.append(elCampo(c, e, valores)));
    frag.append(d);
  });
  return frag;
}
function svgHoja(h) {
  const r = posiciones(h).slice(0, 500).map((p) => { const col = ZC[h.zonas.indexOf(p.z) % ZC.length]; return `<rect x="${p.x}" y="${p.y}" width="${p.z.w}" height="${p.z.h}" rx="1.2" fill="${col}22" stroke="${col}" stroke-width="0.7"/>`; }).join('');
  return `<svg viewBox="-3 -3 ${h.ancho + 6} ${h.alto + 6}"><rect width="${h.ancho}" height="${h.alto}" rx="2" fill="#fff"/>${r}</svg>`;
}

/* ---------- Papel en pantalla ---------- */
function papelEn(cont, ancho, alto, z) {
  const escd = document.createElement('div');
  escd.className = 'papelEsc';
  escd.style.width = ancho * MM * z + 'px'; escd.style.height = alto * MM * z + 'px';
  const papel = document.createElement('div');
  papel.className = 'papel';
  papel.style.width = ancho + 'mm'; papel.style.height = alto + 'mm';
  papel.style.transform = `scale(${z})`;
  escd.append(papel); cont.append(escd);
  return { papel, escd };
}
function crearPapel(ancho, alto, tope = 6, soloAncho = false) {
  const l = $('#lienzo');
  l.className = ''; l.innerHTML = '';
  const aLoAncho = (l.clientWidth - 90) / (ancho * MM);
  const fit = soloAncho ? aLoAncho : Math.min(aLoAncho, (l.clientHeight - 110) / (alto * MM));
  st.z = Math.max(0.1, Math.min(tope, fit) * st.zf);
  return papelEn(l, ancho, alto, st.z);
}

/* ---------- Editor: se escribe y se arrastra directamente sobre el papel ---------- */
function montarEditor(ancho, alto, e, opciones = {}) {
  const { papel, escd } = crearPapel(ancho, alto, opciones.tope || 6, opciones.soloAncho);
  const fichas = opciones.fichas || null, conFichas = !!fichas;
  papel.classList.add('editor');
  if (opciones.fondo) papel.append(elFondo(opciones.fondo, opciones.opFondo ?? 1));
  e.campos.forEach((c) => {
    const d = elCampo(c, fichas, null);
    d.classList.add('edit'); d.dataset.id = c.id;
    if (c.id === st.sel) {
      d.classList.add('sel');
      if (st.edit && c.tipo === 'texto') { d.classList.add('escribiendo'); $('.txt', d).contentEditable = 'plaintext-only'; $('.txt', d).spellcheck = false; }
    }
    const t = document.createElement('i'); t.className = 'tirador'; d.append(t);
    papel.append(d);
  });
  const puntoMM = (ev) => { const r = papel.getBoundingClientRect(); return { x: r5((ev.clientX - r.left) / (MM * st.z)), y: r5((ev.clientY - r.top) / (MM * st.z)) }; };

  papel.onpointerdown = (ev) => {
    if (ev.button !== 0) return;
    const d = ev.target.closest('.campo');
    const redim = ev.target.classList.contains('tirador');
    if (d && st.edit && d.dataset.id === st.sel && !redim) return; // está escribiendo: clic normal de cursor
    ev.preventDefault();
    if (!d) { // clic en un hueco: texto nuevo ahí mismo
      const p = puntoMM(ev);
      finEdicion();
      const tam = opciones.tam || 11, h = altoLinea(tam);
      const c = { id: uid(), tipo: 'texto', texto: '', x: Math.max(0, p.x - 0.5), y: Math.max(0, r5(p.y - h / 2)), w: Math.max(12, Math.min(opciones.anchoNuevo || 80, ancho - p.x - 1)), h, tam, negrita: false, alin: 'left', fuente: 'Arial' };
      e.campos.push(c); st.sel = c.id; st.edit = true; st.caret = null;
      pintarCentro();
      return;
    }
    const c = e.campos.find((x) => x.id === d.dataset.id);
    if (!c) return;
    finEdicion();
    st.sel = c.id;
    pintarCentro();
    arrastrar(ev, c, redim ? 'redim' : 'mover', true);
  };
  papel.addEventListener('input', (ev) => {
    const c = campoSel(), t = ev.target.closest('.txt');
    if (!c || !t) return;
    c.texto = serializar(t);
    ajustarAlto(c);
    colocarBarrita();
    guardarSesion();
  });
  if (conFichas) {
    const esFicha = (ev) => [...ev.dataTransfer.types].includes('application/x-ficha');
    papel.ondragover = (ev) => {
      if (!esFicha(ev)) return;
      ev.preventDefault();
      papel.querySelectorAll('.soltar').forEach((x) => x.classList.remove('soltar'));
      const d = ev.target.closest('.campo'); if (d) d.classList.add('soltar');
    };
    papel.ondrop = (ev) => {
      if (!esFicha(ev)) return;
      ev.preventDefault();
      const nombre = ev.dataTransfer.getData('application/x-ficha'), d = ev.target.closest('.campo');
      const c = d && e.campos.find((x) => x.id === d.dataset.id);
      finEdicion();
      if (c && c.tipo === 'texto') { c.texto += (c.texto && !/\s$/.test(c.texto) ? ' ' : '') + `{${nombre}}`; st.sel = c.id; }
      else { const p = puntoMM(ev); nuevoCampoDato(nombre, p.x, p.y); }
      pintarCentro(); guardarSesion();
    };
  }
  ponerBarrita(escd);
  if (st.edit) enfocarEdicion();
  e.campos.forEach(ajustarAlto);
}
function nuevoCampoDato(nombre, x, y) {
  const z = zonaAct(), tam = Math.max(6, Math.min(11, Math.round(z.h / 4))), h = altoLinea(tam);
  if (x === undefined) { x = 3; y = z.campos.reduce((m, c) => Math.max(m, c.y + c.h), 2) + 1; if (y + h > z.h) y = 2; }
  const c = { id: uid(), tipo: 'texto', texto: `{${nombre}}`, x: Math.max(0, x - 1), y: Math.max(0, r5(y - h / 2)), w: Math.max(12, Math.min(60, z.w - x - 1)), h, tam, negrita: false, alin: 'left', fuente: 'Arial' };
  z.campos.push(c); st.sel = c.id; st.edit = false;
}
const elSel = () => (st.sel ? $(`#lienzo .campo[data-id="${st.sel}"]`) : null);
function ajustarAlto(c) {
  if (c.tipo !== 'texto') return;
  const d = $(`#lienzo .campo[data-id="${c.id}"]`), t = d && $('.txt', d);
  if (!t) return;
  const hace = t.scrollHeight / MM;
  if (hace > c.h + 0.3) { c.h = Math.ceil(hace * 2) / 2; d.style.height = c.h + 'mm'; }
}
function enfocarEdicion() {
  const d = elSel(), t = d && $('.txt', d);
  if (!t) return;
  t.focus();
  let r = null;
  if (st.caret && document.caretRangeFromPoint) { r = document.caretRangeFromPoint(st.caret.x, st.caret.y); if (r && !t.contains(r.startContainer)) r = null; }
  if (!r) { r = document.createRange(); r.selectNodeContents(t); r.collapse(false); }
  const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  st.caret = null;
}
/* Termina de escribir; un texto que se queda vacío desaparece solo. */
function finEdicion() {
  const c = campoSel();
  if (st.edit && c && c.tipo === 'texto') {
    c.texto = c.texto.replace(/\s+$/, '');
    if (!c.texto) { const a = cont(); a.campos = a.campos.filter((x) => x.id !== c.id); st.sel = null; }
  }
  st.edit = false;
  guardarSesion();
}
function arrastrar(ev, c, modo, clicEdita) {
  const x0 = ev.clientX, y0 = ev.clientY, o = { x: c.x, y: c.y, w: c.w, h: c.h }, k = MM * st.z;
  let movido = false;
  const mover = (e2) => {
    const dx = (e2.clientX - x0) / k, dy = (e2.clientY - y0) / k;
    if (!movido && Math.abs(e2.clientX - x0) + Math.abs(e2.clientY - y0) < 4) return;
    movido = true;
    const d = elSel(), b = $('#lienzo .barrita');
    if (b) b.style.visibility = 'hidden';
    if (modo === 'redim') { c.w = Math.max(5, r5(o.w + dx)); c.h = Math.max(2, r5(o.h + dy)); }
    else { c.x = r5(o.x + dx); c.y = r5(o.y + dy); }
    if (d) { d.style.left = c.x + 'mm'; d.style.top = c.y + 'mm'; d.style.width = c.w + 'mm'; d.style.height = c.h + 'mm'; }
  };
  const fin = (e2) => {
    window.removeEventListener('pointermove', mover);
    if (!movido && clicEdita && modo === 'mover' && c.tipo === 'texto') { st.edit = true; st.caret = { x: e2.clientX, y: e2.clientY }; }
    pintarCentro(); guardarSesion();
  };
  window.addEventListener('pointermove', mover);
  window.addEventListener('pointerup', fin, { once: true });
}

/* Barrita flotante junto al texto seleccionado */
const ICO = {
  left: '<svg width="16" height="14" viewBox="0 0 16 14"><path d="M1 2h14M1 7h9M1 12h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  center: '<svg width="16" height="14" viewBox="0 0 16 14"><path d="M1 2h14M4 7h8M2 12h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  right: '<svg width="16" height="14" viewBox="0 0 16 14"><path d="M1 2h14M6 7h9M3 12h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  mover: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M8 1v14M1 8h14M8 1 5.5 3.5M8 1l2.5 2.5M8 15l-2.5-2.5M8 15l2.5-2.5M1 8l2.5-2.5M1 8l2.5 2.5M15 8l-2.5-2.5M15 8l-2.5 2.5" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>',
};
function ponerBarrita(escd) {
  const c = campoSel(); if (!c) return;
  const b = document.createElement('div');
  b.className = 'barrita';
  const txt = c.tipo === 'texto';
  b.innerHTML = `<button class="mover" data-b="mover" title="Arrastra para mover">${ICO.mover}</button><span class="sep"></span>` +
    (txt ? `<button data-b="menos" title="Letra más pequeña">A−</button><span class="tam">${c.tam}</span><button data-b="mas" title="Letra más grande">A+</button>
      <button data-b="negrita" class="${c.negrita ? 'on' : ''}" title="Negrita"><b>N</b></button><span class="sep"></span>
      ${['left', 'center', 'right'].map((a) => `<button data-b="alin" data-v="${a}" class="${(c.alin || 'left') === a ? 'on' : ''}" title="Alinear">${ICO[a]}</button>`).join('')}
      <select data-b="fuente" title="Tipo de letra">${FUENTES.map((f) => `<option ${f === (c.fuente || 'Arial') ? 'selected' : ''}>${f}</option>`).join('')}</select><span class="sep"></span>` : '') +
    `<button data-b="duplicar" title="Hacer una copia">Duplicar</button><button data-b="borrar" class="peligro" title="Quitar">Borrar</button>`;
  escd.append(b);
  colocarBarrita();
  b.onpointerdown = (ev) => {
    const bt = ev.target.closest('[data-b]');
    if (ev.target.tagName !== 'SELECT') ev.preventDefault(); // no quitar el cursor del texto
    if (bt && bt.dataset.b === 'mover') { const cc = campoSel(); if (cc) arrastrar(ev, cc, 'mover', false); }
  };
  b.onclick = (ev) => {
    const bt = ev.target.closest('button[data-b]'), cc = campoSel();
    if (!bt || !cc) return;
    const a = bt.dataset.b;
    if (a === 'mover') return;
    if (a === 'menos') cc.tam = Math.max(5, cc.tam - 1);
    else if (a === 'mas') cc.tam = Math.min(120, cc.tam + 1);
    else if (a === 'negrita') cc.negrita = !cc.negrita;
    else if (a === 'alin') cc.alin = bt.dataset.v;
    else if (a === 'borrar') { st.edit = false; const o = cont(); o.campos = o.campos.filter((x) => x.id !== cc.id); st.sel = null; }
    else if (a === 'duplicar') { finEdicion(); const n = { ...cc, id: uid(), y: cc.y + cc.h + 1 }; cont().campos.push(n); st.sel = n.id; }
    pintarCentro(); guardarSesion();
  };
  b.onchange = (ev) => { const cc = campoSel(); if (ev.target.dataset.b === 'fuente' && cc) { cc.fuente = ev.target.value; pintarCentro(); guardarSesion(); } };
}
function colocarBarrita() {
  const b = $('#lienzo .barrita'), c = campoSel(), escd = b && b.parentElement;
  if (!b || !c) return;
  const k = MM * st.z, arriba = c.y * k - b.offsetHeight - 10;
  b.style.top = (arriba < -70 ? (c.y + c.h) * k + 12 : arriba) + 'px';
  b.style.left = Math.max(-20, Math.min(c.x * k, escd.offsetWidth - b.offsetWidth + 20)) + 'px';
}
function insertarFicha(nombre) {
  const e = st.etq, i = indiceCol(e, nombre), d = elSel(), t = d && $('.txt', d);
  if (st.edit && t && i >= 0) {
    const s = getSelection();
    let r = s.rangeCount ? s.getRangeAt(0) : null;
    if (!r || !t.contains(r.startContainer)) { r = document.createRange(); r.selectNodeContents(t); r.collapse(false); }
    r.deleteContents();
    const f = elFicha(e, i); r.insertNode(f);
    r.setStartAfter(f); r.collapse(true); s.removeAllRanges(); s.addRange(r);
    campoSel().texto = serializar(t);
  } else { finEdicion(); nuevoCampoDato(nombre); }
  pintarCentro(); guardarSesion();
}

/* ---------- Pintado general ---------- */
function pintar() {
  const ini = st.pantalla === 'inicio', pasos = PASOS[st.pantalla] || [];
  $('#pasos').innerHTML = pasos.map((n, i) => `${i ? '<span class="raya"></span>' : ''}<button data-paso="${i}" class="${i === st.paso ? 'activo' : i < st.paso ? 'hecho' : ''}"><span class="n">${i < st.paso ? '✓' : i + 1}</span>${n}</button>`).join('');
  $('#pie').classList.toggle('oculto', ini);
  $('#der').classList.toggle('oculto', ini);
  $('#btnGuardar').classList.toggle('oculto', ini);
  $('#nombreTrabajo').textContent = ini ? '' : (actual().nombre || 'Sin guardar');
  $('#modulo').textContent = ini ? '' : MODULOS[st.pantalla];
  if (!ini) {
    const ultimo = st.paso === pasos.length - 1;
    $('#btnSiguiente').textContent = ultimo ? 'Imprimir' : `Siguiente: ${pasos[st.paso + 1]}`;
    $('#btnSiguiente').classList.toggle('imprimir', ultimo);
    $('#btnAtras').textContent = st.paso === 0 ? 'Volver al inicio' : 'Atrás';
  }
  pintarDer(); pintarCentro();
}
const MODULOS = { etq: 'Etiquetas', imp: 'Rellenar un impreso', foto: 'Fotografías', poster: 'Póster' };
const TITULOS = {
  etq: [
    ['Elige tu hoja de etiquetas', 'Busca la tuya entre las habituales. Si no está, ajusta las medidas o arrastra las etiquetas sobre la hoja.'],
    ['Diseña la etiqueta', 'Haz clic en la etiqueta y escribe. Arrastra para mover. Lo que diseñes se repite en todas.'],
    ['Qué pone en cada etiqueta', ''],
    ['Imprimir', 'Así saldrán las hojas. Si la hoja ya está empezada, haz clic en las etiquetas que faltan para saltarlas.'],
  ],
  imp: [
    ['Trae la hoja que quieres rellenar', 'Escanéala o abre una foto o un PDF. Sirve de guía para escribir en el sitio exacto.'],
    ['Escribe sobre la hoja', 'Haz clic donde quieras escribir y teclea. Arrastra un texto para moverlo.'],
    ['Imprimir', 'Solo sale lo que has escrito. Pon el impreso original en la bandeja de la impresora.'],
  ],
  foto: [
    ['Elige un diseño', 'Fotos sueltas, varias en un folio, collages, fotos de carné… Luego puedes cambiar el papel y los márgenes.'],
    ['Pon tus fotos', 'Se colocan solas en los huecos. Arrástralas desde la bandeja de abajo para cambiarlas de sitio y haz clic en una para editarla.'],
    ['Imprimir', 'Así saldrá cada hoja. Pon en la impresora el papel fotográfico del tamaño elegido.'],
  ],
  poster: [
    ['Imagen del póster', 'Elige la foto, el dibujo o el PDF que quieres imprimir en grande.'],
    ['Montaje', 'Di en cuántos folios lo quieres o qué medida final tendrá, y cómo se pegan.'],
    ['Imprimir', 'Imprime todos los folios, recorta por la línea y pégalos siguiendo el número de cada uno.'],
  ],
};
function filtrarHojas() {
  const q = normBusca(st.buscaHoja || ''); let vistos = 0;
  const grupos = {};
  document.querySelectorAll('#der .hojaHab').forEach((b) => { const ok = !q || b.dataset.busca.includes(q); b.hidden = !ok; if (ok) { vistos++; grupos[b.dataset.g] = 1; } });
  document.querySelectorAll('#der .hojasHab h4').forEach((h) => { h.hidden = !grupos[h.dataset.g]; });
  const sin = $('#sinHoja'); if (sin) sin.hidden = vistos > 0;
}
$('#der').addEventListener('input', (ev) => { if (ev.target.id === 'buscaHoja') { st.buscaHoja = ev.target.value; filtrarHojas(); } });
/* Cabecera del panel: qué se hace en este paso. */
function cabeceraPaso() {
  let [a, b] = TITULOS[st.pantalla][st.paso];
  if (st.pantalla === 'etq' && st.paso === 2) b = usaDatos(st.etq) ? 'Cada fila es una etiqueta. Escribe, importa un Excel o pega con Ctrl+V lo copiado en Excel.' : 'Tu etiqueta no lleva datos que cambien, así que todas salen iguales.';
  return `<header class="pasoCab"><h1>${a}</h1>${b ? `<p>${b}</p>` : ''}</header>`;
}
function pintarCentro() {
  const p = st.pantalla, n = st.paso;
  const conPapel = (p === 'etq' && n !== 2) || p === 'imp' || (p === 'foto' && n > 0) || (p === 'poster' && n > 0);
  pintarTira();
  if (p === 'inicio') pintarInicio();
  else if (p === 'etq') [pintarHojaMano, pintarDiseno, pintarDatos, pintarHoja][n]();
  else if (p === 'foto') [pintarFotoDisenos, pintarFotoHoja, pintarFotoHoja][n]();
  else if (p === 'poster') [pintarPosterImagen, pintarPosterMontaje, pintarPosterImprimir][n]();
  else [pintarImpHoja, pintarImpRellenar, pintarImpRevisar][n]();
  pintarEstado(); pintarBarra(conPapel);
}
/* Barra bajo la mesa: cambiar de hoja y zoom. No tapa nunca la hoja. */
function totalHojas() {
  const p = st.pantalla, n = st.paso;
  if (p === 'etq' && n === 3) return paginar(st.etq).length;
  if (p === 'foto' && n > 0) return paginarFoto(st.foto).length;
  if (p === 'poster' && n === 2 && st.poster.img) { const g = posterGrid(st.poster); return g.cols * g.filas; }
  return 1;
}
function pintarBarra(conPapel) {
  $('#lienzo').classList.toggle('mesa', conPapel); // después de dibujar: crearPapel reinicia las clases
  $('#barraMesa').classList.toggle('oculto', !conPapel);
  if (!conPapel) return;
  $('#zPct').textContent = Math.round((st.z || 1) * 100) + ' %';
  const t = totalHojas(), et = st.pantalla === 'poster' ? 'Folio' : 'Hoja';
  if (st.pag >= t) st.pag = 0;
  $('#hojasNav').innerHTML = t > 1 ? `<button id="pagAnt" ${st.pag === 0 ? 'disabled' : ''} aria-label="${et} anterior">‹</button><span>${et} <b>${st.pag + 1}</b> de ${t}</span><button id="pagSig" ${st.pag >= t - 1 ? 'disabled' : ''} aria-label="${et} siguiente">›</button>` : '';
}
$('#hojasNav').addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.id === 'pagAnt' && st.pag > 0) st.pag--;
  else if (b.id === 'pagSig' && st.pag < totalHojas() - 1) st.pag++;
  else return;
  pintarCentro();
});
function pintarEstado() {
  const s = $('#estado');
  if (st.pantalla === 'etq') {
    const e = st.etq, total = etiquetasAImprimir(e).length, pags = paginar(e).length;
    s.textContent = `${total} etiqueta${total === 1 ? '' : 's'} · ${pags} hoja${pags === 1 ? '' : 's'}`;
  } else if (st.pantalla === 'imp') {
    const k = st.imp.campos.filter((c) => c.texto.trim()).length;
    s.textContent = `${k} texto${k === 1 ? '' : 's'} escrito${k === 1 ? '' : 's'}`;
  } else if (st.pantalla === 'foto') {
    const f = st.foto, n = f.repetir ? f.fotos.length : itemsFoto(f).length, h = hojasFoto(f);
    s.textContent = `${n} foto${n === 1 ? '' : 's'} · ${h} hoja${h === 1 ? '' : 's'}${f.repetir && h ? ` de ${rejillaFoto(f).porHoja} copias` : ''}`;
  } else if (st.pantalla === 'poster') {
    const ps = st.poster;
    if (!ps.img) { s.textContent = 'Añade una imagen'; }
    else { const g = posterGrid(ps); s.textContent = `${g.cols * g.filas} folios (${g.cols} × ${g.filas}) · ${Math.round(g.TW / 10)} × ${Math.round(g.TH / 10)} cm`; }
  } else s.textContent = '';
}
function libre(html) { const l = $('#lienzo'); l.className = 'libre'; l.innerHTML = html; return l; }
const campoNum = (etq, attr, v, paso = 0.1) => `<label class="c"><span>${etq}</span><input type="number" step="${paso}" ${attr} value="${v}"></label>`;
/* ---------- Miniaturas: iconos dibujados a escala para elegir de un vistazo ---------- */
const MINI = 46;
const cajaIco = (w, h, max = 40) => { const k = max / Math.max(w, h); return { W: w * k, H: h * k, x: (MINI - w * k) / 2, y: (MINI - h * k) / 2 }; };
const fotoMini = (x, y, w, h, ajuste = 'slice') => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 30 20" preserveAspectRatio="xMidYMid ${ajuste}"><rect width="30" height="20" fill="#9cc9f0"/><circle cx="8" cy="6" r="3" fill="#ffd27a"/><path d="M0 20L10 10L16 15L22 8L30 16V20Z" fill="#6fbf86"/></svg>`;
const svgIco = (cuerpo) => `<svg viewBox="0 0 ${MINI} ${MINI}" aria-hidden="true">${cuerpo}</svg>`;
const papelIco = (c) => `<rect x="${c.x}" y="${c.y}" width="${c.W}" height="${c.H}" rx="1.5" class="iPapel"/>`;
function icoPapel(w, h) { return svgIco(papelIco(cajaIco(w, h))); }
function icoFotoTam(w, h) { const c = cajaIco(w, h, 34); return svgIco(fotoMini(c.x, c.y, c.W, c.H) + `<rect x="${c.x}" y="${c.y}" width="${c.W}" height="${c.H}" fill="none" class="iBorde"/>`); }
function icoRejilla(w, h, cols, filas, gap = 1.3) {
  const c = cajaIco(w, h), cw = (c.W - gap * (cols + 1)) / cols, ch = (c.H - gap * (filas + 1)) / filas;
  let s = papelIco(c);
  for (let r = 0; r < filas; r++) for (let k = 0; k < cols; k++) s += fotoMini(c.x + gap + k * (cw + gap), c.y + gap + r * (ch + gap), cw, ch);
  return svgIco(s);
}
function icoPoster(pw, ph, cols, filas) {
  const c = cajaIco(pw * cols, ph * filas);
  let s = fotoMini(c.x, c.y, c.W, c.H);
  for (let k = 1; k < cols; k++) s += `<line x1="${c.x + (c.W * k) / cols}" y1="${c.y}" x2="${c.x + (c.W * k) / cols}" y2="${c.y + c.H}" class="iCorte"/>`;
  for (let r = 1; r < filas; r++) s += `<line x1="${c.x}" y1="${c.y + (c.H * r) / filas}" x2="${c.x + c.W}" y2="${c.y + (c.H * r) / filas}" class="iCorte"/>`;
  return svgIco(s + `<rect x="${c.x}" y="${c.y}" width="${c.W}" height="${c.H}" fill="none" class="iBorde"/>`);
}
function icoEncuadre(modo, w = 30, h = 42) { const c = cajaIco(w, h); return svgIco(papelIco(c) + fotoMini(c.x, c.y, c.W, c.H, modo === 'cover' ? 'slice' : 'meet')); }
function icoBordes(modo, w = 30, h = 42) {
  const c = cajaIco(w, h), m = modo === 'con' ? 3.2 : 0;
  return svgIco(papelIco(c) + fotoMini(c.x + m, c.y + m, c.W - 2 * m, c.H - 2 * m));
}
/* Mosaico de opciones con miniatura (como los menús de las apps de impresión). */
const mosaico = (attr, items, activo, clase = '') => `<div class="mosaico ${clase}">${items.map((it) => `<button ${attr}="${it.v}" class="tesela ${String(it.v) === String(activo) ? 'activa' : ''}" title="${esc(it.t || it.n)}">${it.ico}<span>${it.n}</span></button>`).join('')}</div>`;

/* Sección plegable del panel; recuerda si el usuario la abrió o la cerró. */
const secAbiertas = {};
function seccion(clave, titulo, cuerpo, abierta = true) {
  const ab = clave in secAbiertas ? secAbiertas[clave] : abierta;
  return `<details class="sec" data-sec="${clave}" ${ab ? 'open' : ''}><summary>${titulo}</summary><div class="secCuerpo">${cuerpo}</div></details>`;
}
/* Elección entre opciones (una u otra), como un interruptor de varias posiciones. */
const seg = (attr, opciones, actual) => `<div class="seg">${opciones.map(([v, t]) => `<button ${attr}="${v}" class="${v === actual ? 'activa' : ''}">${t}</button>`).join('')}</div>`;
const ajusteHTML = (o) => `<details><summary>¿Sale desplazado al imprimir?</summary>
  <div class="fila">${campoNum('Mover a la derecha (mm)', 'data-k="ajusteX"', o.ajusteX)}${campoNum('Mover hacia abajo (mm)', 'data-k="ajusteY"', o.ajusteY)}</div>
  <p class="nota">Con números negativos se mueve al lado contrario.</p></details>`;

/* ---------- Inicio ---------- */
function pintarInicio() {
  libre(`<div class="inicio">
    <h1>¿Qué quieres hacer?</h1><p>Elige una opción y Escaneator te lleva paso a paso.</p>
    <div class="tarjetas">
      <button class="tarjeta" data-ir="etq">
        <svg viewBox="0 0 300 150"><rect x="95" y="8" width="110" height="134" rx="6" fill="#f4f1ea"/>
          ${[0, 1, 2, 3].map((f) => [0, 1].map((c) => `<rect x="${103 + c * 49}" y="${16 + f * 31}" width="45" height="27" rx="3" fill="#fff" stroke="#ff8a3d" stroke-width="1.5"/><rect x="${108 + c * 49}" y="${23 + f * 31}" width="26" height="3.5" rx="1.5" fill="#39414d"/><rect x="${108 + c * 49}" y="${31 + f * 31}" width="34" height="2.5" rx="1" fill="#aab2bd"/>`).join('')).join('')}</svg>
        <strong>Imprimir etiquetas</strong><span>En folios de etiquetas adhesivas o en impresora de rollo. Todas iguales o con datos distintos en cada una.</span>
      </button>
      <button class="tarjeta" data-ir="imp">
        <svg viewBox="0 0 300 150"><rect x="95" y="8" width="110" height="134" rx="6" fill="#f4f1ea"/>
          <rect x="105" y="18" width="60" height="6" rx="2" fill="#aab2bd"/>${[0, 1, 2, 3].map((i) => `<rect x="105" y="${46 + i * 22}" width="30" height="3" rx="1" fill="#aab2bd"/><path d="M140 ${50 + i * 22}h55" stroke="#aab2bd" stroke-width="1.2"/>`).join('')}
          <text x="142" y="47" font-size="10" fill="#1d5fd1" font-family="Segoe UI, Arial">Rubén</text><text x="142" y="69" font-size="10" fill="#1d5fd1" font-family="Segoe UI, Arial">Madrid</text>
          <rect x="80" y="100" width="140" height="6" rx="3" fill="#ff8a3d"/></svg>
        <strong>Rellenar un impreso o folleto</strong><span>Escaneas la hoja, escribes encima en la pantalla y se imprime solo lo escrito, justo en su sitio.</span>
      </button>
      <button class="tarjeta" data-ir="foto">
        <svg viewBox="0 0 300 150"><rect x="95" y="8" width="110" height="134" rx="6" fill="#f4f1ea"/>
          <rect x="104" y="17" width="92" height="55" rx="3" fill="#cfe8ff" stroke="#3da9ff" stroke-width="1.5"/>
          <circle cx="126" cy="36" r="8" fill="#ffd27a"/><path d="M104 64 L132 44 L150 58 L170 38 L196 64 Z" fill="#8ecf9a"/>
          <rect x="104" y="80" width="44" height="54" rx="3" fill="#fff" stroke="#3da9ff" stroke-width="1.5"/><path d="M104 120 L120 106 L148 128 L148 134 L104 134 Z" fill="#8ecf9a"/><circle cx="118" cy="95" r="5" fill="#ffd27a"/>
          <rect x="152" y="80" width="44" height="54" rx="3" fill="#fff" stroke="#3da9ff" stroke-width="1.5"/><path d="M152 122 L168 108 L196 130 L196 134 L152 134 Z" fill="#f4a9c0"/><circle cx="166" cy="95" r="5" fill="#ffd27a"/></svg>
        <strong>Imprimir fotografías</strong><span>Coloca tus fotos en la hoja al tamaño que quieras (10×15 y otros), varias por página, y las imprimes.</span>
      </button>
      <button class="tarjeta" data-ir="poster">
        <svg viewBox="0 0 300 150"><g stroke="#ff8a3d" stroke-width="1.5" fill="#fff">
          <rect x="112" y="18" width="38" height="52" rx="2"/><rect x="150" y="18" width="38" height="52" rx="2"/><rect x="112" y="70" width="38" height="52" rx="2"/><rect x="150" y="70" width="38" height="52" rx="2"/></g>
          <path d="M120 104 L142 80 L162 98 L180 76 L196 104 Z" fill="#8ecf9a"/><circle cx="170" cy="40" r="9" fill="#ffd27a"/>
          <path d="M112 70 h76 M150 18 v104" stroke="#ff8a3d" stroke-width="1" stroke-dasharray="3 3" fill="none"/></svg>
        <strong>Póster o pancarta</strong><span>Imprime una imagen grande repartida en varios folios A4 (2×2, 3×3…) para pegarlos.</span>
      </button>
    </div>
    <div class="guardados" id="guardados"></div></div>`);
  listarGuardados();
}
async function listarGuardados() {
  try { st.guardados = await almacen.listar(); } catch (e) { st.guardados = []; }
  const g = $('#guardados'); if (!g || !st.guardados.length) return;
  g.innerHTML = `<h2>Trabajos guardados</h2><div class="lista">${st.guardados.map((n) => `<div class="item"><span class="nom">${esc(n)}</span><button class="mini principal" data-abrir="${esc(n)}">Abrir</button><button class="mini peligro" data-borrar="${esc(n)}">Borrar</button></div>`).join('')}</div>`;
}

/* ---------- Etiquetas · paso 1: hoja ---------- */
const igualHoja = (h, p) => geoHoja(h) === geoHoja(p);
function dibujarCeldas(papel) {
  papel.querySelectorAll('.celda').forEach((x) => x.remove());
  const h = st.etq.hoja, za = zonaAct();
  let ult = null;
  posiciones(h).forEach((p) => {
    const d = document.createElement('div'), k = h.zonas.indexOf(p.z), col = ZC[k % ZC.length];
    d.className = 'celda' + (p.z === za ? ' sel' : '');
    d.style.cssText = `left:${p.x}mm;top:${p.y}mm;width:${p.z.w}mm;height:${p.z.h}mm;border-color:${col};background:${col}38`;
    d.dataset.z = p.z.id;
    if (p.z !== ult) { ult = p.z; d.innerHTML = `<span style="background:${col}">${k + 1}</span>` + (p.z === za ? '<i class="tirador"></i>' : ''); }
    papel.append(d);
  });
}
/* La hoja en grande: cada tamaño de etiqueta se arrastra a su sitio y se le da medida tirando de la esquina. */
function pintarHojaMano() {
  const h = st.etq.hoja, { papel } = crearPapel(h.ancho, h.alto, 3);
  papel.classList.add('plano');
  if (h.calco) papel.append(elFondo(h.calco, 0.8));
  dibujarCeldas(papel);
  papel.onpointerdown = (ev) => {
    const d = ev.target.closest('.celda'); if (!d || ev.button !== 0) return;
    ev.preventDefault();
    const z = h.zonas.find((x) => x.id === d.dataset.z); if (!z) return;
    const redim = ev.target.classList.contains('tirador');
    if (st.zona !== z.id) { st.zona = z.id; dibujarCeldas(papel); pintarDer(); }
    const x0 = ev.clientX, y0 = ev.clientY, o = { x: z.x, y: z.y, w: z.w, h: z.h }, k = MM * st.z;
    let movido = false;
    const mover = (e2) => {
      if (!movido && Math.abs(e2.clientX - x0) + Math.abs(e2.clientY - y0) < 4) return;
      movido = true;
      const dx = (e2.clientX - x0) / k, dy = (e2.clientY - y0) / k;
      if (redim) {
        const maxW = (h.ancho - z.x - Math.max(0, z.cols - 1) * z.sepH) / z.cols;
        const maxH = (h.alto - z.y - Math.max(0, z.filas - 1) * z.sepV) / z.filas;
        z.w = Math.max(5, Math.min(r5(o.w + dx), r5(maxW)));
        z.h = Math.max(4, Math.min(r5(o.h + dy), r5(maxH)));
      } else {
        z.x = Math.max(0, Math.min(r5(o.x + dx), r5(h.ancho - anchoZona(z))));
        z.y = Math.max(0, Math.min(r5(o.y + dy), r5(h.alto - altoZona(z))));
      }
      dibujarCeldas(papel);
    };
    const fin = () => {
      window.removeEventListener('pointermove', mover);
      if (!movido) return;
      if (redim) z.campos = adaptarCampos(z.campos, o, z);
      st.etq.usadas = []; pintarDer(); guardarSesion();
    };
    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerup', fin, { once: true });
  };
}
function derHoja() {
  const h = st.etq.hoja, za = zonaAct(), varias = h.zonas.length > 1, c = h.calco;
  const z4 = (z, k, v, paso) => `data-z="${z.id}" data-zk="${k}"` + (paso ? ' min="1"' : '');
  const tot = h.zonas.reduce((a, z) => a + z.cols * z.filas, 0), idxP = PAPELES.findIndex((x) => x.ancho === h.ancho && x.alto === h.alto);
  let grupo = '';
  const habituales = PLANTILLAS.map((pl, i) => `${pl.g !== grupo ? `<h4 data-g="${esc(grupo = pl.g)}">${pl.g}</h4>` : ''}<button class="hojaHab ${igualHoja(h, pl.h) ? 'activa' : ''}" data-plantilla="${i}" data-g="${esc(pl.g)}" data-busca="${esc(normBusca(`${pl.n} ${pl.d} ${pl.c} ${pl.d.replace(/ mm$/, '').replace(' × ', 'x')}`))}" title="${esc(pl.n)} · ${esc(pl.d)}${pl.c ? ` · ${esc(pl.c)}` : ''}">${svgHoja(pl.h)}<b>${pl.n}</b><span>${pl.d}</span>${pl.c ? `<i>${esc(pl.c)}</i>` : ''}</button>`).join('');
  return `${seccion('eHab', 'Hojas habituales', `<input type="search" id="buscaHoja" class="buscaHoja" value="${esc(st.buscaHoja || '')}" placeholder="Código o medida del paquete: L7160, APLI 1273, 70x37…" aria-label="Buscar hoja por código o medida">
    <div class="hojasHab">${habituales}</div><p class="nota" id="sinHoja" hidden>No está entre las habituales. Abre «Medidas de las etiquetas» y pon las de tu paquete.</p>`)}
    ${seccion('eHoja', `Tamaño del papel <small>${idxP >= 0 ? PAPELES[idxP].n : `${fmt(h.ancho)} × ${fmt(h.alto)} mm`}</small>`, `${mosaico('data-papel', PAPELES.map((x, k) => ({ v: k, n: x.n, ico: icoPapel(x.ancho, x.alto) })), PAPELES.findIndex((x) => x.ancho === h.ancho && x.alto === h.alto))}
    <div class="fila">${campoNum('Ancho (mm)', 'data-ha="ancho"', h.ancho)}${campoNum('Alto (mm)', 'data-ha="alto"', h.alto)}</div>`, false)}
    ${seccion('eEtq', `Medidas de las etiquetas <small>${tot} en la hoja</small>`, `<p class="nota">En milímetros. También puedes arrastrar las etiquetas sobre la hoja y tirar de su esquina.</p>${h.zonas.map((z, k) => `<div class="grupo ${z === za && varias ? 'sel' : ''}" style="border-left-color:${ZC[k % ZC.length]}" data-grupo="${z.id}">
      ${varias ? `<div class="cabGrupo"><b>Tamaño ${k + 1}</b><span>${z.cols * z.filas} etiqueta${z.cols * z.filas === 1 ? '' : 's'}</span><button class="mini peligro" data-quitar-zona="${z.id}">Quitar</button></div>` : ''}
      <div class="fila">${campoNum('Columnas', z4(z, 'cols', 0, 1), z.cols, 1)}${campoNum('Filas', z4(z, 'filas', 0, 1), z.filas, 1)}</div>
      <div class="fila">${campoNum('Ancho', z4(z, 'w'), z.w)}${campoNum('Alto', z4(z, 'h'), z.h)}</div>
      <div class="fila">${campoNum('Desde la izquierda', z4(z, 'x'), z.x)}${campoNum('Desde arriba', z4(z, 'y'), z.y)}</div>
      <div class="fila">${campoNum('Hueco entre columnas', z4(z, 'sepH'), z.sepH)}${campoNum('Hueco entre filas', z4(z, 'sepV'), z.sepV)}</div></div>`).join('')}
    <div class="botones"><button id="addZona">Añadir otro tamaño de etiqueta</button></div>
    <div id="alertaHoja"></div>`, false)}
    ${seccion('eCalco', 'Calcar tu hoja con una foto', `<p class="nota">Pon debajo una foto o un escaneo de tu hoja de etiquetas y coloca los tamaños encima. Útil si tu hoja no está en las plantillas.</p>
    <div class="botones">${esTauri ? '<button id="btnEscanearCalco">Escanear la hoja</button>' : ''}<button id="btnCalco">Abrir una foto…</button>${c ? '<button id="quitarCalco" class="peligro">Quitar</button>' : ''}</div>
    ${c ? `<div class="fila tres">${campoNum('Izquierda', 'data-cal="x"', c.x)}${campoNum('Arriba', 'data-cal="y"', c.y)}${campoNum('Ancho', 'data-cal="w"', c.w)}</div><p class="nota">Mueve o estira la foto (en mm) hasta que coincida con la hoja.</p>` : ''}`, !!c)}
    <div class="botones" style="margin-top:14px"><button id="deCero" class="mini">Empezar unas etiquetas de cero</button></div>`;
}
function alertaHoja() {
  const h = st.etq.hoja, a = $('#alertaHoja'); if (!a) return;
  const fuera = posiciones(h).some((p) => p.x + p.z.w > h.ancho + 0.05 || p.y + p.z.h > h.alto + 0.05);
  a.innerHTML = fuera ? '<p class="alerta">Hay etiquetas que se salen de la hoja. Revisa las medidas.</p>' : '';
}

/* ---------- Etiquetas · paso 2: diseño ---------- */
function pintarDiseno() { const z = zonaAct(); montarEditor(z.w, z.h, z, { fichas: st.etq, tam: Math.max(6, Math.min(11, Math.round(z.h / 4))), anchoNuevo: 80 }); }
const EJEMPLOS = [
  // Básicos
  { g: 'Básicos', n: 'Dirección', cols: ['Nombre', 'Dirección', 'Ciudad'], m: [['Ana García', 'Calle Mayor 12, 3.º B', '28013 Madrid'], ['Luis Pérez', 'Avenida del Puerto 5', '11006 Cádiz'], ['Marta Ruiz', 'Plaza Nueva 3', '24001 León']],
    c: [{ t: '{Nombre}', x: 0.06, y: 0.1, w: 0.88, s: 0.2, b: 1, l: 18 }, { t: '{Dirección}', x: 0.06, y: 0.42, w: 0.88, s: 0.15, l: 24 }, { t: '{Ciudad}', x: 0.06, y: 0.66, w: 0.88, s: 0.15, l: 18 }] },
  { g: 'Básicos', n: 'Nombre grande', cols: ['Nombre'], m: [['Lucía'], ['Marta'], ['Daniel']],
    c: [{ t: '{Nombre}', x: 0.05, y: 0.28, w: 0.9, s: 0.36, b: 1, a: 'center', l: 9 }] },
  { g: 'Básicos', n: 'Remitente', cols: [], m: [],
    c: [{ t: 'Remite:', x: 0.06, y: 0.08, w: 0.88, s: 0.12, l: 8 }, { t: 'Tu nombre\nTu dirección\nCódigo postal y ciudad', x: 0.06, y: 0.26, w: 0.88, s: 0.17, l: 24 }] },
  // Cocina
  { g: 'Cocina', n: 'Especias', cols: ['Especia'], m: [['Pimentón'], ['Comino'], ['Orégano']],
    c: [{ t: '{Especia}', x: 0.05, y: 0.3, w: 0.9, s: 0.34, b: 1, a: 'center', l: 9 }] },
  { g: 'Cocina', n: 'Tarro / conserva', cols: ['Contenido', 'Fecha'], m: [['Tomate frito', '11/2026'], ['Mermelada', '10/2026'], ['Pisto', '09/2026']],
    c: [{ t: '{Contenido}', x: 0.06, y: 0.14, w: 0.88, s: 0.26, b: 1, a: 'center', l: 13 }, { t: 'Envasado: {Fecha}', x: 0.06, y: 0.6, w: 0.88, s: 0.16, a: 'center', l: 18 }] },
  { g: 'Cocina', n: 'Congelador', cols: ['Plato', 'Fecha'], m: [['Lentejas', '28/10'], ['Caldo de pollo', '03/11'], ['Croquetas', '21/10']],
    c: [{ t: '{Plato}', x: 0.06, y: 0.12, w: 0.88, s: 0.26, b: 1, l: 14 }, { t: 'Congelado: {Fecha}', x: 0.06, y: 0.58, w: 0.88, s: 0.15, l: 20 }] },
  { g: 'Cocina', n: 'Fecha de apertura', cols: ['Producto', 'Fecha'], m: [['Salsa de soja', '30/11'], ['Nata', '28/11']],
    c: [{ t: '{Producto}', x: 0.06, y: 0.14, w: 0.88, s: 0.24, b: 1, l: 16 }, { t: 'Abierto: {Fecha}', x: 0.06, y: 0.58, w: 0.88, s: 0.17, l: 18 }] },
  // Hogar
  { g: 'Hogar', n: 'Caja de guardado', cols: ['Contenido'], m: [['Adornos de Navidad'], ['Ropa de invierno'], ['Herramientas']],
    c: [{ t: '{Contenido}', x: 0.06, y: 0.22, w: 0.88, s: 0.26, b: 1, a: 'center', l: 16 }] },
  { g: 'Hogar', n: 'Nombre (colegio)', cols: ['Nombre'], m: [['Lucía Pérez'], ['Daniel Ruiz']],
    c: [{ t: '{Nombre}', x: 0.05, y: 0.3, w: 0.9, s: 0.3, b: 1, a: 'center', l: 12 }] },
  { g: 'Hogar', n: 'Cable / enchufe', cols: ['Aparato'], m: [['Router'], ['Impresora'], ['TV salón']],
    c: [{ t: '{Aparato}', x: 0.05, y: 0.28, w: 0.9, s: 0.34, b: 1, a: 'center', l: 10 }] },
  { g: 'Hogar', n: 'Archivador', cols: ['Título', 'Año'], m: [['Facturas', '2026'], ['Nóminas', '2026'], ['Seguros', '2025']],
    c: [{ t: '{Título}', x: 0.05, y: 0.16, w: 0.9, s: 0.28, b: 1, a: 'center', l: 11 }, { t: '{Año}', x: 0.05, y: 0.58, w: 0.9, s: 0.22, a: 'center', l: 5 }] },
  // Lavandería
  { g: 'Lavandería', n: 'Cuidado de la ropa', cols: [], m: [],
    c: [{ t: 'Lavar a 30°', x: 0.06, y: 0.1, w: 0.88, s: 0.2, b: 1, l: 11 }, { t: 'No usar lejía\nNo secadora\nPlanchar suave', x: 0.06, y: 0.42, w: 0.88, s: 0.15, l: 16 }] },
  { g: 'Lavandería', n: 'Nombre en ropa', cols: ['Nombre'], m: [['M. García'], ['J. López']],
    c: [{ t: '{Nombre}', x: 0.05, y: 0.3, w: 0.9, s: 0.34, b: 1, a: 'center', l: 9 }] },
  // Negocio
  { g: 'Negocio', n: 'Precio', cols: ['Producto', 'Precio'], m: [['Aceite de oliva 1 L', '8,95'], ['Miel de romero', '6,50'], ['Queso curado', '12,40']],
    c: [{ t: '{Producto}', x: 0.05, y: 0.08, w: 0.9, s: 0.17, a: 'center', l: 20 }, { t: '{Precio} €', x: 0.05, y: 0.38, w: 0.9, s: 0.42, b: 1, a: 'center', l: 7 }] },
  { g: 'Negocio', n: 'Envío', cols: ['Destinatario', 'Dirección', 'Ciudad'], m: [['Juan López', 'Calle del Sol 8', '41001 Sevilla'], ['Pedro Gil', 'Gran Vía 20', '48001 Bilbao']],
    c: [{ t: '{Destinatario}', x: 0.06, y: 0.1, w: 0.88, s: 0.2, b: 1, l: 18 }, { t: '{Dirección}', x: 0.06, y: 0.42, w: 0.88, s: 0.15, l: 24 }, { t: '{Ciudad}', x: 0.06, y: 0.66, w: 0.88, s: 0.15, l: 18 }] },
  { g: 'Negocio', n: 'Empresa / remite', cols: [], m: [],
    c: [{ t: 'MI EMPRESA, S.L.', x: 0.06, y: 0.14, w: 0.88, s: 0.2, b: 1, l: 16 }, { t: 'Calle y número\n28000 Ciudad · NIF B00000000', x: 0.06, y: 0.46, w: 0.88, s: 0.14, l: 30 }] },
  { g: 'Negocio', n: 'Talla', cols: ['Talla'], m: [['M'], ['L'], ['XL']],
    c: [{ t: '{Talla}', x: 0.05, y: 0.18, w: 0.9, s: 0.52, b: 1, a: 'center', l: 3 }] },
  { g: 'Negocio', n: 'Producto y fecha', cols: ['Producto', 'Fecha'], m: [['Tomate frito', '12/11/2026'], ['Lentejas', '03/10/2026'], ['Caldo de pollo', '28/10/2026']],
    c: [{ t: '{Producto}', x: 0.06, y: 0.14, w: 0.88, s: 0.24, b: 1, l: 16 }, { t: 'Fecha: {Fecha}', x: 0.06, y: 0.58, w: 0.88, s: 0.17, l: 18 }] },
];
/* Convierte un ejemplo (en proporciones) en textos a la medida de la etiqueta z. */
function camposEjemplo(ej, z) {
  return ej.c.map((f) => {
    const lineas = f.t.split('\n').length;
    const porAlto = f.s * z.h / 0.3528 / 1.15, porAncho = (f.w * z.w) / (f.l * 0.195); // que quepa a lo alto y, más o menos, a lo ancho
    const tam = Math.max(5, Math.min(72, Math.round(Math.min(porAlto, porAncho))));
    return { id: uid(), tipo: 'texto', texto: f.t, x: r5(f.x * z.w), y: r5(f.y * z.h), w: r5(f.w * z.w), h: altoLinea(tam) * lineas, tam, negrita: !!f.b, alin: f.a || 'left', fuente: 'Arial' };
  });
}
async function aplicarEjemplo(i) {
  const ej = EJEMPLOS[i], e = st.etq, z = zonaAct();
  finEdicion(); st.sel = null;
  if (z.campos.length && !(await confirmar(`¿Cambiar el diseño de esta etiqueta por el ejemplo «${ej.n}»?`, 'Cambiar'))) return;
  z.campos = camposEjemplo(ej, z);
  ej.cols.forEach((n) => { if (indiceCol(e, n) < 0) { e.columnas.push(n); e.filas.forEach((f) => f.v.push('')); } });
  // Las columnas que ya no usa ningún diseño y están vacías se quitan, para no liar la tabla.
  const usada = (n) => todosCampos(e).some((c) => c.texto && c.texto.toLowerCase().includes(`{${n.toLowerCase()}}`));
  for (let k = e.columnas.length - 1; k >= 0 && e.columnas.length > 1; k--) {
    if (!usada(e.columnas[k]) && e.filas.every((f) => !String(f.v[k] ?? '').trim())) { e.columnas.splice(k, 1); e.filas.forEach((f) => f.v.splice(k, 1)); }
  }
  const sinDatos = e.filas.every((f) => f.v.every((v) => !String(v ?? '').trim()));
  if (ej.m.length && sinDatos) e.filas = ej.m.map((r) => ({ sel: true, copias: 1, v: e.columnas.map((c) => { const k = ej.cols.findIndex((x) => x.toLowerCase() === c.toLowerCase()); return k < 0 ? '' : r[k]; }) }));
  pintar(); guardarSesion();
  aviso(ej.m.length && sinDatos ? 'Ejemplo puesto, con datos de muestra. Los cambias por los tuyos en el paso Datos.' : 'Ejemplo puesto. Muévelo y cámbialo a tu gusto.', false, 5000);
}
function pintarEjemplos() {
  const z = zonaAct();
  document.querySelectorAll('#der .ej').forEach((b) => {
    const ej = EJEMPLOS[+b.dataset.ejemplo], caja = $('.mini', b);
    caja.innerHTML = '';
    const { papel } = papelEn(caja, z.w, z.h, Math.min(124 / (z.w * MM), 72 / (z.h * MM)));
    camposEjemplo(ej, z).forEach((c) => papel.append(elCampo(c, { columnas: ej.cols }, ej.m[0] || [])));
  });
}
function derDiseno() {
  const e = st.etq, zs = e.hoja.zonas, za = zonaAct();
  return (zs.length > 1 ? `<h3>¿Qué tamaño estás diseñando?</h3>
    <div class="chipsHoja">${zs.map((z, k) => `<button data-zona="${z.id}" class="${z === za ? 'activa' : ''}" style="border-left:5px solid ${ZC[k % ZC.length]}">${k + 1} · ${fmt(z.w)} × ${fmt(z.h)} mm</button>`).join('')}</div>
    <div class="botones"><button id="copiarDiseno" class="mini">Copiar este diseño a los demás tamaños</button></div>` : '') + `
    ${seccion('dDatos', 'Datos que cambian en cada etiqueta', `<div class="fichas">${e.columnas.map((n, i) => `<button class="fichaBtn" draggable="true" data-ficha="${esc(n)}" style="background:${colorCol(i)}">${esc(n)}</button>`).join('')}</div>
    <div class="botones"><button id="nuevoDato" class="mini">+ Otro dato</button></div>
    <p class="nota">Arrastra una ficha a la etiqueta (o haz clic en ella): en cada etiqueta se cambiará por su dato.</p>`)}
    ${seccion('dTexto', 'Texto fijo e imagen', `<p class="nota">Haz clic en un hueco de la etiqueta y escribe lo que deba salir igual en todas. Arrastra para colocarlo; con la barrita que aparece cambias la letra.</p>
    <div class="botones"><button id="addImagen">+ Imagen o logo</button></div>`)}
    ${seccion('dPlant', 'Empezar desde una plantilla', `<p class="nota">Cambia el diseño actual por uno de ejemplo; luego lo ajustas a tu gusto.</p>
    <div class="ejemplos">${(() => { let g = ''; return EJEMPLOS.map((x, i) => `${x.g !== g ? `<h4>${g = x.g}</h4>` : ''}<button class="ej" data-ejemplo="${i}"><div class="mini"></div><span>${x.n}</span></button>`).join(''); })()}</div>`)}`;
}

/* ---------- Etiquetas · paso 3: datos ---------- */
const filaVacia = () => ({ sel: true, copias: 1, v: st.etq.columnas.map(() => '') });
function pintarDatos() {
  const e = st.etq;
  if (!usaDatos(e)) {
    const libres = libresHoja(e);
    libre(`<div class="cuantas"><h2>¿Cuántas etiquetas quieres?</h2><input type="number" min="1" id="cantidad" value="${e.cantidad}"><div class="botones" style="justify-content:center">
      <button data-cant="${libres}">Una hoja entera (${libres})</button><button data-cant="${libres * 2}">Dos hojas (${libres * 2})</button></div>
      <p class="nota">Si quieres un nombre o un dato distinto en cada etiqueta, vuelve a Diseño y arrastra una ficha de datos.</p></div>`);
    return;
  }
  if (st.filaPrev >= e.filas.length) st.filaPrev = 0;
  const todas = e.filas.every((f) => f.sel);
  libre(`<div class="barraDatos"><button id="dFila">+ Fila</button><button id="dImportar">Traer de Excel o CSV…</button><button id="dVaciar" class="peligro">Vaciar</button></div>
    <table class="datos"><thead><tr>
      <th class="n"><input type="checkbox" id="dTodas" ${todas ? 'checked' : ''} title="Marcar o desmarcar todas"></th><th class="cop">Copias</th>
      ${e.columnas.map((c, i) => `<th class="col" style="background:${colorCol(i)}">${esc(c)}</th>`).join('')}<th class="x"></th></tr></thead>
    <tbody>${e.filas.map((f, r) => `<tr class="${r === st.filaPrev ? 'actual' : ''}">
      <td class="n"><input type="checkbox" data-sel="${r}" ${f.sel ? 'checked' : ''} title="Imprimir esta"></td>
      <td class="cop"><input type="number" min="1" data-cop="${r}" value="${f.copias}"></td>
      ${e.columnas.map((_, i) => `<td><input type="text" data-r="${r}" data-c="${i}" value="${esc(f.v[i] ?? '')}"></td>`).join('')}
      <td class="x"><button data-qf="${r}" title="Quitar fila">×</button></td></tr>`).join('')}</tbody></table>`);
}
function derDatos() {
  const e = st.etq;
  return `<h3>Así queda</h3><div class="mini-previa" id="previa"></div>` + (usaDatos(e)
    ? `<p class="nota">Se muestra la fila en la que estás escribiendo.</p>
      <div class="pista"><b>✓</b><span>Marca la casilla de las que quieras imprimir y pon cuántas copias de cada una.</span></div>
      <h3>Columnas</h3><div class="fichas">${e.columnas.map((n, i) => `<button class="fichaBtn" data-renombrar="${i}" style="background:${colorCol(i)}" title="Cambiar el nombre">${esc(n)} ✎</button>`).join('')}</div>
      <p class="nota">Al importar un Excel, su primera fila da nombre a las columnas.</p>` : '');
}
function pintarPrevia() {
  const p = $('#previa'); if (!p) return;
  const e = st.etq, f = usaDatos(e) ? (e.filas[st.filaPrev] || e.filas[0]) : null;
  const za = zonaAct(), z = za.activo !== false ? za : (e.hoja.zonas.find((x) => x.activo !== false) || za);
  p.innerHTML = '';
  const { papel } = papelEn(p, z.w, z.h, Math.min(286 / (z.w * MM), 260 / (z.h * MM)));
  z.campos.forEach((c) => papel.append(elCampo(c, e, f ? f.v : [])));
}
function analizarCSV(txt) {
  const primera = txt.split(/\r?\n/, 1)[0];
  const sep = [';', '\t', ','].map((s) => [s, primera.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
  const filas = []; let fila = [], campo = '', comillas = false;
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i];
    if (comillas) { if (ch === '"') { if (txt[i + 1] === '"') { campo += '"'; i++; } else comillas = false; } else campo += ch; }
    else if (ch === '"') comillas = true;
    else if (ch === sep) { fila.push(campo); campo = ''; }
    else if (ch === '\n') { fila.push(campo); filas.push(fila); fila = []; campo = ''; }
    else if (ch !== '\r') campo += ch;
  }
  if (campo !== '' || fila.length) { fila.push(campo); filas.push(fila); }
  return filas;
}
function cargarTabla(m) {
  m = m.map((f) => f.map((v) => (v == null ? '' : String(v).trim()))).filter((f) => f.some((v) => v !== ''));
  if (m.length < 1) { aviso('El archivo no tiene datos.', true); return; }
  const e = st.etq, ancho = Math.max(...m.map((f) => f.length));
  const viejas = e.columnas.slice();
  e.columnas = Array.from({ length: ancho }, (_, i) => m[0][i] || `Columna ${i + 1}`);
  e.filas = m.slice(1).map((f) => ({ sel: true, copias: 1, v: Array.from({ length: ancho }, (_, i) => f[i] ?? '') }));
  if (!e.filas.length) e.filas = [filaVacia()];
  st.pag = 0; st.filaPrev = 0;
  // Las fichas de columnas que ya no existen se quitan del diseño para que no salgan impresas como {texto}.
  const perdidas = viejas.filter((v) => indiceCol(e, v) < 0 && todosCampos(e).some((c) => c.texto && c.texto.includes(`{${v}}`)));
  perdidas.forEach((v) => todosCampos(e).forEach((c) => { if (c.texto) c.texto = c.texto.split(`{${v}}`).join('').trim(); }));
  e.hoja.zonas.forEach((z) => { z.campos = z.campos.filter((c) => c.tipo !== 'texto' || c.texto !== ''); });
  pintar(); guardarSesion();
  aviso(`${m.length - 1} fila(s) traídas.` + (perdidas.length || !usaDatos(e) ? ' Las columnas han cambiado: vuelve a Diseño y coloca las fichas nuevas.' : ''), false, 7000);
  if (!usaDatos(e)) { st.paso = 1; pintar(); }
}

/* ---------- Etiquetas · paso 4: hoja ---------- */
function pintarHoja() {
  const e = st.etq, pags = paginar(e);
  if (st.pag >= pags.length) st.pag = Math.max(0, pags.length - 1);
  const { papel } = crearPapel(e.hoja.ancho, e.hoja.alto, 2.2);
  papel.classList.add('guia');
  papel.append(contenidoHoja(e, pags[st.pag] || null, true));
  if (st.pag === 0) papel.querySelectorAll('.etq').forEach((d) => { if (e.usadas[+d.dataset.i]) d.classList.add('usada'); });
  papel.onclick = (ev) => {
    const d = ev.target.closest('.etq'); if (!d) return;
    if (d.classList.contains('apagada')) { aviso('Ese tamaño está desmarcado a la derecha, así que no se imprime.'); return; }
    if (st.pag !== 0) { aviso('Las etiquetas ya usadas se marcan en la primera hoja.'); return; }
    const i = +d.dataset.i; e.usadas[i] = !e.usadas[i];
    pintarCentro(); pintarDer(); guardarSesion();
  };
}
/* ---------- Impresos ---------- */
function papelImpreso(opFondo, marco) {
  const i = st.imp, { papel, escd } = crearPapel(i.hoja.ancho, i.hoja.alto, 3);
  if (marco) papel.classList.add('marco');
  if (i.fondo && opFondo > 0) papel.append(elFondo(i.fondo, opFondo));
  return { papel, escd };
}
function pintarImpHoja() {
  const i = st.imp, { escd } = papelImpreso(1, true);
  if (!i.fondo) {
    const s = document.createElement('div'); s.className = 'sobre';
    s.innerHTML = `<div>${esTauri ? '<button class="principal enorme" id="btnEscanear">Escanear la hoja</button>' : ''}
      <button class="${esTauri ? '' : 'principal '}enorme" id="btnFondo">Abrir una foto o un PDF</button>
      <p>${esTauri ? 'Pon la hoja boca abajo en el cristal del escáner.' : 'El escáner funciona en el programa instalado; aquí puedes abrir una imagen ya escaneada.'}</p></div>`;
    escd.append(s);
  }
}
function derImpHoja() {
  const i = st.imp, f = i.fondo;
  return `${seccion('iHoja', 'Tamaño de la hoja', `${mosaico('data-hoja', HOJAS.map((h, k) => ({ v: k, n: h.n, ico: icoPapel(h.ancho, h.alto) })), HOJAS.findIndex((h) => h.ancho === i.hoja.ancho && h.alto === i.hoja.alto))}
    <div class="fila">${campoNum('Ancho (mm)', 'data-ih="ancho"', i.hoja.ancho)}${campoNum('Alto (mm)', 'data-ih="alto"', i.hoja.alto)}</div>`)}
    ${esTauri ? seccion('iEsc', 'Escáner', `<div class="fila"><label class="c"><span>Aparato</span><select id="selEscaner"><option value="">Buscando…</option></select></label>
      <label class="c"><span>Calidad</span><select id="selPpp"><option value="150">Normal</option><option value="200" selected>Buena</option><option value="300">Alta</option></select></label></div>`) : ''}
    ${f ? seccion('iImg', 'Imagen de la hoja', `<div class="botones">${esTauri ? '<button id="btnEscanear">Escanear otra vez</button>' : ''}<button id="btnFondo">Abrir otra</button><button id="btnGirar">Girar</button><button id="btnQuitarFondo" class="peligro">Quitar</button></div>
      <details><summary>¿La imagen no coincide con la hoja?</summary>
      <div class="fila tres">${campoNum('Izquierda', 'data-f="x"', f.x)}${campoNum('Arriba', 'data-f="y"', f.y)}${campoNum('Ancho', 'data-f="w"', f.w)}</div>
      <div class="botones"><button id="btnAjustarFondo" class="mini">Encajar la imagen en la hoja</button></div>
      <p class="nota">Medidas en milímetros. Lo normal es no tocar nada si la has escaneado desde aquí.</p></details>`) : ''}
    <div class="botones" style="margin-top:18px"><button id="deCero" class="mini">Empezar un impreso de cero</button></div>`;
}
function pintarImpRellenar() { const i = st.imp; montarEditor(i.hoja.ancho, i.hoja.alto, i, { fondo: i.fondo, opFondo: i.opFondo, tam: 11, anchoNuevo: 80, tope: 1.5, soloAncho: true }); }
function derImpRellenar() {
  const i = st.imp;
  return `<ul class="atajos"><li>Las <strong>flechas del teclado</strong> mueven el texto elegido medio milímetro.</li><li>La <strong>barrita</strong> que aparece sobre un texto cambia el tamaño de la letra o lo borra.</li></ul>
    ${i.fondo ? seccion('iFondo', 'Imagen de la hoja', `<label class="c"><span>Más clara o más marcada en pantalla</span><input type="range" min="0.15" max="1" step="0.05" data-k="opFondo" value="${i.opFondo}"></label><p class="nota">Solo cambia cómo la ves aquí; la imagen no se imprime.</p>`) : '<p class="alerta">No hay imagen de la hoja: escribes sobre un folio en blanco. Puedes volver al paso anterior para ponerla.</p>'}`;
}
function pintarImpRevisar() {
  const i = st.imp, { papel } = papelImpreso(i.conFondo ? 1 : 0.28, true);
  i.campos.filter((c) => c.texto.trim()).forEach((c) => papel.append(elCampo(c, null, null)));
}
/* ---------- Mejora de fotos (local) ---------- */
const AJ0 = () => ({ brillo: 100, contraste: 100, color: 100, nitidez: 0, auto: false, sepia: 0 });
function normalizarFotos(f) {
  if (!f.disp) f.disp = 'collage';
  if (!f.collage) f.collage = { cols: 1, filas: 1 };
  if (typeof f.gap !== 'number') f.gap = 0;
  if (typeof f.margen !== 'number') f.margen = 0;
  if (!f.marco) { const b = f.borde || 0; f.marco = { arriba: b, abajo: b, izq: b, der: b }; }
  (f.fotos || []).forEach((p) => { if (!p.aj) p.aj = AJ0(); if (!p.original) p.original = p.src; if (!p.enc) p.enc = { zoom: 1, ox: 0, oy: 0, flip: false }; if (!p.copias) p.copias = 1; });
}
const sinAjustes = (a) => a.brillo === 100 && a.contraste === 100 && a.color === 100 && a.nitidez === 0 && !a.auto && !a.sepia;
/* Estira cada canal entre sus extremos reales: corrige fotos lavadas o apagadas. */
function autoNiveles(ctx, w, h) {
  const d = ctx.getImageData(0, 0, w, h), p = d.data, n = w * h, cut = n * 0.005;
  for (let ch = 0; ch < 3; ch++) {
    const hist = new Uint32Array(256);
    for (let i = ch; i < p.length; i += 4) hist[p[i]]++;
    let lo = 0, hi = 255, acc = 0;
    for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc > cut) { lo = v; break; } }
    acc = 0;
    for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc > cut) { hi = v; break; } }
    if (hi <= lo) continue;
    const k = 255 / (hi - lo);
    for (let i = ch; i < p.length; i += 4) { const v = (p[i] - lo) * k; p[i] = v < 0 ? 0 : v > 255 ? 255 : v; }
  }
  ctx.putImageData(d, 0, 0);
}
/* Máscara de enfoque: realza los bordes para que la foto se vea más nítida. */
function enfocar(ctx, w, h, cantidad) {
  const src = ctx.getImageData(0, 0, w, h), out = ctx.getImageData(0, 0, w, h), sp = src.data, op = out.data;
  const a = cantidad * 1.1, c = 1 + 4 * a, f = w * 4;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = (y * w + x) * 4;
    for (let ch = 0; ch < 3; ch++) { const k = i + ch, v = c * sp[k] - a * (sp[k - 4] + sp[k + 4] + sp[k - f] + sp[k + f]); op[k] = v < 0 ? 0 : v > 255 ? 255 : v; }
  }
  ctx.putImageData(out, 0, 0);
}
/* Aplica los ajustes de una foto sobre su original y guarda el resultado en .src (para ver e imprimir). */
async function procesarFoto(foto) {
  const a = foto.aj || (foto.aj = AJ0()), base = foto.original || foto.src;
  if (sinAjustes(a)) { foto.src = base; return; }
  try {
    const img = await cargarImg(base), w = img.naturalWidth, h = img.naturalHeight;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.filter = filtroVivo(a);
    ctx.drawImage(img, 0, 0, w, h);
    ctx.filter = 'none';
    if (a.auto) autoNiveles(ctx, w, h);
    if (a.nitidez > 0) enfocar(ctx, w, h, a.nitidez / 100);
    foto.src = cv.toDataURL('image/jpeg', 0.9); foto.pxA = w; foto.pxH = h;
  } catch (e) { /* si falla, se deja el original */ foto.src = base; }
}
const filtroVivo = (a) => `brightness(${a.brillo}%) contrast(${a.contraste}%) saturate(${a.color}%) sepia(${a.sepia || 0}%)`;
const IA = { clave: '', modelo: 'gemini-2.5-flash-image', promptGemini: 'Mejora esta foto: más nítida, con mejor color y detalle, sin cambiar lo que aparece.' };
try { Object.assign(IA, JSON.parse(localStorage.getItem('esc:ia') || '{}')); } catch (e) { /* sin ajustes */ }
const guardarIA = () => { try { localStorage.setItem('esc:ia', JSON.stringify(IA)); } catch (e) { /* sin sitio */ } };
const soloB64 = (s) => (s.includes(',') ? s.slice(s.indexOf(',') + 1) : s);
function comprobarIaLocal() {
  if (st.iaLocal !== null || !esTauri) return;
  st.iaLocal = false;
  invoke('ia_local_disponible').then((v) => { st.iaLocal = !!v; if (st.pantalla === 'foto' && st.fotoSel) pintarDer(); }).catch(() => {});
}
async function reemplazarOriginal(f, b64) {
  f.original = 'data:image/png;base64,' + b64.trim();
  const i = await cargarImg(f.original); f.pxA = i.naturalWidth; f.pxH = i.naturalHeight;
  await procesarFoto(f); pintar(); guardarSesion();
}
async function mejorarIaLocal() {
  const f = st.foto.fotos.find((x) => x.id === st.fotoSel); if (!f) return;
  if (!esTauri) { aviso('La mejora con IA solo funciona en el programa instalado.', true, 6000); return; }
  if (!st.iaLocal) { aviso('Esta instalación no trae el motor de IA local.', true, 6000); return; }
  const a = aviso('Agrandando y limpiando con IA… puede tardar unos segundos.', false, 180000);
  try { await reemplazarOriginal(f, await invoke('mejorar_ia_local', { entrada: soloB64(f.original || f.src), escala: 4 })); aviso('Foto mejorada con IA.'); }
  catch (e) { aviso('No se pudo mejorar: ' + e, true, 9000); } finally { a.remove(); }
}
async function mejorarIaGemini() {
  const f = st.foto.fotos.find((x) => x.id === st.fotoSel); if (!f) return;
  if (!esTauri) { aviso('La mejora con Gemini solo funciona en el programa instalado.', true, 6000); return; }
  if (!IA.clave.trim()) { aviso('Primero pon tu clave de Gemini en Ajustes.', true); ajustesIA(); return; }
  const a = aviso('Mejorando con Gemini…', false, 180000);
  try { await reemplazarOriginal(f, await invoke('mejorar_ia_gemini', { entrada: soloB64(f.original || f.src), clave: IA.clave, modelo: IA.modelo, instruccion: IA.promptGemini })); aviso('Foto mejorada con Gemini.'); }
  catch (e) { aviso('No se pudo mejorar con Gemini: ' + e, true, 9000); } finally { a.remove(); }
}
function ajustesIA() {
  const d = dialogo(`<h2>Ajustes de mejora con IA</h2>
    <label class="c"><span>Clave de API de Gemini</span><input type="password" id="iaKey" value="${esc(IA.clave)}" placeholder="Pega aquí tu clave"></label>
    <label class="c" style="margin-top:8px"><span>Modelo de Gemini</span><input type="text" id="iaMod" value="${esc(IA.modelo)}"></label>
    <label class="c" style="margin-top:8px"><span>Instrucción para Gemini</span><input type="text" id="iaPrompt" value="${esc(IA.promptGemini)}"></label>
    <p class="nota">La clave se guarda solo en este equipo. Consíguela gratis en aistudio.google.com; la mejora con Gemini puede tener coste por foto.</p>
    <div class="pie"><button data-r="0">Cancelar</button><button class="principal" data-r="1">Guardar</button></div>`);
  d.onclick = (e) => {
    const r = e.target.dataset.r; if (r === undefined) return;
    if (r === '1') { IA.clave = $('#iaKey', d).value.trim(); IA.modelo = $('#iaMod', d).value.trim() || 'gemini-2.5-flash-image'; IA.promptGemini = $('#iaPrompt', d).value.trim() || IA.promptGemini; guardarIA(); aviso('Ajustes de IA guardados.'); }
    d.close();
  };
}
let tAjuste = null;
function reprocesar(foto) {
  clearTimeout(tAjuste);
  tAjuste = setTimeout(async () => { await procesarFoto(foto); pintarCentro(); if (st.fotoSel === foto.id) pintarEfMarco(); guardarSesion(); }, 220);
}
function clampN(v, a, b) { const lo = Math.min(a, b), hi = Math.max(a, b); return v < lo ? lo : v > hi ? hi : v; }
/* Calcula tamaño y posición de la imagen dentro de su hueco, según rellenar/entera, zoom y desplazamiento. */
function framing(modo, enc, vw, vh, ar) {
  const z = Math.max(0.2, (enc && enc.zoom) || 1);
  let bw, bh;
  if (modo === 'contain') { if (vw / vh > ar) { bh = vh; bw = vh * ar; } else { bw = vw; bh = vw / ar; } }
  else { if (vw / vh > ar) { bw = vw; bh = vw / ar; } else { bh = vh; bw = vh * ar; } }
  const dw = bw * z, dh = bh * z;
  const left = clampN((vw - dw) / 2 + ((enc && enc.ox) || 0), vw - dw, 0);
  const top = clampN((vh - dh) / 2 + ((enc && enc.oy) || 0), vh - dh, 0);
  return { dw, dh, left, top };
}
/* ---------- Fotos: huecos, catálogo de diseños y edición ---------- */
const PIE_MM = 6; // alto del pie con el nombre del archivo
const tamFecha = (vw, vh) => Math.max(2, Math.min(4.2, Math.min(vw, vh) * 0.055));
/* Un hueco de foto (marco blanco + imagen encuadrada + fecha o nombre). Vale para la hoja, el editor y la impresión. */
function celdaFoto(f, foto, w, h, editable) {
  const cel = document.createElement('div');
  cel.className = 'celdaFoto';
  cel.style.width = w + 'mm'; cel.style.height = h + 'mm';
  if (f.guias) { cel.style.outline = '0.2mm dashed #c9ced6'; cel.style.outlineOffset = '-0.1mm'; }
  const m = f.marco, pie = f.pie ? PIE_MM : 0;
  const vw = Math.max(1, w - m.izq - m.der), vh = Math.max(1, h - m.arriba - m.abajo - pie);
  const vp = document.createElement('div');
  vp.className = 'vpFoto';
  vp.style.cssText = `left:${m.izq}mm;top:${m.arriba}mm;width:${vw}mm;height:${vh}mm`;
  if (foto && foto.src) {
    const ar = (foto.pxA || 1) / (foto.pxH || 1), fr = framing(f.modo, foto.enc, vw, vh, ar);
    const im = document.createElement('img'); im.src = foto.src; im.draggable = false;
    im.style.cssText = `left:${fr.left}mm;top:${fr.top}mm;width:${fr.dw}mm;height:${fr.dh}mm;${foto.enc && foto.enc.flip ? 'transform:scaleX(-1);' : ''}`;
    vp.append(im);
    if (f.fecha && foto.fecha) { const t = document.createElement('span'); t.className = 'fechaFoto'; t.textContent = foto.fecha; t.style.fontSize = tamFecha(vw, vh) + 'mm'; vp.append(t); }
    if (editable) { vp.classList.add('editable'); habilitarEncuadre(vp, im, f, foto, vw, vh, ar); }
  }
  cel.append(vp);
  if (pie) {
    const p = document.createElement('div'); p.className = 'pieFoto';
    p.style.cssText = `left:${m.izq}mm;top:${m.arriba + vh}mm;width:${vw}mm;height:${pie}mm;line-height:${pie}mm;font-size:${(pie * 0.42).toFixed(2)}mm`;
    p.textContent = (foto && foto.nombre) || ''; cel.append(p);
  }
  return cel;
}
/* Arrastrar la imagen dentro de su hueco para encuadrarla; un clic sin mover la elige para editarla. */
function habilitarEncuadre(vp, im, f, foto, vw, vh, ar) {
  vp.onpointerdown = (ev) => {
    if (ev.button !== 0) return;
    ev.preventDefault();
    const enc = foto.enc || (foto.enc = { zoom: 1, ox: 0, oy: 0, flip: false });
    const rect = vp.getBoundingClientRect(), escala = rect.width / vw; // px por mm
    const x0 = ev.clientX, y0 = ev.clientY, ox0 = enc.ox, oy0 = enc.oy;
    let movido = false;
    vp.style.cursor = 'grabbing';
    try { vp.setPointerCapture(ev.pointerId); } catch (e) { /* nada */ }
    const mover = (e2) => {
      if (!movido && Math.abs(e2.clientX - x0) + Math.abs(e2.clientY - y0) < 4) return;
      movido = true;
      enc.ox = ox0 + (e2.clientX - x0) / escala;
      enc.oy = oy0 + (e2.clientY - y0) / escala;
      const fr = framing(f.modo, enc, vw, vh, ar);
      enc.ox = fr.left - (vw - fr.dw) / 2; // guardar ya recortado para que no se escape
      enc.oy = fr.top - (vh - fr.dh) / 2;
      im.style.left = fr.left + 'mm'; im.style.top = fr.top + 'mm';
    };
    const fin = () => {
      window.removeEventListener('pointermove', mover); vp.style.cursor = 'grab';
      if (!movido && st.pantalla === 'foto' && st.paso === 1) { st.fotoSel = foto.id; pintar(); return; }
      pintarCentro(); if ($('#efMarco')) pintarEfMarco(); guardarSesion();
    };
    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerup', fin, { once: true });
  };
}
function huecoDe(f, foto) { const rej = rejillaFoto(f), i = itemsFoto(f).indexOf(foto); return rej.huecos[(i < 0 ? 0 : i) % rej.porHoja]; }
/* Vista grande del editor para encuadrar arrastrando. */
function pintarEfMarco() {
  const cont = $('#efMarco'); if (!cont) return;
  const foto = st.foto.fotos.find((x) => x.id === st.fotoSel); if (!foto) return;
  const hu = huecoDe(st.foto, foto);
  cont.innerHTML = '';
  const z = Math.min((cont.clientWidth - 4) / (hu.w * MM), 210 / (hu.h * MM));
  const wrap = document.createElement('div'); wrap.className = 'efWrap';
  wrap.style.width = hu.w * MM * z + 'px'; wrap.style.height = hu.h * MM * z + 'px';
  const inner = document.createElement('div'); inner.className = 'efInner';
  inner.style.width = hu.w + 'mm'; inner.style.height = hu.h + 'mm'; inner.style.transform = `scale(${z})`;
  const cel = celdaFoto(st.foto, foto, hu.w, hu.h, true);
  inner.append(cel); wrap.append(inner); cont.append(wrap);
  const vp = cel.querySelector('.vpFoto'); if (vp) { const h0 = vp.onpointerdown; vp.onpointerdown = (ev) => { h0 && h0(ev); }; }
}
function derFotoEditor(foto) {
  const f = st.foto, i = f.fotos.indexOf(foto);
  const a = foto.aj || (foto.aj = AJ0()), e = foto.enc || (foto.enc = { zoom: 1, ox: 0, oy: 0, flip: false });
  const sl = (et, k, mn, mx) => `<label class="c sl"><span>${et}<b>${k === 'nitidez' ? a[k] : a[k] + ' %'}</b></span><input type="range" min="${mn}" max="${mx}" data-faj="${k}" value="${a[k]}"></label>`;
  return `<div class="edCab"><button id="fVolver" class="mini">Volver</button><b>Editar foto</b>${foto.nombre ? `<span class="edNombre">${esc(foto.nombre)}</span>` : ''}</div>
    <div class="efMarco" id="efMarco"></div>
    <p class="nota">Arrastra la foto para encuadrarla dentro de su hueco.</p>
    <div class="copias copiasEd"><span class="et">${f.repetir ? 'Hojas de esta foto' : 'Copias de esta foto'}</span><button data-fmenos="${i}" aria-label="Una menos" ${foto.copias <= 1 ? 'disabled' : ''}>−</button><input type="number" min="1" max="999" data-fcopias="${i}" value="${foto.copias}" aria-label="Copias"><button data-fmas="${i}" aria-label="Una más">+</button></div>
    ${seccion('edEnc', 'Encuadre', `<label class="c sl"><span>Zoom<b>${Math.round(e.zoom * 100)} %</b></span><input type="range" min="100" max="300" data-fzoom value="${Math.round(e.zoom * 100)}"></label>
    <div class="botones"><button id="fCentrar" class="mini">Centrar</button><button id="fGirar90" class="mini">Girar 90°</button><button id="fEspejo" class="mini ${e.flip ? 'activa' : ''}">Espejo</button></div>`)}
    ${seccion('edColor', 'Color y luz', `${sl('Brillo', 'brillo', 50, 150)}${sl('Contraste', 'contraste', 50, 150)}${sl('Color', 'color', 0, 200)}${sl('Nitidez', 'nitidez', 0, 100)}
    <div class="botones"><button id="fAuto" class="${a.auto ? 'activa' : ''}">Auto‑arreglo</button><button id="fByN" class="${a.color === 0 ? 'activa' : ''}">Blanco y negro</button><button id="fSepia" class="${a.sepia ? 'activa' : ''}">Sepia</button><button id="fReset" class="mini">Restablecer</button></div>`)}
    ${seccion('edIa', 'Mejorar con IA', `<div class="botones"><button id="iaLocal" ${st.iaLocal ? '' : 'disabled title="No incluida en esta instalación"'}>Agrandar y limpiar</button><button id="iaGemini">Mejorar con Gemini</button><button id="iaAjustes" class="mini">Ajustes</button></div>
    <p class="nota">IA local: sin conexión. Gemini: internet y tu clave. Solo en el programa instalado.</p>`, false)}
    <div class="botones" style="margin-top:12px"><button id="fAplicarTodas" class="mini">Aplicar color y marco a todas</button><button data-fquitar="${i}" class="mini peligro">Quitar esta foto</button></div>`;
}
function itemsFoto(f) {
  const out = [], n = f.repetir ? rejillaFoto(f).porHoja : 1;
  f.fotos.forEach((p) => { const c = Math.max(1, Math.min(999, p.copias | 0)) * n; for (let i = 0; i < c; i++) out.push(p); });
  return out;
}
/* Huecos de una hoja (en mm) según el diseño: rejilla, tamaño exacto, collage o medidas fijas. */
function rejillaFoto(f) {
  const gap = Math.max(0, f.gap || 0), mg = Math.max(0, f.margen || 0), W = f.hoja.ancho, H = f.hoja.alto;
  const conHuecos = (r, huecos) => ({ ...r, huecos, porHoja: huecos.length });
  if (f.disp === 'libre' && f.libre && f.libre.length) {
    const AW = W - 2 * mg, AH = H - 2 * mg, g2 = gap / 2;
    const huecos = f.libre.map(([rx, ry, rw, rh]) => {
      let x = mg + rx * AW, y = mg + ry * AH, w = rw * AW, h = rh * AH;
      if (rx > 0.001) { x += g2; w -= g2; } if (rx + rw < 0.999) w -= g2;
      if (ry > 0.001) { y += g2; h -= g2; } if (ry + rh < 0.999) h -= g2;
      return { x, y, w: Math.max(1, w), h: Math.max(1, h) };
    });
    return conHuecos({ cols: 1, filas: huecos.length, fw: huecos[0].w, fh: huecos[0].h }, huecos);
  }
  if (f.disp === 'mm' && f.mm && f.mm.length) {
    const bw = f.mmHoja ? f.mmHoja[0] : 210, bh = f.mmHoja ? f.mmHoja[1] : 297, k = Math.min(W / bw, H / bh);
    const ox = (W - bw * k) / 2, oy = (H - bh * k) / 2;
    const huecos = f.mm.map(([x, y, w, h]) => ({ x: ox + x * k, y: oy + y * k, w: w * k, h: h * k }));
    return conHuecos({ cols: 1, filas: huecos.length, fw: huecos[0].w, fh: huecos[0].h }, huecos);
  }
  let r;
  if (f.disp === 'tam') {
    // Tamaño exacto (para recortar a medida de fotografía): huecos a los lados como margen de corte.
    const fw = Math.min(f.foto.w, W), fh = Math.min(f.foto.h, H);
    const cols = Math.max(1, Math.floor((W - 2 * mg + gap + 0.5) / (fw + gap)));
    const filas = Math.max(1, Math.floor((H - 2 * mg + gap + 0.5) / (fh + gap)));
    const totalW = cols * fw + (cols - 1) * gap, totalH = filas * fh + (filas - 1) * gap;
    r = { cols, filas, fw, fh, gap, ox: Math.max(mg, (W - totalW) / 2), oy: Math.max(mg, (H - totalH) / 2), stepX: fw + gap, stepY: fh + gap };
  } else {
    // Rejilla que rellena toda la hoja; sin separación ni margen no quedan huecos blancos.
    const cols = Math.max(1, Math.min(12, f.collage.cols | 0 || 1)), filas = Math.max(1, Math.min(12, f.collage.filas | 0 || 1));
    const fw = Math.max(1, (W - 2 * mg - (cols - 1) * gap) / cols), fh = Math.max(1, (H - 2 * mg - (filas - 1) * gap) / filas);
    r = { cols, filas, fw, fh, gap, ox: mg, oy: mg, stepX: fw + gap, stepY: fh + gap };
  }
  const huecos = [];
  for (let fi = 0; fi < r.filas; fi++) for (let c = 0; c < r.cols; c++) huecos.push({ x: r.ox + c * r.stepX, y: r.oy + fi * r.stepY, w: r.fw, h: r.fh });
  return conHuecos(r, huecos);
}
function paginarFoto(f) {
  const items = itemsFoto(f), n = rejillaFoto(f).porHoja, pags = [];
  for (let i = 0; i < items.length; i += n) pags.push(items.slice(i, i + n));
  return pags.length ? pags : [[]];
}
const hojasFoto = (f) => { const n = itemsFoto(f).length; return n ? Math.ceil(n / rejillaFoto(f).porHoja) : 0; };
/* Dibuja una página (vale para pantalla y para imprimir). En edición, los huecos vacíos se ven y se puede soltar una foto en cualquiera. */
function pintarFotoEn(capa, f, items, rej, editable, base = 0) {
  rej.huecos.forEach((hu, idx) => {
    const foto = items[idx];
    if (!foto && !editable) return;
    const cel = foto ? celdaFoto(f, foto, hu.w, hu.h, editable) : celdaVacia(hu.w, hu.h);
    cel.style.left = hu.x + 'mm'; cel.style.top = hu.y + 'mm';
    if (editable) {
      if (foto && foto.id === st.fotoSel) cel.classList.add('sel');
      cel.ondragover = (ev) => { if ([...ev.dataTransfer.types].includes('application/x-foto')) { ev.preventDefault(); cel.classList.add('soltar'); } };
      cel.ondragleave = () => cel.classList.remove('soltar');
      cel.ondrop = (ev) => { const id = ev.dataTransfer.getData('application/x-foto'); if (!id) return; ev.preventDefault(); ev.stopPropagation(); colocarEn(base + idx, id); };
    }
    capa.append(cel);
  });
}
function celdaVacia(w, h) {
  const c = document.createElement('div'); c.className = 'celdaFoto vacia';
  c.style.width = w + 'mm'; c.style.height = h + 'mm';
  c.innerHTML = `<button class="huecoMas" data-hueco-add title="Añadir fotos" style="font-size:${Math.max(4, Math.min(w, h) * 0.28).toFixed(1)}mm">+</button>`;
  return c;
}
/* Soltar una foto de la bandeja en un hueco: se cambia de sitio con la que había. */
function colocarEn(g, id) {
  const f = st.foto, items = itemsFoto(f), d = f.fotos.find((x) => x.id === id); if (!d) return;
  const t = items[g]; if (t === d) return;
  const i = f.fotos.indexOf(d);
  if (t) { const j = f.fotos.indexOf(t); [f.fotos[i], f.fotos[j]] = [f.fotos[j], f.fotos[i]]; }
  else { f.fotos.splice(i, 1); f.fotos.push(d); }
  pintar(); guardarSesion();
}
function pintarFotoHoja() {
  const f = st.foto, { papel } = crearPapel(f.hoja.ancho, f.hoja.alto, 3);
  papel.classList.add('marco');
  const rej = rejillaFoto(f), pags = paginarFoto(f);
  if (st.pag >= pags.length) st.pag = Math.max(0, pags.length - 1);
  pintarFotoEn(papel, f, pags[st.pag] || [], rej, st.paso === 1, st.pag * rej.porHoja);
}
/* Bandeja de fotos bajo la hoja (como el área de materiales de los programas de impresión de fotos). */
function pintarTira() {
  const t = $('#tira'), ver = st.pantalla === 'foto' && st.paso === 1;
  t.classList.toggle('oculto', !ver); if (!ver) return;
  const f = st.foto;
  t.innerHTML = `<div class="tiraCab"><b>Tus fotos</b><span>${f.fotos.length ? 'Arrastra una foto a un hueco de la hoja para cambiarla de sitio. Haz clic para editarla.' : 'Añade fotos: se colocan solas en los huecos, en orden.'}</span></div>
    <div class="tiraFotos">${f.fotos.map((p) => `<button class="tiraFoto ${p.id === st.fotoSel ? 'sel' : ''}" draggable="true" data-ftira="${p.id}" title="${esc(p.nombre || 'Foto')}"><img src="${p.src}" alt="" draggable="false">${(p.copias | 0) > 1 ? `<span class="badge">×${p.copias}</span>` : ''}</button>`).join('')}<button class="tiraMas" id="btnAddFotoTira"><span aria-hidden="true">+</span>Añadir</button></div>`;
}

/* Catálogo de diseños (por tipo, como en Canon Easy-PhotoPrint y el asistente de fotos de Windows). */
const A4 = [210, 297], A4H = [297, 210], P1015 = [102, 152];
const DISENOS = [
  { id: 's1015', cat: 'Una foto por hoja', n: '10 × 15', sub: 'Papel fotográfico 10 × 15', hoja: P1015 },
  { id: 's1318', cat: 'Una foto por hoja', n: '13 × 18', sub: 'Papel 13 × 18', hoja: [127, 178] },
  { id: 's1520', cat: 'Una foto por hoja', n: '15 × 20', sub: 'Papel 15 × 20', hoja: [152, 203] },
  { id: 's1010', cat: 'Una foto por hoja', n: 'Cuadrada', sub: 'Papel 10 × 10', hoja: [100, 100] },
  { id: 'sA4', cat: 'Una foto por hoja', n: 'A4 entera', sub: 'Folio A4', hoja: A4 },
  { id: 'v2', cat: 'Varias en un folio', n: '2 por hoja', sub: 'A4, rellenando', hoja: A4, cols: 1, filas: 2, gap: 4, margen: 6 },
  { id: 'v4', cat: 'Varias en un folio', n: '4 por hoja', sub: 'A4, rellenando', hoja: A4, cols: 2, filas: 2, gap: 4, margen: 6 },
  { id: 'v6', cat: 'Varias en un folio', n: '6 por hoja', sub: 'A4, rellenando', hoja: A4, cols: 2, filas: 3, gap: 4, margen: 6 },
  { id: 'v9', cat: 'Varias en un folio', n: '9 por hoja', sub: 'A4, rellenando', hoja: A4, cols: 3, filas: 3, gap: 3, margen: 6 },
  { id: 't1015', cat: 'Varias en un folio', n: '2 de 10 × 15', sub: 'A4, a medida para recortar', hoja: A4, disp: 'tam', foto: [102, 152], gap: 2, guias: true },
  { id: 't913', cat: 'Varias en un folio', n: '4 de 9 × 13', sub: 'A4, a medida para recortar', hoja: A4, disp: 'tam', foto: [89, 127], gap: 2, guias: true },
  { id: 'c3', cat: 'Collage', n: 'Grande y dos', sub: 'A4 vertical', hoja: A4, libre: [[0, 0, 1, 0.58], [0, 0.58, 0.5, 0.42], [0.5, 0.58, 0.5, 0.42]], gap: 4, margen: 6 },
  { id: 'c4', cat: 'Collage', n: 'Grande y tres', sub: 'A4 horizontal', hoja: A4H, libre: [[0, 0, 0.64, 1], [0.64, 0, 0.36, 1 / 3], [0.64, 1 / 3, 0.36, 1 / 3], [0.64, 2 / 3, 0.36, 1 / 3]], gap: 4, margen: 6 },
  { id: 'c5', cat: 'Collage', n: 'Mosaico de cinco', sub: 'A4 horizontal', hoja: A4H, libre: [[0, 0, 0.5, 0.52], [0.5, 0, 0.5, 0.52], [0, 0.52, 1 / 3, 0.48], [1 / 3, 0.52, 1 / 3, 0.48], [2 / 3, 0.52, 1 / 3, 0.48]], gap: 4, margen: 6 },
  { id: 'c3p', cat: 'Collage', n: 'Dos y panorámica', sub: 'A4 vertical', hoja: A4, libre: [[0, 0, 0.5, 0.42], [0.5, 0, 0.5, 0.42], [0, 0.42, 1, 0.58]], gap: 4, margen: 6 },
  { id: 'c4t', cat: 'Collage', n: 'Tira de cuatro', sub: '10 × 15', hoja: P1015, cols: 1, filas: 4, gap: 2, margen: 3 },
  { id: 'c4c', cat: 'Collage', n: 'Cuatro en 10 × 15', sub: '10 × 15', hoja: P1015, cols: 2, filas: 2, gap: 2, margen: 3 },
  { id: 'kdni', cat: 'Fotos de carné', n: 'DNI 26 × 32 mm', sub: '12 en un 10 × 15', hoja: P1015, disp: 'tam', foto: [26, 32], gap: 2, margen: 4, repetir: true, guias: true },
  { id: 'k3545', cat: 'Fotos de carné', n: '35 × 45 mm', sub: '6 en un 10 × 15', hoja: P1015, disp: 'tam', foto: [35, 45], gap: 2, margen: 4, repetir: true, guias: true },
  { id: 'kA4', cat: 'Fotos de carné', n: 'DNI en un A4', sub: '35 en un folio A4', hoja: A4, disp: 'tam', foto: [26, 32], gap: 3, margen: 10, repetir: true, guias: true },
  { id: 'i20', cat: 'Hoja de contactos', n: '20 por hoja', sub: 'A4 con nombre de archivo', hoja: A4, cols: 4, filas: 5, gap: 5, margen: 10, modo: 'contain', pie: true },
  { id: 'i35', cat: 'Hoja de contactos', n: '35 por hoja', sub: 'A4 con nombre de archivo', hoja: A4, cols: 5, filas: 7, gap: 4, margen: 10, modo: 'contain', pie: true },
  { id: 'p1', cat: 'Paquete de fotos', n: '13 × 18 y dos de 9 × 13', sub: 'La misma foto, A4', hoja: A4, mm: [[16, 10, 178, 127], [13, 147, 89, 127], [108, 147, 89, 127]], repetir: true, guias: true },
  { id: 'p2', cat: 'Paquete de fotos', n: '10 × 15 y tres de 6 × 9', sub: 'La misma foto, A4', hoja: A4, mm: [[29, 10, 152, 102], [10, 122, 60, 90], [75, 122, 60, 90], [140, 122, 60, 90]], repetir: true, guias: true },
];
function aplicarDiseno(f, d) {
  f.diseno = d.id; f.hoja = { ancho: d.hoja[0], alto: d.hoja[1] };
  f.disp = d.disp || (d.libre ? 'libre' : d.mm ? 'mm' : 'collage');
  f.collage = { cols: d.cols || 1, filas: d.filas || 1 };
  if (d.foto) f.foto = { w: d.foto[0], h: d.foto[1] };
  f.libre = d.libre || null; f.mm = d.mm || null; f.mmHoja = d.mm ? d.hoja.slice() : null;
  f.gap = d.gap || 0; f.margen = d.margen || 0; f.repetir = !!d.repetir; f.guias = !!d.guias;
  f.modo = d.modo || 'cover'; f.pie = !!d.pie;
  f.marco = { arriba: 0, abajo: 0, izq: 0, der: 0 };
  return f;
}
const PALETAS = [['#9cc9f0', '#6fbf86', '#ffd27a'], ['#f6c3a8', '#c77b58', '#fff1c1'], ['#b9b3e6', '#6d6aa8', '#ffe08a'], ['#a9dcd2', '#3f9a8a', '#ffd27a'], ['#f3b7c8', '#d0698c', '#fff3b0']];
function fotoMiniC(x, y, w, h, k, ajuste = 'slice') {
  const [cielo, monte, sol] = PALETAS[k % PALETAS.length];
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 30 20" preserveAspectRatio="xMidYMid ${ajuste}"><rect width="30" height="20" fill="${cielo}"/><circle cx="8" cy="6" r="3" fill="${sol}"/><path d="M0 20L10 10L16 15L22 8L30 16V20Z" fill="${monte}"/></svg>`;
}
/* Miniatura a escala de un diseño, dibujada con los mismos huecos que se imprimen. */
function icoDiseno(d) {
  const f = aplicarDiseno({ ...nuevoFoto() }, d), rej = rejillaFoto(f), W = f.hoja.ancho, H = f.hoja.alto;
  const pie = f.pie ? PIE_MM : 0;
  const huecos = rej.huecos.map((hu, i) => fotoMiniC(hu.x, hu.y, hu.w, hu.h - pie, f.repetir ? 0 : i, f.modo === 'contain' ? 'meet' : 'slice')
    + (pie ? `<rect x="${hu.x + hu.w * 0.2}" y="${hu.y + hu.h - pie * 0.62}" width="${hu.w * 0.6}" height="${pie * 0.25}" rx="0.6" fill="#b8bec7"/>` : '')
    + (f.guias ? `<rect x="${hu.x}" y="${hu.y}" width="${hu.w}" height="${hu.h}" fill="none" stroke="#aeb5bf" stroke-width="${Math.max(W, H) / 260}" stroke-dasharray="${Math.max(W, H) / 90} ${Math.max(W, H) / 150}"/>` : '')).join('');
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><rect width="${W}" height="${H}" fill="#fbfaf7"/>${huecos}</svg>`;
}
function pintarFotoDisenos() {
  const f = st.foto; let cat = '';
  libre(`<div class="disenos">${DISENOS.map((d) => `${d.cat !== cat ? `<h2>${cat = d.cat}</h2>` : ''}<button class="disenoT ${f.diseno === d.id ? 'activa' : ''}" data-fdiseno="${d.id}"><span class="dIco">${icoDiseno(d)}</span><b>${d.n}</b><span>${d.sub}</span></button>`).join('')}</div>`);
}
const PAPELES_FOTO = () => [...FOTOS_TAM.map((x) => ({ n: x.n, a: x.w, al: x.h })), { n: 'A4', a: 210, al: 297 }, { n: 'A4 horizontal', a: 297, al: 210 }, { n: 'Carta', a: 216, al: 279 }];
function derFotoDiseno() {
  const f = st.foto, d = DISENOS.find((x) => x.id === f.diseno), rej = rejillaFoto(f);
  return `${d ? `<div class="disenoSel"><span class="dIco">${icoDiseno(d)}</span><div><b>${d.n}</b><span>${d.cat}</span></div></div>` : '<p class="nota">Elige un diseño en el catálogo.</p>'}
    <p class="nota">${f.repetir ? `Cada foto llena una hoja con <b>${rej.porHoja}</b> copias iguales.` : `Entran <b>${rej.porHoja}</b> foto${rej.porHoja === 1 ? '' : 's'} por hoja.`}</p>
    ${seccion('fPapel', `Papel <small>${fmt(f.hoja.ancho)} × ${fmt(f.hoja.alto)} mm</small>`, `${mosaico('data-fpapel', PAPELES_FOTO().map((x) => ({ v: `${x.a}x${x.al}`, n: x.n, ico: icoPapel(x.a, x.al) })), `${f.hoja.ancho}x${f.hoja.alto}`)}
    <div class="fila">${campoNum('Ancho (mm)', 'data-fh="ancho"', f.hoja.ancho)}${campoNum('Alto (mm)', 'data-fh="alto"', f.hoja.alto)}</div>
    <p class="nota">El diseño se adapta al papel que elijas.</p>`, false)}`;
}
function derFotoFotos() {
  const f = st.foto, sel = st.fotoSel && f.fotos.find((p) => p.id === st.fotoSel);
  if (sel) return derFotoEditor(sel);
  const n = itemsFoto(f).length, h = hojasFoto(f), vertical = f.foto.h >= f.foto.w;
  const colocacion = f.disp === 'collage' ? `<div class="fila">${campoNum('Columnas', 'data-fcol="c" min="1"', f.collage.cols, 1)}${campoNum('Filas', 'data-fcol="f" min="1"', f.collage.filas, 1)}</div>`
    : f.disp === 'tam' ? `<div class="fila">${campoNum('Ancho de la foto (mm)', 'data-ff="w"', f.foto.w)}${campoNum('Alto de la foto (mm)', 'data-ff="h"', f.foto.h)}</div>${seg('data-forient', [['v', 'Vertical'], ['h', 'Horizontal']], vertical ? 'v' : 'h')}`
    : '<p class="nota">Los huecos de este diseño son fijos. Para otro reparto, vuelve al paso Diseño.</p>';
  return `<div class="botones"><button id="btnAddFoto" class="principal">Añadir fotos</button>${f.fotos.length ? '<button id="fVaciar" class="peligro">Quitar todas</button>' : ''}</div>
    <p class="nota">${f.fotos.length ? (f.repetir ? `${h} hoja${h === 1 ? '' : 's'}: cada foto llena una con ${rejillaFoto(f).porHoja} copias. En «Copias de esta foto» eliges cuántas hojas.` : `${n} ${n === 1 ? 'foto' : 'fotos'} en ${h} hoja${h === 1 ? '' : 's'}.`) : 'Se colocan solas en los huecos, en el orden de la bandeja.'}</p>
    ${seccion('fEnc', 'Encuadre', `${mosaico('data-fmodo', [{ v: 'cover', n: 'Rellenar', t: 'Rellena el hueco (recorta lo que sobra)', ico: icoEncuadre('cover') }, { v: 'contain', n: 'Foto entera', ico: icoEncuadre('contain') }], f.modo, 'dos')}
    <p class="nota">${f.modo === 'cover' ? 'Arrastra cada foto dentro de su hueco para elegir qué parte se ve.' : 'Se ve la foto completa; puede quedar franja blanca.'}</p>`)}
    ${seccion('fTexto', 'Texto en las fotos', `<label class="marca2"><input type="checkbox" data-k="fecha" ${f.fecha ? 'checked' : ''}><span>Fecha en que se hizo la foto, en una esquina</span></label>
    <label class="marca2"><input type="checkbox" data-k="pie" ${f.pie ? 'checked' : ''}><span>Nombre del archivo debajo de cada foto</span></label>`, !!(f.fecha || f.pie))}
    ${seccion('fColoc', 'Huecos y márgenes', `${colocacion}
    <div class="fila">${campoNum('Separación (mm)', 'data-gap', f.gap)}${campoNum('Margen de la hoja (mm)', 'data-margen', f.margen)}</div>
    <span class="c" style="display:block;margin:10px 0 4px">Marco blanco dentro de cada foto (mm)</span>
    <div class="fila">${campoNum('Arriba', 'data-fm="arriba"', f.marco.arriba)}${campoNum('Abajo', 'data-fm="abajo"', f.marco.abajo)}</div>
    <div class="fila">${campoNum('Izquierda', 'data-fm="izq"', f.marco.izq)}${campoNum('Derecha', 'data-fm="der"', f.marco.der)}</div>
    <div class="botones"><button id="fMarcoIg" class="mini">Los 4 iguales</button><button id="fMarco0" class="mini">Sin marco</button></div>
    <label class="marca2"><input type="checkbox" data-k="guias" ${f.guias ? 'checked' : ''}><span>Líneas de corte alrededor de cada foto</span></label>`, false)}`;
}
/* Fecha de la foto: la de la cámara (EXIF) o, si no tiene, la del archivo. */
async function fechaFoto(file) {
  const dma = (d) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  try {
    const v = new DataView(await file.slice(0, 262144).arrayBuffer());
    if (v.byteLength > 4 && v.getUint16(0) === 0xFFD8) {
      let o = 2;
      while (o + 10 < v.byteLength) {
        const m = v.getUint16(o), len = v.getUint16(o + 2);
        if (m === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) { const t = leerExifFecha(v, o + 10); if (t) return t; break; }
        if ((m & 0xFF00) !== 0xFF00 || m === 0xFFDA) break;
        o += 2 + len;
      }
    }
  } catch (e) { /* sin EXIF */ }
  return file.lastModified ? dma(new Date(file.lastModified)) : '';
}
function leerExifFecha(v, t) {
  const le = v.getUint16(t) === 0x4949, u16 = (p) => v.getUint16(p, le), u32 = (p) => v.getUint32(p, le);
  const buscar = (ifd, tag) => { if (t + ifd + 2 > v.byteLength) return 0; const n = u16(t + ifd); for (let i = 0; i < n; i++) { const e = t + ifd + 2 + i * 12; if (e + 12 > v.byteLength) return 0; if (u16(e) === tag) return e; } return 0; };
  const leer = (e) => { if (!e) return ''; const off = t + u32(e + 8); if (off + 19 > v.byteLength) return ''; let s = ''; for (let i = 0; i < 19; i++) s += String.fromCharCode(v.getUint8(off + i)); return s; };
  const ifd0 = u32(t + 4), exif = buscar(ifd0, 0x8769);
  let txt = exif ? leer(buscar(u32(exif + 8), 0x9003)) : '';
  if (!txt) txt = leer(buscar(ifd0, 0x0132));
  const m = /^(\d{4}):(\d{2}):(\d{2})/.exec(txt);
  return m && m[1] !== '0000' ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

async function girarFoto(i) {
  const pp = st.foto.fotos[i]; if (!pp) return;
  const g = await reducirImagen(pp.original || pp.src, 2400, 'image/jpeg', 1);
  pp.original = g.src; pp.pxA = g.ancho; pp.pxH = g.alto;
  if (pp.enc) { pp.enc.ox = 0; pp.enc.oy = 0; }
  await procesarFoto(pp);
  pintar(); guardarSesion();
}
/* Eventos propios del modo foto: valen para el panel y para la bandeja de la mesa. */
async function clicFoto(ev) {
  if (st.pantalla !== 'foto') return;
  const t = ev.target.closest('button'); if (!t) return;
  const f = st.foto, d = t.dataset, id = t.id;
  if (id === 'btnAddFoto' || id === 'btnAddFotoTira' || d.huecoAdd !== undefined) $('#ficheroFoto').click();
  else if (d.fdiseno) { const dd = DISENOS.find((x) => x.id === d.fdiseno); if (dd) { aplicarDiseno(f, dd); st.pag = 0; pintar(); guardarSesion(); } }
  else if (d.ftira) { st.fotoSel = d.ftira === st.fotoSel ? null : d.ftira; pintar(); }
  else if (id === 'fSepia') { const pp = f.fotos.find((x) => x.id === st.fotoSel); if (pp) { pp.aj.sepia = pp.aj.sepia ? 0 : 100; if (pp.aj.sepia) pp.aj.color = 100; await procesarFoto(pp); pintar(); guardarSesion(); } }
  else if (d.fedit) { st.fotoSel = d.fedit === st.fotoSel ? null : d.fedit; pintar(); }
  else if (d.fmas !== undefined || d.fmenos !== undefined) { const pp = f.fotos[+(d.fmas ?? d.fmenos)]; if (pp) { pp.copias = Math.max(1, Math.min(999, (pp.copias | 0) + (d.fmas !== undefined ? 1 : -1))); pintar(); guardarSesion(); } }
  else if (id === 'fVolver') { st.fotoSel = null; pintarDer(); pintarCentro(); }
  else if (d.forient) { const w = f.foto.w, h = f.foto.h; if (d.forient === 'v') f.foto = { w: Math.min(w, h), h: Math.max(w, h) }; else f.foto = { w: Math.max(w, h), h: Math.min(w, h) }; st.pag = 0; pintar(); guardarSesion(); }
  else if (d.fdisp) { f.disp = d.fdisp; st.pag = 0; pintar(); guardarSesion(); }
  else if (d.flay) { const [c, fi] = d.flay.split('x').map(Number); f.collage = { cols: c, filas: fi }; st.pag = 0; pintar(); guardarSesion(); }
  else if (id === 'fMarcoIg') { const v = f.marco.arriba; f.marco = { arriba: v, abajo: v, izq: v, der: v }; pintar(); guardarSesion(); }
  else if (id === 'fMarco0') { f.marco = { arriba: 0, abajo: 0, izq: 0, der: 0 }; pintar(); guardarSesion(); }
  else if (id === 'fCentrar') { const pp = f.fotos.find((x) => x.id === st.fotoSel); if (pp && pp.enc) { pp.enc.ox = 0; pp.enc.oy = 0; pintarEfMarco(); pintarCentro(); guardarSesion(); } }
  else if (id === 'fGirar90') { const i = f.fotos.findIndex((x) => x.id === st.fotoSel); if (i >= 0) { await girarFoto(i); pintarEfMarco(); } }
  else if (id === 'fEspejo') { const pp = f.fotos.find((x) => x.id === st.fotoSel); if (pp) { pp.enc.flip = !pp.enc.flip; pintarDer(); pintarCentro(); guardarSesion(); } }
  else if (id === 'fByN') { const pp = f.fotos.find((x) => x.id === st.fotoSel); if (pp) { pp.aj.color = pp.aj.color === 0 ? 100 : 0; if (pp.aj.color === 0) pp.aj.sepia = 0; await procesarFoto(pp); pintar(); guardarSesion(); } }
  else if (id === 'fAplicarTodas') { const pp = f.fotos.find((x) => x.id === st.fotoSel); if (pp) { const a = aviso('Aplicando a todas…', false, 60000); try { for (const q of f.fotos) { q.aj = { ...pp.aj }; await procesarFoto(q); } } finally { a.remove(); } pintar(); guardarSesion(); aviso('Color y marco aplicados a todas las fotos.'); } }
  else if (id === 'iaLocal') await mejorarIaLocal();
  else if (id === 'iaGemini') await mejorarIaGemini();
  else if (id === 'iaAjustes') ajustesIA();
  else if (id === 'fAuto') { const pp = f.fotos.find((x) => x.id === st.fotoSel); if (pp) { pp.aj.auto = !pp.aj.auto; await procesarFoto(pp); pintarDer(); pintarCentro(); guardarSesion(); } }
  else if (id === 'fReset') { const pp = f.fotos.find((x) => x.id === st.fotoSel); if (pp) { pp.aj = AJ0(); await procesarFoto(pp); pintarDer(); pintarCentro(); guardarSesion(); } }
  else if (id === 'fVaciar') { if (await confirmar('¿Quitar todas las fotos?', 'Quitar')) { f.fotos = []; st.fotoSel = null; st.pag = 0; pintar(); guardarSesion(); } }
  else if (d.fpapel) { const [a, b] = d.fpapel.split('x').map(Number); f.hoja = { ancho: a, alto: b }; f.foto = { w: Math.min(f.foto.w, a), h: Math.min(f.foto.h, b) }; st.pag = 0; pintar(); guardarSesion(); }
  else if (d.ftam !== undefined) { const x = FOTOS_TAM[+d.ftam]; f.foto = { w: x.w, h: x.h }; st.pag = 0; pintar(); guardarSesion(); }
  else if (id === 'fGirarTam') { f.foto = { w: f.foto.h, h: f.foto.w }; st.pag = 0; pintar(); guardarSesion(); }
  else if (id === 'fLlenar') { f.foto = { w: f.hoja.ancho, h: f.hoja.alto }; st.pag = 0; pintar(); guardarSesion(); }
  else if (d.fmodo) { f.modo = d.fmodo; pintar(); guardarSesion(); }
  else if (d.fgirar !== undefined) await girarFoto(+d.fgirar);
  else if (d.fsubir !== undefined) { const i = +d.fsubir; if (i > 0) { [f.fotos[i - 1], f.fotos[i]] = [f.fotos[i], f.fotos[i - 1]]; pintar(); guardarSesion(); } }
  else if (d.fbajar !== undefined) { const i = +d.fbajar; if (i < f.fotos.length - 1) { [f.fotos[i + 1], f.fotos[i]] = [f.fotos[i], f.fotos[i + 1]]; pintar(); guardarSesion(); } }
  else if (d.fquitar !== undefined) { if (f.fotos[+d.fquitar] && f.fotos[+d.fquitar].id === st.fotoSel) st.fotoSel = null; f.fotos.splice(+d.fquitar, 1); st.pag = 0; pintar(); guardarSesion(); }
}
$('#der').addEventListener('click', clicFoto);
$('#lienzo').addEventListener('click', clicFoto);
$('#tira').addEventListener('click', clicFoto);
$('#tira').addEventListener('dragstart', (ev) => {
  const b = ev.target.closest && ev.target.closest('[data-ftira]'); if (!b) return;
  ev.dataTransfer.setData('application/x-foto', b.dataset.ftira); ev.dataTransfer.effectAllowed = 'move';
});
function inputFoto(ev) {
  if (st.pantalla !== 'foto') return;
  const t = ev.target, d = t.dataset, f = st.foto, v = num(t.value, 0);
  if (d.fh) { if (v < 20) return; f.hoja[d.fh] = v; if (f.foto.w > f.hoja.ancho) f.foto.w = f.hoja.ancho; if (f.foto.h > f.hoja.alto) f.foto.h = f.hoja.alto; }
  else if (d.ff) { if (v < 10) return; f.foto[d.ff] = Math.min(v, d.ff === 'w' ? f.hoja.ancho : f.hoja.alto); }
  else if (d.fcol) { const n2 = Math.max(1, Math.min(12, Math.round(v))); f.collage[d.fcol === 'c' ? 'cols' : 'filas'] = n2; st.pag = 0; pintarCentro(); pintarEstado(); guardarSesion(); return; }
  else if (d.gap !== undefined) { f.gap = Math.max(0, v); st.pag = 0; pintarCentro(); guardarSesion(); return; }
  else if (d.margen !== undefined) { f.margen = Math.max(0, v); st.pag = 0; pintarCentro(); guardarSesion(); return; }
  else if (d.fcopias !== undefined) { f.fotos[+d.fcopias].copias = Math.max(1, Math.min(999, Math.round(v))); pintarEstado(); pintarCentro(); guardarSesion(); return; }
  else if (d.fm !== undefined) {
    const v2 = Math.max(0, num(t.value, 0)); f.marco[d.fm] = v2; pintarCentro(); if (st.fotoSel) pintarEfMarco(); guardarSesion(); return;
  }
  else if (t.dataset.fzoom !== undefined) {
    const pp = f.fotos.find((x) => x.id === st.fotoSel); if (!pp) return;
    pp.enc.zoom = Math.max(1, num(t.value, 100) / 100);
    const b = t.closest('.c') && t.closest('.c').querySelector('b'); if (b) b.textContent = Math.round(pp.enc.zoom * 100) + ' %';
    pintarEfMarco(); pintarCentro(); guardarSesion(); return;
  }
  else if (d.faj) {
    const pp = f.fotos.find((x) => x.id === st.fotoSel); if (!pp) return;
    pp.aj[d.faj] = Math.round(v);
    const b = t.closest('.c') && t.closest('.c').querySelector('b'); if (b) b.textContent = d.faj === 'nitidez' ? pp.aj[d.faj] : pp.aj[d.faj] + ' %';
    const prev = $('#efMarco img'); if (prev) prev.style.filter = filtroVivo(pp.aj);
    reprocesar(pp); return;
  }
  else return;
  pintarCentro(); pintarEstado(); guardarSesion();
}
$('#der').addEventListener('input', inputFoto);
$('#lienzo').addEventListener('input', inputFoto);
/* Soltar fotos desde una carpeta sobre la bandeja. */
const soltarFotos = st0 => st0.pantalla === 'foto' && st0.paso <= 1;
['#lienzo', '#tira'].forEach((sel) => {
  $(sel).addEventListener('dragover', (ev) => { if (soltarFotos(st) && ev.dataTransfer && [...ev.dataTransfer.types].includes('Files')) { ev.preventDefault(); $('#centro').classList.add('soltandoArchivos'); } });
  $(sel).addEventListener('dragleave', (ev) => { if (!ev.relatedTarget || !$('#centro').contains(ev.relatedTarget)) $('#centro').classList.remove('soltandoArchivos'); });
  $(sel).addEventListener('drop', (ev) => {
    $('#centro').classList.remove('soltandoArchivos');
    if (!soltarFotos(st) || !ev.dataTransfer || !ev.dataTransfer.files.length) return;
    ev.preventDefault();
    const files = [...ev.dataTransfer.files].filter((x) => /^image\//.test(x.type));
    if (st.paso === 0) { st.paso = 1; pintar(); }
    cargarFotos(files);
  });
});
$('#ficheroFoto').addEventListener('change', (ev) => { const files = [...ev.target.files]; ev.target.value = ''; cargarFotos(files); });
async function cargarFotos(files) {
  if (!files.length) return;
  if (st.pantalla === 'foto' && st.paso === 0) st.paso = 1;
  const a = aviso('Cargando fotos…', false, 60000);
  try {
    for (const file of files) {
      const img = await reducirImagen(await leerDataURL(file), 3200, 'image/jpeg');
      st.foto.fotos.push({ id: uid(), src: img.src, original: img.src, pxA: img.ancho, pxH: img.alto, copias: 1, aj: AJ0(), nombre: file.name.replace(/\.[^.]+$/, ''), fecha: await fechaFoto(file) });
    }
    pintar(); guardarSesion();
  } catch (e) { aviso('No se pudo abrir alguna foto: ' + (e.message || e), true, 6000); }
  finally { a.remove(); }
}

/* ---------- Póster / pancarta en varios folios ---------- */
const POSTER_FOLIOS = [{ n: '2 (1×2)', c: 1, f: 2 }, { n: '2 (2×1)', c: 2, f: 1 }, { n: '4 (2×2)', c: 2, f: 2 }, { n: '6 (2×3)', c: 2, f: 3 }, { n: '9 (3×3)', c: 3, f: 3 }, { n: '12 (3×4)', c: 3, f: 4 }];
/* Calcula en cuántos folios se parte y el tamaño total, contando el solape para pegar. */
function posterGrid(ps) {
  const pw = ps.hoja.ancho, ph = ps.hoja.alto, sol = Math.max(0, Math.min(pw * 0.4, ph * 0.4, ps.solape));
  let cols, filas;
  if (ps.modo === 'tamaño' && ps.img) {
    const objW = Math.max(pw, (ps.anchoObj || 60) * 10);
    cols = Math.max(1, Math.round((objW - sol) / (pw - sol)));
    const TWp = cols * pw - (cols - 1) * sol, ar = ps.img.pxA / ps.img.pxH, THp = TWp / ar;
    filas = Math.max(1, Math.round((THp - sol) / (ph - sol)));
  } else { cols = Math.max(1, Math.min(10, ps.cols | 0 || 1)); filas = Math.max(1, Math.min(10, ps.filas | 0 || 1)); }
  const TW = cols * pw - (cols - 1) * sol, TH = filas * ph - (filas - 1) * sol;
  return { cols, filas, sol, stepX: pw - sol, stepY: ph - sol, TW, TH, pw, ph };
}
/* Coloca la imagen dentro del póster completo (rellenando o entera). */
function imgEnPoster(ps, g) {
  const ar = ps.img.pxA / ps.img.pxH, pr = g.TW / g.TH;
  let iw, ih;
  if (ps.ajuste === 'contain') { if (ar > pr) { iw = g.TW; ih = g.TW / ar; } else { ih = g.TH; iw = g.TH * ar; } }
  else { if (ar > pr) { ih = g.TH; iw = g.TH * ar; } else { iw = g.TW; ih = g.TW / ar; } }
  return { iw, ih, left: (g.TW - iw) / 2, top: (g.TH - ih) / 2 };
}
/* Pinta un folio (una pieza del póster) en un contenedor del tamaño del folio. */
function pintarTileEn(capa, ps, g, c, r) {
  const poster = document.createElement('div');
  poster.className = 'posterInner';
  poster.style.cssText = `left:${-(c * g.stepX)}mm;top:${-(r * g.stepY)}mm;width:${g.TW}mm;height:${g.TH}mm`;
  if (ps.img) { const im = imgEnPoster(ps, g), el = document.createElement('img'); el.src = ps.img.src; el.draggable = false; el.style.cssText = `position:absolute;left:${im.left}mm;top:${im.top}mm;width:${im.iw}mm;height:${im.ih}mm`; poster.append(el); }
  capa.append(poster);
  if (ps.marcas) {
    const marca = (css) => { const d = document.createElement('div'); d.className = 'marcaPoster'; d.style.cssText = css; capa.append(d); };
    if (c < g.cols - 1) marca(`left:${g.pw - g.sol}mm;top:0;width:0;height:${g.ph}mm;border-left:0.2mm dashed #e05a2b`);
    if (r < g.filas - 1) marca(`left:0;top:${g.ph - g.sol}mm;width:${g.pw}mm;height:0;border-top:0.2mm dashed #e05a2b`);
    const lab = document.createElement('div'); lab.className = 'labelPoster'; lab.textContent = `F${r + 1}·C${c + 1}`; capa.append(lab);
  }
}
function pintarPosterImagen() {
  const ps = st.poster, l = libre('');
  if (!ps.img) { l.innerHTML = `<div class="sobreBig"><button class="principal enorme" id="btnAddPoster">Añadir imagen o PDF</button><p class="nota">Elige la foto, el dibujo o el PDF que quieras imprimir en grande.</p></div>`; return; }
  l.innerHTML = `<div class="posterImg"><img src="${ps.img.src}"><p class="nota">Imagen de ${ps.img.pxA} × ${ps.img.pxH} px. Pulsa «Siguiente» para elegir el tamaño.</p></div>`;
}
function pintarPosterMontaje() {
  const ps = st.poster;
  if (!ps.img) { const { escd } = crearPapel(ps.hoja.ancho, ps.hoja.alto, 2); const so = document.createElement('div'); so.className = 'sobre'; so.innerHTML = `<div><button class="principal enorme" id="btnAddPoster">Añadir imagen o PDF</button><p>Primero elige la imagen del póster.</p></div>`; escd.append(so); return; }
  const g = posterGrid(ps), { papel } = crearPapel(g.TW, g.TH, 2);
  const im = imgEnPoster(ps, g), el = document.createElement('img');
  el.src = ps.img.src; el.draggable = false; el.className = 'fondoEsc';
  el.style.cssText = `left:${im.left}mm;top:${im.top}mm;width:${im.iw}mm;height:${im.ih}mm;opacity:1`;
  papel.append(el);
  // Rejilla de folios y bandas de solape (solo en pantalla, para ver cómo se parte).
  for (let r = 0; r < g.filas; r++) for (let c = 0; c < g.cols; c++) {
    const hoja = document.createElement('div'); hoja.className = 'posterHojaBorde';
    hoja.style.cssText = `left:${c * g.stepX}mm;top:${r * g.stepY}mm;width:${g.pw}mm;height:${g.ph}mm`;
    papel.append(hoja);
  }
  for (let c = 0; c < g.cols - 1; c++) { const b = document.createElement('div'); b.className = 'posterSolape'; b.style.cssText = `left:${(c + 1) * g.stepX}mm;top:0;width:${g.sol}mm;height:${g.TH}mm`; papel.append(b); }
  for (let r = 0; r < g.filas - 1; r++) { const b = document.createElement('div'); b.className = 'posterSolape'; b.style.cssText = `left:0;top:${(r + 1) * g.stepY}mm;width:${g.TW}mm;height:${g.sol}mm`; papel.append(b); }
}
function pintarPosterImprimir() {
  const ps = st.poster, { papel, escd } = crearPapel(ps.hoja.ancho, ps.hoja.alto, 2.5);
  papel.classList.add('marco');
  if (!ps.img) { const so = document.createElement('div'); so.className = 'sobre'; so.innerHTML = `<div><button class="principal enorme" id="btnAddPoster">Añadir imagen</button></div>`; escd.append(so); return; }
  const g = posterGrid(ps), total = g.cols * g.filas;
  if (st.pag >= total) st.pag = 0;
  const c = st.pag % g.cols, r = Math.floor(st.pag / g.cols);
  pintarTileEn(papel, ps, g, c, r);
  if (quitadosPoster(ps, total).has(st.pag)) papel.classList.add('noImprime');
}
function derPosterImagen() {
  const ps = st.poster;
  return `<div class="botones"><button id="btnAddPoster" class="principal">${ps.img ? 'Cambiar imagen' : 'Añadir imagen o PDF'}</button>${ps.img ? '<button id="pGirar">Girar</button><button id="pQuitar" class="peligro">Quitar</button>' : ''}</div>
    ${ps.img ? `<p class="nota">Imagen de ${ps.img.pxA} × ${ps.img.pxH} px.</p><p class="nota">Cuanta más resolución tenga, mejor se verá en grande. Pulsa «Siguiente» para el montaje.</p>` : '<p class="nota">Vale una foto, un dibujo o la primera página de un PDF.</p>'}`;
}
function derPosterMontaje() {
  const ps = st.poster, g = posterGrid(ps), porFolios = ps.modo === 'folios';
  const papeles = [{ n: 'A4', a: 210, al: 297 }, { n: 'A4 horizontal', a: 297, al: 210 }, { n: 'A3', a: 297, al: 420 }, { n: 'Carta', a: 216, al: 279 }];
  return seccion('pFolio', 'Folio', mosaico('data-ppapel', papeles.map((x) => ({ v: `${x.a}x${x.al}`, n: x.n, ico: icoPapel(x.a, x.al) })), `${ps.hoja.ancho}x${ps.hoja.alto}`))
  + seccion('pTam', 'Tamaño del póster', `${seg('data-pmodo', [['folios', 'Por nº de folios'], ['tamaño', 'Por medida final']], porFolios ? 'folios' : 'tamaño')}
    ${porFolios ? `${mosaico('data-play', POSTER_FOLIOS.map((x) => ({ v: `${x.c}x${x.f}`, n: `${x.c * x.f} · ${x.c}×${x.f}`, t: `${x.c * x.f} folios (${x.c} de ancho × ${x.f} de alto)`, ico: icoPoster(ps.hoja.ancho, ps.hoja.alto, x.c, x.f) })), `${ps.cols}x${ps.filas}`)}
    <div class="fila">${campoNum('Columnas', 'data-pcol="c" min="1"', ps.cols, 1)}${campoNum('Filas', 'data-pcol="f" min="1"', ps.filas, 1)}</div>`
    : `<div class="fila una"><label class="c"><span>Ancho final del póster (cm)</span><input type="number" step="1" min="10" data-panchoobj value="${ps.anchoObj}"></label></div>`}
    <p class="nota"><b>${g.cols * g.filas}</b> folios (${g.cols} × ${g.filas}) · tamaño final <b>${Math.round(g.TW / 10)} × ${Math.round(g.TH / 10)} cm</b>.</p>`)
  + seccion('pImg', 'Encuadre', mosaico('data-pajuste', [{ v: 'cover', n: 'Rellenar', t: 'Rellena el póster (recorta lo que sobra)', ico: icoEncuadre('cover', 42, 30) }, { v: 'contain', n: 'Imagen entera', ico: icoEncuadre('contain', 30, 42) }], ps.ajuste, 'dos'))
  + seccion('pPegar', 'Para pegar', `<label class="c"><span>Solape entre folios: ${fmt(ps.solape)} mm</span><input type="range" min="0" max="25" step="1" data-psolape value="${ps.solape}"></label>
    <label class="marca2"><input type="checkbox" data-pmarcas ${ps.marcas ? 'checked' : ''}><span>Marcas de corte y número de folio</span></label>
    <p class="nota">El solape es el trozo repetido que queda debajo del folio de al lado al pegar.</p>`);
}
async function girarPoster() {
  const ps = st.poster; if (!ps.img) return;
  const g = await reducirImagen(ps.img.src, 3000, 'image/jpeg', 1);
  ps.img = { src: g.src, pxA: g.ancho, pxH: g.alto };
  pintar(); guardarSesion();
}
/* Eventos del módulo póster. */
$('#der').addEventListener('click', async (ev) => {
  if (st.pantalla !== 'poster') return;
  const t = ev.target.closest('button'); if (!t) return;
  const ps = st.poster, d = t.dataset, id = t.id;
  if (id === 'btnAddPoster') $('#ficheroPoster').click();
  else if (id === 'pGirar') await girarPoster();
  else if (id === 'pQuitar') { if (await confirmar('¿Quitar la imagen?', 'Quitar')) { ps.img = null; pintar(); guardarSesion(); } }
  else if (d.ppapel) { const [a, b] = d.ppapel.split('x').map(Number); ps.hoja = { ancho: a, alto: b }; st.pag = 0; pintar(); guardarSesion(); }
  else if (d.pmodo) { ps.modo = d.pmodo; st.pag = 0; pintar(); guardarSesion(); }
  else if (d.play) { const [c, fi] = d.play.split('x').map(Number); ps.cols = c; ps.filas = fi; st.pag = 0; pintar(); guardarSesion(); }
  else if (d.pajuste) { ps.ajuste = d.pajuste; pintar(); guardarSesion(); }
});
$('#der').addEventListener('input', (ev) => {
  if (st.pantalla !== 'poster') return;
  const t = ev.target, d = t.dataset, ps = st.poster, v = num(t.value, 0);
  if (d.pcol) { ps[d.pcol === 'c' ? 'cols' : 'filas'] = Math.max(1, Math.min(10, Math.round(v))); st.pag = 0; pintarCentro(); pintarEstado(); guardarSesion(); return; }
  if (d.panchoobj !== undefined) { ps.anchoObj = Math.max(10, v); st.pag = 0; pintarCentro(); pintarEstado(); guardarSesion(); return; }
  if (d.psolape !== undefined) { ps.solape = Math.max(0, v); const b = t.closest('.c') && t.closest('.c').querySelector('span'); st.pag = 0; pintarCentro(); pintarEstado(); if (b) b.firstChild.textContent = `Solape entre folios: ${fmt(ps.solape)} mm`; guardarSesion(); return; }
});
$('#der').addEventListener('change', (ev) => {
  if (st.pantalla !== 'poster') return;
  if (ev.target.dataset.pmarcas !== undefined) { st.poster.marcas = ev.target.checked; pintarCentro(); guardarSesion(); }
});
$('#ficheroPoster').addEventListener('change', async (ev) => {
  const file = ev.target.files[0]; ev.target.value = '';
  if (!file) return;
  const a = aviso('Abriendo…', false, 60000), esPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
  try {
    if (esPdf) {
      const pdfjs = await import('./lib/pdf.min.mjs');
      pdfjs.GlobalWorkerOptions.workerSrc = new URL('lib/pdf.worker.min.mjs', location.href).href;
      const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise, pag = await doc.getPage(1), vp = pag.getViewport({ scale: 200 / 72 });
      const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      await pag.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      st.poster.img = { src: cv.toDataURL('image/jpeg', 0.9), pxA: cv.width, pxH: cv.height };
    } else {
      const img = await reducirImagen(await leerDataURL(file), 3000, 'image/jpeg');
      st.poster.img = { src: img.src, pxA: img.ancho, pxH: img.alto };
    }
    st.pag = 0; pintar(); guardarSesion();
  } catch (e) {
    aviso(location.protocol === 'file:' && esPdf ? 'Los PDF se abren en el programa instalado; aquí usa una imagen.' : 'No se pudo abrir: ' + (e.message || e), true, 7000);
  } finally { a.remove(); }
});

/* ---------- Panel derecho ---------- */
$('#der').addEventListener('toggle', (ev) => { const k = ev.target.dataset && ev.target.dataset.sec; if (k) secAbiertas[k] = ev.target.open; }, true);
function pintarDer() {
  const d = $('#der'), p = st.pantalla, n = st.paso;
  if (p === 'inicio') { d.innerHTML = ''; return; }
  const ultimo = n === PASOS[p].length - 1;
  const cuerpo = ultimo ? derImprimir()
    : p === 'etq' ? [derHoja, derDiseno, derDatos][n]()
    : p === 'foto' ? [derFotoDiseno, derFotoFotos][n]()
    : p === 'poster' ? [derPosterImagen, derPosterMontaje][n]()
    : [derImpHoja, derImpRellenar][n]();
  const editando = p === 'foto' && n === 1 && st.fotoSel && st.foto.fotos.some((x) => x.id === st.fotoSel);
  d.innerHTML = (editando ? '' : cabeceraPaso()) + cuerpo;
  if ((p === 'foto' || p === 'poster') && ultimo) cargarImpresoras();
  if (p === 'foto' && n === 1 && st.fotoSel) pintarEfMarco();
  if (p === 'etq' && n === 0) { alertaHoja(); filtrarHojas(); }
  if (p === 'etq' && n === 1) pintarEjemplos();
  if (p === 'etq' && n === 2) pintarPrevia();
  if (p === 'imp' && n === 0 && esTauri) cargarEscaneres();
}
$('#der').addEventListener('input', (ev) => {
  const t = ev.target, d = t.dataset;
  if (d.ha || d.zk) {
    const h = st.etq.hoja;
    let v = num(t.value, 0);
    if (d.ha) { if (v < 10) return; h[d.ha] = v; }
    else {
      const z = h.zonas.find((x) => x.id === d.z); if (!z) return;
      if (d.zk === 'cols' || d.zk === 'filas') v = Math.max(1, Math.min(60, Math.round(v))); else v = Math.max(0, v);
      if ((d.zk === 'w' || d.zk === 'h') && v < 2) return;
      z[d.zk] = v;
    }
    if (d.ha) encajarHoja(h); else { const z2 = h.zonas.find((x) => x.id === d.z); if (z2) z2.w = Math.min(z2.w, h.ancho), z2.h = Math.min(z2.h, h.alto); }
    st.etq.usadas = [];
    const plano = $('#lienzo .papel.plano'); if (plano) dibujarCeldas(plano);
    alertaHoja();
  } else if (d.cal) {
    const c = st.etq.hoja.calco; if (!c) return;
    const v = num(t.value, 0);
    if (d.cal === 'w') { if (v < 5) return; c.h = c.h * (v / c.w); c.w = v; } else c[d.cal] = v;
  } else if (d.activa) {
    const z = st.etq.hoja.zonas.find((x) => x.id === d.activa); if (z) z.activo = t.checked;
    st.pag = 0; pintar(); guardarSesion(); return;
  } else if (d.ih) { const v = num(t.value, 0); if (v < 10) return; st.imp.hoja[d.ih] = v; }
  else if (d.f) {
    const f = st.imp.fondo; if (!f) return;
    const v = num(t.value, 0);
    if (d.f === 'w') { if (v < 5) return; f.h = f.h * (v / f.w); f.w = v; } else f[d.f] = v;
  } else if (d.k) { actual()[d.k] = t.type === 'checkbox' ? t.checked : num(t.value, 0); }
  else return;
  pintarCentro(); guardarSesion();
});
$('#der').addEventListener('click', async (ev) => {
  const t = ev.target.closest('button'); if (!t) return;
  const id = t.id, d = t.dataset;
  if (d.ficha) insertarFicha(d.ficha);
  else if (d.renombrar !== undefined) {
    const e = st.etq, i = +d.renombrar, viejo = e.columnas[i];
    const nuevo = await pedirTexto('Nombre de la columna', viejo);
    if (!nuevo || nuevo === viejo) return;
    if (indiceCol(e, nuevo) >= 0) { aviso('Ya hay una columna con ese nombre.', true); return; }
    e.columnas[i] = nuevo.replace(/[{}]/g, '');
    todosCampos(e).forEach((c) => { if (c.texto) c.texto = c.texto.split(`{${viejo}}`).join(`{${e.columnas[i]}}`); });
    pintar(); guardarSesion();
  } else if (id === 'nuevoDato') {
    const e = st.etq, n = await pedirTexto('¿Cómo se llama el dato? (por ejemplo: Teléfono)');
    if (!n) return;
    const nombre = n.replace(/[{}]/g, '');
    if (indiceCol(e, nombre) >= 0) { aviso('Ese dato ya existe.', true); return; }
    e.columnas.push(nombre); e.filas.forEach((f) => f.v.push(''));
    pintarDer(); guardarSesion();
  } else if (id === 'addImagen') $('#ficheroImagen').click();
  else if (d.zona) { finEdicion(); st.sel = null; st.zona = d.zona; pintar(); }
  else if (d.quitarZona) {
    const h = st.etq.hoja; if (h.zonas.length < 2) return;
    h.zonas = h.zonas.filter((z) => z.id !== d.quitarZona); st.zona = null; st.etq.usadas = []; pintar(); guardarSesion();
  } else if (id === 'addZona') {
    const h = st.etq.hoja, b = zonaAct(), abajo = Math.max(0, ...posiciones(h).map((p) => p.y + p.z.h));
    const g = zn(5, abajo + 23 <= h.alto ? r5(abajo + 3) : 5, 1, 1, Math.min(40, h.ancho - 10), 20);
    const z = { id: uid(), activo: true, ...g, campos: adaptarCampos(b.campos, b, g) };
    encajarZona(z, h);
    h.zonas.push(z); st.zona = z.id; st.vistaHoja = 'mano'; st.etq.usadas = []; pintar(); guardarSesion();
    aviso(`Tamaño ${h.zonas.length} añadido. Arrástralo a su sitio y tira de la esquina para darle su medida.`, false, 7000);
  } else if (id === 'copiarDiseno') {
    const b = zonaAct(); finEdicion();
    st.etq.hoja.zonas.forEach((z) => { if (z !== b) z.campos = adaptarCampos(b.campos, b, z); });
    guardarSesion(); aviso('Diseño copiado a los demás tamaños, adaptado a cada medida.');
  } else if (d.ejemplo !== undefined) aplicarEjemplo(+d.ejemplo);
  else if (d.plantilla !== undefined) { const e = st.etq; e.hoja = hojaDe(PLANTILLAS[+d.plantilla].h, e.hoja); encajarHoja(e.hoja); st.zona = null; e.usadas = []; st.pag = 0; pintar(); guardarSesion(); }
  else if (d.papel !== undefined) { const x = PAPELES[+d.papel]; const h = st.etq.hoja; h.ancho = x.ancho; h.alto = x.alto; encajarHoja(h); st.zona = null; st.etq.usadas = []; st.pag = 0; pintar(); guardarSesion(); }
  else if (id === 'btnCalco') $('#ficheroCalco').click();
  else if (id === 'btnEscanearCalco') escanear('calco');
  else if (id === 'quitarCalco') { st.etq.hoja.calco = null; pintar(); guardarSesion(); }
  else if (d.hoja !== undefined) { const h = HOJAS[+d.hoja]; st.imp.hoja = { ancho: h.ancho, alto: h.alto }; if (st.imp.fondo && !st.imp.fondo.real) ajustarFondo(); pintar(); guardarSesion(); }
  else if (id === 'btnFondo') $('#ficheroFondo').click();
  else if (id === 'btnEscanear') escanear();
  else if (id === 'btnGirar') girarFondo();
  else if (id === 'btnAjustarFondo') { ajustarFondo(); pintar(); guardarSesion(); }
  else if (id === 'btnQuitarFondo') { if (await confirmar('¿Quitar la imagen de la hoja?', 'Quitar')) { st.imp.fondo = null; pintar(); guardarSesion(); } }
  else if (id === 'limpiarUsadas') { st.etq.usadas = []; pintar(); guardarSesion(); }
  else if (id === 'pagAnt') { if (st.pag > 0) st.pag--; pintar(); }
  else if (id === 'pagSig') { st.pag++; pintar(); }
  else if (id === 'deCero') {
    const etq = st.pantalla === 'etq';
    if (!(await confirmar(`¿Empezar ${etq ? 'unas etiquetas' : 'un impreso'} de cero? Lo que no hayas guardado se pierde.`, 'Empezar')) ) return;
    if (etq) st.etq = nuevoEtq(); else st.imp = nuevoImp();
    st.sel = null; st.edit = false; st.pag = 0; pintar(); guardarSesion();
  }
});
$('#der').addEventListener('change', (ev) => { // al soltar un campo de medidas, se encaja todo dentro de la página
  const d = ev.target.dataset;
  if (st.pantalla !== 'etq' || st.paso !== 0 || !(d.ha || d.zk)) return;
  encajarHoja(st.etq.hoja); st.etq.usadas = []; pintarDer(); pintarCentro(); guardarSesion();
});
$('#der').addEventListener('focusin', (ev) => { // al tocar las medidas de un tamaño, se resalta en la hoja
  const g = ev.target.closest && ev.target.closest('[data-grupo]');
  if (!g || st.zona === g.dataset.grupo || st.etq.hoja.zonas.length < 2) return;
  st.zona = g.dataset.grupo;
  document.querySelectorAll('#der .grupo').forEach((x) => x.classList.toggle('sel', x === g));
  const papel = $('#lienzo .papel.plano'); if (papel) dibujarCeldas(papel);
});
$('#der').addEventListener('dragstart', (ev) => {
  const f = ev.target.dataset && ev.target.dataset.ficha; if (!f) return;
  ev.dataTransfer.setData('application/x-ficha', f); ev.dataTransfer.setData('text/plain', f); ev.dataTransfer.effectAllowed = 'copy';
});

/* ---------- Centro: eventos de las pantallas sin papel ---------- */
const lz = $('#lienzo');
lz.addEventListener('pointerdown', (ev) => { // clic fuera del papel: deja de escribir
  if (ev.target !== lz && !ev.target.classList.contains('papelEsc')) return;
  if (st.sel || st.edit) { finEdicion(); st.sel = null; pintarCentro(); }
});
lz.addEventListener('click', async (ev) => {
  const t = ev.target.closest('button'); if (!t) return;
  const d = t.dataset, e = st.etq;
  if (d.ir) { st.pantalla = d.ir; st.paso = 0; st.sel = null; st.edit = false; st.zf = 1; pintar(); if (d.ir === 'foto') comprobarIaLocal(); }
  else if (d.abrir) abrirTrabajo(d.abrir);
  else if (d.borrar) { if (await confirmar(`¿Borrar «${d.borrar}»? No se puede deshacer.`, 'Borrar')) { try { await almacen.borrar(d.borrar); } catch (x) { aviso('No se pudo borrar: ' + x, true); } pintarInicio(); } }
  else if (d.plantilla !== undefined) { e.hoja = hojaDe(PLANTILLAS[+d.plantilla].h, e.hoja); encajarHoja(e.hoja); st.zona = null; e.usadas = []; st.pag = 0; pintar(); guardarSesion(); }
  else if (d.cant) { e.cantidad = +d.cant; pintar(); guardarSesion(); }
  else if (t.id === 'btnFondo') $('#ficheroFondo').click();
  else if (t.id === 'btnEscanear') escanear();
  else if (t.id === 'btnAddPoster') $('#ficheroPoster').click();
  else if (t.id === 'dFila') { e.filas.push(filaVacia()); st.filaPrev = e.filas.length - 1; pintarCentro(); pintarPrevia(); enfocarCelda(e.filas.length - 1, 0); guardarSesion(); }
  else if (t.id === 'dImportar') $('#ficheroDatos').click();
  else if (t.id === 'dVaciar') { if (await confirmar('¿Borrar todas las filas?', 'Borrar')) { e.filas = [filaVacia()]; st.filaPrev = 0; pintar(); guardarSesion(); } }
  else if (d.qf !== undefined) { e.filas.splice(+d.qf, 1); if (!e.filas.length) e.filas.push(filaVacia()); st.filaPrev = 0; pintar(); guardarSesion(); }
});
lz.addEventListener('input', (ev) => {
  if (st.pantalla !== 'etq' || st.paso !== 2) return;
  const d = ev.target.dataset, e = st.etq;
  if (ev.target.id === 'cantidad') e.cantidad = Math.max(1, Math.min(9999, Math.round(num(ev.target.value, 1))));
  else if (d.r !== undefined) e.filas[+d.r].v[+d.c] = ev.target.value;
  else if (d.cop !== undefined) e.filas[+d.cop].copias = Math.max(1, Math.round(num(ev.target.value, 1)));
  else return;
  pintarEstado(); pintarPrevia(); guardarSesion();
});
lz.addEventListener('change', (ev) => {
  if (st.pantalla !== 'etq' || st.paso !== 2) return;
  const t = ev.target, e = st.etq;
  if (t.dataset.sel !== undefined) e.filas[+t.dataset.sel].sel = t.checked;
  else if (t.id === 'dTodas') { e.filas.forEach((f) => (f.sel = t.checked)); pintarCentro(); }
  else return;
  pintarEstado(); guardarSesion();
});
lz.addEventListener('focusin', (ev) => {
  const r = ev.target.dataset && (ev.target.dataset.r ?? ev.target.dataset.cop ?? ev.target.dataset.sel);
  if (r === undefined || st.pantalla !== 'etq' || st.paso !== 2 || +r === st.filaPrev) return;
  st.filaPrev = +r;
  lz.querySelectorAll('tr.actual').forEach((x) => x.classList.remove('actual'));
  const tr = ev.target.closest('tr'); if (tr) tr.classList.add('actual');
  pintarPrevia();
});
lz.addEventListener('keydown', (ev) => {
  const d = ev.target.dataset;
  if (ev.key !== 'Enter' || d.r === undefined) return;
  const r = +d.r + 1;
  if (r >= st.etq.filas.length) { st.etq.filas.push(filaVacia()); pintarCentro(); guardarSesion(); }
  enfocarCelda(r, +d.c);
});
lz.addEventListener('paste', (ev) => {
  const d = ev.target.dataset;
  if (d.r === undefined) return;
  const txt = (ev.clipboardData || window.clipboardData).getData('text');
  if (!/[\t\n]/.test(txt.trim())) return; // pegado normal de una sola celda
  ev.preventDefault();
  const e = st.etq, m = txt.replace(/\r/g, '').replace(/\n+$/, '').split('\n').map((x) => x.split('\t'));
  m.forEach((fila, a) => {
    const r = +d.r + a;
    while (r >= e.filas.length) e.filas.push(filaVacia());
    fila.forEach((v, b) => { const c = +d.c + b; if (c < e.columnas.length) e.filas[r].v[c] = v; });
  });
  pintar(); guardarSesion(); aviso(`${m.length} fila(s) pegadas.`);
});
function enfocarCelda(r, c) { const i = $(`#lienzo input[data-r="${r}"][data-c="${c}"]`); if (i) i.focus(); }

document.addEventListener('keydown', (ev) => {
  if ($('#dlg').open) return;
  if (ev.key === 'Escape' && (st.sel || st.edit)) { finEdicion(); st.sel = null; pintarCentro(); return; }
  if (st.edit) return;
  const el = document.activeElement;
  if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
  const c = campoSel(); if (!c) return;
  const paso = ev.shiftKey ? 5 : 0.5;
  if (ev.key === 'Delete' || ev.key === 'Backspace') { const a = cont(); a.campos = a.campos.filter((x) => x.id !== c.id); st.sel = null; }
  else if (ev.key === 'ArrowLeft') c.x = r5(c.x - paso);
  else if (ev.key === 'ArrowRight') c.x = r5(c.x + paso);
  else if (ev.key === 'ArrowUp') c.y = r5(c.y - paso);
  else if (ev.key === 'ArrowDown') c.y = r5(c.y + paso);
  else return;
  ev.preventDefault(); pintarCentro(); guardarSesion();
});

/* ---------- Archivos: datos, imágenes y hoja escaneada ---------- */
$('#ficheroDatos').addEventListener('change', async (ev) => {
  const f = ev.target.files[0]; ev.target.value = '';
  if (!f) return;
  try {
    const buf = await f.arrayBuffer();
    if (/\.(csv|txt)$/i.test(f.name)) {
      let txt = new TextDecoder('utf-8').decode(buf);
      if (txt.includes('�')) txt = new TextDecoder('windows-1252').decode(buf); // CSV guardado por Excel
      cargarTabla(analizarCSV(txt.replace(/^﻿/, '')));
    } else {
      const libro = XLSX.read(buf, { type: 'array' });
      cargarTabla(XLSX.utils.sheet_to_json(libro.Sheets[libro.SheetNames[0]], { header: 1, raw: false, defval: '' }));
    }
  } catch (e) { aviso('No se pudo leer el archivo: ' + (e.message || e), true, 6000); }
});
function leerDataURL(f) { return new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = mal; r.readAsDataURL(f); }); }
function cargarImg(src) { return new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error('imagen no válida')); i.src = src; }); }
/* Devuelve la imagen (reducida si es enorme) junto con su tamaño ORIGINAL en píxeles. */
async function reducirImagen(src, maximo, tipo = 'image/jpeg', giro = 0) {
  const i = await cargarImg(src), ancho = i.naturalWidth, alto = i.naturalHeight;
  const k = Math.min(1, maximo / Math.max(ancho, alto));
  if (k === 1 && !giro && src.length < 3_000_000) return { src, ancho, alto };
  const w = Math.round(ancho * k), h = Math.round(alto * k), cv = document.createElement('canvas');
  cv.width = giro ? h : w; cv.height = giro ? w : h;
  const g = cv.getContext('2d');
  if (tipo === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); }
  if (giro) { g.translate(cv.width, 0); g.rotate(Math.PI / 2); }
  g.drawImage(i, 0, 0, w, h);
  return { src: cv.toDataURL(tipo, 0.9), ancho: giro ? alto : ancho, alto: giro ? ancho : alto };
}
$('#ficheroImagen').addEventListener('change', async (ev) => {
  const f = ev.target.files[0]; ev.target.value = '';
  if (!f) return;
  try {
    const img = await reducirImagen(await leerDataURL(f), 1200, 'image/png');
    const z = zonaAct(), alto = Math.max(5, Math.min(z.h - 4, 20));
    finEdicion();
    const c = { id: uid(), tipo: 'imagen', src: img.src, x: 2, y: 2, w: r5(alto * img.ancho / img.alto), h: r5(alto) };
    z.campos.push(c); st.sel = c.id; pintar(); guardarSesion();
  } catch (e) { aviso('No se pudo abrir la imagen.', true); }
});
/* mmAncho/mmAlto: tamaño real si se conoce (escáner o PDF); si no, se encaja en la hoja. */
async function ponerFondo(src, mmAncho, mmAlto) {
  const img = await reducirImagen(src, 2600), i = st.imp;
  i.fondo = { src: img.src, x: 0, y: 0, w: 0, h: 0, pxA: img.ancho, pxH: img.alto, real: !!(mmAncho && mmAlto) };
  if (i.fondo.real) { i.fondo.w = +mmAncho.toFixed(1); i.fondo.h = +mmAlto.toFixed(1); } else ajustarFondo();
  pintar(); guardarSesion();
}
function ajustarFondo() {
  const i = st.imp, f = i.fondo; if (!f) return;
  const prop = f.pxH / f.pxA;
  let w = i.hoja.ancho, h = w * prop;
  if (h > i.hoja.alto * 1.01) { h = i.hoja.alto; w = h / prop; }
  f.x = 0; f.y = 0; f.w = +w.toFixed(1); f.h = +h.toFixed(1); f.real = false;
}
async function girarFondo() {
  const f = st.imp.fondo; if (!f) return;
  const g = await reducirImagen(f.src, 2600, 'image/jpeg', 1);
  st.imp.fondo = { ...f, src: g.src, w: f.h, h: f.w, pxA: g.ancho, pxH: g.alto };
  pintar(); guardarSesion();
}
$('#ficheroFondo').addEventListener('change', async (ev) => {
  const f = ev.target.files[0]; ev.target.value = '';
  if (!f) return;
  const a = aviso('Abriendo…', false, 60000), esPdf = /\.pdf$/i.test(f.name) || f.type === 'application/pdf';
  try {
    if (esPdf) {
      const pdfjs = await import('./lib/pdf.min.mjs');
      pdfjs.GlobalWorkerOptions.workerSrc = new URL('lib/pdf.worker.min.mjs', location.href).href;
      const doc = await pdfjs.getDocument({ data: await f.arrayBuffer() }).promise;
      const pag = await doc.getPage(1), base = pag.getViewport({ scale: 1 }), vp = pag.getViewport({ scale: 200 / 72 });
      const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      await pag.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      const mmA = base.width / 72 * 25.4, mmH = base.height / 72 * 25.4;
      st.imp.hoja = { ancho: Math.round(mmA), alto: Math.round(mmH) };
      await ponerFondo(cv.toDataURL('image/jpeg', 0.85), mmA, mmH);
      if (doc.numPages > 1) aviso('El PDF tiene varias páginas: se ha abierto la primera.', false, 5000);
    } else await ponerFondo(await leerDataURL(f));
  } catch (e) {
    aviso(location.protocol === 'file:' && esPdf ? 'Los PDF se abren en el programa instalado; en esta vista de prueba usa una imagen.' : 'No se pudo abrir el archivo: ' + (e.message || e), true, 7000);
  } finally { a.remove(); }
});

/* ---------- Escáner (solo en el programa instalado) ---------- */
async function cargarEscaneres(forzar) {
  if (!$('#selEscaner')) return;
  if (!st.escaneres || forzar) {
    try { const txt = await invoke('listar_escaneres'), j = txt.trim() ? JSON.parse(txt) : []; st.escaneres = Array.isArray(j) ? j : [j]; }
    catch (e) { st.escaneres = []; aviso('No se pudo consultar los escáneres: ' + e, true, 6000); }
  }
  const s = $('#selEscaner'); if (!s) return;
  s.innerHTML = st.escaneres.length ? st.escaneres.map((x) => `<option value="${esc(x.id)}">${esc(x.nombre)}</option>`).join('') : '<option value="">Ninguno encontrado</option>';
  const ult = localStorage.getItem('esc:escaner');
  if (ult && st.escaneres.some((x) => x.id === ult)) s.value = ult;
}
/* Foto o escaneo de la hoja de etiquetas, puesta debajo para colocar los tamaños encima. */
async function ponerCalco(src, mmAncho, mmAlto) {
  const img = await reducirImagen(src, 2000), h = st.etq.hoja;
  let w = mmAncho, al = mmAlto;
  if (!(w && al)) { w = h.ancho; al = w * img.alto / img.ancho; if (al > h.alto * 1.01) { al = h.alto; w = al * img.ancho / img.alto; } }
  h.calco = { src: img.src, x: 0, y: 0, w: +w.toFixed(1), h: +al.toFixed(1) };
  st.vistaHoja = 'mano'; pintar(); guardarSesion();
}
$('#ficheroCalco').addEventListener('change', async (ev) => {
  const f = ev.target.files[0]; ev.target.value = '';
  if (!f) return;
  try { await ponerCalco(await leerDataURL(f)); aviso('Foto puesta. Coloca cada tamaño de etiqueta encima de los de la foto.', false, 6000); }
  catch (e) { aviso('No se pudo abrir la foto.', true); }
});
async function escanear(destino) {
  if (!esTauri) return;
  if (!st.escaneres || !st.escaneres.length) {
    try { const txt = await invoke('listar_escaneres'), j = txt.trim() ? JSON.parse(txt) : []; st.escaneres = Array.isArray(j) ? j : [j]; }
    catch (e) { st.escaneres = []; }
    cargarEscaneres();
  }
  const sel = $('#selEscaner'), guardado = localStorage.getItem('esc:escaner');
  const id = (sel && sel.value) || (st.escaneres.find((x) => x.id === guardado) || st.escaneres[0] || {}).id;
  const ppp = destino === 'calco' ? 150 : +($('#selPpp') ? $('#selPpp').value : 200);
  if (!id) { aviso('No encuentro ningún escáner. Enciéndelo y vuelve a intentarlo.', true, 6000); return; }
  const a = aviso('Escaneando… no levantes la tapa.', false, 180000);
  try {
    localStorage.setItem('esc:escaner', id);
    const src = 'data:image/jpeg;base64,' + (await invoke('escanear', { id, ppp, color: true })).trim();
    const i = await cargarImg(src), mmA = i.naturalWidth / ppp * 25.4, mmH = i.naturalHeight / ppp * 25.4;
    if (destino === 'calco') { await ponerCalco(src, mmA, mmH); aviso('Hoja escaneada. Coloca cada tamaño de etiqueta encima.', false, 6000); }
    else { await ponerFondo(src, mmA, mmH); aviso('Hoja escaneada. Pulsa Siguiente para escribir encima.'); }
  } catch (e) { aviso('No se pudo escanear: ' + e, true, 8000); }
  finally { a.remove(); }
}

/* ---------- Imprimir ---------- */
function paginaImp(ancho, alto, ajX, ajY) {
  const p = document.createElement('div');
  p.className = 'pagImp';
  p.style.width = ancho + 'mm'; p.style.height = (alto - 0.3) + 'mm'; // 0,3 mm de holgura para que no salte una hoja en blanco
  const capa = document.createElement('div');
  capa.style.cssText = `position:absolute;left:${ajX}mm;top:${ajY}mm;width:${ancho}mm;height:${alto}mm;`;
  p.append(capa);
  return { p, capa };
}
/* ---------- Impresión directa (PDF ya con el tamaño) ---------- */
function sumatraPaper(ancho, alto) {
  const map = [[210, 297, 'A4'], [297, 210, 'A4'], [148, 210, 'A5'], [210, 148, 'A5'], [297, 420, 'A3'], [420, 297, 'A3'], [105, 148, 'A6'], [216, 279, 'letter'], [216, 356, 'legal']];
  const m = map.find((x) => Math.abs(x[0] - ancho) < 1 && Math.abs(x[1] - alto) < 1);
  return m ? `paper=${m[2]},noscale` : 'noscale';
}
function cargarImpresoras() {
  if (st.impresoras !== null || !esTauri) return;
  st.impresoras = [];
  invoke('imprimir_disponible').then((v) => { st.imprimirDir = !!v; }).catch(() => {});
  invoke('listar_impresoras').then((txt) => { try { st.impresoras = JSON.parse(txt); } catch (e) { st.impresoras = []; } if (st.impresora === '' && st.impresoras[0]) st.impresora = st.impresoras[0]; if (st.pantalla === 'foto' || st.pantalla === 'poster') pintarDer(); }).catch(() => {});
}
function canvasFotoPagina(f, items, rej, imgs, k) {
  const cv = document.createElement('canvas'); cv.width = Math.round(f.hoja.ancho * k); cv.height = Math.round(f.hoja.alto * k);
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
  const pie = f.pie ? PIE_MM : 0;
  items.forEach((foto, idx) => {
    const hu = rej.huecos[idx]; if (!hu) return;
    const m = f.marco, vx = hu.x + m.izq, vy = hu.y + m.arriba, vw = Math.max(1, hu.w - m.izq - m.der), vh = Math.max(1, hu.h - m.arriba - m.abajo - pie);
    const img = imgs[foto.src]; if (!img) return;
    const ar = (foto.pxA || 1) / (foto.pxH || 1), fr = framing(f.modo, foto.enc, vw, vh, ar);
    ctx.save(); ctx.beginPath(); ctx.rect(vx * k, vy * k, vw * k, vh * k); ctx.clip();
    const dx = (vx + fr.left) * k, dy = (vy + fr.top) * k, dw = fr.dw * k, dh = fr.dh * k;
    if (foto.enc && foto.enc.flip) { ctx.translate(dx + dw, 0); ctx.scale(-1, 1); ctx.drawImage(img, 0, dy, dw, dh); }
    else ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
    if (f.fecha && foto.fecha) {
      ctx.save(); ctx.font = `bold ${tamFecha(vw, vh) * k}px Consolas, "Courier New", monospace`; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
      ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 0.3 * k; ctx.fillStyle = '#ff9a3c';
      ctx.fillText(foto.fecha, (vx + vw * 0.96) * k, (vy + vh * 0.96) * k); ctx.restore();
    }
    if (pie && foto.nombre) {
      ctx.save(); ctx.font = `${pie * 0.42 * k}px Arial, sans-serif`; ctx.fillStyle = '#333'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      let t = foto.nombre; while (t.length > 3 && ctx.measureText(t).width > vw * k) t = t.slice(0, -2);
      if (t !== foto.nombre) t = t.slice(0, -1) + '…';
      ctx.fillText(t, (vx + vw / 2) * k, (vy + vh + pie / 2) * k); ctx.restore();
    }
  });
  return cv;
}
function canvasPosterTile(ps, g, c, r, img, k) {
  const cv = document.createElement('canvas'); cv.width = Math.round(g.pw * k); cv.height = Math.round(g.ph * k);
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
  const im = imgEnPoster(ps, g);
  ctx.drawImage(img, (im.left - c * g.stepX) * k, (im.top - r * g.stepY) * k, im.iw * k, im.ih * k);
  if (ps.marcas) {
    ctx.strokeStyle = '#e05a2b'; ctx.lineWidth = Math.max(1, 0.3 * k); ctx.setLineDash([4, 4]);
    if (c < g.cols - 1) { const x = (g.pw - g.sol) * k; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, g.ph * k); ctx.stroke(); }
    if (r < g.filas - 1) { const y = (g.ph - g.sol) * k; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(g.pw * k, y); ctx.stroke(); }
    ctx.setLineDash([]);
    ctx.fillStyle = '#e05a2b'; ctx.fillRect(1.5 * k, 1.5 * k, 15 * k, 6 * k);
    ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(3.4 * k)}px Arial`; ctx.textBaseline = 'middle';
    ctx.fillText(`F${r + 1}·C${c + 1}`, 2.6 * k, 4.6 * k);
  }
  return cv;
}
async function generarPdfFoto(opt) {
  const f = st.foto, items = itemsFoto(f); if (!items.length) { aviso('Añade alguna foto.', true); return null; }
  const rej = rejillaFoto(f), pags = paginarFoto(f).filter((pg) => pg.length), k = opt.dpi / 25.4;
  const tipo = opt.fmt === 'PNG' ? 'image/png' : 'image/jpeg', fmt = opt.fmt === 'PNG' ? 'PNG' : 'JPEG';
  const srcs = [...new Set(items.map((x) => x.src))], imgs = {};
  await Promise.all(srcs.map(async (sr) => { imgs[sr] = await cargarImg(sr); }));
  const { jsPDF } = window.jspdf, orient = f.hoja.ancho >= f.hoja.alto ? 'landscape' : 'portrait';
  const doc = new jsPDF({ orientation: orient, unit: 'mm', format: [f.hoja.ancho, f.hoja.alto], compress: true });
  pags.forEach((pg, pi) => { if (pi > 0) doc.addPage([f.hoja.ancho, f.hoja.alto], orient); doc.addImage(canvasFotoPagina(f, pg, rej, imgs, k).toDataURL(tipo, opt.q), fmt, num(f.ajusteX, 0), num(f.ajusteY, 0), f.hoja.ancho, f.hoja.alto); });
  return { b64: doc.output('datauristring').split(',')[1], ancho: f.hoja.ancho, alto: f.hoja.alto, ajustes: sumatraPaper(f.hoja.ancho, f.hoja.alto) };
}
async function generarPdfPoster(opt) {
  const ps = st.poster; if (!ps.img) { aviso('Añade una imagen.', true); return null; }
  const g = posterGrid(ps), img = await cargarImg(ps.img.src), k = opt.dpi / 25.4;
  const q = opt.fmt === 'PNG' ? 0.97 : opt.q; // en pósters grandes, el PNG daría archivos enormes
  const { jsPDF } = window.jspdf, orient = ps.hoja.ancho >= ps.hoja.alto ? 'landscape' : 'portrait';
  const doc = new jsPDF({ orientation: orient, unit: 'mm', format: [ps.hoja.ancho, ps.hoja.alto], compress: true });
  let primero = true;
  const quit = quitadosPoster(ps, g.cols * g.filas);
  if (quit.size >= g.cols * g.filas) { aviso('Has quitado todos los folios. Marca alguno para imprimir.', true); return null; }
  for (let r = 0; r < g.filas; r++) for (let c = 0; c < g.cols; c++) { if (quit.has(r * g.cols + c)) continue; if (!primero) doc.addPage([ps.hoja.ancho, ps.hoja.alto], orient); primero = false; doc.addImage(canvasPosterTile(ps, g, c, r, img, k).toDataURL('image/jpeg', q), 'JPEG', num(ps.ajusteX, 0), num(ps.ajusteY, 0), ps.hoja.ancho, ps.hoja.alto); }
  return { b64: doc.output('datauristring').split(',')[1], ancho: ps.hoja.ancho, alto: ps.hoja.alto, ajustes: sumatraPaper(ps.hoja.ancho, ps.hoja.alto) };
}
/* Ajustes de la impresora guardados por Escaneator (sin bordes / con bordes / póster), por impresora. */
const K_PERFILES = 'escaneator.perfilesImpresora', K_BORDES = 'escaneator.bordes';
function leerPerfiles() { try { return JSON.parse(localStorage.getItem(K_PERFILES) || '{}'); } catch (e) { return {}; } }
const modoPerfil = () => (st.pantalla === 'poster' ? 'poster' : st.bordes);
function perfilDe(imp, modo) { const p = leerPerfiles()[imp || '_pred']; return (p && p[modo]) || ''; }
function guardarPerfil(imp, modo, b64) {
  const p = leerPerfiles(), k = imp || '_pred'; p[k] = p[k] || {};
  if (b64) p[k][modo] = b64; else delete p[k][modo];
  try { localStorage.setItem(K_PERFILES, JSON.stringify(p)); } catch (e) { /* sin espacio: se pedirá otra vez */ }
}
try { const b = localStorage.getItem(K_BORDES); if (b === 'sin' || b === 'con') st.bordes = b; } catch (e) { /* nada */ }
const OPC_CALIDAD = { normal: { dpi: 200, fmt: 'JPEG', q: 0.92 }, alta: { dpi: 300, fmt: 'JPEG', q: 0.96 }, maxima: { dpi: 300, fmt: 'PNG', q: 1 } };
async function imprimirDirecto() {
  const av = aviso('Preparando la impresión…', false, 120000);
  try {
    const opt = OPC_CALIDAD[st.calidad] || OPC_CALIDAD.alta;
    const gen = st.pantalla === 'poster' ? await generarPdfPoster(opt) : await generarPdfFoto(opt);
    if (!gen) return;
    if (!esTauri) { const a = document.createElement('a'); a.href = 'data:application/pdf;base64,' + gen.b64; a.download = (actual().nombre || 'escaneator') + '.pdf'; a.click(); aviso('PDF guardado con el tamaño exacto.'); return; }
    const perfil = perfilDe(st.impresora, modoPerfil());
    // Con ajustes guardados, el papel lo pone el perfil; «con bordes» encoge la hoja al área que la impresora sí pinta.
    let ajustes = perfil ? 'noscale' : gen.ajustes;
    if (st.pantalla === 'foto' && st.bordes === 'con') ajustes = ajustes.replace('noscale', 'fit');
    const cop = Math.max(1, st.copiasImp | 0); if (cop > 1) ajustes += ',' + cop + 'x';
    const r = await invoke('imprimir_pdf', { datos: gen.b64, impresora: st.impresora || '', ajustes, perfil });
    aviso(r === 'abierto' ? 'Abierto en el visor de PDF. Pulsa Imprimir ahí y elige el papel.' : 'Enviado a la impresora.', false, 6000);
  } catch (e) { aviso('No se pudo imprimir: ' + (e.message || e), true, 8000); } finally { av.remove(); }
}
const TXT_CALIDAD = { normal: 'Rápida, para el día a día.', alta: '300 ppp, más nítida. Recomendada para fotos.', maxima: 'Sin compresión, la mejor; tarda algo más.' };
/* ---------- Paso Imprimir: mismos ajustes en los cuatro módulos ---------- */
function extrasImprimir() {
  const p = st.pantalla, o = actual();
  if (p === 'etq') {
    const usadas = o.usadas.filter(Boolean).length;
    return `${usadas ? `<p class="nota">${usadas} etiqueta${usadas === 1 ? '' : 's'} marcada${usadas === 1 ? '' : 's'} como ya usada${usadas === 1 ? '' : 's'}. <button class="enlace" id="limpiarUsadas">Quitar las marcas</button></p>` : ''}
      ${o.hoja.zonas.length > 1 ? seccion('iTam', 'Tamaños que se imprimen', o.hoja.zonas.map((z, k) => `<label class="marca2"><input type="checkbox" data-activa="${z.id}" ${z.activo !== false ? 'checked' : ''}><span style="border-left:5px solid ${ZC[k % ZC.length]};padding-left:8px">Tamaño ${k + 1} · ${fmt(z.w)} × ${fmt(z.h)} mm (${z.cols * z.filas})</span></label>`).join('')) : ''}
      ${seccion('iOrden', 'Orden de las etiquetas', `${seg('data-orden', [['filas', 'Por filas'], ['columnas', 'Por columnas']], o.hoja.orden === 'columnas' ? 'columnas' : 'filas')}
      <p class="nota">Por columnas se rellenan de arriba abajo: si sobra hoja, queda una columna entera libre, más fácil de despegar y aprovechar.</p>`, o.hoja.orden === 'columnas')}
      <label class="marca2"><input type="checkbox" data-k="borde" ${o.borde ? 'checked' : ''}><span>Dibujar el borde de cada etiqueta, para probar antes en un folio normal</span></label>`;
  }
  if (p === 'imp') return `<label class="marca2"><input type="checkbox" data-k="conFondo" ${o.conFondo ? 'checked' : ''}><span>Imprimir también la imagen de la hoja, para probar en un folio en blanco</span></label>
    <p class="nota">La hoja se ve atenuada porque no se imprime: solo sale lo escrito. Prueba primero en un folio normal y míralo al trasluz sobre el impreso.</p>`;
  if (p === 'poster') {
    if (!o.img) return '<p class="alerta">Vuelve al primer paso y añade una imagen.</p>';
    const g = posterGrid(o), total = g.cols * g.filas, q = quitadosPoster(o, total), van = total - q.size;
    return seccion('iFolios', `Folios <small>se imprimen ${van} de ${total}</small>`, `<div class="mapaPoster" style="grid-template-columns:repeat(${g.cols}, minmax(0, 46px));--ar:${o.hoja.ancho}/${o.hoja.alto}">${Array.from({ length: total }, (_, i) => `<button data-folio="${i}" class="${q.has(i) ? 'quitado' : ''} ${i === st.pag ? 'actual' : ''}" title="${q.has(i) ? 'No se imprime' : 'Se imprime'}">F${Math.floor(i / g.cols) + 1}·C${(i % g.cols) + 1}</button>`).join('')}</div>
      <p class="nota">Haz clic en los folios que <b>no</b> quieras imprimir, por ejemplo para repetir solo uno que salió mal.${q.size ? ' <button class="enlace" id="foliosTodos">Imprimir todos</button>' : ''}</p>
      <p class="nota">Cada folio lleva su número (fila · columna). Al montar, empieza por F1·C1 arriba a la izquierda; recorta por la línea de puntos del lado que se solapa y pégalo encima del siguiente.</p>`);
  }
  return '';
}
/* Folios del póster que el usuario ha decidido no imprimir (se olvidan si cambia el reparto). */
function quitadosPoster(ps, total) {
  if (ps.quitarN !== total) { ps.quitar = []; ps.quitarN = total; }
  return new Set((ps.quitar || []).filter((i) => i < total));
}
function derImprimir() {
  const p = st.pantalla, o = actual(), pdf = p === 'foto' || p === 'poster', lista = st.impresoras || [];
  const hayPerfil = perfilDe(st.impresora, modoPerfil());
  const bordes = p === 'foto' ? seccion('iBordes', 'Bordes', mosaico('data-bordes', [{ v: 'sin', n: 'Sin bordes', t: 'La foto llega hasta el filo del papel', ico: icoBordes('sin', o.hoja.ancho, o.hoja.alto) }, { v: 'con', n: 'Con borde blanco', t: 'Deja un borde blanco alrededor', ico: icoBordes('con', o.hoja.ancho, o.hoja.alto) }], st.bordes, 'dos')) : '';
  const impresora = pdf && esTauri ? seccion('iImpresora', 'Impresora', `${lista.length ? `<select id="vImpresora" aria-label="Impresora">${lista.map((n) => `<option ${n === st.impresora ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>` : '<p class="nota">La predeterminada de Windows.</p>'}
    <div class="botones" style="margin-top:8px"><button id="vPrefs">${hayPerfil ? 'Cambiar ajustes de la impresora' : 'Configurar la impresora'}</button></div>
    ${estadoPerfil(p)}`) : '';
  const calidad = pdf ? seccion('iCalidad', 'Calidad y copias', `${seg('data-calidad', [['normal', 'Normal'], ['alta', 'Alta'], ['maxima', 'Máxima']], st.calidad)}
    <p class="nota">${TXT_CALIDAD[st.calidad]}</p>
    <label class="c" style="max-width:120px"><span>Copias</span><input type="number" min="1" max="99" id="vCopias" value="${st.copiasImp}"></label>`) : '';
  const windows = pdf ? '' : '<div class="pista"><b>☝</b><span>Al pulsar <strong>Imprimir</strong> se abre la ventana de impresión. Deja <strong>Márgenes: Ninguno</strong> y <strong>Escala: 100 %</strong>.</span></div>';
  const desplazado = seccion('iDesp', '¿Sale desplazado al imprimir?', `<div class="fila">${campoNum('Mover a la derecha (mm)', 'data-k="ajusteX"', o.ajusteX)}${campoNum('Mover hacia abajo (mm)', 'data-k="ajusteY"', o.ajusteY)}</div>
    <p class="nota">Con números negativos se mueve al lado contrario.</p>`, false);
  return extrasImprimir() + bordes + impresora + calidad + windows + desplazado;
}
async function configurarImpresora() {
  const av = aviso('Elige en la ventana de tu impresora y pulsa Aceptar.', false, 600000);
  try {
    const b64 = await invoke('configurar_impresora', { impresora: st.impresora || '', base: perfilDe(st.impresora, modoPerfil()) });
    if (b64) { guardarPerfil(st.impresora, modoPerfil(), b64); aviso('Ajustes de la impresora guardados.'); }
  } catch (e) { aviso('No se pudo abrir la ventana de la impresora: ' + (e.message || e), true, 8000); }
  finally { av.remove(); }
  pintarDer();
}
$('#der').addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.folio !== undefined && st.pantalla === 'poster') {
    const ps = st.poster, g = posterGrid(ps), total = g.cols * g.filas, q = quitadosPoster(ps, total), i = +b.dataset.folio;
    if (q.has(i)) q.delete(i); else q.add(i);
    ps.quitar = [...q]; st.pag = i; pintar(); guardarSesion(); return;
  }
  if (b.id === 'foliosTodos') { st.poster.quitar = []; pintar(); guardarSesion(); return; }
  if (b.dataset.orden && st.pantalla === 'etq') { st.etq.hoja.orden = b.dataset.orden; st.etq.usadas = []; st.pag = 0; pintar(); guardarSesion(); return; }
  if (b.dataset.bordes) { st.bordes = b.dataset.bordes; try { localStorage.setItem(K_BORDES, st.bordes); } catch (e) { /* nada */ } pintarDer(); }
  else if (b.dataset.calidad) { st.calidad = b.dataset.calidad; pintarDer(); }
  else if (b.id === 'vPrefs') configurarImpresora();
  else if (b.id === 'vOlvidar') { guardarPerfil(st.impresora, modoPerfil(), ''); pintarDer(); }
});
$('#der').addEventListener('change', (ev) => { if (ev.target.id === 'vImpresora') { st.impresora = ev.target.value; pintarDer(); } });
$('#der').addEventListener('input', (ev) => { if (ev.target.id === 'vCopias') st.copiasImp = Math.max(1, Math.min(99, Math.round(num(ev.target.value, 1)))); });
/* El botón Imprimir del pie. */
function imprimirAhora() {
  finEdicion();
  const p = st.pantalla, o = actual();
  if (p === 'foto' && !itemsFoto(o).length) { aviso('Añade alguna foto antes de imprimir.', true); return; }
  if (p === 'poster' && !o.img) { aviso('Añade una imagen antes de imprimir.', true); return; }
  guardarSesion();
  if (p === 'foto' || p === 'poster') imprimirDirecto(); else imprimir();
}
function estadoPerfil(p) {
  const hay = perfilDe(st.impresora, modoPerfil());
  if (hay) return `<p class="nota ok">Usará los ajustes que guardaste para esta impresora${p === 'foto' ? (st.bordes === 'sin' ? ' (sin bordes)' : ' (con borde)') : ''}. <button id="vOlvidar" class="enlace" type="button">Olvidarlos</button></p>`;
  if (p === 'foto' && st.bordes === 'sin') return `<div class="pista"><b>☝</b><span>Para que salga <strong>sin bordes</strong>, tu impresora tiene que tenerlo activado. Pulsa <strong>Configurar la impresora</strong>, marca <strong>«Impresión sin bordes»</strong>, elige el tamaño (${fmt(st.foto.hoja.ancho / 10)} × ${fmt(st.foto.hoja.alto / 10)} cm) y el papel fotográfico, y Aceptar. Escaneator lo recordará para esta impresora.</span></div>`;
  return `<p class="nota">En los ajustes de tu impresora eliges el tipo de papel y su calidad; Escaneator los recuerda para la próxima vez.</p>`;
}
async function imprimir() {
  finEdicion(); st.sel = null;
  const cont = $('#impresion'); cont.innerHTML = '';
  let ancho, alto;
  if (st.pantalla === 'etq') {
    const e = st.etq; ancho = e.hoja.ancho; alto = e.hoja.alto;
    if (!e.hoja.zonas.some((z) => z.activo !== false && z.campos.length)) { aviso('La etiqueta está vacía: vuelve a Diseño y escribe algo.', true); return; }
    const pags = paginar(e).filter((pg) => pg.some(Boolean));
    if (!pags.length) { aviso('No hay ninguna etiqueta marcada para imprimir. Revisa el paso Datos.', true); return; }
    pags.forEach((pg) => { const { p, capa } = paginaImp(ancho, alto, e.ajusteX, e.ajusteY); capa.append(contenidoHoja(e, pg, false)); cont.append(p); });
  } else if (st.pantalla === 'foto') {
    const f = st.foto; ancho = f.hoja.ancho; alto = f.hoja.alto;
    const items = itemsFoto(f);
    if (!items.length) { aviso('Añade alguna foto antes de imprimir.', true); return; }
    const rej = rejillaFoto(f);
    paginarFoto(f).forEach((pg) => { const { p, capa } = paginaImp(ancho, alto, f.ajusteX, f.ajusteY); pintarFotoEn(capa, f, pg, rej); cont.append(p); });
  } else if (st.pantalla === 'poster') {
    const ps = st.poster; if (!ps.img) { aviso('Añade una imagen antes de imprimir.', true); return; }
    const g = posterGrid(ps); ancho = ps.hoja.ancho; alto = ps.hoja.alto;
    for (let r = 0; r < g.filas; r++) for (let c = 0; c < g.cols; c++) { const { p, capa } = paginaImp(ancho, alto, ps.ajusteX, ps.ajusteY); pintarTileEn(capa, ps, g, c, r); cont.append(p); }
  } else {
    const i = st.imp; ancho = i.hoja.ancho; alto = i.hoja.alto;
    const conTexto = i.campos.filter((c) => c.texto.trim() !== '');
    if (!conTexto.length && !(i.conFondo && i.fondo)) { aviso('Todavía no has escrito nada en la hoja.', true); return; }
    const { p, capa } = paginaImp(ancho, alto, i.ajusteX, i.ajusteY);
    if (i.conFondo && i.fondo) capa.append(elFondo(i.fondo, 1));
    conTexto.forEach((c) => capa.append(elCampo(c, null, null)));
    cont.append(p);
  }
  $('#estiloPagina').textContent = `@page { size: ${ancho}mm ${alto}mm; margin: 0; }`;
  await Promise.all([...cont.querySelectorAll('img')].map((im) => (im.decode ? im.decode().catch(() => {}) : null)));
  setTimeout(() => window.print(), 60);
}

/* ---------- Guardar y abrir ---------- */
const limpio = (n) => n.replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
const almacen = esTauri ? {
  listar: () => invoke('listar_trabajos'),
  guardar: (n, c) => invoke('guardar_trabajo', { nombre: n, contenido: c }),
  leer: (n) => invoke('leer_trabajo', { nombre: n }),
  borrar: (n) => invoke('borrar_trabajo', { nombre: n }),
} : {
  listar: async () => Object.keys(localStorage).filter((k) => k.startsWith('esc:trabajo:')).map((k) => k.slice(12)).sort(),
  guardar: async (n, c) => localStorage.setItem('esc:trabajo:' + n, c),
  leer: async (n) => localStorage.getItem('esc:trabajo:' + n),
  borrar: async (n) => localStorage.removeItem('esc:trabajo:' + n),
};
async function guardar() {
  finEdicion();
  const a = actual();
  let n = await pedirTexto('Ponle un nombre para guardarlo', a.nombre || '');
  if (n === null) return;
  n = limpio(n);
  if (!n) { aviso('Escribe un nombre.', true); return; }
  try {
    const lista = await almacen.listar();
    if (n !== a.nombre && lista.includes(n) && !(await confirmar(`Ya existe «${n}». ¿Sustituirlo?`, 'Sustituir'))) return;
    a.nombre = n;
    await almacen.guardar(n, JSON.stringify(a));
    $('#nombreTrabajo').textContent = n;
    aviso(esTauri ? `Guardado en Documentos\\Escaneator como «${n}».` : `Guardado «${n}».`);
    guardarSesion();
  } catch (e) { aviso('No se pudo guardar: ' + (e.message || e), true, 6000); }
}
async function abrirTrabajo(n) {
  try {
    const o = JSON.parse(await almacen.leer(n));
    if (!o || !o.hoja || !(o.tipo === 'fotos' || o.tipo === 'poster' || Array.isArray(o.campos) || Array.isArray(o.hoja.zonas))) throw new Error('el archivo no es de Escaneator');
    if (o.tipo === 'impresos') { st.imp = { ...nuevoImp(), ...o }; st.pantalla = 'imp'; st.paso = 1; }
    else if (o.tipo === 'fotos') { st.foto = { ...nuevoFoto(), ...o }; normalizarFotos(st.foto); st.pantalla = 'foto'; st.paso = 0; }
    else if (o.tipo === 'poster') { st.poster = { ...nuevoPoster(), ...o }; st.pantalla = 'poster'; st.paso = 1; }
    else { st.etq = migrarEtq(o); st.zona = null; st.pantalla = 'etq'; st.paso = 2; }
    st.sel = null; st.edit = false; st.pag = 0; st.zf = 1;
    pintar(); guardarSesion();
  } catch (e) { aviso('No se pudo abrir: ' + (e.message || e), true, 6000); }
}

/* ---------- Navegación ---------- */
function irPaso(n) {
  finEdicion();
  const total = PASOS[st.pantalla].length;
  if (n < 0) { st.pantalla = 'inicio'; n = 0; }
  if (n >= total) return;
  st.paso = n; st.sel = null; st.zf = 1; pintar();
}
$('#pasos').addEventListener('click', (ev) => { const b = ev.target.closest('[data-paso]'); if (b) irPaso(+b.dataset.paso); });
$('#btnAtras').onclick = () => irPaso(st.paso - 1);
$('#btnSiguiente').onclick = () => { if (st.paso === PASOS[st.pantalla].length - 1) imprimirAhora(); else irPaso(st.paso + 1); };
$('#btnInicio').onclick = () => { finEdicion(); st.pantalla = 'inicio'; st.paso = 0; st.sel = null; pintar(); };
$('#btnGuardar').onclick = guardar;
$('#zMas').onclick = () => { st.zf = Math.min(6, st.zf * 1.25); pintarCentro(); };
$('#zMenos').onclick = () => { st.zf = Math.max(0.25, st.zf / 1.25); pintarCentro(); };
$('#zAjustar').onclick = () => { st.zf = 1; pintarCentro(); };
let tRes = null;
window.addEventListener('resize', () => { clearTimeout(tRes); tRes = setTimeout(() => { if (!st.edit) pintarCentro(); }, 150); });

cargarSesion();
pintar();
