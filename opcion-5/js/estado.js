/**
 * estado.js — Estado en memoria (recurso, fecha y vista activos) y las lecturas
 * derivadas de los datos que comparten las tres zonas del calendario.
 * Patrón de observador mínimo: los módulos de vista se suscriben y se re-pintan
 * cuando algo cambia.
 */
import { APERTURA_MIN, CIERRE_MIN, ahoraLima, aIso, lunesDe, desdeIso, sumarDias } from './util.js?v=20';

/** @typedef {'semana'|'mes'} Vista */

/**
 * Id reservado del modo "Todos los equipos". No es un recurso de la hoja: es un
 * valor centinela que ocupa el mismo hueco (estado.recursoId) para que el resto
 * del flujo — selección, URL, render — siga siendo uno solo. Lleva guiones bajos
 * porque idDesde() nunca puede generar algo así desde un nombre de la hoja.
 */
export const ID_TODOS = '__todos__';

/** ¿Está activo el modo "Todos los equipos"? */
export function esTodos() { return estado.recursoId === ID_TODOS; }

export const estado = {
  /** Datos normalizados del endpoint: {generado, ventana, recursos, bloques} */
  datos: null,
  /** 'red' | 'cache' */
  origen: null,
  /** ISO datetime en que la hoja generó los datos. */
  generado: null,
  /** ISO datetime en que se guardó la caché (solo si origen === 'cache'). */
  guardadoEn: null,

  /** Fase de carga: 'inicial' | 'ok' | 'error' */
  fase: 'inicial',
  actualizando: false,

  /** Selección activa. */
  recursoId: null,
  fecha: null,          // 'AAAA-MM-DD'
  vista: 'semana',      // Vista
  /** Vista dentro del modo Todos: 'dia' | 'semana'. Vive aparte de `vista`
      para que al volver a un equipo suelto se recupere la que se tenía. */
  vistaTodos: 'dia',
  /** Filtro del modo Todos: oculta los equipos sin nada ese día/semana. */
  soloOcupados: false,
  semanaLunes: null,    // Date: lunes de la semana visible
  mesAncla: null,       // Date: cualquier día del mes visible

  /** Interfaz del lateral. */
  gruposAbiertos: new Set(),
  busqueda: '',
};

// ─── Observador ───────────────────────────────────────────────────────────
const oyentes = new Set();
/** Suscribe una función que se llamará en cada emitir(). Devuelve el des-suscriptor. */
export function suscribir(fn) { oyentes.add(fn); return () => oyentes.delete(fn); }
/** Notifica a todos los suscriptores que el estado cambió. */
export function emitir() { for (const fn of oyentes) fn(); }

// ─── Atajos de acceso a los datos ─────────────────────────────────────────
export function recursos() { return estado.datos?.recursos ?? []; }
export function recursoActivo() {
  return recursos().find((r) => r.id === estado.recursoId) ?? null;
}

/**
 * Bloques (reservas y bloqueos) de un recurso en una fecha, ordenados por hora
 * y recortados a la ventana de operación 09:00–21:00.
 */
export function bloquesDia(recursoId, iso) {
  const bs = (estado.datos?.bloques ?? []).filter(
    (b) => b.recursoId === recursoId && b.fecha === iso,
  );
  return bs
    .map((b) => ({
      ...b,
      iniMin: Math.max(APERTURA_MIN, b.iniMin),
      finMin: Math.min(CIERRE_MIN, b.finMin),
    }))
    .filter((b) => b.finMin > b.iniMin)
    .sort((a, b) => a.iniMin - b.iniMin);
}

/**
 * Línea de tramos cronológicos del día: intercala los bloques ocupados/bloqueados
 * con los huecos libres calculados entre ellos y contra 09:00 / 21:00.
 * @returns {Array<{estado:'libre'|'ocupado'|'bloqueado', iniMin:number, finMin:number, bloque?:object}>}
 */
export function tramosDia(recursoId, iso) {
  const bloques = bloquesDia(recursoId, iso);
  const tramos = [];
  let cursor = APERTURA_MIN;
  for (const b of bloques) {
    if (b.iniMin > cursor) {
      tramos.push({ estado: 'libre', iniMin: cursor, finMin: b.iniMin });
    }
    if (b.finMin > cursor) {
      tramos.push({
        estado: b.tipo === 'BLOQUEO' ? 'bloqueado' : 'ocupado',
        iniMin: Math.max(b.iniMin, cursor),
        finMin: b.finMin,
        bloque: b,
      });
      cursor = b.finMin;
    }
  }
  if (cursor < CIERRE_MIN) {
    tramos.push({ estado: 'libre', iniMin: cursor, finMin: CIERRE_MIN });
  }
  return tramos;
}

