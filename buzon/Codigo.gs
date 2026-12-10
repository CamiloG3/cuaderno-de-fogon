/**
 * Buzón de Cocina cuidadana.
 *
 * Va pegado dentro de la hoja de cálculo (Extensiones → Apps Script).
 *  - doPost: recibe cada receta del formulario, guarda la foto en Drive
 *    y agrega una fila con estado "pendiente".
 *  - doGet: entrega al libro las recetas con estado "publicada".
 *
 * Para publicar una receta: en la hoja, cambia su estado a "publicada".
 * Para quitarla del libro: cámbialo a "retirada".
 */

const HOJA = 'Recetas';
const CARPETA = 'Cocina cuidadana · fotos';
/** manda un correo a esta cuenta cada vez que llega una receta */
const AVISAR_POR_CORREO = true;
const ESTADOS = ['pendiente', 'publicada', 'retirada'];

const COLUMNAS = [
  ['enviada', 'Enviada'],
  ['estado', 'Estado'],
  ['nombre', 'Plato'],
  ['apodo', 'Cómo le dicen'],
  ['municipio', 'Municipio'],
  ['departamento', 'Departamento'],
  ['ocasion', 'Cuándo se hace'],
  ['porciones', 'Porciones'],
  ['tiempo', 'Tiempo'],
  ['ingredientes', 'Ingredientes (cantidad | qué)'],
  ['pasos', 'Pasos (uno por renglón)'],
  ['historia', 'Quién la enseñó'],
  ['secreto', 'El secreto'],
  ['deQuien', 'De quién es el secreto'],
  ['acompana', 'Se acompaña con'],
  ['autor', 'Firma'],
  ['relacion', 'Qué es de quien la enseñó'],
  ['contacto', 'Contacto (no se publica)'],
  ['foto', 'Foto'],
  ['fotoPropia', 'Foto propia'],
  ['id', 'Id'],
];

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/* ------------------------------------------------------------------ */
/* Se corre una sola vez, a mano, para dejar la hoja lista.            */
/* ------------------------------------------------------------------ */
function preparar() {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  const hoja = libro.getSheetByName(HOJA) || libro.insertSheet(HOJA, 0);

  hoja
    .getRange(1, 1, 1, COLUMNAS.length)
    .setValues([COLUMNAS.map((c) => c[1])])
    .setFontWeight('bold')
    .setBackground('#1f4a35')
    .setFontColor('#f6ead0')
    .setWrap(true);
  hoja.setFrozenRows(1);
  hoja.setFrozenColumns(3);

  const filas = hoja.getMaxRows() - 1;
  hoja.getRange(2, 1, filas, COLUMNAS.length).setWrap(true).setVerticalAlignment('top');
  hoja.getRange(2, columna('estado'), filas, 1).setDataValidation(reglaEstado());
  hoja.setColumnWidth(columna('nombre'), 180);
  hoja.setColumnWidths(columna('ingredientes'), 2, 320);
  hoja.setColumnWidths(columna('historia'), 2, 260);

  // colores del estado: amarillo pendiente, verde publicada, gris retirada
  const rango = hoja.getRange(2, columna('estado'), filas, 1);
  const color = (texto, fondo, letra) =>
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo(texto)
      .setBackground(fondo)
      .setFontColor(letra)
      .setRanges([rango])
      .build();
  hoja.setConditionalFormatRules([
    color('pendiente', '#fbe7b0', '#5a4300'),
    color('publicada', '#cfe6d3', '#1f4a35'),
    color('retirada', '#e3e0da', '#6a6558'),
  ]);

  // la hoja vacía que trae el archivo nuevo sobra
  libro.getSheets().forEach((h) => {
    if (h.getName() !== HOJA && h.getLastRow() === 0) libro.deleteSheet(h);
  });

  carpeta();
  // pide de una vez todos los permisos que va a necesitar
  if (AVISAR_POR_CORREO) MailApp.getRemainingDailyQuota();
  Logger.log('Listo. Ahora publica el buzón: Implementar → Nueva implementación → Aplicación web.');
}

