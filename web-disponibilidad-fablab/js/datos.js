/**
 * datos.js — Lectura del endpoint de Apps Script, caché en localStorage y
 * normalización tolerante a datos sucios.
 *
 * Una fila mala NUNCA rompe el render: se descarta y se reporta en consola.
 */
import { APERTURA_MIN, CIERRE_MIN } from './util.js?v=15';

/**
 * URL del Web App de Apps Script (termina en /exec). Se obtiene al desplegar el
 * script (paso 2 del blueprint) y se pega aquí. Es un endpoint público de solo
 * lectura que no devuelve datos personales: exponerlo no es un descuido.
 */
export const URL_API = 'https://script.google.com/macros/s/AKfycbz01RGwQ7n5cuuM7fk1hE2uO8Pm3aY8vn3BRLPNgwpCeqkjf0Woo1oYDFImRMD7_GQ/exec';

const CLAVE_CACHE = 'fablab:datos:v1';

/** Error tipificado para distinguir "sin caché" de otros fallos. */
export class ErrorDatos extends Error {
  constructor(tipo, causa) {
    super(tipo);
    this.tipo = tipo;        // 'sin-cache' | 'endpoint' | 'forma'
    this.causa = causa;
  }
}

/**
 * Carga los datos. Intenta la red; si falla, cae a la caché con aviso.
 * @returns {Promise<{datos:object, origen:'red'|'cache', generado:string, guardadoEn?:string}>}
 * @throws {ErrorDatos} si falla la red y no hay caché.
 */
export async function cargar() {
  try {
    // Modo demo (?demo=1): datos de ejemplo, sin tocar el endpoint real.
    const { demoActivo, construirDemo } = await import('./demo.js?v=15');
    if (demoActivo()) {
      const datos = normalizar(construirDemo());
      validarForma(datos);
      return { datos, origen: 'red', generado: datos.generado };
    }
    if (URL_API.startsWith('REEMPLAZAR')) {
      throw new ErrorDatos('endpoint', 'URL_API sin configurar');
    }
    const resp = await fetch(URL_API, { cache: 'no-store' });
    if (!resp.ok) throw new ErrorDatos('endpoint', `HTTP ${resp.status}`);
    const crudo = await resp.json();
    if (crudo && crudo.error) throw new ErrorDatos('endpoint', crudo.error);

    const datos = normalizar(crudo);
    validarForma(datos);
    guardarCache(datos);
    return { datos, origen: 'red', generado: datos.generado };
  } catch (e) {
    const cache = leerCache();
    if (cache) {
      console.warn('[datos] Fallo la red, usando caché:', e?.message ?? e);
      return {
        datos: cache.datos,
        origen: 'cache',
        generado: cache.datos.generado,
        guardadoEn: cache.guardadoEn,
      };
    }
    if (e instanceof ErrorDatos) throw e;
    throw new ErrorDatos('sin-cache', e);
  }
}

// ─── Normalización ──────────────────────────────────────────────────────────

/**
 * Convierte la respuesta cruda en la forma que consume la interfaz, descartando
 * bloques inválidos y bloques de recursos inexistentes. Los ids ya vienen del
 * script; aquí solo se validan y se limpian.
 */
function normalizar(crudo) {
  const recursos = Array.isArray(crudo?.recursos) ? crudo.recursos.map((r) => ({
    id: String(r.id ?? ''),
    nombre: String(r.nombre ?? '').trim(),
    grupo: String(r.grupo ?? 'Sin grupo').trim() || 'Sin grupo',
    condiciones: Array.isArray(r.condiciones)
      ? r.condiciones.map((c) => String(c).trim()).filter(Boolean) : [],
    simuladorUrl: typeof r.simuladorUrl === 'string' && /^https:\/\/\S+$/.test(r.simuladorUrl)
      ? r.simuladorUrl : null,
  })).filter((r) => r.id && r.nombre) : [];

  const validos = new Set(recursos.map((r) => r.id));

  let descartados = 0;
  const bloques = (Array.isArray(crudo?.bloques) ? crudo.bloques : []).filter((b) => {
    const ini = Number(b?.iniMin), fin = Number(b?.finMin);
    if (!b || !b.recursoId || !validos.has(b.recursoId)) { descartados++; return false; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(b.fecha ?? ''))) { descartados++; return false; }
    if (!Number.isFinite(ini) || !Number.isFinite(fin) || fin <= ini) { descartados++; return false; }
    if (fin <= APERTURA_MIN || ini >= CIERRE_MIN) { descartados++; return false; }
    return true;
  }).map((b) => ({
    recursoId: b.recursoId,
    fecha: b.fecha,
    iniMin: Number(b.iniMin),
    finMin: Number(b.finMin),
    tipo: String(b.tipo).toUpperCase() === 'BLOQUEO' ? 'BLOQUEO' : 'RESERVA',
    alumno: b.alumno ?? null,
    carrera: b.carrera ?? null,
    curso: b.curso ?? null,
    docente: b.docente ?? null,
    motivo: b.motivo ?? null,
  }));

  if (descartados) console.warn(`[datos] ${descartados} bloque(s) descartado(s) por datos inválidos.`);

  return {
    generado: String(crudo?.generado ?? new Date().toISOString()),
    ventana: crudo?.ventana ?? null,
    recursos,
    bloques,
  };
}

/** Verifica que la forma sea usable; lanza si no hay ni un recurso. */
function validarForma(datos) {
  if (!datos || !Array.isArray(datos.recursos) || datos.recursos.length === 0) {
    throw new ErrorDatos('forma', 'La respuesta no trae recursos.');
  }
}

// ─── Caché ──────────────────────────────────────────────────────────────────

function guardarCache(datos) {
  try {
    localStorage.setItem(CLAVE_CACHE, JSON.stringify({
      datos, guardadoEn: new Date().toISOString(),
    }));
  } catch (e) {
    console.warn('[datos] No se pudo escribir la caché:', e?.message ?? e);
  }
}

function leerCache() {
  try {
    const bruto = localStorage.getItem(CLAVE_CACHE);
    if (!bruto) return null;
    const obj = JSON.parse(bruto);
    if (!obj?.datos?.recursos?.length) return null;
    return obj;
  } catch {
    return null;
  }
}
