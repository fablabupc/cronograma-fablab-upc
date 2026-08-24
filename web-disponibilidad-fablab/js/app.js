/**
 * app.js — Punto de entrada. Orquesta carga → estado → render, gestiona los
 * estados de interfaz, el polling cada 60 s y el estado en la URL.
 */
import { estado, suscribir, emitir, normalizarSeleccion, esTodos } from './estado.js?v=21';
import { cargar } from './datos.js?v=21';
import { renderPanel, renderEquipo, renderResumenLab } from './recursos.js?v=21';
import { renderSemana } from './semana.js?v=21';
import { renderMes } from './mes.js?v=21';
import { renderDetalle } from './detalle-dia.js?v=21';
import { renderTodos } from './todos.js?v=21';
import { haceCuanto } from './util.js?v=21';

const $ = (id) => document.getElementById(id);
let primeraCargaHecha = false;

// ─── Render principal ──────────────────────────────────────────────────────

function render() {
  actualizarTS();
  actualizarBanner();

  if (!estado.datos) {
    if (estado.fase === 'error') pintarError();
    else pintarEsqueleto();
    return;
  }

  renderPanel($('lateral'));
  if (esTodos()) {
    // Sin equipo seleccionado: el panel del equipo no aplica, y la columna
    // derecha pasa del detalle de un día al pulso del laboratorio.
    renderTodos($('calendario'));
    renderResumenLab($('detalle'));
  } else {
    (estado.vista === 'mes' ? renderMes : renderSemana)($('calendario'));
    renderDetalle($('detalle'));
  }
  renderEquipo($('equipo'));
  notaHojaVacia();
  escribirURL();
}

// ─── Timestamp y botón de recarga ──────────────────────────────────────────

function actualizarTS() {
  const ts = $('ts');
  if (estado.actualizando && !estado.datos) { ts.innerHTML = ''; return; }
  if (estado.actualizando) {
    ts.className = 'ts actualizando';
    ts.innerHTML = '<span class="pt"></span>Actualizando…';
    return;
  }
  if (!estado.datos) { ts.innerHTML = ''; return; }

  const viejo = estado.origen === 'cache';
  const cuando = viejo
    ? (estado.guardadoEn ? haceCuanto(estado.guardadoEn) : '')
    : haceCuanto(estado.generado);
  ts.className = 'ts';
  ts.innerHTML = `<span class="pt ${viejo ? 'viejo' : ''}"></span>${viejo ? 'Datos guardados' : 'Actualizado'} ${cuando}
    <button class="btn-r" id="recargar" aria-label="Actualizar ahora" title="Actualizar ahora">⟳</button>`;
  $('recargar').addEventListener('click', () => recargar(true));
}

function actualizarBanner() {
  const b = $('banner');
  if (estado.datos && estado.origen === 'cache') {
    const hace = estado.guardadoEn ? ` (${haceCuanto(estado.guardadoEn)})` : '';
    b.innerHTML = `<div class="banner"><span class="i" aria-hidden="true">⚠</span>
      <div class="tx"><b>Sin conexión con la hoja</b>Mostrando los últimos datos guardados${hace}. Puede haber reservas nuevas.</div></div>`;
  } else {
    b.innerHTML = '';
  }
}

// ─── Estados sin datos ─────────────────────────────────────────────────────

function pintarEsqueleto() {
  $('lateral')._montado = false;
  $('lateral').innerHTML = '<div class="buscador"><div class="sk" style="height:36px"></div></div>'
    + Array.from({ length: 6 }, () => '<div class="sk sk-fila"></div>').join('');
  $('calendario').innerHTML = '<div class="sk sk-cal"></div>';
  $('equipo').innerHTML = '<div class="sk sk-linea" style="height:120px"></div>';
  $('detalle').innerHTML = '<div class="sk sk-linea" style="height:52px"></div>'
    + Array.from({ length: 4 }, () => '<div class="sk sk-linea"></div>').join('');
}

