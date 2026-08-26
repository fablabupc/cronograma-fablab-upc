/**
 * semana.js — Rejilla semanal: retícula de horas al fondo y una tarjeta
 * translúcida por día (lunes a sábado; el domingo no existe en la rejilla).
 * Un solo componente: en celular solo cambia el alto por custom property y el
 * rótulo de los bloques se oculta por container query.
 */
import { estado, tramosDia, cambiarVista, seleccionarFecha, emitir } from './estado.js?v=22';
import { APERTURA_MIN, ahoraLima, aIso, sumarDias, lunesDe, desdeIso, diaCorto, fmtHora, fmtRangoSemana, rotuloSemana, esc } from './util.js?v=22';
import { cobertura, htmlSinDatos, htmlFranjaParcial } from './cobertura.js?v=22';

// Trece rótulos para doce franjas: los doce primeros marcan el inicio de cada
// hora y el último marca el CIERRE, en el borde inferior de la tarjeta. Sin él
// la rejilla se quedaba muda justo donde termina la jornada.
const HORAS = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00',
  '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00'];

export function renderSemana(cont) {
  const lunes = estado.semanaLunes ?? lunesDe(desdeIso(estado.fecha));
  const ahora = ahoraLima();
  const dias = Array.from({ length: 6 }, (_, i) => sumarDias(lunes, i)); // Lun..Sáb

  const cabHead = dias.map((f) => {
    const iso = aIso(f);
    const act = iso === estado.fecha ? ' act' : '';
    return `<div class="${act}">
      <div class="dl">${diaCorto(f.getDay())}</div>
      <div class="dn">${f.getDate()}</div>
    </div>`;
  }).join('');

  const eje = `<div class="ejeh">${HORAS.map((h) => `<span>${h}</span>`).join('')}</div>`;
  const tarjetas = dias.map((f) => tarjetaDia(f, ahora)).join('');

  // ¿Tenemos datos de esta semana? Si no, la rejilla miente: seis columnas
  // vacías se leen como "libre toda la semana". Ver cobertura.js.
  const cob = cobertura(dias.map(aIso));

  cont.innerHTML = `
    <div class="cab">
      <button class="hoy" data-accion="hoy">Esta semana</button>
      <div class="titulo">
        <button class="fl" data-accion="prev" aria-label="Semana anterior">‹</button>
        <h3>${esc(rotuloSemana(lunes))}<em>${esc(fmtRangoSemana(lunes))}</em></h3>
        <button class="fl" data-accion="next" aria-label="Semana siguiente">›</button>
      </div>
      <div class="conm" role="tablist" aria-label="Vista del calendario">
        <button class="on" role="tab" aria-selected="true" data-accion="v-semana">Semana</button>
        <button role="tab" aria-selected="false" data-accion="v-mes">Mes</button>
      </div>
    </div>
    ${cob.estado === 'fuera' ? htmlSinDatos(cob) : `
    <div class="sem">
      ${cob.estado === 'parcial' ? htmlFranjaParcial(cob) : ''}
      <div class="sem-head"><div></div>${cabHead}</div>
      <div class="sem-body">${eje}${tarjetas}</div>
      <div class="leyenda-est">
        <span><i class="k-libre"></i>Libre</span>
        <span><i class="k-reserv"></i>Reservado</span>
        <span><i class="k-bloq"></i>Bloqueado</span>
        <span><i class="k-ahora"></i>Ahora</span>
      </div>
    </div>`}`;

  cont.querySelectorAll('[data-accion]').forEach((el) => {
    el.addEventListener('click', () => manejar(el.dataset.accion, lunes));
  });
  cont.querySelectorAll('.dia').forEach((el) => {
    el.addEventListener('click', () => seleccionarFecha(el.dataset.fecha));
  });
}

function tarjetaDia(fecha, ahora) {
  const iso = aIso(fecha);
  const act = iso === estado.fecha ? ' act' : '';
  const tramos = tramosDia(estado.recursoId, iso);

  const blks = tramos.map((t) => {
    const fila = `${t.iniMin - APERTURA_MIN + 1}/${t.finMin - APERTURA_MIN + 1}`;
    if (t.estado === 'libre') {
      return `<div class="blk l" style="grid-row:${fila}">
        <div class="bt">Libre</div><div class="bc">${fmtHora(t.iniMin)} – ${fmtHora(t.finMin)}</div></div>`;
    }
    const cls = t.estado === 'bloqueado' ? 'b' : 'o';
    const sub = t.estado === 'bloqueado'
      ? (t.bloque?.motivo || 'Bloqueado')
      : (t.bloque?.curso || 'Reservado');
    return `<div class="blk ${cls}" style="grid-row:${fila}">
      <div class="bt">${fmtHora(t.iniMin)} – ${fmtHora(t.finMin)}</div>
      <div class="bc">${esc(sub)}</div></div>`;
  }).join('');

  // Línea "ahora" solo en el día actual y dentro del horario.
  let ahoraL = '';
  if (iso === ahora.fecha && ahora.minutos >= APERTURA_MIN && ahora.minutos < 1260) {
    const top = ((ahora.minutos - APERTURA_MIN) / 720) * 100;
    ahoraL = `<div class="ahora-l" style="top:${top.toFixed(2)}%"></div>`;
  }

  return `<button class="dia${act}" data-fecha="${iso}" aria-pressed="${iso === estado.fecha}"
      aria-label="${esc(etiquetaDia(fecha, tramos))}">${blks}${ahoraL}</button>`;
}

/** Texto para lectores de pantalla: la rejilla no tiene texto legible. */
function etiquetaDia(fecha, tramos) {
  const cab = `${['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][fecha.getDay()]} ${fecha.getDate()}`;
  const ocupados = tramos.filter((t) => t.estado !== 'libre');
  if (ocupados.length === 0) return `${cab}: libre todo el día. Ver detalle.`;
  const partes = ocupados.map((t) =>
    `${t.estado === 'bloqueado' ? 'bloqueado' : 'ocupado'} de ${fmtHora(t.iniMin)} a ${fmtHora(t.finMin)}`);
  return `${cab}: ${partes.join('; ')}. Ver detalle.`;
}

function manejar(accion, lunes) {
  switch (accion) {
    case 'prev': avanzarSemana(lunes, -7); break;
    case 'next': avanzarSemana(lunes, 7); break;
    case 'hoy': {
      const hoy = ahoraLima();
      estado.semanaLunes = lunesDe(desdeIso(hoy.fecha));
      if (hoy.dia !== 0) estado.fecha = hoy.fecha;
      emitir();
      break;
    }
    case 'v-mes': cambiarVista('mes'); break;
    case 'v-semana': cambiarVista('semana'); break;
  }
}

function avanzarSemana(lunes, dias) {
  estado.semanaLunes = sumarDias(lunes, dias);
  emitir();
}
