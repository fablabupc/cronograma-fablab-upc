/**
 * todos.js — Modo "Todos los equipos".
 *
 * POR QUÉ ESTE MÓDULO EXISTE
 * Hay tres ejes de datos —equipo, día, hora— y una pantalla plana solo muestra
 * dos. La rejilla semanal fija el EQUIPO y despliega día × hora. Este módulo
 * hace la operación simétrica: fija el DÍA y despliega equipo × hora. Nada más.
 * Por eso no hay vista de mes aquí: sería el tercer eje, y no cabe.
 *
 * Dos vistas:
 *   · dia    — un carril horizontal por equipo, 09:00–21:00. El detalle fino.
 *   · semana — matriz equipos × 6 días con el % de ocupación. El panorama.
 *
 * Reusa tramosDia() y ocupacionDia(): aquí no se calcula disponibilidad, solo
 * se dibuja. Los colores son los mismos tres de la leyenda; los grupos NO
 * tienen color propio (ver el contrato del proyecto).
 */
import {
  estado, recursosPorGrupo, tramosDia, ocupacionDia, tieneAlgo,
  cambiarVistaTodos, seleccionarFecha, seleccionarRecurso, cambiarVista, emitir,
} from './estado.js?v=19';
import {
  APERTURA_MIN, CIERRE_MIN, ahoraLima, aIso, sumarDias, lunesDe, desdeIso,
  diaCorto, fmtHora, fmtFechaLarga, fmtRangoSemana, rotuloSemana, esDomingo, esc,
} from './util.js?v=19';

const JORNADA = CIERRE_MIN - APERTURA_MIN;          // 720 min
const HORAS = ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00', '21:00'];

export function renderTodos(cont) {
  (estado.vistaTodos === 'semana' ? vistaSemana : vistaDia)(cont);
}

// ─── Cabecera común ─────────────────────────────────────────────────────────

function cabecera(titulo, sub, accionHoy, etiqPrev, etiqNext) {
  return `
    <div class="cab">
      <button class="hoy" data-accion="${accionHoy}">${accionHoy === 'hoy-dia' ? 'Hoy' : 'Esta semana'}</button>
      <div class="titulo">
        <button class="fl" data-accion="prev" aria-label="${esc(etiqPrev)}">‹</button>
        <h3>${esc(titulo)}${sub ? `<em>${esc(sub)}</em>` : ''}</h3>
        <button class="fl" data-accion="next" aria-label="${esc(etiqNext)}">›</button>
      </div>
      <div class="conm" role="tablist" aria-label="Vista del calendario">
        <button class="${estado.vistaTodos === 'dia' ? 'on' : ''}" role="tab"
          aria-selected="${estado.vistaTodos === 'dia'}" data-accion="t-dia">Día</button>
        <button class="${estado.vistaTodos === 'semana' ? 'on' : ''}" role="tab"
          aria-selected="${estado.vistaTodos === 'semana'}" data-accion="t-semana">Semana</button>
      </div>
    </div>`;
}

/**
 * Barra de filtro. Un solo control: mostrar todo o solo lo que tiene actividad.
 * Va debajo de la cabecera y no dentro del conmutador, porque no es una vista
 * distinta: es la misma vista con menos filas.
 */
function barraFiltro(total, visibles) {
  const on = estado.soloOcupados;
  const ocultos = total - visibles;
  return `
    <div class="tod-barra">
      <button class="filtro${on ? ' on' : ''}" data-accion="filtro" aria-pressed="${on}">
        <span class="mk" aria-hidden="true"></span>Solo equipos con reservas
      </button>
      <span class="cuenta">${visibles} de ${total} equipos${on && ocultos > 0 ? ` · ${ocultos} libres ocultos` : ''}</span>
    </div>`;
}

/** Leyenda: la misma del resto del sitio, para no enseñar un código nuevo. */
function leyenda(extra = '') {
  return `<div class="leyenda-est">
      <span><i class="k-libre"></i>Libre</span>
      <span><i class="k-reserv"></i>Reservado</span>
      <span><i class="k-bloq"></i>Bloqueado</span>
      <span><i class="k-ahora"></i>Ahora</span>
      ${extra}
    </div>`;
}

// ─── Vista DÍA: un carril horizontal por equipo ─────────────────────────────