/* ------------------------------------------------------------------ */
/* Llega una receta del formulario                                     */
/* ------------------------------------------------------------------ */
function doPost(e) {
  let datos;
  try {
    datos = JSON.parse(e.postData.contents);
  } catch (err) {
    return respuesta({ ok: false, error: 'No se pudo leer la receta.' });
  }
  const r = datos && datos.receta;
  if (!r || datos.permiso !== true || !texto(r.nombre) || !texto(r.autor)) {
    return respuesta({ ok: false, error: 'La receta llegó incompleta.' });
  }

  const id = Utilities.getUuid().slice(0, 8);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    let foto = '';
    if (typeof datos.foto === 'string' && datos.foto.indexOf('data:image/') === 0 && datos.foto.length < 4000000) {
      const partes = datos.foto.split(',');
      const tipo = partes[0].slice(5, partes[0].indexOf(';'));
      const blob = Utilities.newBlob(Utilities.base64Decode(partes[1]), tipo, id + ' ' + texto(r.nombre, 80) + '.jpg');
      foto = carpeta().createFile(blob).getUrl();
    }

    const especiales = {
      enviada: new Date(),
      estado: 'pendiente',
      ocasion: ['diario', 'domingo', 'fiesta'].indexOf(r.ocasion) >= 0 ? r.ocasion : '',
      ingredientes: lista(r.ingredientes, 60)
        .map((i) => (texto(i.cantidad, 80) ? texto(i.cantidad, 80) + ' | ' : '') + texto(i.item, 200))
        .join('\n'),
      pasos: lista(r.pasos, 40)
        .map((p) => texto(p, 1500))
        .join('\n'),
      contacto: texto(datos.contacto, 200),
      foto: foto,
      fotoPropia: foto && datos.fotoPropia ? 'sí' : '',
      id: id,
    };

    const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(HOJA);
    hoja.appendRow(COLUMNAS.map((c) => celda(c[0] in especiales ? especiales[c[0]] : texto(r[c[0]], 3000))));
    hoja.getRange(hoja.getLastRow(), columna('estado')).setDataValidation(reglaEstado());
  } finally {
    lock.releaseLock();
  }

  if (AVISAR_POR_CORREO) {
    try {
      MailApp.sendEmail(
        Session.getEffectiveUser().getEmail(),
        'Receta nueva: ' + texto(r.nombre),
        texto(r.autor) + ' mandó "' + texto(r.nombre) + '" desde ' + texto(r.municipio) + ', ' + texto(r.departamento) + '.\n\n' +
          'Revísala en la hoja y cámbiale el estado a "publicada" para que salga en el libro:\n' +
          SpreadsheetApp.getActiveSpreadsheet().getUrl(),
      );
    } catch (err) {
      /* si se acabó la cuota de correos del día, la receta igual quedó guardada */
    }
  }
  return respuesta({ ok: true, id: id });
}

/* ------------------------------------------------------------------ */
/* El libro pide las recetas publicadas                                */
/* ------------------------------------------------------------------ */
function doGet() {
  const cache = CacheService.getScriptCache();
  const guardado = cache.get('publicadas');
  if (guardado) return salida(guardado);

  const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(HOJA);
  const filas = hoja.getDataRange().getValues().slice(1);
  const recetas = filas
    .filter((f) => String(f[columna('estado') - 1]).trim().toLowerCase() === 'publicada')
    .map(aReceta);

  const json = JSON.stringify({ recetas: recetas });
  if (json.length < 90000) cache.put('publicadas', json, 300);
  return salida(json);
}

/** Al cambiar algo en la hoja, el libro lo ve enseguida. */
function onEdit(e) {
  try {
    if (e && e.range && e.range.getSheet().getName() === HOJA) CacheService.getScriptCache().remove('publicadas');
  } catch (err) {
    /* a lo sumo, el libro tarda cinco minutos en enterarse */
  }
}

function aReceta(f) {
  const v = (k) => f[columna(k) - 1];
  const s = (k) => String(v(k) == null ? '' : v(k)).trim();
  const fecha = v('enviada') instanceof Date ? v('enviada') : new Date();
  const receta = {
    id: s('id') || Utilities.getUuid().slice(0, 8),
    nombre: s('nombre'),
    apodo: s('apodo') || undefined,
    municipio: s('municipio'),
    departamento: s('departamento'),
    fecha: fecha.getDate() + ' de ' + MESES[fecha.getMonth()],
    historia: s('historia') || undefined,
    porciones: s('porciones'),
    tiempo: s('tiempo') || undefined,
    ocasion: s('ocasion') || undefined,
    ingredientes: s('ingredientes')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const k = l.indexOf('|');
        return k < 0 ? { item: l } : { cantidad: l.slice(0, k).trim(), item: l.slice(k + 1).trim() };
      }),
    pasos: s('pasos')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean),
    secreto: s('secreto') || undefined,
    deQuien: s('deQuien') || undefined,
    acompana: s('acompana') || undefined,
    autor: s('autor'),
    relacion: s('relacion') || undefined,
  };

  const idFoto = (s('foto').match(/\/d\/([\w-]+)/) || [])[1];
  if (idFoto) {
    try {
      // la foto se vuelve visible con el enlace solo cuando la receta se publica
      DriveApp.getFileById(idFoto).setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      const src = 'https://drive.google.com/thumbnail?id=' + idFoto + '&sz=w1200';
      receta.foto = { src: src, alt: 'Foto de ' + receta.nombre.toLowerCase(), credito: 'Foto: ' + receta.autor, url: src };
    } catch (err) {
      /* sin foto si se borró de Drive */
    }
  }
  return receta;
}

/* ------------------------------------------------------------------ */
/* utilidades                                                          */
/* ------------------------------------------------------------------ */
function columna(clave) {
  for (let i = 0; i < COLUMNAS.length; i++) if (COLUMNAS[i][0] === clave) return i + 1;
  throw new Error('No existe la columna ' + clave);
}

function reglaEstado() {
  return SpreadsheetApp.newDataValidation().requireValueInList(ESTADOS, true).build();
}

function carpeta() {
  const encontradas = DriveApp.getFoldersByName(CARPETA);
  return encontradas.hasNext() ? encontradas.next() : DriveApp.createFolder(CARPETA);
}

function texto(v, max) {
  return String(v == null ? '' : v).trim().slice(0, max || 300);
}

function lista(v, max) {
  return Array.isArray(v) ? v.slice(0, max) : [];
}

/** Lo que empieza con = + - @ se guarda como texto, para que la hoja no lo tome por fórmula. */
function celda(v) {
  return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
}

function respuesta(obj) {
  return salida(JSON.stringify(obj));
}

function salida(json) {
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}
