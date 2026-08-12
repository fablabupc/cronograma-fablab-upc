/**
 * demo.js — Datos de ejemplo para previsualizar la web SIN el endpoint real.
 * Se activa solo con ?demo=1 en la URL. No forma parte del flujo de producción:
 * en cuanto js/datos.js tenga la URL del Apps Script, esto no se usa.
 *
 * Los bloques se colocan relativos a la semana actual para que la vista tenga
 * contenido cualquiera sea el día en que se abra.
 */
import { ahoraLima, aIso, sumarDias, lunesDe, desdeIso } from './util.js?v=12';

const CATALOGO = [
  ['Inducción Fab Lab', 'Ambientes', ['Aforo máximo 20 personas.', 'Reservar con 24 h de anticipación.']],
  ['Área de ensamblado', 'Ambientes', ['Dejar el área limpia al terminar.']],
  ['Mesas de trabajo', 'Ambientes', ['Uso compartido: coordinar con el staff.']],
  ['Sala de computadoras', 'Ambientes', ['No consumir alimentos.', 'Apagar los equipos al salir.']],
  ['Sala de reuniones', 'Ambientes', ['Capacidad 8 personas.']],
  ['Cortadora de vinil GS-24', 'CNC', ['Verificar el filo de la cuchilla antes de cortar.'], 'https://ejemplo-simulador.com/vinil'],
  ['Cortadora y grabadora láser Boss HP 3655', 'CNC', [
    'Prohibido cortar PVC, vinil clorado o materiales que liberen gases tóxicos.',
    'Nunca dejar la máquina sin supervisión mientras opera.',
    'Extractor encendido durante todo el corte.',
    'Conocer la ubicación del extintor y mantenerlo accesible.',
    'Limpiar la cama y retirar retazos al terminar.',
  ], 'https://ejemplo-simulador.com/laser'],
  ['Fresadora de sobremesa SRM-20', 'CNC', ['Requiere inducción previa.'], 'https://ejemplo-simulador.com/srm20'],
  ['Fresadora Pocket NC V2-10', 'CNC', ['Usar gafas de seguridad.'], 'https://ejemplo-simulador.com/pocketnc'],
  ['Fresadora ShopBot PRS Alpha 96', 'CNC', ['Requiere inducción previa.', 'Solo con supervisión del staff.'], 'https://ejemplo-simulador.com/shopbot'],
  ['Dobladora de acrílico ABM700-1300', 'Diseño', ['No exceder el espesor máximo de 10 mm.']],
  ['Horno Ney Vulcan', 'Diseño', ['No abrir el horno en caliente.']],
  ['Sacapruebas formato A2', 'Diseño', []],
  ['Drone DJI M210 RTK V2 / DJI M600 Pro', 'Drones', ['Uso solo en exteriores autorizados.']],
  ['Equipos de medición electrónica', 'Electronica', ['Devolver los instrumentos calibrados.']],
  ['Equipos de soldadura electrónica', 'Electronica', ['Extractor de humo encendido.']],
  ['Impresora 3D FDM - PLA & ABS', 'Impresión 3D', ['Retirar la pieza al terminar.']],
  ['Impresora 3D SLA - Resina', 'Impresión 3D', ['Usar guantes al manipular resina.', 'Post-curado obligatorio.']],
  ['Impresora de prendas y sublimación', 'Diseño de moda', ['Prendas 100% poliéster para sublimación.']],
  ['Brazo robótico KUKA KR60-3', 'Robótica', ['Perímetro de seguridad despejado.']],
  ['Robot NAO V6', 'Robótica', []],
  ['Robot omnidireccional Robotino', 'Robótica', []],
  ['Scanner 3D EinScan-SE - Plataforma', 'SCANNER 3D', ['Objeto máximo 200 mm.']],
];

function idDe(nombre) {
  return nombre.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function construirDemo() {
  const hoy = ahoraLima();
  const lunes = lunesDe(desdeIso(hoy.fecha));
  const d = (n) => aIso(sumarDias(lunes, n)); // 0=Lun … 5=Sáb

  const recursos = CATALOGO.map(([nombre, grupo, condiciones, simuladorUrl]) => ({
    id: idDe(nombre), nombre, grupo, condiciones, simuladorUrl: simuladorUrl ?? null,
  }));

  const R = (recurso, dia, iniMin, finMin, curso, alumno, carrera, docente) => ({
    recursoId: idDe(recurso), fecha: d(dia), iniMin, finMin, tipo: 'RESERVA',
    alumno, carrera, curso, docente, motivo: null,
  });
  const B = (recurso, dia, iniMin, finMin, motivo) => ({
    recursoId: idDe(recurso), fecha: d(dia), iniMin, finMin, tipo: 'BLOQUEO',
    alumno: null, carrera: null, curso: null, docente: null, motivo,
  });

  const laser = 'Cortadora y grabadora láser Boss HP 3655';
  const mesas = 'Mesas de trabajo';
  const induccion = 'Inducción Fab Lab';

  const bloques = [
    // Láser (equipo con más movimiento)
    R(laser, 0, 720, 960, 'Biomateriales', 'Lucía Fernández Rojas', 'Diseño Industrial', 'Christopher Córdova'),
    R(laser, 2, 660, 900, 'CAD/CAM', 'Jose Anglas Santiago', 'Diseño Industrial', 'Christopher Córdova'),
    R(laser, 3, 660, 900, 'CAD/CAM', 'Jose Anglas Santiago', 'Diseño Industrial', 'Christopher Córdova'),
    B(laser, 3, 1080, 1260, 'Limpieza profunda'),
    R(laser, 5, 780, 960, 'Prototipado', 'Andrea Salas Vega', 'Arquitectura', 'María Luna'),
    // Mesas de trabajo (recurso por defecto suele tener algo)
    R(mesas, 1, 840, 1020, 'Taller de maquetas', 'Diego Ramos Paz', 'Arquitectura', 'María Luna'),
    R(induccion, 1, 600, 720, 'Inducción general', 'Grupo 3', 'Varios', 'Staff Fab Lab'),
    B('Fresadora Pocket NC V2-10', 2, 540, 1260, 'Mantenimiento programado'),
  ];

  return {
    generado: new Date().toISOString(),
    ventana: { desde: d(-1), hasta: d(30) },
    recursos,
    bloques,
  };
}

export function demoActivo() {
  return new URLSearchParams(location.search).has('demo');
}
