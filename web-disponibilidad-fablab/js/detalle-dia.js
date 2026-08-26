/**
 * detalle-dia.js — Franja de resumen + riel de tiempo cronológico del día.
 * Filas de altura uniforme: la proporción ya la dio la rejilla semanal.
 * Se muestran los minutos exactos de la hoja, sin redondeo.
 */
import { estado, tramosDia } from './estado.js?v=22';
import { ahoraLima, fmtHora, fmtDuracion, fmtFechaLarga, esDomingo, esc } from './util.js?v=22';

export function renderDetalle(cont) {
  if (!estado.recursoId || !estado.fecha) { cont.innerHTML = ''; return; }
  const iso = estado.fecha;
  // La pista va sin el punto de separación: ya no cuelga del titular en la
  // misma línea, ahora tiene renglón propio en la columna derecha.
  const cab = `<div class="det-h">${esc(fmtFechaLarga(iso))}
    <em>Toca una tarjeta del cronograma para cambiar de día</em></div>`;

  // Domingo: cerrado.
  if (esDomingo(iso)) {
    cont.innerHTML = `<div class="det">${cab}
      <div class="det-cerrado">Fab Lab cerrado los domingos</div></div>`;
    return;
  }

  const tramos = tramosDia(estado.recursoId, iso);
  const ahora = ahoraLima();
  const esHoy = ahora.fecha === iso;

  // Totales por estado.
  const horas = { libre: 0, ocupado: 0, bloqueado: 0 };
  for (const t of tramos) horas[t.estado] += t.finMin - t.iniMin;

  // Próxima ventana libre.
  const libres = tramos.filter((t) => t.estado === 'libre');
  let prox = null;
  for (const t of libres) {
    if (esHoy && t.finMin <= ahora.minutos) continue;   // ya pasó
    const ini = esHoy ? Math.max(t.iniMin, ahora.minutos) : t.iniMin;
    if (t.finMin - ini <= 0) continue;
    prox = { ini, fin: t.finMin };
    break;
  }
  const proxTxt = prox
    ? `Próxima ventana libre: <strong>${fmtHora(prox.ini)} – ${fmtHora(prox.fin)}</strong> · ${fmtDuracion(prox.fin - prox.ini)}`
    : (esHoy ? 'Sin ventanas libres hoy' : 'Sin ventanas libres este día');

  const resumen = `
    <div class="resumen">
      <div class="res-top">
        <b style="color:var(--verde)"><i class="k-libre"></i>${horasTxt(horas.libre)} libres</b>
        <b style="color:var(--reserv)"><i class="k-reserv"></i>${horasTxt(horas.ocupado)} reservadas</b>
        <b style="color:var(--bloq)"><i class="k-bloq"></i>${horasTxt(horas.bloqueado)} bloqueadas</b>
      </div>
      <div class="res-prox">${proxTxt}</div>
    </div>`;

  const filas = tramos.map((t) => filaRiel(t, esHoy && ahora.minutos >= t.iniMin && ahora.minutos < t.finMin)).join('');

  cont.innerHTML = `<div class="det">${cab}${resumen}<div class="riel">${filas}</div></div>`;
}

/** Horas con un decimal solo si hace falta: "5 h", "2.5 h". */
function horasTxt(min) {
  const h = min / 60;
  return `${Number.isInteger(h) ? h : h.toFixed(1)} h`;
}

/** Fila del riel con titular y subtítulo: libre, bloqueado, o reserva sin datos. */
function filaSimple(clase, now, hr, tag, t1, t2) {
  return `<div class="rw ${clase}${now}">
    <div class="hr">${hr}</div>
    <div class="rl"><span class="nd"></span></div>
    <div class="co">
      <span class="tag">${esc(tag)}</span>
      <div class="t1">${esc(t1)}</div>
      ${t2 ? `<div class="t2">${esc(t2)}</div>` : ''}
    </div>
  </div>`;
}

function filaRiel(t, esAhora) {
  const clase = t.estado === 'libre' ? 'l' : t.estado === 'bloqueado' ? 'b' : 'o';
  const now = esAhora ? ' now' : '';
  const hr = fmtHora(t.iniMin);
  let tag, t1, t2 = '';

  if (t.estado === 'libre') {
    // La etiqueta lleva la hora de fin, igual que el reservado y el bloqueado:
    // las tres filas del riel se leen con la misma frase. Antes esa hora iba
    // en el subtítulo, así que el ojo tenía que buscarla en otro sitio según
    // el estado de la fila. Y por eso el subtítulo ya no existe aquí: repetir
    // "Hasta las 11:00" debajo de "Libre · hasta 11:00" no aporta nada.
    tag = `Libre · hasta ${fmtHora(t.finMin)}`;
    t1 = `${fmtDuracion(t.finMin - t.iniMin)} disponibles`;
  } else if (t.estado === 'bloqueado') {
    tag = `Bloqueado · hasta ${fmtHora(t.finMin)}`;
    t1 = t.bloque?.motivo || 'Bloqueado';
  } else {
    tag = `Reservado · hasta ${fmtHora(t.finMin)}`;
    const b = t.bloque || {};
    // Campos etiquetados: el alumno no es un titular suelto, es un dato con nombre.
    const campos = [
      ['Alumno encargado', b.alumno, 'alu'],
      ['Curso',            b.curso,  ''],
      ['Carrera',          b.carrera,''],
      ['Docente',          b.docente,''],
    ].filter(([, val]) => val);
    if (!campos.length) return filaSimple(clase, now, hr, tag, 'Reservado');
    return `<div class="rw ${clase}${now}">
      <div class="hr">${hr}</div>
      <div class="rl"><span class="nd"></span></div>
      <div class="co">
        <span class="tag">${esc(tag)}</span>
        <dl class="campos">${campos.map(
          ([et, val, cl]) => `<dt>${et}</dt><dd class="${cl}">${esc(val)}</dd>`
        ).join('')}</dl>
      </div>
    </div>`;
  }

  return filaSimple(clase, now, hr, tag, t1, t2);
}