function vistaDia(cont) {
  const iso = estado.fecha;
  const ahora = ahoraLima();
  const grupos = recursosPorGrupo();
  const total = grupos.reduce((n, g) => n + g.items.length, 0);

  if (esDomingo(iso)) {
    cont.innerHTML = cabecera(fmtFechaLarga(iso), null, 'hoy-dia', 'Día anterior', 'Día siguiente')
      + `<div class="tod"><div class="det-cerrado">Fab Lab cerrado los domingos</div></div>`;
    conectar(cont);
    return;
  }

  let visibles = 0;
  let filas = '';
  for (const { grupo, items } of grupos) {
    const muestra = estado.soloOcupados ? items.filter((r) => tieneAlgo(r.id, iso)) : items;
    if (!muestra.length) continue;
    visibles += muestra.length;
    filas += `<div class="tg"><span>${esc(grupo)}</span></div>`;
    for (const r of muestra) filas += carril(r, iso);
  }
  if (!filas) {
    filas = `<div class="tod-vacio">Ningún equipo tiene reservas este día.</div>`;
  }

  // Marca "ahora": una sola línea vertical que cruza TODOS los carriles, no una
  // por fila. Se ancla al contenedor de carriles, que comparte la caja del eje.
  let ahoraL = '';
  if (iso === ahora.fecha && ahora.minutos >= APERTURA_MIN && ahora.minutos < CIERRE_MIN) {
    // Fracción, no porcentaje: la caja de las filas incluye la columna de
    // nombres (--tn), así que el CSS coloca la línea con
    // calc(var(--tn) + (100% - var(--tn)) * var(--f)). Un left en % caería
    // desplazado justo el ancho de esa columna.
    const f = (ahora.minutos - APERTURA_MIN) / JORNADA;
    ahoraL = `<div class="tod-ahora" style="--f:${f.toFixed(4)}"></div>`;
  }

  cont.innerHTML = cabecera(fmtFechaLarga(iso), null, 'hoy-dia', 'Día anterior', 'Día siguiente')
    + `<div class="tod">
        ${barraFiltro(total, visibles)}
        <div class="tod-scroll">
          <div class="tod-rej">
            <div class="tod-eje">${HORAS.map((h) => `<span>${h}</span>`).join('')}</div>
            <div class="tod-filas">${filas}${ahoraL}</div>
          </div>
        </div>
        ${leyenda('<span class="nota">Toca un carril para abrir ese equipo.</span>')}
      </div>`;

  conectar(cont);
}

/** Un equipo = un carril de 720 minutos pintado con position absoluta en %. */
function carril(r, iso) {
  const tramos = tramosDia(r.id, iso);
  const ocupado = tramos.some((t) => t.estado !== 'libre');

  const piezas = tramos.filter((t) => t.estado !== 'libre').map((t) => {
    const izq = ((t.iniMin - APERTURA_MIN) / JORNADA) * 100;
    const anc = ((t.finMin - t.iniMin) / JORNADA) * 100;
    const cls = t.estado === 'bloqueado' ? 'b' : 'o';
    const txt = t.estado === 'bloqueado'
      ? (t.bloque?.motivo || 'Bloqueado')
      : (t.bloque?.curso || 'Reservado');
    return `<span class="tp ${cls}" style="left:${izq.toFixed(3)}%;width:${anc.toFixed(3)}%">
      <b>${fmtHora(t.iniMin)}–${fmtHora(t.finMin)}</b><i>${esc(txt)}</i></span>`;
  }).join('');

  return `<button class="tf${ocupado ? '' : ' vacio'}" data-recurso="${esc(r.id)}"
      aria-label="${esc(etiquetaCarril(r, tramos))}">
    <span class="tn">${esc(r.nombre)}</span>
    <span class="tv">${piezas}</span>
  </button>`;
}

function etiquetaCarril(r, tramos) {
  const ocup = tramos.filter((t) => t.estado !== 'libre');
  if (!ocup.length) return `${r.nombre}: libre todo el día. Abrir su cronograma.`;
  const partes = ocup.map((t) =>
    `${t.estado === 'bloqueado' ? 'bloqueado' : 'ocupado'} de ${fmtHora(t.iniMin)} a ${fmtHora(t.finMin)}`);
  return `${r.nombre}: ${partes.join('; ')}. Abrir su cronograma.`;
}

// ─── Vista SEMANA: matriz equipos × 6 días con el % de ocupación ────────────

