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
} from './estado.js?v=23';
import {
  APERTURA_MIN, CIERRE_MIN, ahoraLima, aIso, sumarDias, lunesDe, desdeIso,
  diaCorto, fmtHora, fmtFechaLarga, fmtRangoSemana, rotuloSemana, esDomingo, esc,
} from './util.js?v=23';
import { cobertura, htmlSinDatos, htmlFranjaParcial } from './cobertura.js?v=23';

const JORNADA = CIERRE_MIN - APERTURA_MIN;          // 720 min
/* Eje horario. Antes eran 7 rótulos cada 2 h; ahora uno por hora (13), porque
   la rejilla de fondo pasó a 12 divisiones y cada límite de banda de
   concurrencia tiene que caer sobre una línea para poder leerse sin contar.
   El ":00" va en un <em> aparte: en pista estrecha el CSS lo esconde y el
   rótulo se queda en "09", que ocupa 13 px en vez de 32. Ver la nota del
   .tod-eje en estilos.css. */
const HORAS = Array.from(
  { length: (CIERRE_MIN - APERTURA_MIN) / 60 + 1 },
  (_, k) => String(APERTURA_MIN / 60 + k).padStart(2, '0'),
);

/* Grupos que NO entran en el recuento de concurrencia.
   VACÍO A PROPÓSITO desde el 2026-08-26, por decisión de Jose: la barra cuenta
   TODO lo que esté ocupado, ambientes y salas incluidos.
   El porqué del cambio: antes excluía 'Ambientes' porque la métrica se pensó
   para dimensionar personal —una sala ocupada no requiere que nadie la
   atienda—, pero el rótulo dice "Equipos a la vez" y no medía equipos. El
   miércoles 26 había un recorrido y unas mesas ocupados a la vez de 20:00 a
   21:00 y la barra no aparecía: contradecía a la vista que tenía debajo.
   Entre cambiar el rótulo o cambiar la cuenta, se eligió la cuenta.
   Los bloqueos de mantenimiento siguen contando: ocupan el equipo igual.
   Si algún día vuelve a hacer falta la lectura de personal, basta con poner
   aquí los grupos a excluir; el mecanismo sigue en pie. */
const GRUPOS_SIN_TECNICO = new Set();

/**
 * Segmentos de concurrencia del día: cuántos equipos están ocupados A LA VEZ.
 *
 * POR QUÉ NO SE PUEDEN SUMAR HORAS. Cuatro equipos en paralelo acumulan 8 h
 * dentro de una jornada de 12: la suma de horas-máquina no dice nada sobre lo
 * lleno que está el laboratorio. Lo que sí lo dice es cuántas cosas coinciden
 * en cada instante, y eso es un barrido, no una suma.
 *
 * Se apoya en tramosDia(), que ya resuelve los solapes DENTRO de un equipo:
 * por eso una máquina con dos reservas encimadas nunca cuenta doble consigo
 * misma. Los equipos sin nada no generan eventos, así que el filtro de filas
 * (soloOcupados) no altera el resultado.
 *
 * @returns {{segmentos:Array<{iniMin:number,finMin:number,n:number}>, pico:number}}
 *   segmentos con n >= 1, contiguos y fusionados, en orden cronológico.
 */
function concurrenciaDia(iso) {
  // Barrido de eventos: +1 al abrir un tramo ocupado, -1 al cerrarlo.
  const ev = [];
  for (const { grupo, items } of recursosPorGrupo()) {
    if (GRUPOS_SIN_TECNICO.has(grupo)) continue;
    for (const r of items) {
      for (const t of tramosDia(r.id, iso)) {
        if (t.estado === 'libre') continue;
        ev.push([t.iniMin, 1], [t.finMin, -1]);
      }
    }
  }
  if (!ev.length) return { segmentos: [], pico: 0 };

  // ⚠ El -1 va ANTES que el +1 en el mismo minuto: un equipo que termina a las
  // 13:00 y otro que empieza a las 13:00 NO son simultáneos. Sin este criterio
  // aparecen picos fantasma de un minuto en cada relevo.
  ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

  const segmentos = [];
  let n = 0, desde = ev[0][0];
  for (const [min, d] of ev) {
    if (min > desde && n > 0) {
      const ult = segmentos[segmentos.length - 1];
      if (ult && ult.n === n && ult.finMin === desde) ult.finMin = min;   // fusiona
      else segmentos.push({ iniMin: desde, finMin: min, n });
    }
    n += d;
    desde = min;
  }
  return { segmentos, pico: segmentos.reduce((m, s) => Math.max(m, s.n), 0) };
}

/** Fracción 0–1 de la jornada. El CSS la convierte en left/width descontando --tn. */
const frac = (min) => (min - APERTURA_MIN) / JORNADA;

