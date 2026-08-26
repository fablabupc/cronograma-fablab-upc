/**
 * mes.js — Vista mensual de densidad. No muestra horas: su único trabajo es
 * "llévame rápido a un día futuro". Al tocar un día salta a su semana con el
 * día seleccionado y el detalle abierto.
 */
import { estado, ocupacionDia, cambiarVista, seleccionarFecha, emitir } from './estado.js?v=23';
import { ahoraLima, aIso, sumarDias, lunesDe, desdeIso, nombreMesAnio, rotuloSemana, esc } from './util.js?v=23';
import { cobertura, htmlSinDatos, htmlFranjaParcial } from './cobertura.js?v=23';

export function renderMes(cont) {
  const ancla = estado.mesAncla ?? desdeIso(estado.fecha);
  const y = ancla.getFullYear(), m = ancla.getMonth();
  const hoyIso = ahoraLima().fecha;

  const primero = new Date(y, m, 1);
  const ultimo = new Date(y, m + 1, 0);
  const inicio = lunesDe(primero);
  const fin = sumarDias(lunesDe(ultimo), 6);

  let celdas = '';
  for (let f = inicio; f <= fin; f = sumarDias(f, 1)) {
    celdas += celda(f, m, hoyIso);
  }

  // Solo los días DE ESTE MES cuentan para la cobertura: los de relleno de los
  // meses vecinos ya se pintan apagados y no afirman nada.
  const delMes = [];
  for (let f = primero; f <= ultimo; f = sumarDias(f, 1)) delMes.push(aIso(f));
  const cob = cobertura(delMes);

  cont.innerHTML = `
    <div class="cab">
      <button class="hoy" data-accion="hoy">Este mes</button>
      <div class="titulo">
        <button class="fl" data-accion="prev" aria-label="Mes anterior">‹</button>
        <h3>${esc(nombreMesAnio(ancla))}</h3>
        <button class="fl" data-accion="next" aria-label="Mes siguiente">›</button>
      </div>
      <div class="conm" role="tablist" aria-label="Vista del calendario">
        <button role="tab" aria-selected="false" data-accion="v-semana">Semana</button>
        <button class="on" role="tab" aria-selected="true" data-accion="v-mes">Mes</button>
      </div>
    </div>
    ${cob.estado === 'fuera' ? htmlSinDatos(cob) : `
    <div class="mes">
      ${cob.estado === 'parcial' ? htmlFranjaParcial(cob) : ''}
      <div class="dow"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span></div>
      <div class="dias">${celdas}</div>
      <div class="leyenda-est mes-ley">
        <span class="nota">El porcentaje es el nivel de uso de ese día, sobre las 12 h
        de operación (09:00 – 21:00).</span>
      </div>
    </div>`}`;

  cont.querySelectorAll('[data-accion]').forEach((el) => {
    el.addEventListener('click', () => manejar(el.dataset.accion, ancla));
  });
  cont.querySelectorAll('.dm[data-fecha]').forEach((el) => {
    el.addEventListener('click', () => {
      seleccionarFecha(el.dataset.fecha);  // fija semanaLunes
      cambiarVista('semana');
    });
  });
}

/**
 * La cara del día: número y porcentaje. Se pinta dos veces (ver estilos.css).
 * El "0 %" no se escribe: un mes tranquilo son veinte celdas repitiendo la
 * misma cifra sin aportar nada. La tarjeta vacía ya dice que no hay nada.
 */
function cara(num, pct) {
  const p = pct > 0 ? `<span class="pct">${pct}%</span>` : '';
  return `<span class="cara"><span class="num">${num}</span>${p}</span>`;
}

function celda(fecha, mesActual, hoyIso) {
  const iso = aIso(fecha);
  const num = fecha.getDate();

  if (fecha.getDay() === 0) {                 // domingo: cerrado
    return `<div class="dm dom" aria-hidden="true"><span class="cara"><span class="num">${num}</span></span></div>`;
  }
  if (fecha.getMonth() !== mesActual) {       // fuera del mes
    return `<div class="dm off" aria-hidden="true"><span class="cara"><span class="num">${num}</span></span></div>`;
  }

  const { pct, bloqueado } = ocupacionDia(estado.recursoId, iso);
  const cl = [
    'dm',
    bloqueado ? 'bl' : '',
    iso === estado.fecha ? 'act' : '',
    iso === hoyIso ? 'hoy' : '',
  ].filter(Boolean).join(' ');

  // La capa llena y la línea de nivel solo existen si hay algo que llenar:
  // al 0 % una línea pegada al borde inferior se lee como un subrayado suelto.
  const relleno = pct > 0
    ? `<span class="llena" aria-hidden="true">${cara(num, pct)}</span><span class="nivel" aria-hidden="true"></span>`
    : '';

  return `<button class="${cl}" data-fecha="${iso}" style="--llen:${pct}%"
      aria-pressed="${iso === estado.fecha}"
      aria-label="${num}, ${pct}% ocupado. Ver la semana.">${cara(num, pct)}${relleno}</button>`;
}

function manejar(accion, ancla) {
  switch (accion) {
    case 'prev': estado.mesAncla = new Date(ancla.getFullYear(), ancla.getMonth() - 1, 1); emitir(); break;
    case 'next': estado.mesAncla = new Date(ancla.getFullYear(), ancla.getMonth() + 1, 1); emitir(); break;
    case 'hoy': estado.mesAncla = desdeIso(ahoraLima().fecha); emitir(); break;
    case 'v-semana': cambiarVista('semana'); break;
    case 'v-mes': cambiarVista('mes'); break;
  }
}