function vistaSemana(cont) {
  const lunes = estado.semanaLunes ?? lunesDe(desdeIso(estado.fecha));
  const dias = Array.from({ length: 6 }, (_, i) => sumarDias(lunes, i));
  const isos = dias.map(aIso);
  const hoyIso = ahoraLima().fecha;
  const grupos = recursosPorGrupo();
  const total = grupos.reduce((n, g) => n + g.items.length, 0);

  const cab = dias.map((f) => {
    const iso = aIso(f);
    const cl = ['tc', iso === estado.fecha ? 'act' : '', iso === hoyIso ? 'hoy' : ''].filter(Boolean).join(' ');
    return `<div class="${cl}">
      <span class="dl">${diaCorto(f.getDay())}</span><span class="dn">${f.getDate()}</span>
    </div>`;
  }).join('');

  let visibles = 0;
  let filas = '';
  for (const { grupo, items } of grupos) {
    const muestra = estado.soloOcupados
      ? items.filter((r) => isos.some((iso) => tieneAlgo(r.id, iso)))
      : items;
    if (!muestra.length) continue;
    visibles += muestra.length;
    filas += `<div class="tg tg-m"><span>${esc(grupo)}</span></div>`;
    for (const r of muestra) {
      const celdas = isos.map((iso) => {
        const { pct, bloqueado } = ocupacionDia(r.id, iso);
        const cl = ['tcel', bloqueado ? 'bl' : '', iso === hoyIso ? 'hoy' : ''].filter(Boolean).join(' ');
        return `<button class="${cl}" style="--llen:${pct}%" data-recurso="${esc(r.id)}" data-fecha="${iso}"
            aria-label="${esc(r.nombre)}, ${esc(fmtFechaLarga(iso))}: ${pct}% ocupado. Abrir."
          >${pct > 0 ? `<span class="p">${pct}%</span>` : ''}</button>`;
      }).join('');
      filas += `<div class="tfm"><span class="tn">${esc(r.nombre)}</span>${celdas}</div>`;
    }
  }
  if (!filas) filas = `<div class="tod-vacio">Ningún equipo tiene reservas esta semana.</div>`;

  cont.innerHTML = cabecera(rotuloSemana(lunes), fmtRangoSemana(lunes), 'hoy-sem', 'Semana anterior', 'Semana siguiente')
    + `<div class="tod">
        ${barraFiltro(total, visibles)}
        <div class="tod-scroll">
          <div class="tmat">
            <div class="tfm tfm-h"><span class="tn"></span>${cab}</div>
            ${filas}
          </div>
        </div>
        <div class="leyenda-est mes-ley">
          <span class="nota">Cada celda es el nivel de uso de ese día sobre las 12 h
          de operación (09:00 – 21:00). Toca una celda para abrir ese equipo en ese día.</span>
        </div>
      </div>`;

  conectar(cont);
}

// ─── Eventos ────────────────────────────────────────────────────────────────

function conectar(cont) {
  cont.querySelectorAll('[data-accion]').forEach((el) => {
    el.addEventListener('click', () => manejar(el.dataset.accion));
  });
  // Salida del modo: al tocar un equipo se sale a su cronograma individual.
  cont.querySelectorAll('[data-recurso]').forEach((el) => {
    el.addEventListener('click', () => {
      if (el.dataset.fecha) {
        estado.fecha = el.dataset.fecha;
        estado.semanaLunes = lunesDe(desdeIso(el.dataset.fecha));
        estado.vista = 'semana';
      }
      seleccionarRecurso(el.dataset.recurso);
    });
  });
}

function manejar(accion) {
  const enDia = estado.vistaTodos === 'dia';
  switch (accion) {
    case 'prev': mover(enDia ? -1 : -7); break;
    case 'next': mover(enDia ? 1 : 7); break;
    case 'hoy-dia': {
      const hoy = ahoraLima();
      estado.fecha = hoy.dia === 0 ? aIso(sumarDias(desdeIso(hoy.fecha), 1)) : hoy.fecha;
      estado.semanaLunes = lunesDe(desdeIso(estado.fecha));
      emitir(); break;
    }
    case 'hoy-sem': {
      const hoy = ahoraLima();
      estado.semanaLunes = lunesDe(desdeIso(hoy.fecha));
      if (hoy.dia !== 0) estado.fecha = hoy.fecha;
      emitir(); break;
    }
    case 't-dia': cambiarVistaTodos('dia'); break;
    case 't-semana': cambiarVistaTodos('semana'); break;
    case 'filtro': estado.soloOcupados = !estado.soloOcupados; emitir(); break;
  }
}

/** Avanza días (vista día) o semanas (vista semana), saltándose el domingo. */
function mover(n) {
  if (estado.vistaTodos === 'semana') {
    estado.semanaLunes = sumarDias(estado.semanaLunes ?? lunesDe(desdeIso(estado.fecha)), n);
    emitir();
    return;
  }
  let f = sumarDias(desdeIso(estado.fecha), n);
  if (f.getDay() === 0) f = sumarDias(f, n > 0 ? 1 : -1);   // el domingo no existe
  estado.fecha = aIso(f);
  estado.semanaLunes = lunesDe(f);
  emitir();
}