/**
 * Capa visual de la concurrencia (variante "E3-C"). Tres piezas que comparten
 * el mismo eje horizontal que los carriles:
 *   · .cinta    — una barra por hora con el máximo de esa hora. La forma del día.
 *   · .rotulos  — la cifra, UNA por franja. No se repite en la banda: si el
 *                 número apareciera dos veces, la segunda capa no añadiría nada.
 *   · .simul    — la franja vertical sobre los carriles, con minutos exactos.
 * Todo va aria-hidden: es un resumen de lo que los carriles ya dicen, y para
 * un lector de pantalla sería ruido duplicado. El dato en texto va en la leyenda.
 */
function capaConcurrencia({ segmentos, pico }) {
  if (pico < 2) return { cinta: '', rotulos: '', bandas: '' };

  // Perfil horario: el MÁXIMO dentro de cada hora, no el promedio. La cinta
  // sirve para localizar los momentos de carga, y un promedio los aplana.
  const horas = [];
  for (let h = APERTURA_MIN; h < CIERRE_MIN; h += 60) {
    let mx = 0;
    for (const s of segmentos) if (s.iniMin < h + 60 && s.finMin > h) mx = Math.max(mx, s.n);
    horas.push(mx);
  }
  const barras = horas.map((v) => (v === 0
    ? '<i class="cero"></i>'
    : `<i class="${v === pico ? 'pico' : ''}" style="--h:${Math.round((v / pico) * 100)}"></i>`)).join('');

  const cruces = segmentos.filter((s) => s.n >= 2);
  const est = (s) => `--i:${frac(s.iniMin).toFixed(4)};--w:${((s.finMin - s.iniMin) / JORNADA).toFixed(4)}`;

  return {
    cinta: `<div class="cinta" aria-hidden="true">
        <div class="rot"><span class="t">Equipos a la vez</span><span class="m">máx ${pico}</span></div>
        <div class="g">${barras}</div>
      </div>`,
    rotulos: `<div class="rotulos" aria-hidden="true">${
      cruces.map((s) => `<b style="${est(s)}">${s.n}</b>`).join('')}</div>`,
    // ⚠ n se topa en 5: la opacidad se calcula con calc(.045 * var(--n)) y por
    // encima de 5 la banda tapa los bloques en vez de resaltarlos.
    bandas: cruces.map((s) => `<div class="simul" style="${est(s)};--n:${Math.min(s.n, 5)}"></div>`).join(''),
  };
}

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

  const conc = concurrenciaDia(iso);
  const capa = capaConcurrencia(conc);
  // El texto de la leyenda es la versión accesible de la capa visual, que va
  // aria-hidden. Si no hay cruces no se menciona: no hay nada que explicar.
  const notaConc = conc.pico >= 2
    ? `<span class="nota">Toca un carril para abrir ese equipo. Hasta ${conc.pico} equipos coinciden en algún momento de este día; las franjas azules los señalan.</span>`
    : '<span class="nota">Toca un carril para abrir ese equipo.</span>';

  // Un solo día: o hay datos o no. No existe el caso parcial.
  const cob = cobertura([iso]);
  if (cob.estado !== 'ok') {
    cont.innerHTML = cabecera(fmtFechaLarga(iso), null, 'hoy-dia', 'Día anterior', 'Día siguiente')
      + htmlSinDatos(cob);
    conectar(cont);
    return;
  }

  cont.innerHTML = cabecera(fmtFechaLarga(iso), null, 'hoy-dia', 'Día anterior', 'Día siguiente')
    + `<div class="tod">
        ${barraFiltro(total, visibles)}
        <div class="tod-scroll">
          <div class="tod-rej">
            <div class="tod-eje">${HORAS.map((h) => `<span>${h}<em>:00</em></span>`).join('')}</div>
            ${capa.cinta}
            ${capa.rotulos}
            <div class="tod-filas">${filas}${capa.bandas}${ahoraL}</div>
          </div>
        </div>
        ${leyenda(notaConc)}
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

  const cob = cobertura(isos);
  if (cob.estado === 'fuera') {
    cont.innerHTML = cabecera(rotuloSemana(lunes), fmtRangoSemana(lunes), 'hoy-sem', 'Semana anterior', 'Semana siguiente')
      + htmlSinDatos(cob);
    conectar(cont);
    return;
  }

  cont.innerHTML = cabecera(rotuloSemana(lunes), fmtRangoSemana(lunes), 'hoy-sem', 'Semana anterior', 'Semana siguiente')
    + `<div class="tod">
        ${cob.estado === 'parcial' ? htmlFranjaParcial(cob) : ''}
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
