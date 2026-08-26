/**
 * recursos.js — Panel lateral en acordeón, ficha del recurso y botón del
 * simulador. El estado en vivo (libre/ocupado/bloqueado/cerrado) se calcula
 * contra la hora de Lima.
 */
import { estado, recursos, recursoActivo, estadoRecurso, bloquesDia, seleccionarRecurso, ID_TODOS, esTodos } from './estado.js?v=23';
import { normalizar, fmtHora, esc, aIso, sumarDias, lunesDe, desdeIso, diaCorto,
  fmtFechaLarga, fmtRangoSemana, rotuloSemana, esDomingo } from './util.js?v=23';
import { cobertura } from './cobertura.js?v=23';

/** Grupo (normalizado) → símbolo del sprite SVG. */
const ICONOS = {
  'ambientes': 'ic-ambientes',
  'cnc': 'ic-cnc',
  'corte y grabado': 'ic-cnc',
  'mecanizado cnc': 'ic-cnc',
  'diseno': 'ic-diseno',
  'conformado y termico': 'ic-diseno',
  'drones': 'ic-drones',
  'robotica y aereo': 'ic-robotica',
  'electronica': 'ic-electronica',
  'impresion 3d': 'ic-impresion',
  'impresion y escaneo': 'ic-impresion',
  'diseno de moda': 'ic-moda',
  'robotica': 'ic-robotica',
  'scanner 3d': 'ic-scanner',
};
function iconoDe(grupo) {
  return ICONOS[normalizar(grupo)] ?? 'ic-default';
}
/**
 * Equipos que YA tienen foto en assets/equipos/<id>.webp.
 * Vacío = ninguna todavía, y todas las fichas muestran el icono del grupo.
 * Al añadir una foto hay que añadir su id AQUÍ; si no, no se pide.
 * ¿Por qué una lista y no probar y ver? Porque un <img> a un archivo que no
 * existe son 23 peticiones fallidas en cada carga. Ver assets/equipos/LEEME.md.
 */
const CON_FOTO = new Set([
  'brazo-robotico-kuka-kr60-3',
  'cortadora-de-vinil-gs-24',
  'cortadora-y-grabadora-laser-boss-hp-3655',
  'dobladora-de-acrilico-abm700-1300',
  'horno-ney-vulcan',
  'impresora-3d-fdm-pla-abs',
  'impresora-3d-sla-resina',
  'impresora-de-prendas-y-sublimacion',
]);

function svg(id, cls = '') {
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#${id}"/></svg>`;
}

/** Texto y clase del estado en vivo, para panel y ficha. */
function textoEstado(e) {
  switch (e.estado) {
    case 'libre': return { txt: 'Libre', cls: 'libre', punto: 'e-libre', color: 't-libre' };
    case 'ocupado': return { txt: `Ocupado hasta ${fmtHora(e.hasta)}`, cls: 'ocup', punto: 'e-ocup', color: 't-ocup' };
    case 'bloqueado': return { txt: e.motivo ? `Bloqueado · ${e.motivo}` : 'Mantenimiento', cls: 'bloq', punto: 'e-bloq', color: 't-bloq' };
    default: return { txt: 'Cerrado', cls: 'cerr', punto: 'e-cerr', color: 't-cerr' };
  }
}

// ─── Panel lateral ──────────────────────────────────────────────────────────

export function renderPanel(cont) {
  if (!cont._montado) { construirShell(cont); cont._montado = true; }
  refrescarLista(cont);
}

