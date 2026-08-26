/**
 * API pública de solo lectura para la web de disponibilidad del Fab Lab UPC.
 * Devuelve JSON con los campos publicables. Nunca expone correos ni incidentes.
 *
 * IMPORTANTE: va en un proyecto de Apps Script INDEPENDIENTE, creado desde
 * script.google.com. NO se pega en el proyecto de reservas: los archivos .gs
 * comparten un unico ambito global y hay colisiones confirmadas (CACHE_SEG y
 * doGet), que tumbarian el sistema de reservas en produccion.
 * Este codigo usa openById, asi que no necesita estar vinculado a la hoja.
 *
 * Antes de implementar: ejecutar doGet una vez desde el editor para autorizar
 * el acceso a Sheets. Sin ese paso el despliegue falla.
 *
 * Prueba de humo obligatoria tras cualquier cambio: abrir la URL /exec y buscar
 * "@". Debe dar CERO resultados o no se despliega.
 */

// ─── Configuración ────────────────────────────────────────────────────────────

/** ID del archivo de Google Sheets "Reservas FabLab" (el tramo entre /d/ y /edit). */
var ID_HOJA = '1zsLwOEPpJsmg_VRBVLNgFqItFFm_eGbFalkrc5KQPGs';

/**
 * Cómo se muestra el nombre del alumno en la web pública.
 *  'completo'  → "Jose Anglas Santiago"
 *  'iniciales' → "J. Anglas S."
 *  'ninguno'   → null (no se publica)
 */
var MOSTRAR_NOMBRES = 'completo';

/**
 * Ventana de datos devuelta, en días respecto de hoy. Es una ventana MÓVIL,
 * no un corte fijo de fin de año: un "hasta el 31 de diciembre" se queda sin
 * margen en diciembre y en enero devuelve una ventana vacía. Con 180 días
 * siempre hay medio año por delante y esto no hay que volver a tocarlo.
 *
 * 2026-08-24: subido de 60 a 180. Con 60 el corte caía el 25 de octubre y la
 * semana del 26 salía en blanco en la web — las reservas estaban en la hoja,
 * pero el endpoint no las mandaba. Coste: unas decenas de KB más de JSON.
 */
var DIAS_ATRAS = 7;
var DIAS_ADELANTE = 180;

var TZ = 'America/Lima';

/** Segundos que la respuesta se sirve desde caché compartida (protege la cuota). */
var CACHE_SEG = 55;

// ─── Punto de entrada ─────────────────────────────────────────────────────────

function doGet() {
  try {
    // Una sola construcción alimenta a todos los visitantes dentro de CACHE_SEG.
    var cache = CacheService.getScriptCache();
    var guardado = cache.get('respuesta');
    if (guardado) {
      return ContentService.createTextOutput(guardado)
        .setMimeType(ContentService.MimeType.JSON);
    }
    var json = JSON.stringify(construirRespuesta());
    try { cache.put('respuesta', json, CACHE_SEG); } catch (e) { /* cuerpo grande: se sirve sin cachear */ }
    return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
  } catch (e) {
    return responder({ error: 'No se pudo leer la hoja', detalle: String(e) });
  }
}

