/**
 * recursos.js — Panel lateral en acordeón, ficha del recurso y botón del
 * simulador. El estado en vivo (libre/ocupado/bloqueado/cerrado) se calcula
 * contra la hora de Lima.
 */
import { estado, recursos, recursoActivo, estadoRecurso, seleccionarRecurso } from './estado.js?v=15';
import { normalizar, fmtHora, esc } from './util.js?v=15';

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
    <div class="lista" role="tree" aria-label="Recursos por grupo"></div>`;

  const input = cont.querySelector('#buscar');
  input.value = estado.busqueda;
  input.addEventListener('input', () => {
    estado.busqueda = input.value;
    refrescarLista(cont);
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

// ─── Ficha del recurso ──────────────────────────────────────────────────────

// Preferencia de apertura del acordeón de condiciones. null = usar el valor por
// defecto según el tamaño de pantalla (abierto en escritorio, cerrado en celular);
// una vez que el usuario lo abre o cierra a mano, se respeta hasta cambiar de recurso.
let condPref = null;
let condRecurso = null;
const esMovil = () => window.matchMedia('(max-width:900px)').matches;

export function renderFicha(cont) {
  const r = recursoActivo();
  if (!r) { cont.innerHTML = ''; return; }
  const est = estadoRecurso(r.id);
  const e = textoEstado(est);

  const detalleEstado = {
    libre: 'Disponible ahora',
    ocupado: est.hasta != null ? `Se libera a las ${fmtHora(est.hasta)}` : 'Ocupado',
    bloqueado: est.motivo || 'No disponible',
    cerrado: 'Fuera del horario de operación',
  }[est.estado];

  if (r.id !== condRecurso) { condPref = null; condRecurso = r.id; }
  const condAbierta = condPref !== null ? condPref : !esMovil();

  const condiciones = r.condiciones.length
    ? `<details class="cond-acc"${condAbierta ? ' open' : ''}>
         <summary class="cond-t"><span class="chev" aria-hidden="true">▶</span>Condiciones de uso</summary>
         <ul class="cond">${r.condiciones.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
       </details>`
    : '';

  const simulador = r.simuladorUrl
    ? `<a class="sim" href="${esc(r.simuladorUrl)}" target="_blank" rel="noopener noreferrer"
          aria-label="Simula el tiempo de uso. Se abre en otra pestaña.">
         <span aria-hidden="true">↗</span>
         <span>Simula el tiempo de uso</span>
         <span class="ar" aria-hidden="true">›</span>
       </a>`
    : '';

  // Marco de la foto. Si el equipo no está en CON_FOTO, la misma caja muestra
  // el icono del grupo — la ficha no cambia de forma.
  const foto = CON_FOTO.has(r.id)
    ? `<div class="foto"><img src="assets/equipos/${esc(r.id)}.webp" alt="${esc(r.nombre)}"
         loading="lazy" decoding="async"><span class="ph" aria-hidden="true">${svg(iconoDe(r.grupo))}</span></div>`
    : `<div class="foto sin"><span class="ph" aria-hidden="true">${svg(iconoDe(r.grupo))}</span></div>`;

  cont.innerHTML = `
    <div class="ficha">
      ${foto}
      <h4>${esc(r.nombre)}</h4>
      <span class="g">${esc(r.grupo)}</span>
      <div class="estado-box ${e.cls}">
        <div class="a">${esc(estadoTitulo(est.estado))}</div>
        <div class="b">${esc(detalleEstado)}</div>
      </div>
      ${condiciones}
      ${simulador}
    </div>`;

  // Si la foto no carga (archivo movido, red caída), la caja cae al icono en
  // vez de dejar un hueco roto.
  const img = cont.querySelector('.foto img');
  if (img) img.addEventListener('error', () => img.closest('.foto').classList.add('sin'));

  const det = cont.querySelector('.cond-acc');
  if (det) det.addEventListener('toggle', () => { condPref = det.open; });
}

function estadoTitulo(estado) {
  return { libre: 'Libre ahora', ocupado: 'Ocupado ahora', bloqueado: 'Bloqueado', cerrado: 'Cerrado' }[estado];
}
