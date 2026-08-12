/**
 * util.js — Hora de Lima, formateo y normalización de texto.
 * Sin dependencias. La zona horaria SIEMPRE es America/Lima, calculada con
 * Intl.DateTimeFormat y nunca heredada del dispositivo.
 */

// ─── Constantes del horario del laboratorio ────────────────────────────────
export const APERTURA_MIN = 540;   // 09:00
export const CIERRE_MIN   = 1260;  // 21:00
export const TZ = 'America/Lima';

/** Nombres en español (0 = domingo … 6 = sábado). */
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const DIAS_COR = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/**
 * Devuelve el instante actual en Lima, independiente de la zona del equipo.
 * @returns {{fecha:string, minutos:number, dia:number, y:number, m:number, d:number}}
 *   fecha en AAAA-MM-DD, minutos desde medianoche, dia 0-6 (0 = domingo).
 */
export function ahoraLima() {
  const fmt = new Intl.DateTimeFormat('es-PE', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  });
  const p = {};
  for (const { type, value } of fmt.formatToParts(new Date())) p[type] = value;
  const y = +p.year, m = +p.month, d = +p.day;
  let h = +p.hour;
  if (h === 24) h = 0; // algunos motores devuelven 24 a medianoche
  const minutos = h * 60 + (+p.minute);
  const fecha = `${p.year}-${p.month}-${p.day}`;
  const dia = new Date(y, m - 1, d).getDay();
  return { fecha, minutos, dia, y, m, d };
}

// ─── Fechas ────────────────────────────────────────────────────────────────

/** 'AAAA-MM-DD' → Date a medianoche local (solo importan y/m/d). */
export function desdeIso(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Date → 'AAAA-MM-DD'. */
export function aIso(fecha) {
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Suma (o resta) días a un Date; devuelve uno nuevo. */
export function sumarDias(fecha, n) {
  const x = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
  x.setDate(x.getDate() + n);
  return x;
}

/** Lunes de la semana que contiene a `fecha` (semana ISO, lunes a domingo). */
export function lunesDe(fecha) {
  const dia = fecha.getDay();            // 0 dom … 6 sáb
  const desfase = dia === 0 ? -6 : 1 - dia;
  return sumarDias(fecha, desfase);
}

export function esDomingo(iso) {
  return desdeIso(iso).getDay() === 0;
}

// ─── Formateo ───────────────────────────────────────────────────────────────

/** Minutos desde medianoche → 'HH:MM' (24 h). */
export function fmtHora(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Duración en minutos → texto legible: "3 horas", "1 hora", "45 min", "2 h 30 min". */
export function fmtDuracion(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return h === 1 ? '1 hora' : `${h} horas`;
  return `${h} h ${m} min`;
}

/** 'AAAA-MM-DD' → "Jueves 6 de agosto". */
export function fmtFechaLarga(iso) {
  const f = desdeIso(iso);
  const dia = DIAS[f.getDay()];
  return `${cap(dia)} ${f.getDate()} de ${MESES[f.getMonth()]}`;
}

/** 'AAAA-MM-DD' → "06/08/2026". */
export function fmtFechaCorta(iso) {
  const f = desdeIso(iso);
  return `${String(f.getDate()).padStart(2, '0')}/${String(f.getMonth() + 1).padStart(2, '0')}/${f.getFullYear()}`;
}

/** Rango de una semana: "4 – 9 de agosto" o "30 jul – 4 ago". */
export function fmtRangoSemana(lunes) {
  const sab = sumarDias(lunes, 5);
  const d1 = lunes.getDate(), d2 = sab.getDate();
  const m1 = MESES[lunes.getMonth()], m2 = MESES[sab.getMonth()];
  if (lunes.getMonth() === sab.getMonth()) return `${d1} – ${d2} de ${m1}`;
  return `${d1} ${m1.slice(0, 3)} – ${d2} ${m2.slice(0, 3)}`;
}

export function nombreMesAnio(fecha) {
  return `${cap(MESES[fecha.getMonth()])} ${fecha.getFullYear()}`;
}

export function diaCorto(dia) { return DIAS_COR[dia]; }

/** "hace 2 min", "hace 1 h", "hace 19 h", "hace 3 días" a partir de un ISO datetime. */
export function haceCuanto(isoDateTime) {
  const t = new Date(isoDateTime).getTime();
  if (isNaN(t)) return '';
  const seg = Math.max(0, Math.floor((Date.now() - t) / 1000));
  if (seg < 60) return 'hace un momento';
  const min = Math.floor(seg / 60);
  if (min < 60) return `hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'hace 1 día' : `hace ${d} días`;
}

// ─── Texto ──────────────────────────────────────────────────────────────────

function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

/** Minúsculas, sin tildes ni diacríticos. Para búsqueda insensible. */
export function normalizar(texto) {
  return String(texto ?? '')
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .trim();
}

/**
 * Nombre → identificador estable. DEBE coincidir con idDesde() del Apps Script,
 * porque de ahí depende la unión recurso ↔ bloque.
 */
export function idDesde(nombre) {
  return normalizar(nombre)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Escapa texto para insertarlo como contenido HTML seguro. */
export function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/* ============================================================================
   CALENDARIO ACADÉMICO
   El alumno no piensa en "semana del 7 al 12 de septiembre": piensa en
   "semana 3". Esta tabla traduce fechas a semanas de ciclo.

   CÓMO AÑADIR UN CICLO: una línea más, con el LUNES de la semana 1.
   Cada ciclo dura 16 semanas. Lo que cae fuera es vacaciones.

   NOTA sobre el ciclo de marzo: el 25 de marzo de 2027 cae jueves, así que la
   semana 1 es la que lo contiene, que arranca el lunes 22. Si el ciclo debe
   empezar el lunes 29 en vez del 22, cambiar la fecha de abajo y ya.
   ========================================================================== */
const CICLOS = [
  { nombre: '2026-2', lunes1: '2026-08-24' },
  { nombre: '2027-1', lunes1: '2027-03-22' },
];
const SEMANAS_POR_CICLO = 16;

/**
 * Devuelve { ciclo, semana } si el lunes dado cae dentro de un ciclo,
 * o null si es semana de vacaciones.
 */
export function semanaAcademica(lunes) {
  const ms = lunes.getTime();
  for (const c of CICLOS) {
    const ini = desdeIso(c.lunes1);
    const diff = Math.round((ms - ini.getTime()) / 604800000); // semanas enteras
    if (diff >= 0 && diff < SEMANAS_POR_CICLO) {
      return { ciclo: c.nombre, semana: diff + 1 };
    }
  }
  return null;
}

/** Rótulo listo para pintar: "Semana 3" o "Vacaciones". */
export function rotuloSemana(lunes) {
  const a = semanaAcademica(lunes);
  return a ? `Semana ${a.semana}` : 'Vacaciones';
}