function responder(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ─── Construcción de la respuesta ─────────────────────────────────────────────

function construirRespuesta() {
  var libro = SpreadsheetApp.openById(ID_HOJA);
  var hoy = new Date();
  var desde = sumarDias(hoy, -DIAS_ATRAS);
  var hasta = sumarDias(hoy, DIAS_ADELANTE);

  var recursos = leerRecursos(libro);
  var validos = {};
  recursos.forEach(function (r) { validos[r.id] = true; });

  return {
    generado: Utilities.formatDate(hoy, TZ, "yyyy-MM-dd'T'HH:mm:ssXXX"),
    ventana: { desde: fecha(desde), hasta: fecha(hasta) },
    recursos: recursos,
    bloques: leerBloques(libro, desde, hasta, validos)
  };
}

function leerRecursos(libro) {
  var hoja = libro.getSheetByName('RECURSOS');
  if (!hoja) return [];
  var filas = hoja.getDataRange().getValues();
  var col = indexar(filas[0]);
  var salida = [];
  for (var i = 1; i < filas.length; i++) {
    var nombre = texto(filas[i][col.RECURSO]);
    if (!nombre) continue;
    salida.push({
      id: idDesde(nombre),
      nombre: nombre,
      grupo: texto(filas[i][col.GRUPO]) || 'Sin grupo',
      condiciones: texto(filas[i][col.CONDICIONES])
        .split('\n')
        .map(function (l) { return l.trim(); })
        .filter(function (l) { return l.length > 0; }),
      simuladorUrl: urlSegura(filas[i][col.SIMULADOR_URL])
    });
  }
  return salida;
}

/** Solo se acepta https://. Cualquier otra cosa vuelve null. */
function urlSegura(v) {
  var u = texto(v);
  return /^https:\/\/\S+$/.test(u) ? u : null;
}

function leerBloques(libro, desde, hasta, validos) {
  var hoja = libro.getSheetByName('RESERVAS');
  if (!hoja) return [];
  var filas = hoja.getDataRange().getValues();
  var salida = [];
  // Índices de columna por nombre de encabezado: sobrevive a que se agregue
  // o se mueva una columna en la hoja.
  var col = indexar(filas[0]);
  for (var i = 1; i < filas.length; i++) {
    var f = filas[i];
    var estado = texto(f[col.ESTADO]).toUpperCase();
    if (estado !== 'CONFIRMADA') continue;

    var nombreRecurso = texto(f[col.RECURSO]);
    var rid = idDesde(nombreRecurso);
    if (!rid || !validos[rid]) continue;

    var d = aFecha(f[col.FECHA]);
    if (!d || d < desde || d > hasta) continue;

    var ini = Number(f[col.INI_MIN]);
    var fin = Number(f[col.FIN_MIN]);
    if (!isFinite(ini) || !isFinite(fin) || fin <= ini) continue;
    if (ini < 0 || fin > 1440) continue;

    var tipo = (texto(f[col.TIPO]).toUpperCase() === 'BLOQUEO') ? 'BLOQUEO' : 'RESERVA';
    var esBloqueo = (tipo === 'BLOQUEO');

    salida.push({
      recursoId: rid,
      fecha: fecha(d),
      iniMin: ini,
      finMin: fin,
      tipo: tipo,
      alumno:  esBloqueo ? null : nombreAlumno(texto(f[col.ALUMNO])),
      carrera: esBloqueo ? null : (texto(f[col.CARRERA]) || null),
      curso:   esBloqueo ? null : (texto(f[col.CURSO]) || null),
      docente: esBloqueo ? null : (texto(f[col.DOCENTE]) || null),
      motivo:  esBloqueo ? (sinCorreos(texto(f[col.NOTAS])) || 'No disponible') : null
    });
  }
  return salida;
}

// ─── Privacidad ───────────────────────────────────────────────────────────────

/**
 * Elimina cualquier cosa con forma de correo del texto.
 * NOTAS es la unica columna publicable donde el sistema de reservas escribe
 * rastros de aprobacion del tipo "Aprobada por alguien@dominio.com el ...".
 * Solo se publica en filas TIPO=BLOQUEO, pero esto hace la fuga imposible
 * aunque alguien del staff pegue un correo ahi por error.
 */
function sinCorreos(s) {
  return texto(s)
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function nombreAlumno(nombre) {
  if (MOSTRAR_NOMBRES === 'ninguno' || !nombre) return null;
  if (MOSTRAR_NOMBRES === 'completo') return nombre;
  // 'iniciales' → "Jose Anglas Santiago" queda como "J. Anglas S."
  var partes = nombre.split(/\s+/).filter(function (p) { return p; });
  if (partes.length === 1) return partes[0];
  return partes.map(function (p, i) {
    return (i === 1) ? p : p.charAt(0).toUpperCase() + '.';
  }).join(' ');
}

// ─── Utilidades ───────────────────────────────────────────────────────────────

function indexar(encabezados) {
  var m = {};
  encabezados.forEach(function (h, i) { m[texto(h).toUpperCase()] = i; });
  return m;
}

function texto(v) {
  return (v === null || v === undefined) ? '' : String(v).trim();
}

/** Nombre → identificador estable: minúsculas, sin tildes, guiones. */
function idDesde(nombre) {
  return texto(nombre)
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Acepta objeto Date o texto AAAA-MM-DD. Devuelve Date a medianoche o null. */
function aFecha(v) {
  if (v instanceof Date && !isNaN(v.getTime())) {
    return new Date(v.getFullYear(), v.getMonth(), v.getDate());
  }
  var s = texto(v);
  var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function fecha(d) { return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); }

function sumarDias(d, n) {
  var x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() + n);
  return x;
}