function pintarError() {
  $('lateral').innerHTML = '';
  $('detalle').innerHTML = '';
  $('equipo').innerHTML = '';
  $('calendario').innerHTML = `
    <div class="aviso-c">
      <div class="em" aria-hidden="true">📡</div>
      <h3>No pudimos cargar la disponibilidad</h3>
      <p>Revisa tu conexión e inténtalo de nuevo. Si el problema sigue, la hoja del laboratorio podría estar temporalmente fuera de línea.</p>
      <button class="btn" id="reintentar">Reintentar</button>
    </div>`;
  $('reintentar').addEventListener('click', () => recargar(false));
}

/** Nota cuando el endpoint responde bien pero no hay ninguna reserva. */
function notaHojaVacia() {
  const cal = $('calendario');
  const existente = document.getElementById('nota-vacio');
  if (estado.datos && estado.datos.bloques.length === 0) {
    if (!existente) {
      const n = document.createElement('div');
      n.id = 'nota-vacio';
      n.className = 'nota-vacio';
      n.textContent = 'No hay reservas registradas en este periodo. Todos los recursos figuran libres.';
      cal.appendChild(n);
    }
  } else if (existente) {
    existente.remove();
  }
}

// ─── Carga y polling ───────────────────────────────────────────────────────

async function recargar(silencioso) {
  estado.actualizando = true;
  if (!estado.datos) { estado.fase = 'inicial'; }
  actualizarTS();
  try {
    const r = await cargar();
    estado.datos = r.datos;
    estado.origen = r.origen;
    estado.generado = r.generado;
    estado.guardadoEn = r.guardadoEn ?? null;
    estado.fase = 'ok';
    if (!primeraCargaHecha) { normalizarSeleccion(); primeraCargaHecha = true; }
  } catch (e) {
    console.warn('[app] La carga falló:', e?.message ?? e);
    if (!estado.datos) estado.fase = 'error';
    // Con datos previos en pantalla, se conservan y el banner avisa.
  } finally {
    estado.actualizando = false;
    emitir();
  }
}

let intervalo = null;
function iniciarPolling() {
  detenerPolling();
  intervalo = setInterval(() => {
    if (document.visibilityState === 'visible') recargar(true);
  }, 60000);
}
function detenerPolling() { if (intervalo) clearInterval(intervalo); intervalo = null; }

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    recargar(true);          // carga inmediata al volver
    iniciarPolling();
  } else {
    detenerPolling();        // pausa mientras la pestaña está oculta
  }
});

// ─── Estado en la URL (fragmento) ──────────────────────────────────────────

function leerURL() {
  const h = new URLSearchParams(location.hash.slice(1));
  const rec = h.get('recurso');
  const fecha = h.get('fecha');
  const vista = h.get('vista');
  if (rec) estado.recursoId = rec;
  if (fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha)) estado.fecha = fecha;
  if (vista === 'semana' || vista === 'mes') estado.vista = vista;
  const vt = h.get('vistaTodos');
  if (vt === 'dia' || vt === 'semana') estado.vistaTodos = vt;
  if (h.get('soloOcupados') === '1') estado.soloOcupados = true;
}

function escribirURL() {
  if (!estado.recursoId || !estado.fecha) return;
  const h = esTodos()
    ? `#recurso=${encodeURIComponent(estado.recursoId)}&fecha=${estado.fecha}&vistaTodos=${estado.vistaTodos}${estado.soloOcupados ? '&soloOcupados=1' : ''}`
    : `#recurso=${encodeURIComponent(estado.recursoId)}&fecha=${estado.fecha}&vista=${estado.vista}`;
  if (h !== location.hash) history.replaceState(null, '', h);
}

// ─── Arranque ──────────────────────────────────────────────────────────────

leerURL();
suscribir(render);
render();                    // pinta el esqueleto de inmediato
recargar(false);             // primera carga real
iniciarPolling();