/**
 * Estado en vivo de un recurso contra la hora actual de Lima.
 * @returns {{estado:'libre'|'ocupado'|'bloqueado'|'cerrado', hasta?:number, motivo?:string}}
 */
export function estadoRecurso(recursoId, ahora = ahoraLima()) {
  if (ahora.dia === 0 || ahora.minutos < APERTURA_MIN || ahora.minutos >= CIERRE_MIN) {
    return { estado: 'cerrado' };
  }
  const bloques = bloquesDia(recursoId, ahora.fecha);
  for (const b of bloques) {
    if (ahora.minutos >= b.iniMin && ahora.minutos < b.finMin) {
      if (b.tipo === 'BLOQUEO') return { estado: 'bloqueado', motivo: b.motivo };
      return { estado: 'ocupado', hasta: b.finMin };
    }
  }
  return { estado: 'libre' };
}

/**
 * Ocupación de un día como porcentaje de la jornada de 12 h (09:00–21:00).
 * Sustituye a la antigua densidadDia de cuatro tramos: la vista de mes ya no
 * pinta cuatro cuadros, sino un solo día que se llena.
 *
 * Se calcula sobre tramosDia, no sobre los bloques crudos: tramosDia ya
 * resuelve los solapes, así que dos reservas encimadas no cuentan doble y el
 * porcentaje nunca puede pasar de 100.
 *
 * @returns {{pct:number, bloqueado:boolean}} pct 0–100; bloqueado = el día es
 *   más bloqueo que reserva, para pintarlo con el rayado en vez de en verde.
 */
export function ocupacionDia(recursoId, iso) {
  const total = CIERRE_MIN - APERTURA_MIN;
  let ocup = 0, bloq = 0;
  for (const t of tramosDia(recursoId, iso)) {
    const dur = t.finMin - t.iniMin;
    if (t.estado === 'bloqueado') bloq += dur;
    else if (t.estado === 'ocupado') ocup += dur;
  }
  return { pct: Math.round(((ocup + bloq) / total) * 100), bloqueado: bloq > ocup };
}

// ─── Mutadores de selección ────────────────────────────────────────────────

export function seleccionarRecurso(id) {
  estado.recursoId = id;
  emitir();
}

export function seleccionarFecha(iso) {
  estado.fecha = iso;
  estado.semanaLunes = lunesDe(desdeIso(iso));
  emitir();
}

export function cambiarVista(vista) {
  estado.vista = vista;
  emitir();
}

/** Cambia la vista dentro del modo Todos ('dia' | 'semana'). */
export function cambiarVistaTodos(vista) {
  estado.vistaTodos = vista;
  emitir();
}

/**
 * Recursos agrupados en el mismo orden en que aparecen en el lateral.
 * @returns {Array<{grupo:string, items:Array<object>}>}
 */
export function recursosPorGrupo() {
  const orden = [];
  const mapa = new Map();
  for (const r of recursos()) {
    if (!mapa.has(r.grupo)) { mapa.set(r.grupo, []); orden.push(r.grupo); }
    mapa.get(r.grupo).push(r);
  }
  return orden.map((g) => ({ grupo: g, items: mapa.get(g) }));
}

/** ¿Tiene este recurso algún bloque (reserva o bloqueo) en esa fecha? */
export function tieneAlgo(recursoId, iso) {
  return bloquesDia(recursoId, iso).length > 0;
}

/** Fija selección inicial coherente si falta algo tras cargar los datos. */
export function normalizarSeleccion() {
  const rs = recursos();
  if (rs.length && estado.recursoId !== ID_TODOS && !rs.some((r) => r.id === estado.recursoId)) {
    estado.recursoId = rs[0].id;
  }
  if (!estado.fecha) {
    const hoy = ahoraLima();
    // Si hoy es domingo (cerrado), arranca el lunes siguiente.
    estado.fecha = hoy.dia === 0 ? aIso(sumarDias(desdeIso(hoy.fecha), 1)) : hoy.fecha;
  }
  if (!estado.semanaLunes) estado.semanaLunes = lunesDe(desdeIso(estado.fecha));
  if (!estado.mesAncla) estado.mesAncla = desdeIso(estado.fecha);
  // Abre el grupo del recurso activo para que se vea seleccionado.
  const r = recursoActivo();
  if (r) estado.gruposAbiertos.add(r.grupo);
}