function construirShell(cont) {
  cont.innerHTML = `
    <div class="buscador">
      <input type="search" id="buscar" placeholder="Buscar equipo…"
        aria-label="Buscar equipo" autocomplete="off">
    </div>
    <div class="todos-wrap"></div>
    <div class="lista" role="tree" aria-label="Recursos por grupo"></div>`;

  const input = cont.querySelector('#buscar');
  input.value = estado.busqueda;
  input.addEventListener('input', () => {
    estado.busqueda = input.value;
    refrescarLista(cont);
  });

  cont.querySelector('.todos-wrap').addEventListener('click', (ev) => {
    if (!ev.target.closest('.rec-todos')) return;
    seleccionarRecurso(ID_TODOS);
    if (window.matchMedia('(max-width:900px)').matches) {
      document.getElementById('centro')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  // Delegación de clics sobre grupos y recursos.
  cont.querySelector('.lista').addEventListener('click', (ev) => {
    const gh = ev.target.closest('.gh');
    if (gh) {
      const g = gh.dataset.grupo;
      if (estado.gruposAbiertos.has(g)) estado.gruposAbiertos.delete(g);
      else estado.gruposAbiertos.add(g);
      refrescarLista(cont);
      return;
    }
    const rec = ev.target.closest('.rec');
    if (rec) {
      seleccionarRecurso(rec.dataset.id);
      if (window.matchMedia('(max-width:900px)').matches) {
        document.getElementById('centro')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  });
}

function refrescarLista(cont) {
  const lista = cont.querySelector('.lista');
  const q = normalizar(estado.busqueda);

  // Fila fija "Todos los equipos". Se esconde mientras hay búsqueda: buscar es
  // justo lo contrario de mirarlo todo, y dejarla ahí solo estorba.
  const wrap = cont.querySelector('.todos-wrap');
  wrap.innerHTML = q ? '' : `
    <button class="rec-todos${esTodos() ? ' on' : ''}" aria-pressed="${esTodos()}">
      <span class="mk" aria-hidden="true"><i></i><i></i><i></i></span>
      <span class="tx">
        <span class="n">Todos los equipos</span>
        <span class="s">Vista general del laboratorio</span>
      </span>
    </button>`;

  // Agrupa preservando el orden de aparición en los datos.
  const grupos = [];
  const porGrupo = new Map();
  for (const r of recursos()) {
    if (!porGrupo.has(r.grupo)) { porGrupo.set(r.grupo, []); grupos.push(r.grupo); }
    porGrupo.get(r.grupo).push(r);
  }

  let html = '';
  for (const g of grupos) {
    const items = porGrupo.get(g);
    const coincid = q ? items.filter((r) => normalizar(r.nombre).includes(q)) : items;
    if (q && coincid.length === 0) continue; // oculta grupos sin coincidencias al buscar

    const libres = items.filter((r) => estadoRecurso(r.id).estado === 'libre').length;
    const abierto = q ? true : estado.gruposAbiertos.has(g);
    const cnt = `${items.length} · <em>${libres} ${libres === 1 ? 'libre' : 'libres'}</em>`;

    html += `<button class="gh" data-grupo="${esc(g)}" aria-expanded="${abierto}">
      <span class="chev" aria-hidden="true">▶</span>
      <span class="gn">${esc(g)}</span>
      <span class="cnt">${cnt}</span>
    </button>`;

    if (abierto) {
      for (const r of coincid) {
        const e = textoEstado(estadoRecurso(r.id));
        const on = r.id === estado.recursoId ? ' on' : '';
        html += `<button class="rec${on}" data-id="${esc(r.id)}" role="treeitem"
            aria-selected="${r.id === estado.recursoId}">
          <span class="est ${e.punto}" aria-hidden="true"></span>
          <span>
            <span class="n">${esc(r.nombre)}</span>
            <span class="s ${e.color}">${esc(e.txt)}</span>
          </span>
        </button>`;
      }
    }
  }
  if (!html) html = '<div class="grupo-vacio">Sin resultados para tu búsqueda.</div>';
  lista.innerHTML = html;
}

// ─── Panel del equipo (centro, bajo el calendario) ──────────────────────────
//
// Un solo panel para "qué equipo es": foto, nombre, categoría, condiciones de
// uso y simulador. Antes esto vivía partido en dos —la ficha en la columna
// derecha y las condiciones aparte—, y la foto quedaba lejos de las reglas que
// describen la máquina que se ve en ella. La columna derecha se queda solo con
// el día, que es la otra pregunta.
//
// El recuadro de estado en vivo ("Libre ahora" en verde) se quitó a petición de
// Jose (2026-08-24). estadoRecurso() sigue existiendo y se sigue usando: en el
// resumen del laboratorio del modo "Todos los equipos".

// Preferencia de apertura del acordeón de condiciones. null = valor por defecto
// según el tamaño de pantalla (abierto en escritorio, cerrado en celular); una
// vez que el usuario lo abre o cierra a mano, se respeta hasta cambiar de equipo.
let condPref = null;
let condRecurso = null;
const esMovil = () => window.matchMedia('(max-width:900px)').matches;

export function renderEquipo(cont) {
  const r = recursoActivo();
  // Sin equipo (modo "Todos los equipos") el panel no existe: #equipo:empty lo
  // esconde y no queda una caja de cristal vacía bajo el calendario.
  if (!r) { cont.innerHTML = ''; return; }

  // Marco de la foto. Si el equipo no está en CON_FOTO, la misma caja muestra
  // el icono del grupo — el panel no cambia de forma.
  const foto = CON_FOTO.has(r.id)
    ? `<div class="foto"><img src="assets/equipos/${esc(r.id)}.webp" alt="${esc(r.nombre)}"
         loading="lazy" decoding="async"><span class="ph" aria-hidden="true">${svg(iconoDe(r.grupo))}</span></div>`
    : `<div class="foto sin"><span class="ph" aria-hidden="true">${svg(iconoDe(r.grupo))}</span></div>`;

  const simulador = r.simuladorUrl
    ? `<a class="sim" href="${esc(r.simuladorUrl)}" target="_blank" rel="noopener noreferrer"
          aria-label="Simula el tiempo de uso. Se abre en otra pestaña.">
         <span aria-hidden="true">↗</span>
         <span>Simula el tiempo de uso</span>
         <span class="ar" aria-hidden="true">›</span>
       </a>`
    : '';

  if (r.id !== condRecurso) { condPref = null; condRecurso = r.id; }
  const abierta = condPref !== null ? condPref : !esMovil();

  const condiciones = r.condiciones.length
    ? `<details class="cond-acc"${abierta ? ' open' : ''}>
         <summary class="cond-t">
           <span class="chev" aria-hidden="true">▶</span>
           <span class="tt">Condiciones de uso</span>
           <span class="cn">${r.condiciones.length}</span>
         </summary>
         <ul class="cond">${r.condiciones.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
       </details>`
    : `<p class="cond-no">Este recurso no tiene condiciones de uso registradas.</p>`;

  cont.innerHTML = `
    <div class="eq">
      <div class="eq-a">${foto}${simulador}</div>
      <div class="eq-b">
        <h4>${esc(r.nombre)}</h4>
        <span class="g">${esc(r.grupo)}</span>
        ${condiciones}
      </div>
    </div>`;

  // Si la foto no carga (archivo movido, red caída), la caja cae al icono en
  // vez de dejar un hueco roto.
  const img = cont.querySelector('.foto img');
  if (img) img.addEventListener('error', () => img.closest('.foto').classList.add('sin'));

  const det = cont.querySelector('.cond-acc');
  if (det) det.addEventListener('toggle', () => { condPref = det.open; });
}

// ─── Resumen del laboratorio (columna derecha, modo "Todos los equipos") ────
//
// Ocupa la columna derecha cuando no hay un equipo seleccionado: ahí el detalle
// de un día suelto no aplica, pero el estado del laboratorio sí.
//
// LA TARJETA MIDE EL PERIODO QUE SE ESTÁ VIENDO, no el reloj. Si el cronograma
// muestra la semana, cuenta la semana; si muestra un día, ese día. Antes
// contaba "ahora mismo", y de noche o en fin de semana decía "23 libres, 0
// ocupados", que es cierto y no sirve de nada. Cambiado a petición de Jose
// (2026-08-24).

/**
 * Fechas ISO del periodo visible en el modo Todos.
 * Vista día → ese día. Vista semana → lunes a sábado (el domingo no existe).
 */
function periodoVisible() {
  if (estado.vistaTodos === 'dia') {
    return esDomingo(estado.fecha) ? [] : [estado.fecha];
  }
  const lunes = estado.semanaLunes ?? lunesDe(desdeIso(estado.fecha));
  return Array.from({ length: 6 }, (_, i) => aIso(sumarDias(lunes, i)));
}

/**
 * Reparte los equipos en tres cubos EXCLUYENTES sobre el periodo.
 *
 * ⚠ REGLA DE PRIORIDAD: un equipo que en el mismo periodo tiene reserva Y
 * bloqueo cuenta como RESERVADO. Sin esta regla caería en dos cubos y los tres
 * números dejarían de sumar el total de equipos, que es justo lo que hace
 * ilegible una tarjeta de recuento. Se elige la reserva porque es el dato que
 * la tarjeta viene a analizar.
 */
function repartirEquipos(fechas) {
  const cubos = { libres: 0, reservados: 0, bloqueados: 0 };
  for (const r of recursos()) {
    let reserva = false, bloqueo = false;
    for (const iso of fechas) {
      for (const b of bloquesDia(r.id, iso)) {
        if (b.tipo === 'BLOQUEO') bloqueo = true; else reserva = true;
      }
      if (reserva) break;                       // ya no puede cambiar de cubo
    }
    if (reserva) cubos.reservados++;
    else if (bloqueo) cubos.bloqueados++;
    else cubos.libres++;
  }
  return cubos;
}

/** Todas las reservas del periodo, en orden cronológico. Los bloqueos no van: la lista es de reservas. */
function reservasDelPeriodo(fechas) {
  const out = [];
  for (const iso of fechas) {
    for (const r of recursos()) {
      for (const b of bloquesDia(r.id, iso)) {
        if (b.tipo === 'BLOQUEO') continue;
        out.push({ nombre: r.nombre, iso, ini: b.iniMin, fin: b.finMin, curso: b.curso });
      }
    }
  }
  return out.sort((a, b) => (a.iso < b.iso ? -1 : a.iso > b.iso ? 1 : a.ini - b.ini));
}

export function renderResumenLab(cont) {
  const rs = recursos();
  const esDia = estado.vistaTodos === 'dia';
  const lunes = estado.semanaLunes ?? lunesDe(desdeIso(estado.fecha));

  // Rótulo del periodo. Va arriba y no en la lista: es el alcance de TODA la
  // tarjeta, contadores incluidos.
  const rotulo = esDia
    ? fmtFechaLarga(estado.fecha)
    : `${rotuloSemana(lunes)} · ${fmtRangoSemana(lunes)}`;

  const fechas = periodoVisible();

  if (!fechas.length) {                          // vista día sobre un domingo
    cont.innerHTML = `
      <div class="ficha ficha-todos">
        <h4>Todos los equipos</h4>
        <span class="g">${esc(rotulo)}</span>
        <div class="estado-box cerr">
          <div class="a">Fab Lab cerrado</div>
          <div class="b">No se atiende los domingos</div>
        </div>
      </div>`;
    return;
  }

  // Si no hay datos del periodo, "23 libres" seria una mentira con numeros.
  const cob = cobertura(fechas);
  if (cob.estado === 'fuera') {
    cont.innerHTML = `
      <div class="ficha ficha-todos">
        <h4>Todos los equipos</h4>
        <span class="g">${esc(rotulo)}</span>
        <div class="estado-box cerr">
          <div class="a">Sin datos de estas fechas</div>
          <div class="b">Vacío no significa libre: la web todavía no lee este periodo.</div>
        </div>
      </div>`;
    return;
  }

  const c = repartirEquipos(fechas);
  const plural = (n, uno, varios) => `${n === 1 ? uno : varios}`;

  const reservas = reservasDelPeriodo(fechas);
  const cuando = esDia ? 'este día' : 'esta semana';

  const items = reservas.map((v) => {
    const dia = esDia ? '' : `${diaCorto(desdeIso(v.iso).getDay())} `;
    return `<li>
      <span class="n">${esc(v.nombre)}${v.curso ? `<em>${esc(v.curso)}</em>` : ''}</span>
      <span class="h">${dia}${fmtHora(v.ini)}–${fmtHora(v.fin)}</span>
    </li>`;
  }).join('');

  const lista = reservas.length
    ? `<div class="sub">Reservados ${cuando}<span class="cn">${reservas.length}</span></div>
       <ul class="ahora-lista">${items}</ul>`
    : `<div class="sub">Reservados ${cuando}</div>
       <p class="vacio-tx">Ningún equipo tiene reservas ${cuando}.</p>`;

  cont.innerHTML = `
    <div class="ficha ficha-todos">
      <h4>Todos los equipos</h4>
      <span class="g">${esc(rotulo)}</span>
      <div class="cuentas">
        <div class="q libre"><b>${c.libres}</b><span>${plural(c.libres, 'libre', 'libres')}</span></div>
        <div class="q ocup"><b>${c.reservados}</b><span>${plural(c.reservados, 'reservado', 'reservados')}</span></div>
        <div class="q bloq"><b>${c.bloqueados}</b><span>${plural(c.bloqueados, 'bloqueado', 'bloqueados')}</span></div>
      </div>
      <p class="cuentas-nota">De los ${rs.length} equipos, según lo que tengan agendado ${cuando}.</p>
      ${lista}
    </div>`;
}
