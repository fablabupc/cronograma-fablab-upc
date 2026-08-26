/**
 * cobertura.js — ¿Los datos que tenemos cubren lo que se está mirando?
 *
 * POR QUÉ EXISTE ESTE MÓDULO
 * El endpoint no devuelve toda la hoja: recorta a una ventana de días
 * alrededor de hoy (ver apps-script/ApiPublica.gs). Fuera de esa ventana el
 * calendario se dibujaba vacío — y **vacío y libre se ven exactamente igual**.
 * Un alumno leía "libre toda la semana", venía al laboratorio, y la máquina
 * estaba tomada. No es un fallo cosmético: es información falsa.
 *
 * La API ya dice cuál es su rango en `ventana: {desde, hasta}` y datos.js ya lo
 * guarda. Hasta el 2026-08-24 nadie lo leía. Esto lo lee.
 */
import { estado } from './estado.js?v=22';
import { fmtFechaLarga, esc } from './util.js?v=22';

/**
 * Compara las fechas visibles contra la ventana que entregó la API.
 *
 * @param {string[]} isos Fechas 'AAAA-MM-DD' que la vista está pintando.
 * @returns {{estado:'ok'|'parcial'|'fuera', lado:'antes'|'despues'|null,
 *            desde:string, hasta:string}}
 *   'ok'      → todo lo visible está dentro de la ventana.
 *   'parcial' → parte sí y parte no.
 *   'fuera'   → nada de lo visible está cubierto.
 */
export function cobertura(isos) {
  const v = estado.datos?.ventana;
  // Sin ventana declarada no se puede afirmar nada, y un aviso falso es peor
  // que ninguno: se calla. (La hoja vieja o un endpoint futuro pueden no traerla.)
  if (!v?.desde || !v?.hasta || !isos.length) {
    return { estado: 'ok', lado: null, desde: '', hasta: '' };
  }
  const dentro = isos.filter((d) => d >= v.desde && d <= v.hasta).length;
  if (dentro === isos.length) return { estado: 'ok', lado: null, desde: v.desde, hasta: v.hasta };

  // De qué lado se sale: manda el primer día visible que quede fuera.
  const lado = isos.some((d) => d > v.hasta) ? 'despues' : 'antes';
  return {
    estado: dentro === 0 ? 'fuera' : 'parcial',
    lado, desde: v.desde, hasta: v.hasta,
  };
}

/**
 * Bloque que SUSTITUYE a la rejilla cuando no hay ni un dato que mostrar.
 * Sustituye y no acompaña: dejar las columnas vacías debajo es justo lo que
 * engaña. Reusa .aviso-c, el mismo cajón del error de carga.
 */
export function htmlSinDatos(cob) {
  const esDespues = cob.lado === 'despues';
  const limite = fmtFechaLarga(esDespues ? cob.hasta : cob.desde);
  return `
    <div class="aviso-c sin-datos">
      <div class="em" aria-hidden="true">🗓️</div>
      <h3>Sin datos de estas fechas</h3>
      <p><strong>Vacío aquí no significa libre.</strong> Esta web lee las reservas
      ${esDespues ? 'hasta el' : 'desde el'} <strong>${esc(limite)}</strong>;
      ${esDespues
        ? 'más allá de esa fecha todavía no sabe qué hay agendado, aunque la hoja del laboratorio sí lo tenga.'
        : 'antes de esa fecha no conserva el historial.'}</p>
      <p class="fina">Para consultar estas fechas, escribe al Fab Lab.</p>
    </div>`;
}

/**
 * Franja para cuando solo PARTE de lo visible se sale. Aquí no se sustituye la
 * rejilla: hay días con datos buenos y esconderlos sería peor que el problema.
 */
export function htmlFranjaParcial(cob) {
  const esDespues = cob.lado === 'despues';
  const limite = fmtFechaLarga(esDespues ? cob.hasta : cob.desde);
  return `
    <div class="franja-cob">
      <span class="i" aria-hidden="true">🗓️</span>
      <span>Los días ${esDespues ? 'posteriores' : 'anteriores'} al
      <strong>${esc(limite)}</strong> no tienen datos todavía:
      ahí vacío no significa libre.</span>
    </div>`;
}
