# Web de Disponibilidad — Fab Lab UPC Monterrico — Blueprint

**Fecha:** 2026-08-05
**Pista:** Software
**Arquetipo:** Herramienta de consulta / dashboard público (solo lectura)
**Para:** Fab Lab UPC Monterrico
**Responsable:** Jose Anglas Santiago
**Versión:** 1.3 — sistema visual definido: paleta verificada, lateral en acordeón, semana con tarjeta por día, detalle en riel de tiempo

> **Cómo usar este documento.** Es autocontenido. Una sesión de Claude sin ningún
> contexto previo debe poder construir el proyecto entero siguiendo la **sección 9**
> sin preguntar nada. Todo lo marcado `{verificar}` requiere un dato del mundo real
> antes de darse por cerrado; están listados juntos en la sección 14.
>
> **Archivo acompañante obligatorio:** `2026-08-05_fablab_mockup-web-disponibilidad.html`,
> en la misma carpeta. Es la **especificación visual ejecutable** — no una ilustración.
> Contiene el CSS real de la paleta, la retícula semanal, las tarjetas-día, el riel de
> tiempo y el acordeón, ya resueltos y con los contrastes verificados. **Léelo antes
> del paso 11 y copia de ahí, no reinventes los estilos.** Lo único que se descarta
> de ese archivo son los datos escritos a mano, que se reemplazan por el JSON del
> endpoint.
>
> **Lo que este documento NO puede hacer por sí solo:** el paso 2 exige acceso a la
> cuenta de Google dueña de la hoja. Claude escribe el archivo `.gs`, pero **desplegar
> el Apps Script y obtener la URL `/exec` lo hace Jose a mano.** Sin esa URL, los
> pasos 3 en adelante no tienen datos.

---

## 1. Qué es y para qué

El Fab Lab UPC Monterrico administra 23 ambientes y equipos que los alumnos usan
para proyectos de curso. Hoy existe un sistema de reservas construido sobre Google
Sheets + Google Apps Script: el alumno solicita, el docente aprueba, y todo queda
registrado en una hoja llamada **Reservas FabLab**. Ese sistema funciona y **no se
toca**.

El problema no es reservar: es **saber si algo está libre antes de pedirlo**. Hoy
un alumno que quiere usar la cortadora láser el jueves no tiene forma de verlo. Le
escribe al docente, el docente pregunta al laboratorio, y la respuesta llega horas
después. Se pierde tiempo de todos en una pregunta que un calendario responde solo.

Este proyecto construye la **cara pública de solo lectura** de ese sistema: una web
estática que lee las reservas ya existentes y las dibuja en un calendario, sin
login, sin capacitación y desde el celular. **No reserva nada.** El flujo alumno →
docente → laboratorio se mantiene exactamente igual; la web solo lo alimenta con
información.

**Usuarios:**

| Tipo de usuario | Qué hace en el sistema |
|-----------------|------------------------|
| **Alumno UPC** (principal) | Consulta desde el celular si un equipo está libre en una fecha, lee las condiciones de uso, y con eso le pide al docente que reserve. Nunca escribe nada. |
| **Docente** | Mismo uso que el alumno, para confirmar disponibilidad antes de aprobar una solicitud. |
| **Staff del Fab Lab** | No usa esta web para trabajar. Mantiene la hoja de Google Sheets, que es la única interfaz de escritura del sistema. Registra bloqueos de mantenimiento como filas de la hoja. |

**La acción principal:** *seleccionar un recurso y ver, en un calendario, qué días
y horas está ocupado.* Es lo que se construye primero y lo que mejor tiene que
funcionar.

**Criterio de terminado:** un alumno abre la URL en su celular, toca "Cortadora y
grabadora láser Boss HP 3655", elige el jueves en el calendario, y ve en pantalla
la franja horaria ocupada, la franja libre, y las condiciones de uso del equipo —
sin instalar nada, sin registrarse, y en menos de 2 segundos sobre 4G.

---

## 2. Alcance

**Entra:**

- Sitio de **una sola pantalla**, estático, responsive mobile-first, desplegado en Vercel.
- **Panel de recursos**: los 23 recursos agrupados por su campo `GRUPO`, cada uno con un indicador de estado en vivo (libre / ocupado / bloqueado) calculado contra la hora actual de Lima.
- **Calendario de tres niveles** con conmutador semana / mes:
  - **Vista semanal** (por defecto): rejilla de horas (filas, 09:00–21:00) por días (columnas, lunes a sábado). Bloques a escala, **sin texto**. Es un mapa de densidad.
  - **Vista mensual**: rejilla del mes; cada día lleva una barra de densidad de cuatro tramos. Sirve para ubicar un día futuro, no para leer horas.
- **Detalle del día**: franja de resumen (horas libres, ocupadas y bloqueadas, más la próxima ventana libre) sobre una **lista cronológica de filas de altura uniforme** con alumno, carrera, curso y docente. **Sin altura proporcional** — la proporción ya la da la rejilla semanal.
- **Ficha del recurso**: nombre, grupo y condiciones de uso, leídas de la hoja.
- **Botón de simulador de uso**: enlace a una herramienta externa ya existente, que aparece solo en los recursos cuya fila de la hoja trae una URL.
- **Filtros**: por grupo y búsqueda de texto sobre el nombre del recurso.
- **Endpoint Apps Script** que expone solo los campos públicos en JSON, con la hoja maestra privada.
- **Estados de interfaz explícitos**: cargando, datos en caché desactualizados, error de conexión, sin datos, fuera de horario, domingo cerrado.
- **Documentación**: manual de mantenimiento de la hoja (1 página) y guía de despliegue.

**No entra (v1):**

- **Reservar, cancelar o modificar** desde la web. Ya existe el sistema Apps Script que lo hace; duplicarlo sería construir dos fuentes de verdad.
- **Login o cuentas.** El sitio es público y anónimo. Los datos expuestos ya están filtrados para que eso sea aceptable.
- **Backend propio o base de datos.** Google Sheets ya cumple ambas funciones.
- **Notificaciones** de liberación o recordatorio. Requiere identidad del usuario, lo que obliga a login.
- **Historial o estadísticas de uso.** El dato existe en la hoja; graficarlo es otro proyecto con otro usuario (el staff, no el alumno).
- **App móvil nativa.** Es una web responsive; se instala como acceso directo si se desea.
- **Conteo de unidades** dentro de un recurso multi-unidad. Bloque único: reservado = ocupado por completo.
- **Construir el simulador de uso.** La web solo enlaza a una herramienta externa que ya existe. Simular trayectorias o G-code es un proyecto propio, con backend, y no cabe aquí.
- **Multiidioma.** Solo español.
- **Vista de "incidentes".** Bajo ninguna circunstancia. Ver sección 13.

---

## 3. Stack

| Capa | Elección | Por qué |
|------|----------|---------|
| Framework | **Ninguno.** HTML + CSS + JavaScript vanilla (ES2022, módulos nativos) | No hay estado compartido complejo, ni rutas, ni usuarios. Es un renderizador de una tabla. React costaría ~45 KB para dibujar divs y dejaría un `package.json` que en dos años no compila. Vanilla no caduca. |
| Lenguaje | **JavaScript** con JSDoc para tipos | TypeScript exigiría un paso de build. El objetivo es que el repo se pueda editar y desplegar sin instalar nada. JSDoc da autocompletado en el editor sin compilar. |
| Estilos | **CSS moderno** en un solo archivo: custom properties, grid, container queries | Sin Tailwind: Tailwind sin build significa el CDN, y el CDN es una dependencia crítica de render prohibida por las reglas del proyecto. |
| Componentes | Ninguno. Funciones que devuelven nodos del DOM | 4 zonas de interfaz no justifican una librería. |
| Datos | **Google Sheets** (existente) leída vía **Google Apps Script Web App** que devuelve JSON filtrado | La hoja es la única fuente de verdad y ya está en producción. El Apps Script es el filtro de privacidad — ver sección 5. |
| Caché | **`localStorage`** del navegador | Permite la degradación explícita: si el endpoint no responde, se pinta el último dato bueno con aviso. |
| Build | **Ninguno.** No hay `npm install`, no hay `package.json` | Se abre `index.html` en el navegador y funciona. |
| Despliegue | **Vercel**, conectado al repositorio de GitHub | Cada `push` a `main` despliega. HTTPS y CDN global incluidos. |

**Qué NO se usa y por qué:**

- **Sin React, Vue, Svelte ni Astro.** Ver la fila "Framework". No agregar ninguno "para organizar mejor el código".
- **Sin Tailwind ni Bootstrap.** Regla 7 del proyecto: sin dependencias de CDN críticas para el render.
- **Sin librería de calendario** (FullCalendar, flatpickr). El calendario mensual son ~40 líneas de JavaScript con `Date`. Una librería de calendario pesa más que todo el resto del sitio junto.
- **Sin librería de fechas** (date-fns, dayjs, Luxon). Todo el cálculo horario usa `INI_MIN` / `FIN_MIN`, que la hoja ya entrega como enteros. No hay aritmética de fechas complicada que resolver.
- **Sin bundler** (Vite, esbuild, webpack). Los módulos ES nativos funcionan en todo navegador vigente.
- **Sin backend propio, sin base de datos, sin Firebase, sin WebSockets.** "Tiempo real" en este proyecto significa polling cada 60 s.

**Versiones:** no aplica — el proyecto no tiene dependencias. El único requisito es
un navegador con soporte de módulos ES, `fetch` y CSS grid: Chrome/Edge 90+,
Safari 15+, Firefox 90+. Cubre el parque de celulares de la universidad con holgura.

---

## 4. Estructura de carpetas

```
web-disponibilidad-fablab/
├── index.html              # Única página. Estructura semántica de las 4 zonas.
├── css/
│   └── estilos.css         # Todo el CSS. Custom properties arriba del archivo.
├── js/
│   ├── app.js              # Punto de entrada. Orquesta: carga → estado → render.
│   ├── datos.js            # fetch del endpoint, caché en localStorage, normalización.
│   ├── estado.js           # Estado en memoria: recurso, fecha y vista activos.
│   ├── semana.js           # Rejilla semanal: 720 filas × 6 columnas, sin texto.
│   ├── mes.js              # Vista mensual de densidad + conmutador semana/mes.
│   ├── detalle-dia.js      # Resumen del día + lista cronológica de tramos.
│   ├── recursos.js         # Panel lateral, ficha del recurso y botón del simulador.
│   └── util.js             # Hora de Lima, formateo, normalización de texto.
├── assets/
│   └── iconos.svg          # Sprite SVG de íconos por grupo. Inline, sin peticiones.
├── apps-script/
│   └── Codigo.gs           # El doGet que se pega en el editor de Apps Script.
│                           # Vive en el repo por trazabilidad; no se despliega con la web.
├── docs/
│   ├── 2026-08-05_fablab_manual-mantenimiento-hoja.md
│   └── 2026-08-05_fablab_guia-despliegue.md
├── CLAUDE.md               # Sección 15 de este blueprint.
└── README.md               # Qué es, URL de producción, cómo se actualiza.
```

Sin `package.json`, sin `node_modules`, sin `.env`. **Esto es intencional.** No
agregarlos.

---

## 5. Modelo de datos

No hay base de datos propia. La fuente es el archivo de Google Sheets **"Reservas
FabLab"**, ya en producción, con 9 pestañas. La web solo lee dos de ellas, y nunca
en forma directa: siempre a través del Apps Script que filtra.

### 5.1 El problema que resuelve esta arquitectura

La hoja maestra contiene, en la pestaña `RESERVAS`, las columnas `EMAIL_DOCENTE` y
`CORREO_ALUMNO` con correos institucionales reales, y en la pestaña `INCIDENTES`,
comentarios sobre la conducta de alumnos nominalmente identificados.

Leer la hoja con el método habitual (`gviz` o "Publicar en la web") exige compartir
el **documento completo** como "cualquiera con el enlace". Eso publicaría los
correos y los incidentes en internet abierto e indexable. Son datos personales bajo
la **Ley N° 29733 de Protección de Datos Personales** del Perú.

**Por eso el acceso va por Apps Script y no por gviz.** El script corre con los
permisos del dueño de la hoja, lee las pestañas que necesita, descarta las columnas
sensibles y devuelve solo lo público. **La hoja nunca se comparte.** Es la única de
las opciones evaluadas que hace imposible una filtración por accidente: aunque
alguien adivine el ID del documento, no puede leerlo.

### 5.2 Pestañas de origen

#### `RECURSOS` — 23 filas, el catálogo

| Columna | Tipo | Uso en la web |
|---------|------|---------------|
| `RECURSO` | texto | Nombre visible y clave de unión con `RESERVAS`. |
| `CONDICIONES` | texto multilínea (separador `\n`) | Ficha del recurso. Cada línea es un ítem de lista. |
| `GRUPO` | texto | Agrupación del panel lateral y filtro por categoría. |
| `SIMULADOR_URL` | texto (URL) o vacío | **Columna nueva.** Si trae una URL, la ficha muestra el botón "Simulador de uso". Si está vacía, el botón no existe. |

> **Por qué el simulador se controla con una columna y no con `GRUPO = "CNC"`.** Habilitarlo
> en un equipo nuevo pasa a ser pegar un enlace en una celda, sin tocar el repositorio. Además
> el grupo `CNC` de la hoja incluye la cortadora de vinil, que no necesita el mismo simulador
> que la ShopBot, y algún día la impresora SLA podría querer el suyo. Una URL por recurso
> resuelve los tres casos sin lógica condicional en el código.

Grupos presentes hoy — **se leen de la hoja, no se escriben en el código**:

| Grupo | Recursos |
|-------|----------|
| Ambientes | Inducción Fab Lab · Área de ensamblado · Mesas de trabajo · Sala de computadoras · Sala de reuniones |
| CNC | Cortadora de vinil GS-24 · Cortadora y grabadora láser Boss HP 3655 · Fresadora de sobremesa SRM-20 · Fresadora Pocket NC V2-10 · Fresadora ShopBot PRS Alpha 96 |
| Diseño | Dobladora de acrílico ABM700-1300 · Horno Ney Vulcan · Sacapruebas formato A2 |
| Drones | Drone DJI M210 RTK V2 / DJI M600 Pro |
| Electronica | Equipos de medición electrónica · Equipos de soldadura electrónica |
| Impresión 3D | Impresora 3D FDM - PLA & ABS · Impresora 3D SLA - Resina |
| Diseño de moda | Impresora de prendas y sublimación |
| Robótica | Brazo robótico KUKA KR60-3 · Robot NAO V6 · Robot omnidireccional Robotino |
| SCANNER 3D | Scanner 3D EinScan-SE - Plataforma |

> Esta tabla es **referencia de verificación**, no configuración. Si la hoja cambia,
> la web cambia sola. Agregar un recurso nuevo debe funcionar sin tocar el código.
>
> Nota: `Electronica` va sin tilde y `SCANNER 3D` en mayúsculas. La web muestra los
> grupos tal como vienen; conviene normalizarlos en la hoja, pero no es bloqueante.

#### `RESERVAS` — el calendario

| Columna | Tipo | ¿Se publica? | Uso |
|---------|------|--------------|-----|
| `ID` | número | No | Interno. |
| `CODIGO` | texto (`FAB-AAAAMMDD-NNN`) | No | Interno. |
| `FECHA` | fecha **o** texto `AAAA-MM-DD` | **Sí** | Día del bloque. Formato inconsistente: ver 5.4. |
| `RECURSO` | texto | **Sí** | Une con `RECURSOS.RECURSO`. |
| `HORA_INI` / `HORA_FIN` | hora | No | Redundante con los campos de minutos. |
| `INI_MIN` / `FIN_MIN` | entero | **Sí** | **Minutos desde medianoche.** 600 = 10:00, 1260 = 21:00. Es lo que posiciona los bloques. |
| `DOCENTE` | texto | **Sí** | Docente que reservó. |
| `EMAIL_DOCENTE` | correo | **NO — nunca** | |
| `ALUMNO` | texto | **Sí** | Sujeto a `MOSTRAR_NOMBRES`, ver 5.3. |
| `CORREO_ALUMNO` | correo | **NO — nunca** | |
| `CURSO` | texto | **Sí** | |
| `TIPO` | `RESERVA` \| `BLOQUEO` | **Sí** | Determina el color del bloque. |
| `ESTADO` | `CONFIRMADA` \| `CANCELADA` | **Sí** | Las canceladas se descartan en el script. |
| `CREADO` | fecha y hora | No | Interno. |
| `NOTAS` | texto | **No** | Contiene rastros de aprobación con correos. |
| `ACEPTA_CONDICIONES` | texto | **No** | Contiene correo y timestamp. |
| `CARRERA` | texto | **Sí** | |

#### Pestañas que la web **no lee jamás**

`INCIDENTES`, `DOCENTES`, `STAFF`, `CURSOS`, `CARRERAS`, `MOTIVOS`, `HOLDS`.
Ninguna se consulta desde el script. Si una versión futura necesita una de ellas,
se evalúa primero qué datos personales contiene.

### 5.3 Contrato de datos — lo que el endpoint devuelve

```json
{
  "generado": "2026-08-05T14:32:11-05:00",
  "ventana": { "desde": "2026-07-29", "hasta": "2026-10-03" },
  "recursos": [
    {
      "id": "cortadora-y-grabadora-laser-boss-hp-3655",
      "nombre": "CORTADORA Y GRABADORA LÁSER BOSS HP 3655",
      "grupo": "CNC",
      "condiciones": [
        "Prohibido cortar PVC, vinil clorado o materiales que liberen gases tóxicos.",
        "Nunca dejar la máquina sin supervisión mientras opera.",
        "Extractor encendido durante todo el corte."
      ],
      "simuladorUrl": "https://ejemplo-simulador.com/laser"
    }
  ],
  "bloques": [
    {
      "recursoId": "mesas-de-trabajo",
      "fecha": "2026-08-05",
      "iniMin": 840,
      "finMin": 1020,
      "tipo": "RESERVA",
      "alumno": "Jose Anglas Santiago",
      "carrera": "DISEÑO INDUSTRIAL",
      "curso": "CAD/CAM",
      "docente": "fablabupc2019",
      "motivo": null
    }
  ]
}
```

Reglas del contrato:

- `recursoId` es el nombre normalizado (minúsculas, sin tildes, guiones). Se genera igual en el script y en el cliente, para que la unión nunca dependa de mayúsculas o espacios.
- Solo se incluyen bloques con `ESTADO = CONFIRMADA`. Las canceladas no existen para la web.
- **Ventana temporal:** desde 7 días antes de hoy hasta 60 días después. Limita el tamaño de la respuesta y evita que la web crezca con el historial.
- Para `TIPO = BLOQUEO`, los campos `alumno`, `carrera` y `curso` van en `null` y se llena `motivo` con el valor de la pestaña `MOTIVOS`.
- `simuladorUrl` es `null` cuando la celda está vacía. El script solo acepta URLs que empiecen con `https://`: cualquier otra cosa se descarta a `null`, para que un texto mal pegado en la hoja no genere un enlace roto ni un `javascript:` inyectado.
- El JSON no contiene ningún correo electrónico. Esto es verificable: buscar `@` en la respuesta del endpoint debe dar cero resultados.

### 5.4 Tolerancia a datos sucios

La hoja la editan personas, y ya tiene inconsistencias reales. El parser debe
sobrevivir a todas estas sin romper el render:

| Problema real observado | Cómo se maneja |
|---|---|
| `FECHA` a veces es texto `'2026-07-23'`, a veces objeto fecha | El script normaliza ambos a `AAAA-MM-DD` con `Utilities.formatDate` en `America/Lima`. |
| `GRUPO` con tildes y mayúsculas inconsistentes | Se muestra tal cual; la comparación usa la forma normalizada. |
| `CONDICIONES` con `\n ` (salto + espacio) | Se parte por `\n`, se recorta cada línea, se descartan las vacías. |
| Espacios sobrantes alrededor de un nombre de recurso | `trim()` en el script y normalización antes de unir. |
| `INI_MIN` ≥ `FIN_MIN`, o fuera del rango 540–1260 | Fila descartada, `console.warn` en el cliente. Nunca un error en pantalla. |
| Recurso en `RESERVAS` que no existe en `RECURSOS` | Bloque descartado, `console.warn`. |
| Fila incompleta (falta fecha, recurso u horas) | Descartada silenciosamente para el usuario, reportada en consola. |

Regla dura: **una fila mala nunca rompe el render.** Se descarta y el resto se
dibuja. Los descartes van a `console.warn`, jamás a la pantalla del alumno.

### 5.5 Código completo del Apps Script

> ### ⚠ Va en un proyecto de Apps Script SEPARADO, no en el de reservas
>
> **Corregido en la v1.3.2 tras verificarlo contra el proyecto real.** La versión
> anterior de este blueprint decía que se pegaba como archivo nuevo en el proyecto
> existente. **Eso rompe el sistema de reservas.**
>
> En Apps Script **todos los archivos `.gs` comparten un único ámbito global** — no
> son módulos aislados. Dos colisiones confirmadas contra el `Código.gs` en
> producción del Fab Lab:
>
> - El proyecto de reservas declara `const CACHE_SEG = 1;`. Este archivo declara
>   `var CACHE_SEG = 55;`. Redeclarar el mismo identificador es un **error de
>   sintaxis que tumba el proyecto entero**, no solo el archivo nuevo.
> - El proyecto de reservas **ya tiene un `doGet`** que sirve su `Index.html`. No
>   pueden coexistir dos.
>
> **Solución:** proyecto independiente en `script.google.com` → *Nuevo proyecto*.
> La hoja no pertenece a ningún script; cualquier número de proyectos puede leerla.
> Este código ya está escrito para eso: usa `SpreadsheetApp.openById(ID_HOJA)`, no
> `getActiveSpreadsheet()`, así que **no necesita estar vinculado a la hoja**.
>
> Beneficio adicional: cuotas de ejecución separadas. Si la web pública se satura,
> el sistema de reservas sigue funcionando.

Se pega en un **proyecto independiente** de Apps Script, creado desde
`script.google.com`. No se toca el proyecto de reservas.

```javascript
/**
 * API pública de solo lectura para la web de disponibilidad del Fab Lab UPC.
 * Devuelve JSON con los campos publicables. Nunca expone correos ni incidentes.
 */

// ─── Configuración ────────────────────────────────────────────────────────────

/** ID del archivo de Google Sheets "Reservas FabLab". */
var ID_HOJA = 'REEMPLAZAR_CON_EL_ID_DE_LA_HOJA';

/**
 * Cómo se muestra el nombre del alumno en la web pública.
 *  'completo'  → "Jose Anglas Santiago"
 *  'iniciales' → "J. Anglas S."
 *  'ninguno'   → null (no se publica)
 */
var MOSTRAR_NOMBRES = 'completo';

/** Ventana de datos devuelta, en días respecto de hoy. */
var DIAS_ATRAS = 7;
var DIAS_ADELANTE = 60;

var TZ = 'America/Lima';

// ─── Punto de entrada ─────────────────────────────────────────────────────────

function doGet() {
  try {
    var datos = construirRespuesta();
    return responder(datos);
  } catch (e) {
    return responder({ error: 'No se pudo leer la hoja', detalle: String(e) });
  }
}

function responder(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ─── Construcción de la respuesta ─────────────────────────────────────────────

function construirRespuesta() {
  var libro = SpreadsheetApp.openById(ID_HOJA);
  var hoy = new Date();
  var desde = sumarDias(hoy, -DIAS_ATRAS);
  var hasta = sumarDias(hoy, DIAS_ADELANTE);

  var recursos = leerRecursos(libro);
  var validos = {};
  recursos.forEach(function (r) { validos[r.id] = true; });

  return {
    generado: Utilities.formatDate(hoy, TZ, "yyyy-MM-dd'T'HH:mm:ssXXX"),
    ventana: { desde: fecha(desde), hasta: fecha(hasta) },
    recursos: recursos,
    bloques: leerBloques(libro, desde, hasta, validos)
  };
}

function leerRecursos(libro) {
  var hoja = libro.getSheetByName('RECURSOS');
  if (!hoja) return [];
  var filas = hoja.getDataRange().getValues();
  var col = indexar(filas[0]);
  var salida = [];

  for (var i = 1; i < filas.length; i++) {
    var nombre = texto(filas[i][col.RECURSO]);
    if (!nombre) continue;
    salida.push({
      id: idDesde(nombre),
      nombre: nombre,
      grupo: texto(filas[i][col.GRUPO]) || 'Sin grupo',
      condiciones: texto(filas[i][col.CONDICIONES])
        .split('\n')
        .map(function (l) { return l.trim(); })
        .filter(function (l) { return l.length > 0; }),
      simuladorUrl: urlSegura(filas[i][col.SIMULADOR_URL])
    });
  }
  return salida;
}

/** Solo se acepta https://. Cualquier otra cosa vuelve null. */
function urlSegura(v) {
  var u = texto(v);
  return /^https:\/\/\S+$/.test(u) ? u : null;
}

function leerBloques(libro, desde, hasta, validos) {
  var hoja = libro.getSheetByName('RESERVAS');
  if (!hoja) return [];
  var filas = hoja.getDataRange().getValues();
  var salida = [];

  // Índices de columna por nombre de encabezado: sobrevive a que se agregue
  // o se mueva una columna en la hoja.
  var col = indexar(filas[0]);

  for (var i = 1; i < filas.length; i++) {
    var f = filas[i];

    var estado = texto(f[col.ESTADO]).toUpperCase();
    if (estado !== 'CONFIRMADA') continue;

    var nombreRecurso = texto(f[col.RECURSO]);
    var rid = idDesde(nombreRecurso);
    if (!rid || !validos[rid]) continue;

    var d = aFecha(f[col.FECHA]);
    if (!d || d < desde || d > hasta) continue;

    var ini = Number(f[col.INI_MIN]);
    var fin = Number(f[col.FIN_MIN]);
    if (!isFinite(ini) || !isFinite(fin) || fin <= ini) continue;
    if (ini < 0 || fin > 1440) continue;

    var tipo = (texto(f[col.TIPO]).toUpperCase() === 'BLOQUEO') ? 'BLOQUEO' : 'RESERVA';
    var esBloqueo = (tipo === 'BLOQUEO');

    salida.push({
      recursoId: rid,
      fecha: fecha(d),
      iniMin: ini,
      finMin: fin,
      tipo: tipo,
      alumno:  esBloqueo ? null : nombreAlumno(texto(f[col.ALUMNO])),
      carrera: esBloqueo ? null : (texto(f[col.CARRERA]) || null),
      curso:   esBloqueo ? null : (texto(f[col.CURSO]) || null),
      docente: esBloqueo ? null : (texto(f[col.DOCENTE]) || null),
      motivo:  esBloqueo ? (texto(f[col.NOTAS]) || 'No disponible') : null
    });
  }
  return salida;
}

// ─── Privacidad ───────────────────────────────────────────────────────────────

function nombreAlumno(nombre) {
  if (MOSTRAR_NOMBRES === 'ninguno' || !nombre) return null;
  if (MOSTRAR_NOMBRES === 'completo') return nombre;

  // 'iniciales' → "Jose Anglas Santiago" queda como "J. Anglas S."
  var partes = nombre.split(/\s+/).filter(function (p) { return p; });
  if (partes.length === 1) return partes[0];
  return partes.map(function (p, i) {
    return (i === 1) ? p : p.charAt(0).toUpperCase() + '.';
  }).join(' ');
}

// ─── Utilidades ───────────────────────────────────────────────────────────────

function indexar(encabezados) {
  var m = {};
  encabezados.forEach(function (h, i) { m[texto(h).toUpperCase()] = i; });
  return m;
}

function texto(v) {
  return (v === null || v === undefined) ? '' : String(v).trim();
}

/** Nombre → identificador estable: minúsculas, sin tildes, guiones. */
function idDesde(nombre) {
  return texto(nombre)
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Acepta objeto Date o texto AAAA-MM-DD. Devuelve Date a medianoche o null. */
function aFecha(v) {
  if (v instanceof Date && !isNaN(v.getTime())) {
    return new Date(v.getFullYear(), v.getMonth(), v.getDate());
  }
  var s = texto(v);
  var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function fecha(d) { return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); }

function sumarDias(d, n) {
  var x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() + n);
  return x;
}
```

**Cómo se despliega:**

1. `script.google.com` → **Nuevo proyecto** (no abrirlo desde la hoja).
2. Pegar este código y poner el `ID_HOJA` real.
3. **▶ Ejecutar con `doGet` seleccionado, una vez.** Google pide autorización para acceder a Sheets; hay que aceptarla. **Sin este paso el despliegue devuelve error** — es el fallo más común al usar un proyecto independiente.
4. *Implementar* → *Nueva implementación* → tipo **Aplicación web** → *Ejecutar como:* **Yo** → *Quién tiene acceso:* **Cualquier usuario**.

Devuelve una URL que termina en `/exec`. Esa URL es la que consume la web.

> **"Cualquier usuario", no "Cualquier persona que tenga una cuenta de Google".** El
> proyecto de reservas usa la segunda opción porque necesita identificar al docente.
> La web pública usa la primera: si pide cuenta, el alumno ve una pantalla de login
> antes del calendario y se pierde el "sin login, sin capacitación" del objetivo.

> "Cualquier usuario" aplica **al script**, no a la hoja. El script corre con los
> permisos del dueño y solo devuelve lo que este código decide devolver. La hoja
> permanece privada. Esta distinción es el centro de toda la arquitectura de
> privacidad del proyecto.

**Reglas de acceso:** el endpoint es público y anónimo por diseño. No hay tokens ni
claves — un token en un sitio estático es visible en el código fuente, así que sería
teatro de seguridad. La protección real es que el endpoint **no puede devolver**
datos sensibles, no que esté escondido.

---

## 6. Rutas y pantallas

Una sola ruta. El estado (recurso y fecha seleccionados) vive en el fragmento de la
URL para que un enlace se pueda compartir.

| Ruta | Pantalla | Acceso | Qué hace |
|------|----------|--------|----------|
| `/` | Pantalla única | Público | Carga los datos y muestra el panel de recursos, el calendario y la ficha. |
| `/#recurso=laser-boss-hp-3655&fecha=2026-08-14&vista=semana` | Misma pantalla, estado restaurado | Público | Permite compartir por WhatsApp un enlace directo a un equipo, fecha y vista. Al cargar, se lee el fragmento y se aplica. `vista` acepta `semana` (por defecto) o `mes`. |

**Endpoints de API:** uno solo, externo, de solo lectura.

| Método | Ruta | Entrada | Salida | Quién puede |
|--------|------|---------|--------|-------------|
| GET | `{URL_APPS_SCRIPT}/exec` | ninguna | JSON del contrato 5.3 | Cualquiera |

### Estados de interfaz — todos obligatorios

| Estado | Cuándo | Qué ve el alumno |
|--------|--------|------------------|
| **Cargando (primera vez)** | No hay caché y el fetch está en curso | Esqueleto gris de las tres zonas, con animación sutil. Nunca pantalla en blanco. |
| **Cargando (refresco)** | Hay datos en pantalla y se actualiza | Indicador discreto junto al timestamp. El contenido no parpadea ni se reordena. |
| **Datos frescos** | Fetch exitoso hace < 5 min | "Actualizado hace 2 min" junto a un botón de recarga manual. |
| **Datos en caché** | Fetch falló, hay caché | Banner ámbar fijo: *"Sin conexión con la hoja. Mostrando datos del 5 ago, 14:32."* Los datos siguen visibles y usables. |
| **Error sin caché** | Fetch falló, no hay caché | Mensaje centrado: *"No pudimos cargar la disponibilidad. Revisa tu conexión."* + botón "Reintentar". |
| **Hoja vacía** | El endpoint responde bien pero sin bloques | Los recursos se muestran igual, todos libres, con la nota *"No hay reservas registradas en este periodo."* |
| **Domingo** | El día seleccionado es domingo | La línea de tiempo se reemplaza por *"Fab Lab cerrado los domingos."* |
| **Fuera de horario** | Hora de Lima < 09:00 o ≥ 21:00 | Los indicadores en vivo del panel muestran *"Cerrado"* en gris, no "libre". Una máquina cerrada no está libre. |

Ningún error técnico crudo llega a la pantalla. Todo lo demás va a `console.warn`.

---

## 7. Sistema visual

### Paleta

**Dirección:** clara y estructurada. Fondo gris claro, alto contraste, retícula
visible, tipografía pesada. Derivada de las referencias que aportó el responsable
(SMAT LAB, Factory Berlin, listas de tareas de tipografía pesada).

**Se descartó explícitamente el lenguaje de vidrio esmerilado** (`backdrop-filter`,
estilo Sisense/Behance). Tres razones: sobre un fondo gris claro una superficie
translúcida es invisible; el contraste de un estado sobre superficie translúcida
deja de ser calculable y hay que medirlo posición por posición; y el blur se
recalcula por frame, lo que produce jank en Android de gama media y compromete el
objetivo de LCP < 2.0 s. **La única transparencia del proyecto** es el resalte de
la selección y el fondo de las tarjetas-día, que dejan ver la retícula.

| Rol | Valor | Contraste verificado |
|-----|-------|----------------------|
| Fondo de página | `#EDEDED` | — |
| Fondo de tarjeta | `#FFFFFF` | — |
| Panel secundario | `#F6F6F7` | — |
| Línea de retícula | `#DCDCDE` | — |
| Borde | `#D9D9DC` · separador interno `#E7E7E9` | — |
| Texto principal | `#14161C` | **18.1:1** sobre blanco |
| Texto secundario | `#5A5F6B` | **6.4:1** sobre blanco |
| **Azul — cromo y selección** | `#2B3FD9` | **7.5:1** sobre blanco |
| Azul oscuro (hover) | `#1F2FA8` | — |
| Celeste — resalte de selección | `#C3DDF5` (y al 55% de opacidad) | fondo, no texto |
| **Carmesí — relleno** | `#F5233C` | **4.05:1 con blanco → NO apto para texto** |
| **Carmesí — texto (ocupado)** | `#C41230` sobre `#FDE7EA` | **6.0:1** sobre blanco |
| **Verde — libre** | `#0F7B4F` sobre `#E3F3EB` | **5.3:1** sobre blanco |
| **Ámbar — bloqueado** | `#8A6A0B` sobre `#F7EFD6` | **5.1:1** sobre blanco |
| **Gris — cerrado** | `#5A5F6B` sobre `#E7E7E9` | **6.4:1** sobre blanco |

> **Hallazgo verificado numéricamente:** el carmesí puro `#F5233C` de la referencia
> da **4.05:1** con texto blanco encima — por debajo del mínimo AA de 4.5:1. **No
> puede llevar texto.** Se usa como relleno decorativo (barra lateral del bloque,
> punto de marca, segmento de densidad). Todo texto rojo usa `#C41230`.
>
> `{verificar}` — los valores de la referencia se leyeron aproximados de una imagen.
> Si existen los hex exactos de la identidad, sustituirlos y **volver a correr el
> cálculo de contraste** antes de publicar. Están aislados en custom properties al
> inicio de `estilos.css`.

**La regla que ordena toda la paleta: el azul nunca es un estado.** El azul es
cromo — retícula, navegación, selección, marcador de "ahora". Los estados son
verde, carmesí y ámbar. Mantener esa frontera es lo que evita que el alumno
confunda *"este día está seleccionado"* con *"este día está ocupado"*.

**Por qué el carmesí terminó siendo "ocupado" y no el color de marca.** Contra la
semántica del rojo no se puede pelear: rojo significa ocupado, detente, no
disponible. Usarlo como acento de marca mientras "ocupado" es otro color produce
una interfaz que hay que aprender. El azul asume el rol de marca — que además es
como la referencia SMAT LAB ya lo usa: líneas de retícula y columna activa.

**Accesibilidad — no solo color.** Cada estado se comunica por tres canales:
color, ícono propio (● libre, ▮ ocupado, ⛒ bloqueado) y texto explícito. Los
bloques de tipo `BLOQUEO` llevan además borde ámbar sólido de 3 px a la izquierda,
distinguible en escala de grises.

**Accesibilidad — no solo color.** Todo estado se comunica por **tres** canales
simultáneos, según WCAG 2.1 AA (criterio 1.4.1):

1. Color de fondo y de texto.
2. Un ícono propio (● libre, ▮ ocupado, ⛒ bloqueado).
3. Texto explícito ("Libre", "Ocupado hasta 15:00", "Bloqueado").

Además, los bloques de la línea de tiempo llevan una textura diagonal cuando son
`BLOQUEO`, para distinguirse de una reserva incluso en escala de grises.

### Tipografía y forma

| Elemento | Valor |
|----------|-------|
| Tipografía | Pila del sistema: `-apple-system, BlinkMacSystemFont, "Segoe UI Variable Text", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` |
| Titular de sección | 13 px / **800**, mayúsculas, `letter-spacing: .05em` |
| Número de día (semana y mes) | 19 px / **800**, `letter-spacing: -.02em` |
| Nombre de grupo (lateral) | 12.5 px / **800**, mayúsculas, `letter-spacing: .055em` |
| Cuerpo | 13 px / 400–500, interlineado 1.5 |
| Etiquetas de estado | 9.5 px / **800**, mayúsculas, `letter-spacing: .07em`, en chip de 999 px |
| Horas | 12 px / 700, `font-variant-numeric: tabular-nums` |
| Radio de bordes | 14 px tarjetas · 8 px tarjetas-día y paneles · 6 px bloques · 999 px chips |
| Espaciado base | 8 px. Toda medida es múltiplo. |
| Sombra | Solo en el marco exterior. **Dentro de la interfaz se usan bordes, no sombras** — la referencia se estructura con líneas. |

**Sin fuentes web.** Las referencias tienen una voz tipográfica condensada y pesada
que no existe en la pila del sistema. Se reproduce el **carácter** —pesos 800,
mayúsculas, tracking ajustado, saltos grandes de jerarquía— en vez de cargar la
fuente. Motivo: una fuente web es el gasto más caro contra un objetivo de LCP < 2.0 s
sobre 4G, y es una petición de red más que puede fallar. **Decisión reversible:** si
al verlo construido no convence, añadir una variable subconjunto latino (~30 KB) es
un cambio aditivo que no obliga a rehacer nada.

**Tono visual:** instrumento de laboratorio, no folleto. Estructura visible, retícula
estricta, color reservado para transmitir información. Más panel de control que
página institucional.

### Las tres vistas del calendario

El sistema tiene tres niveles de zoom, y la regla que los mantiene ordenados es:
**cada nivel muestra solo lo que el anterior no puede.** Si el mes intenta mostrar
horas, o la semana intenta mostrar nombres, el diseño se rompe.

| Vista | Pregunta que responde | Qué muestra | Qué NO muestra |
|-------|----------------------|-------------|----------------|
| **Mes** | ¿Qué día miro? | Densidad por día, en cuatro tramos de jornada | Horas |
| **Semana** (por defecto) | ¿Qué día y a qué hora? | Rejilla horas × días con bloques a escala | Ningún texto dentro de los bloques |
| **Día** (detalle, abajo) | ¿Quién lo tiene y de qué curso? | Resumen + lista cronológica con nombres | **Proporción.** Ya la dio la semana. |

> **La regla se aplica también a la proporción, no solo al texto.** En la v1.1 el
> detalle era una columna de altura proporcional, y eso repetía la forma del día que
> el alumno acababa de ver arriba: cajas vacías enormes para los huecos libres junto
> a cajas apretadas para las reservas cortas. Se veía deforme porque era redundante.
> El detalle ahora usa filas de altura uniforme y gasta su espacio en lo único que
> la rejilla no puede dar: el texto.

El conmutador semana/mes es un cambio de vista **dentro de la zona del calendario**,
no una pestaña de página. La pantalla sigue siendo una sola.

#### Rejilla semanal

```
          Lun 3    Mar 4    Mié 5    Jue 6    Vie 7    Sáb 8
        ┌────────┬────────┬────────┬────────┬────────┬────────┐
 09:00  │        │        │        │        │        │        │  ┐
 10:00  ├────────┼────────┼────────┼────────┼────────┼────────┤  │ mañana
 11:00  │        │        │▓▓▓▓▓▓▓▓│▓▓▓▓▓▓▓▓│        │        │  ┘
 12:00  │▓▓▓▓▓▓▓▓│        │▓▓▓▓▓▓▓▓│▓▓▓▓▓▓▓▓│        │        │  ┐
 13:00  │▓▓▓▓▓▓▓▓│        │▓▓▓▓▓▓▓▓│▓▓▓▓▓▓▓▓│        │▓▓▓▓▓▓▓▓│  │ mediodía
 14:00  │▓▓▓▓▓▓▓▓│        │▓▓▓▓▓▓▓▓│▓▓▓▓▓▓▓▓│        │▓▓▓▓▓▓▓▓│  ┘
 15:00  │▓▓▓▓▓▓▓▓│        │        │        │        │▓▓▓▓▓▓▓▓│  ┐
 16:00  │        │        │        │        │        │        │  │ tarde
 17:00  │        │        │        │        │        │        │  ┘
 18:00  │        │▨▨▨▨▨▨▨▨│        │        │        │        │  ┐
 19:00  │        │▨▨▨▨▨▨▨▨│        │        │        │        │  │ noche
 20:00  │        │▨▨▨▨▨▨▨▨│        │        │        │        │  ┘
        └────────┴────────┴────────┴────────┴────────┴────────┘
                          ↑ clic o toque en la columna → detalle abajo
```

- **Seis columnas, no siete.** El domingo el laboratorio está cerrado, así que sale de la rejilla: cada columna gana ~17% de ancho y desaparece una franja gris permanente que solo comunicaba "aquí nunca pasa nada". Debajo de la rejilla va la nota fija *"Fab Lab cerrado los domingos"*.

**Estructura: retícula al fondo, una tarjeta por día encima.**

1. **Retícula de horas.** Líneas de 1 px en `#DCDCDE` cada 60 minutos, dibujadas como `background-image` del contenedor de la semana, **detrás de todo**. Es la estructura contra la que se leen los bloques.
2. **Cada día es una tarjeta translúcida.** `rgba(255,255,255,.62)`, borde `#D9D9DC`, radio 8 px. La translucidez deja ver la retícula a través — esa es la única transparencia del proyecto y está donde sí aporta. La tarjeta activa usa `#C3DDF5` al 55% con borde azul.
3. **Los bloques van a escala** dentro de la tarjeta, posicionados con `grid-row` sobre 720 filas de un minuto. **Se muestran los tres estados, incluido el libre:** los huecos libres son bloques con borde verde punteado, no espacio en blanco.
4. **El rótulo aparece o se oculta por `container query`, no por `media query`.** La tarjeta declara `container-type: inline-size`; por encima de 108 px de ancho el bloque muestra hora y curso, por debajo se queda en color puro. **Es el mismo componente en escritorio y en celular** — no hay variante para móvil, y por eso una columna de 140 px y una de 48 px se comportan bien con el mismo marcado.
5. **Cabecera de cada día con barra de densidad** de cuatro tramos de jornada (mañana 09–12, mediodía 12–15, tarde 15–18, noche 18–21), idéntica a la de la vista mensual. Conserva el vistazo de "qué tan ocupado está" incluso cuando los rótulos están ocultos.
6. **Sin redondeo.** Al ser tarjetas sobre retícula visible, los bordes ya se leen contra las líneas de hora y el redondeo a la media hora deja de hacer falta. **Se elimina la regla de redondeo de la v1.2:** rejilla y detalle muestran ahora los mismos minutos exactos.
- **Sin texto dentro de los bloques, en ninguna plataforma.** Es un mapa de densidad, no una agenda. El texto vive en el detalle de abajo. Esto hace que escritorio y celular usen **exactamente el mismo componente**, sin variante para pantalla chica.
- **Implementación:** CSS grid de 720 filas de un minuto por 6 columnas. Cada bloque se posiciona con `grid-row: {iniMin - 540 + 1} / {finMin - 540 + 1}` y `grid-column: {díaDeLaSemana}`.
- **Línea "ahora"**: una línea horizontal de 2 px en color de marca cruzando únicamente la columna del día actual, y solo dentro del horario de operación.
- **Interacción:** el hover resalta la columna completa del día — es solo una pista de que es clicable, no comunica información. **El clic o el toque abre el detalle abajo.** Idéntico en escritorio y celular; el celular no pierde nada porque el hover no llevaba datos.
- **Navegación:** flechas de semana anterior y siguiente, más un botón "Esta semana". El salto a fechas lejanas se hace por la vista mensual, no por las flechas.
- **Accesibilidad:** una rejilla sin texto es invisible para un lector de pantalla. Cada bloque lleva `aria-label="Miércoles 5, ocupado de 11:00 a 15:00"`, cada columna es un botón con nombre accesible, y el detalle de abajo es la ruta de lectura completa.

Alturas: **44 px por hora** en escritorio (528 px de alto total) y **30 px por hora**
en celular (360 px). En ambos casos las 12 horas entran completas sin scroll interno.

#### Vista mensual

El mes **no puede mostrar horas** — 30 días × 12 h no cabe en ninguna pantalla. Su
único trabajo es *"llévame rápido a un día futuro"*.

```
   L      M      M      J      V      S      D
   3      4      5      6      7      8      9
 ▁▃▁▁   ▁▁▁█   ▁██▁   ▁██▁   ▁▁▁▁   ▁█▁▁    ——
```

Cada día lleva una barra de cuatro tramos de jornada: mañana (09–12), mediodía
(12–15), tarde (15–18) y noche (18–21). Cada tramo se pinta según su ocupación:
vacío, parcial o lleno. En dos segundos se ve que el viernes 7 está libre entero y
que el martes 4 solo tiene la noche ocupada.

Al tocar un día, la vista salta a **la semana de ese día, con el día ya
seleccionado y el detalle abierto abajo**. Los domingos van en gris, sin barra y no
seleccionables.

#### Detalle del día

Franja de resumen sobre un **riel de tiempo**: columna de horas a la izquierda, riel
vertical con un nodo por tramo, contenido a la derecha. **Sin altura proporcional:**
todas las filas miden lo mismo, y una fila crece solo si su contenido lo exige.

El riel refuerza la secuencia del día, que es justamente lo que se perdería al no
agrupar por estado. **El nodo del tramo actual va relleno en azul con halo** — ese
es el marcador de "ahora", y sustituye a cualquier línea flotante. El borde de cada
nodo toma el color de su estado.

```
┌────────────────────────────────────────────────────────┐
│  ● 5 h libres     ▮ 4 h ocupadas     ⛒ 3 h bloqueadas │
│  Próxima ventana libre:  15:00 – 18:00                 │
└────────────────────────────────────────────────────────┘

  09:00 – 11:00   ●  Libre · 2 horas
  ──────────────────────────────────────────────────────
  11:00 – 15:00   ▮  Jose Anglas Santiago
                     Diseño Industrial · CAD/CAM
                     Doc. Christopher Córdova
  ──────────────────────────────────────────────────────
  15:00 – 18:00   ●  Libre · 3 horas
  ──────────────────────────────────────────────────────
  18:00 – 21:00   ⛒  Bloqueado · Limpieza profunda
```

- **La franja de resumen es lo primero que se lee.** Da los totales por estado y, sobre todo, **la próxima ventana libre**: el dato más accionable de toda la pantalla. Se calcula contra la hora actual de Lima; si el día seleccionado es futuro, muestra la primera ventana libre de ese día. Si no queda ninguna, dice "Sin ventanas libres hoy".
- **Orden cronológico, no agrupado por estado.** Se evaluó agrupar (todas las libres juntas, todas las ocupadas juntas). Se descartó: un día tiene entre 2 y 6 entradas, encontrar las libres en una lista de 4 filas no es un problema que haya que resolver reordenando, y agrupar cuesta la secuencia del día. La franja de resumen ya entrega el beneficio que la agrupación buscaba. **Si la prueba con alumnos del paso 16 muestra que igual se pierden, agrupar es reordenar el mismo arreglo: quince minutos.**
- **Los huecos libres son filas, no espacios en blanco.** El alumno lee "Libre · 3 horas" en lugar de deducirlo del vacío.
- **El detalle nunca redondea.** La rejilla de arriba redondea a la media hora; aquí se muestran los minutos exactos de la hoja.
- **Altura resultante:** ~200 px en celular, frente a los 480 px de la versión proporcional. **La rejilla semanal y el detalle entran juntos en una sola pantalla de celular, sin scroll.** Es la ganancia más grande de este cambio y es un criterio de verificación, no un efecto secundario.

#### Panel de recursos — acordeón

Los 9 grupos van **colapsados por defecto**, con el nombre en mayúsculas pesadas y,
a la derecha, el contador: **cuántas máquinas tiene el grupo y cuántas están libres
ahora**.

```
▸ AMBIENTES                          5 · 4 libres
▾ CNC                                5 · 3 libres
    ● Cortadora de vinil GS-24                Libre
    ▮ Cortadora láser Boss HP 3655            Ocupado hasta 15:00
    ● Fresadora de sobremesa SRM-20           Libre
    ⛒ Fresadora Pocket NC V2-10               Mantenimiento
    ● Fresadora ShopBot PRS Alpha 96          Libre
▸ IMPRESIÓN 3D                       2 · 1 libre
```

> **El contador de libres no es decorativo, es lo que sostiene una decisión previa.**
> El panel lateral con estado en vivo fue la razón para eliminar la pestaña "Ahora
> mismo". Si los grupos se colapsan, ese vistazo de los 23 recursos desaparece — a
> menos que el estado suba al encabezado del grupo. Por eso el contador va en dos
> partes: total y libres.

Al buscar por texto, los grupos con coincidencias se expanden solos. Al seleccionar
un recurso en celular, el acordeón se cierra.

#### Botón de simulador de uso

Aparece dentro del bloque de condiciones, **solo si el recurso trae `simuladorUrl`**.
Etiqueta explícita: *"Simulador de uso — se abre en otra pestaña"*. Se abre con
`target="_blank" rel="noopener noreferrer"`.

Es un enlace a una herramienta externa que ya existe. **La web no simula nada.**

### Movimiento

Cada transición responde a *"¿qué le comunica esto al alumno?"*. Duración máxima
**300 ms**. Cuatro transiciones autorizadas, ninguna más:

| Movimiento | Duración | Qué comunica |
|---|---|---|
| Cambio de recurso seleccionado | 180 ms | "El contenido de la derecha ahora es de otro equipo." |
| Cambio de día en la línea de tiempo | 220 ms, desplazamiento horizontal en la dirección del cambio | "Te moviste en el tiempo, hacia allá." |
| Refresco de datos exitoso | 300 ms, pulso suave en el timestamp | "Esto que ves acaba de actualizarse." |
| Aparición del banner de datos en caché | 200 ms, deslizamiento desde arriba | "Algo cambió en el estado de la conexión, míralo." |

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: .01ms !important;
  }
}
```

Nada de animaciones de entrada al cargar, ni de rebotes, ni de elementos que
aparecen escalonados. Retrasan la lectura sin aportar información.

### Móvil — donde la mayoría lo va a ver

Punto de quiebre único: **900 px**. Debajo, las tres zonas dejan de ser columnas y
pasan a un flujo vertical de arriba hacia abajo, en el orden en que se decide:

```
┌──────────────────────────────┐
│ ▓ Fab Lab UPC · Disponibilidad│  ← encabezado, 56 px, sticky
├──────────────────────────────┤
│ 🔍 Buscar equipo…            │
│ [Todos][Ambientes][CNC][3D]… │  ← chips de grupo, scroll horizontal
├──────────────────────────────┤
│ ● CORTADORA LÁSER BOSS   ▾   │  ← recurso seleccionado, colapsable.
│   CNC · Ocupado hasta 15:00  │     Tocarlo abre la lista de los 23.
├──────────────────────────────┤
│  ‹  4 – 9 agosto  ›  [Semana▾]│  ← conmutador semana / mes
│      L   M   M   J   V   S   │
│      4   5   6   7   8   9   │
│  09 ┌───┬───┬───┬───┬───┬───┐│  ← MISMA rejilla que en escritorio.
│  11 │   │   │▓▓▓│▓▓▓│   │   ││     Sin texto en los bloques, así que
│  13 │▓▓▓│   │▓▓▓│▓▓▓│   │▓▓▓││     no hace falta ancho: 55 px por
│  15 │▓▓▓│   │   │   │   │▓▓▓││     columna alcanzan de sobra.
│  17 │   │   │   │   │   │   ││     30 px por hora = 360 px de alto.
│  19 │   │▨▨▨│   │   │   │   ││
│     └───┴───┴───┴───┴───┴───┘│
│  Fab Lab cerrado los domingos│
├──────────────────────────────┤
│ Miércoles 6 de agosto        │  ← detalle: resumen + lista
│ ┌──────────────────────────┐ │
│ │ ●5h libres ▮4h ⛒3h      │ │  ← franja de resumen
│ │ Próxima libre: 15:00–18:00│ │
│ └──────────────────────────┘ │
│ 09:00–11:00 ● Libre · 2 h    │  ← filas de altura uniforme.
│ 11:00–15:00 ▮ Jose Anglas S. │     Sin proporción: la proporción
│             Diseño Ind.·CAD  │     ya la dio la rejilla de arriba.
│             Doc. C. Córdova  │     ~200 px en total, no 480.
│ 15:00–18:00 ● Libre · 3 h    │
│ 18:00–21:00 ⛒ Limpieza prof. │
├──────────────────────────────┤
│ ⚠ Condiciones de uso     ▾   │  ← acordeón, cerrado por defecto.
│   ↗ Simulador de uso         │     (solo si el recurso trae URL)
├──────────────────────────────┤
│ Actualizado hace 2 min   ⟳   │
└──────────────────────────────┘
```

Decisiones específicas de móvil, y su razón:

- **La rejilla semanal es idéntica a la de escritorio.** Solo cambian las alturas (30 px por hora en vez de 44). Como no lleva texto dentro de los bloques, las columnas de 55 px alcanzan perfectamente: no hay que comprimir nada, ni mostrar 3 días en vez de 6, ni inventar un componente alternativo. **Un solo componente para las dos plataformas.** La retícula de horas y las bandas de jornada se mantienen: en pantalla chica son aún más necesarias.
- **El hover no existe en celular, y no importa**, porque en escritorio solo resalta la columna como pista de que es clicable. El toque hace lo mismo que el clic: abre el detalle abajo.
- **La lista de 23 recursos se colapsa a un desplegable.** Ocuparía tres pantallas de alto. Se muestra el seleccionado, y al tocarlo se despliega la lista completa agrupada. Al elegir uno, se cierra sola.
- **El detalle es una lista, no una columna proporcional.** Ahí está la ganancia grande de móvil: ~200 px en vez de 480 px, así que **la rejilla semanal y el detalle entran juntos en una pantalla sin scroll**. Y cada fila usa todo el ancho para el texto, que es lo que el eje horizontal original nunca pudo dar.
- **Sin scroll horizontal en ninguna parte.** Las 6 columnas se reparten el ancho disponible; no se desbordan. Es una regla dura del proyecto.
- **Objetivos táctiles de 44 px mínimo** en días del mes, chips, filas de recurso y botón del simulador. Las columnas de la rejilla semanal miden 55 px de ancho por 360 px de alto: muy por encima del mínimo.
- **El acordeón de condiciones va cerrado.** Es información de consulta, no de decisión. Compite con el calendario por el espacio más valioso de la pantalla. El botón del simulador queda visible dentro del acordeón, no fuera.
- **El encabezado es sticky, el resto no.** Un solo elemento fijo; más elementos fijos en una pantalla de celular dejan sin espacio al contenido.

---

## 8. Autenticación y permisos

**No aplica.** El sitio es público y anónimo por diseño, y es una decisión cerrada
del proyecto.

El razonamiento: agregar login exigiría integrarse con las credenciales UPC
(fuera de alcance) o crear un registro paralelo (un padrón de alumnos que mantener,
más datos personales que proteger, y una barrera para el uso de treinta segundos
que motiva el proyecto). En cambio, se resolvió el problema de fondo — que los datos
sensibles no salgan — en la capa de datos, con el filtro del Apps Script.

**Consecuencia asumida:** los nombres de alumnos, sus carreras y cursos son visibles
para cualquiera con la URL. Es una decisión consciente del responsable del
laboratorio. La constante `MOSTRAR_NOMBRES` del Apps Script permite revertirla en un
minuto sin tocar la web.

---

## 9. Orden de construcción

**La sección más importante del documento.** Se siguen en orden. Cada paso deja algo
verificable en pantalla.

---

**Paso 1 — Repositorio, `CLAUDE.md` y despliegue vacío**

Crear el repositorio `web-disponibilidad-fablab` en GitHub. Un `index.html` con un
`<h1>Fab Lab UPC — Disponibilidad</h1>` y nada más. Conectarlo a Vercel (*Add New
Project* → importar el repo → framework preset **Other** → sin comando de build →
directorio raíz).

**Copiar el `CLAUDE.md` de la sección 15 a la raíz del proyecto en este paso, no al
final.** Contiene las reglas que gobiernan toda la construcción — sobre todo la de
privacidad. Una sesión futura que retome el proyecto en el paso 7 necesita esas
reglas ya presentes; si el archivo llega recién en el paso 15, los pasos 2 a 14 se
construyeron sin ellas. Copiar también el blueprint y el mockup a `docs/`.

*Verificación:* la URL de Vercel carga el `<h1>` desde el celular. Un `git push`
cambia el sitio en menos de un minuto. `CLAUDE.md` existe en la raíz.

> Se despliega en el paso 1, no en el último. Un proyecto que se despliega desde el
> inicio no descubre problemas de despliegue el día de entrega.

---

**Paso 2 — Endpoint de datos**

Pegar `ApiPublica.gs` (sección 5.5) en el proyecto de Apps Script existente.
Reemplazar `ID_HOJA` por el ID real del archivo. Desplegar como aplicación web con
acceso "Cualquier usuario".

*Verificación:* abrir la URL `/exec` en el navegador y ver JSON con 23 recursos y
los bloques del periodo. **Buscar `@` en la respuesta: debe dar cero resultados.**
Si aparece un correo, detenerse y corregir antes de continuar. Guardar la URL en
`js/datos.js` como constante `URL_API`.

---

**Paso 3 — Capa de datos con caché**

Escribir `js/datos.js`: `cargar()` que hace `fetch`, valida la forma de la respuesta,
guarda en `localStorage` bajo la clave `fablab:datos:v1` junto con la marca de
tiempo, y devuelve `{ datos, origen: 'red' | 'cache', generado }`. Si el fetch falla
y hay caché, devuelve el caché. Si falla y no hay caché, lanza un error tipificado.

*Verificación:* con la consola abierta, `cargar()` devuelve los 23 recursos.
Activando "Offline" en las herramientas del navegador y recargando, sigue
devolviendo datos con `origen: 'cache'`.

---

**Paso 4 — Panel de recursos (la zona izquierda)**

`js/recursos.js`: acordeón de los 9 grupos, **colapsados por defecto**. Cada
encabezado muestra el nombre y el contador en dos partes: total de recursos y
cuántos están libres en este momento. Al expandir, la lista de recursos con su
indicador de estado. Selección al hacer clic, con estado activo visible. Buscador
de texto que filtra sobre el nombre normalizado (sin tildes, insensible a
mayúsculas) y **expande automáticamente los grupos con coincidencias**.

*Verificación:* aparecen 9 encabezados de grupo cerrados, sumando 23 recursos.
"CNC 5 · 3 libres" cuadra con el estado real de sus cinco máquinas. Escribir "laser"
expande CNC y filtra a la cortadora; escribir "LÁSER" da el mismo resultado. Tocar
un recurso lo marca activo.

---

**Paso 5 — Detalle del día (la acción principal)**

`js/detalle-dia.js`: para el recurso y la fecha activos, construir la lista de
tramos del día ordenada por hora, intercalando los bloques ocupados con los huecos
libres calculados entre ellos (y los de los extremos, contra 09:00 y 21:00). Cada
tramo se renderiza como una **fila de altura uniforme** sobre un riel de tiempo:
columna de horas, nodo con el color del estado, y a la derecha etiqueta de estado en
chip, más alumno, carrera, curso y docente si es reserva. El nodo del tramo actual
va relleno en azul con halo — es el marcador de "ahora".

Arriba, la **franja de resumen**: total de horas por estado y la próxima ventana
libre, calculada contra la hora actual de Lima si el día es hoy, o la primera
ventana del día si es futuro. Si no queda ninguna, "Sin ventanas libres".

**Sin altura proporcional y sin redondeo.** Los minutos que se muestran son los
exactos de la hoja.

*Verificación:* con la reserva real `MESAS DE TRABAJO`, `2026-08-05`, 840→1020, la
lista muestra tres filas — "09:00 – 14:00 Libre · 5 horas", "14:00 – 17:00" con el
nombre y el curso, y "17:00 – 21:00 Libre · 4 horas" — y el resumen dice "9 h libres
· 3 h ocupadas". Todas las filas de tramo libre miden exactamente lo mismo.

> Este es el corazón del proyecto y llega en el paso 5, no al final. Si algo falla
> aquí, todo lo demás sobra.

---

**Paso 6a — Rejilla semanal**

`js/semana.js`: seis columnas (lunes a sábado; el domingo no existe en la rejilla).
**Retícula de horas** como `background-image` del contenedor, detrás de todo. Eje de
horas a la izquierda.

Cada día es una **tarjeta translúcida** con `container-type: inline-size`, y dentro
un grid de **720 filas de un minuto**. Los bloques se posicionan con
`grid-row: {iniMin - 540 + 1} / {finMin - 540 + 1}` y **se dibujan los tres
estados, libre incluido** — los huecos son bloques con borde verde punteado, no
espacio vacío. Rótulo (hora + curso) visible solo por encima de 108 px de ancho de
contenedor:

```css
@container (max-width: 108px){ .blk .bt, .blk .bc { display:none } }
```

Cabecera de cada tarjeta con el nombre del día, el número y la **barra de densidad
de cuatro tramos de jornada**. Marcador "ahora" solo sobre la tarjeta del día actual.
Hover que aclara la tarjeta; clic o toque que selecciona el día y actualiza el
detalle del paso 5. Flechas de semana anterior/siguiente y botón "Esta semana". Nota
fija debajo: "Fab Lab cerrado los domingos".

*Verificación:* la semana del 3 al 8 de agosto de 2026 muestra los bloques en la
tarjeta y altura correctas, y las líneas de hora se ven **a través** de las tarjetas.
En escritorio los bloques muestran hora y curso; **al reducir la ventana a 360 px los
mismos bloques se quedan en color puro sin ningún cambio de marcado ni media query
de pantalla**. Tocar la tarjeta del miércoles actualiza el detalle. Sin scroll
horizontal ni scroll interno vertical en ningún ancho.

---

**Paso 6b — Vista mensual y conmutador**

`js/mes.js`: rejilla del mes empezando en lunes. Cada día lleva una barra de cuatro
tramos de jornada (09–12, 12–15, 15–18, 18–21), cada uno pintado como vacío, parcial
o lleno según la ocupación del recurso activo. Domingos en gris, sin barra y no
seleccionables. Tocar un día cambia a la vista semanal de esa semana, con el día
seleccionado y el detalle abierto. Conmutador Semana / Mes en la cabecera de la zona.

*Verificación:* en agosto 2026 con "Mesas de trabajo" seleccionado, el día 5 muestra
el tramo de tarde marcado y los demás vacíos. Cambiar de recurso cambia las barras.
Tocar el 20 lleva a la semana del 17 al 22 con el 20 activo.

---

**Paso 7 — Ficha del recurso (la zona derecha)**

`js/recursos.js`: nombre, grupo, ícono y las condiciones de uso como lista, una por
línea del campo `CONDICIONES`. Si el recurso trae `simuladorUrl`, agregar debajo el
botón *"Simulador de uso — se abre en otra pestaña"* con
`target="_blank" rel="noopener noreferrer"`. Si `simuladorUrl` es `null`, el botón
no se renderiza — nada de botones deshabilitados en gris.

*Verificación:* seleccionar la cortadora láser muestra sus cinco condiciones,
incluida la de no cortar PVC, y el botón del simulador. Seleccionar la sala de
reuniones muestra sus tres condiciones y **ningún** botón.

---

**Paso 8 — Estado en vivo y reloj de Lima**

`js/util.js`: función `ahoraLima()` que devuelve la hora actual en `America/Lima`
usando `Intl.DateTimeFormat` con `timeZone`, **sin depender de la zona horaria del
dispositivo** (un celular mal configurado no debe mostrar datos incorrectos).
Calcular para cada recurso su estado actual y pintar el indicador en el panel
izquierdo: `Libre`, `Ocupado hasta HH:MM`, `Bloqueado`, `Cerrado`.

*Verificación:* cambiar la zona horaria del sistema operativo a otra ciudad no altera
lo que muestra la web. Fuera de 09:00–21:00, todos los indicadores dicen "Cerrado",
no "Libre".

---

**Paso 9 — Los ocho estados de interfaz**

Implementar los ocho estados de la sección 6: esqueleto de carga, refresco discreto,
banner de caché, error sin caché, hoja vacía, domingo, fuera de horario, y el
timestamp con botón de recarga manual.

*Verificación:* cada estado se puede provocar y se ve correcto. Con red desconectada
aparece el banner ámbar y los datos siguen en pantalla. **En ningún caso aparece una
pantalla en blanco ni un mensaje de error técnico.**

---

**Paso 10 — Polling y estado en la URL**

`setInterval` de 60 s que vuelve a llamar a `cargar()` sin parpadeo del contenido.
Pausar el polling cuando la pestaña está oculta (`document.visibilityState`) y
reanudar con una carga inmediata al volver. Serializar recurso y fecha en el
fragmento de la URL, y leerlo al arrancar.

*Verificación:* dejar la pestaña abierta 3 minutos y ver el timestamp avanzar. Editar
una fila en la hoja y verla reflejada en menos de 60 s sin recargar. Copiar la URL
con un recurso y fecha, abrirla en otro navegador, y llegar al mismo estado.

---

**Paso 11 — Diseño visual completo**

**Abrir primero `docs/2026-08-05_fablab_mockup-web-disponibilidad.html` y copiar de
ahí.** Ese archivo ya tiene resueltos, con contraste verificado, la paleta completa,
la retícula semanal, las tarjetas-día translúcidas, la `container query` de los
rótulos, el riel de tiempo y el acordeón. **No reinventar los estilos.**

Aplicar el sistema de la sección 7: custom properties, paleta, tipografía,
espaciado, bordes y las cuatro transiciones autorizadas con `prefers-reduced-motion`.

*Verificación:* la interfaz se ve como un instrumento y no como una plantilla. Con
"Reducir movimiento" activado en el sistema, no hay ninguna animación.

> Se pinta después de tener datos reales en pantalla. Un diseño ajustado con datos
> inventados miente sobre cómo se va a ver: los nombres reales de estos equipos son
> largos ("Cortadora y grabadora láser Boss HP 3655") y rompen layouts que se veían
> perfectos con "Máquina 1".

---

**Paso 12 — Adaptación a móvil**

Media query a 900 px con el flujo vertical de la sección 7: desplegable de recursos,
chips con scroll horizontal, rejilla semanal a 30 px por hora, detalle en lista,
acordeón de condiciones.

**No se escribe un componente alternativo para celular.** La rejilla semanal y el
detalle son los mismos; solo cambian las alturas por custom property. Si en algún
momento hace falta un componente distinto para móvil, es señal de que el diseño está
mal, no de que falte código.

*Verificación:* en un celular real de 360 px de ancho, **cero scroll horizontal en
toda la página**. **La rejilla semanal y el detalle del día se ven juntos en una
sola pantalla, sin scroll** — este es el criterio duro del rediseño de la v1.2; si
no se cumple, el detalle está creciendo de más. Todos los objetivos táctiles miden
44 px o más. Los 23 recursos son alcanzables en dos toques.

---

**Paso 13 — Accesibilidad**

Roles y `aria-label` en las zonas. Navegación completa por teclado con foco visible.
Los cambios de contenido tras seleccionar un recurso o un día se anuncian con
`aria-live="polite"`. Verificar que todo estado se entienda sin color.

**Atención particular a la rejilla semanal:** no tiene texto, así que sin etiquetas
es completamente invisible para un lector de pantalla. Cada bloque lleva
`aria-label="Miércoles 5, ocupado de 11:00 a 15:00"`; cada columna de día es un
`<button>` con nombre accesible propio; y el detalle del día es la ruta de lectura
completa para quien no ve la rejilla.

*Verificación:* recorrer y operar el sitio entero solo con `Tab` y `Enter`, incluida
la selección de un día en la rejilla. Con un lector de pantalla, la rejilla anuncia
la ocupación de cada día sin necesidad de ver el color. Capturar la pantalla en
escala de grises: sigue siendo posible distinguir libre de ocupado de bloqueado.

---

**Paso 14 — Rendimiento**

Íconos como sprite SVG en línea (cero peticiones). `defer` en los scripts. Sin
fuentes web. Medir con Lighthouse en modo móvil con throttling de 4G.

*Verificación:* **LCP < 2.0 s**, peso total transferido **< 300 KB** (el objetivo
real está por debajo de 60 KB), puntaje de accesibilidad **≥ 95**.

---

**Paso 15 — Documentación**

Escribir los dos documentos de `docs/` (ver sección 2, entregables) y el `README.md`.
Actualizar el bloque "Estado actual" del `CLAUDE.md` que ya se creó en el paso 1.

*Verificación:* alguien ajeno al proyecto agrega un recurso nuevo a la hoja siguiendo
solo el manual, y aparece en la web. Otra persona reconstruye el sitio desde cero en
menos de 15 minutos siguiendo solo la guía de despliegue.

---

**Paso 16 — Prueba con usuarios reales**

Tres alumnos que no participaron del proyecto reciben la URL por WhatsApp, sin
ninguna explicación, y se les pide responder: *"¿está libre la cortadora láser el
jueves a las 3 de la tarde?"*

*Verificación:* los tres responden correctamente en menos de 60 segundos, desde su
propio celular, sin hacer preguntas. Si alguno se traba, ahí está el defecto de
diseño — no en su forma de usarlo.

---

## 10. Configuración y variables de entorno

No hay variables de entorno: es un sitio estático sin secretos. La única
configuración es una constante visible en el código.

| Constante | Archivo | De dónde sale |
|-----------|---------|---------------|
| `URL_API` | `js/datos.js` | URL `/exec` que devuelve Apps Script al desplegar (paso 2). |
| `ID_HOJA` | `apps-script/ApiPublica.gs` | ID del archivo de Sheets: el tramo entre `/d/` y `/edit` en su URL. |
| `MOSTRAR_NOMBRES` | `apps-script/ApiPublica.gs` | Decisión del responsable: `completo`, `iniciales` o `ninguno`. Arranca en `completo`. |

**Que `URL_API` esté a la vista en el código no es un descuido.** Es un endpoint
público de solo lectura que no devuelve datos sensibles; ocultarlo en un sitio
estático es imposible y fingirlo sería peor.

**Cuentas necesarias:** una cuenta de GitHub, una de Vercel (plan Hobby, gratuito) y
acceso de edición al archivo de Google Sheets. Nada más.

**Comandos de arranque:**

```bash
git clone https://github.com/{usuario}/web-disponibilidad-fablab.git
cd web-disponibilidad-fablab

# Servidor local. Hace falta uno porque los módulos ES no cargan desde file://
python3 -m http.server 8000
# o, si hay Node instalado:
npx serve .
```

Abrir `http://localhost:8000`. No hay instalación de dependencias porque no hay
dependencias.

---

## 11. Despliegue

- **Dónde:** Vercel, plan Hobby, conectado al repositorio de GitHub.
- **Cómo:** *Add New Project* → importar el repo → framework preset **Other** → sin comando de build → *Output Directory* la raíz → *Deploy*. Cada `push` a `main` despliega automáticamente en menos de un minuto.
- **Dominio:** el subdominio `*.vercel.app` que asigna Vercel. Si el laboratorio consigue un subdominio institucional, se apunta un CNAME desde el panel de Vercel — no requiere cambiar nada del código. `{verificar: si UPC autoriza un subdominio}`
- **Variables en producción:** ninguna.
- **El Apps Script se despliega aparte**, desde su propio editor, y su URL no cambia entre versiones si se usa *Administrar implementaciones* → *Editar* en lugar de crear una implementación nueva. **Crear una implementación nueva genera una URL nueva y rompe la web** hasta actualizar `URL_API`. Es la trampa más común de Apps Script; está anotada en la guía de despliegue.

**Después de desplegar, verificar en el sitio publicado — no en local:**

1. Carga en un celular con datos móviles, no en WiFi.
2. Los 23 recursos aparecen.
3. Buscar `@` en la respuesta del endpoint desde el navegador: cero resultados.
4. Editar una celda de la hoja y verla reflejada en la web en menos de 60 s.
5. Activar el modo avión y recargar: aparece el banner ámbar con datos en caché.
6. Abrir en Safari de iPhone y en Chrome de Android. `Intl.DateTimeFormat` y CSS grid se comportan distinto entre motores; es donde aparecen las sorpresas.

---

## 12. Costos recurrentes

| Servicio | Plan | Costo | Cuándo deja de alcanzar el plan gratuito |
|----------|------|-------|------------------------------------------|
| Vercel | Hobby | **Gratis** | 100 GB de transferencia al mes. Con un peso de ~60 KB por visita, son más de un millón de visitas mensuales. Inalcanzable para este caso. `{verificar: límites vigentes en vercel.com/pricing}` |
| GitHub | Free | **Gratis** | Repositorios públicos ilimitados. |
| Google Apps Script | Cuenta gratuita de Google | **Gratis** | El límite relevante es el tiempo total de ejecución diario del script. `{verificar: cuota vigente en developers.google.com/apps-script/guides/services/quotas}` — ver el riesgo asociado en la sección 13. |
| Google Sheets | Ya existente | **Gratis** | Sin cambio: el proyecto no agrega uso. |
| Dominio propio | — | No se contrata | Se usa el subdominio de Vercel. |

**Costo recurrente total del proyecto: S/ 0.00.**

---

## 13. Riesgos

| Riesgo | Probabilidad | Qué hacer |
|--------|--------------|-----------|
| **Filtración de datos personales.** Que una versión futura lea la hoja por gviz "porque es más simple", o agregue una columna sensible al JSON. | **Media** | Es el riesgo más grave. Mitigación: el paso 2 y el paso 5 de la verificación de despliegue incluyen buscar `@` en la respuesta. La regla 3 de la sección 16 lo prohíbe explícitamente. `INCIDENTES` no se lee nunca. |
| **Cuota de ejecución de Apps Script.** Cada visitante dispara una ejecución cada 60 s. Cien alumnos con la pestaña abierta una hora son 6 000 ejecuciones. | **Media** | Envolver la respuesta en `CacheService.getScriptCache()` con 55 s de vigencia: todas las visitas dentro de ese lapso se sirven de un solo cálculo. Si aun así se satura, subir el polling a 120 s. **Implementar el caché desde el paso 2, no esperar a que falle.** |
| **La URL del Apps Script cambia** al crear una implementación nueva en vez de editar la existente. La web queda mostrando caché indefinidamente. | **Alta** | Documentado en la guía de despliegue con captura. El banner ámbar hace el fallo visible en vez de silencioso. |
| **El formato de la hoja cambia** — alguien renombra una columna o inserta una. | **Media** | El script busca las columnas **por nombre de encabezado**, no por posición, así que insertar o mover columnas no lo rompe. Renombrar una sí. El manual de mantenimiento lo advierte. |
| **Nadie registra bloqueos** con `TIPO = BLOQUEO`, y una máquina en mantenimiento aparece libre. | **Alta** | Es un riesgo de proceso, no técnico. El manual de mantenimiento incluye el procedimiento en una página. La consecuencia es un alumno que pide una máquina que no está disponible: molesto, no grave. |
| **Un alumno pide que se borre su nombre** de la web pública. | **Baja** | `MOSTRAR_NOMBRES = 'iniciales'` o `'ninguno'` en el Apps Script, y volver a desplegar. Menos de cinco minutos, sin tocar la web. |
| **Google cambia el comportamiento de Apps Script.** | **Baja** | Plan B: hoja espejo pública generada con `QUERY` desde la maestra, leída por gviz. El cliente solo cambia `datos.js`; el contrato de la sección 5.3 se mantiene igual. |

**Lo más probable que salga mal en este proyecto:** la cuota de Apps Script bajo uso
concurrente real. Se ve perfecto con una persona probando y se degrada con cincuenta
alumnos en un laboratorio. Por eso el `CacheService` no es opcional.

---

## 14. Supuestos a confirmar

- **`{verificar}` — Hex exactos de la paleta.** Los valores base (`#EDEDED`, `#F5233C`, `#2B3FD9`, `#C3DDF5`) se leyeron **aproximados de una imagen de referencia**. Si existen los valores exactos, sustituirlos y **volver a correr el cálculo de contraste** antes de publicar. Verde `#0F7B4F` y ámbar `#8A6A0B` son aportes propios para completar el semáforo; no vienen de la referencia.
- **`{verificar}` — Color institucional UPC.** Ya no es el color principal del sitio: la identidad visual pasó a la paleta de las referencias del responsable. Si el laboratorio exige presencia institucional, dónde aplicarla es una decisión pendiente.
- **`{verificar}` — Filas de bloqueo.** Se asume que el staff registrará el mantenimiento como filas en `RESERVAS` con `TIPO = BLOQUEO` y el motivo tomado de la pestaña `MOTIVOS`. Hoy no existe ninguna fila así. Si el laboratorio prefiere otro mecanismo, cambia el paso 5.
- **`{verificar}` — Motivo del bloqueo.** Se asume que el motivo se escribe en la columna `NOTAS`. Si se prefiere una columna nueva `MOTIVO`, es un cambio de una línea en `leerBloques`.
- **`{verificar}` — URL del simulador de uso.** Es una herramienta externa que ya existe y que Jose proporcionará. Se pega en la columna `SIMULADOR_URL` de la hoja, en las filas que corresponda. **La web no la construye ni la aloja.** Mientras la columna esté vacía, el botón simplemente no aparece y nada se rompe.
- **`{verificar}` — Ventana de 7 días atrás y 60 adelante.** Elegida para acotar el peso de la respuesta. Si las reservas se hacen con más anticipación, subir `DIAS_ADELANTE`.
- **`{verificar}` — Cuotas y límites vigentes** de Vercel Hobby y Apps Script (sección 12).
- **`{verificar}` — Subdominio institucional.** Se asume el subdominio de Vercel. Si UPC autoriza uno propio, es configuración, no código.
- **Asumido y decidido:** publicar nombre, carrera, curso y docente. Decisión explícita del responsable del laboratorio, reversible con `MOSTRAR_NOMBRES`.
- **Asumido y decidido:** el domingo queda **fuera de la rejilla semanal**, no en gris. El laboratorio está cerrado y una columna vacía permanente solo gasta ancho. Se compensa con una nota fija debajo de la rejilla.
- **Asumido:** el horario 09:00–21:00 de lunes a sábado es fijo y no varía por recurso ni por periodo académico.

---

## 15. CLAUDE.md del proyecto

Copiar a la raíz del proyecto nuevo:

```markdown
# Web de Disponibilidad — Fab Lab UPC Monterrico

## Qué es esto

Web pública de **solo consulta** que muestra la disponibilidad horaria de los 23
ambientes y equipos del Fab Lab UPC Monterrico. Lee las reservas de una hoja de
Google Sheets ya existente y las dibuja en un calendario. **No reserva nada:** el
alumno consulta y luego le pide a su docente que reserve por el canal actual.

**Dueño:** Fab Lab UPC Monterrico (Jose Anglas Santiago)
**En producción:** {URL de Vercel}
**Blueprint original:** `docs/2026-08-05_fablab_blueprint-web-disponibilidad.md`

## Stack

- **Framework:** ninguno. HTML + CSS + JavaScript vanilla, módulos ES nativos.
- **Lenguaje:** JavaScript con JSDoc. Sin TypeScript (exigiría build).
- **Estilos:** CSS moderno en `css/estilos.css`. Custom properties, grid.
- **Datos:** Google Sheets vía un Web App de Google Apps Script que devuelve JSON.
- **Build:** ninguno. Sin `package.json`, sin `node_modules`.
- **Despliegue:** Vercel conectado a GitHub. Cada push a `main` despliega.

**No agregar sin preguntar:** React, Vue, Svelte, Astro, Tailwind, Bootstrap,
cualquier librería de calendario o de fechas, bundlers, backend propio, base de
datos, Firebase, WebSockets. Este proyecto tiene pocas piezas **a propósito**: el
dueño no programa y no puede reparar lo que se rompa. Si algo parece necesitar una
dependencia, casi siempre se resuelve con 30 líneas de código propio.

## Estructura

```
index.html              # Única página
css/estilos.css         # Todo el CSS
js/app.js               # Punto de entrada
js/datos.js             # fetch + caché en localStorage + normalización
js/estado.js            # Estado en memoria: recurso, fecha y vista activos
js/semana.js            # Rejilla semanal: 720 filas × 6 columnas, sin texto
js/mes.js               # Vista mensual de densidad + conmutador
js/detalle-dia.js       # Resumen del día + lista cronológica de tramos
js/recursos.js          # Panel lateral, ficha y botón del simulador
js/util.js              # Hora de Lima, formateo, normalización
assets/iconos.svg       # Sprite SVG en línea
apps-script/ApiPublica.gs   # El doGet. Se pega en el editor de Apps Script.
docs/                   # Manual de la hoja + guía de despliegue
```

## Comandos

```bash
python3 -m http.server 8000   # servidor local (los módulos ES no cargan con file://)
# no hay instalación, ni build, ni tests automatizados
```

## Datos

No hay base de datos. La fuente es el archivo de Sheets **"Reservas FabLab"**.

| Pestaña | Se lee | Qué guarda |
|---------|--------|------------|
| `RECURSOS` | **Sí** | 23 recursos: nombre, condiciones de uso, grupo, `SIMULADOR_URL` |
| `RESERVAS` | **Sí**, filtrada | Reservas y bloqueos: fecha, recurso, `INI_MIN`/`FIN_MIN`, tipo, estado |
| `INCIDENTES` | **NUNCA** | Conducta de alumnos identificados |
| `DOCENTES` `STAFF` `CURSOS` `CARRERAS` `MOTIVOS` `HOLDS` | No | — |

**La hoja es la única fuente de verdad.** Ningún recurso, categoría, horario ni
reserva se escribe duro en el código. Agregar un equipo es editar la hoja.

## Privacidad — la regla más importante de este proyecto

La hoja contiene correos institucionales de alumnos y docentes, y comentarios sobre
conducta de alumnos identificados. **La hoja nunca se comparte públicamente.** El
Apps Script corre con los permisos del dueño y devuelve solo campos publicables.

Se publican: `RECURSO`, `FECHA`, `INI_MIN`, `FIN_MIN`, `TIPO`, `ALUMNO`, `CARRERA`,
`CURSO`, `DOCENTE`.

**Nunca se publican:** `EMAIL_DOCENTE`, `CORREO_ALUMNO`, `NOTAS`,
`ACEPTA_CONDICIONES`, ni nada de `INCIDENTES`.

Prueba de humo obligatoria tras cualquier cambio al script: abrir la URL `/exec` y
buscar `@`. **Cero resultados o no se despliega.**

## Convenciones

- **Idioma del código:** español en nombres de funciones y variables, consistente con este archivo.
- **Idioma de la interfaz:** español. Sin tecnicismos.
- **Archivos:** kebab-case.
- **Fechas visibles:** `DD/MM/AAAA`. Horas en formato 24 h.
- **Zona horaria:** `America/Lima` siempre, calculada con `Intl.DateTimeFormat` y nunca tomada del dispositivo.
- **Nomenclatura de documentos:** `AAAA-MM-DD_fablab_descripcion-corta.ext`, sin espacios ni tildes.

## Reglas del proyecto

1. **La hoja manda.** Nada de datos de recursos, categorías, horarios ni reservas escrito en el código.
2. **Sin backend.** Si algo exige servidor, base de datos o autenticación, está fuera de alcance. Proponer la alternativa sin servidor o descartarlo.
3. **Nunca exponer datos personales.** Ver la sección de privacidad. `INCIDENTES` no se lee jamás.
4. **"Tiempo real" es polling** cada 60 s con timestamp visible y botón de recarga. Sin WebSockets, sin Firebase, sin suscripciones.
5. **Degradación explícita.** Si el endpoint no responde, mostrar el caché con aviso visible. Nunca una pantalla en blanco ni datos viejos en silencio.
6. **Tolerancia a datos sucios.** Una fila mal escrita se descarta con `console.warn` y el resto se dibuja. Nunca un error en pantalla.
7. **La animación se justifica o se elimina.** Máximo 300 ms. `prefers-reduced-motion` siempre respetado.
8. **Sin dependencias de CDN críticas para el render.**
9. **Sin scroll horizontal en móvil**, en ninguna parte, en ningún ancho.
10. **Probar en celular real antes de dar algo por terminado.** Es el escenario de uso principal.
11. **Cada vista del calendario muestra solo lo que la anterior no puede** — y eso incluye la proporción, no solo el texto. El mes no muestra horas. La semana no muestra texto. **El detalle no muestra proporción:** filas de altura uniforme, porque la proporción ya la dio la rejilla. Romper esto es por donde el diseño se degrada, y ya pasó una vez en la v1.1.
12. **Un solo componente por vista, para escritorio y celular.** Solo cambian las alturas por custom property. Si aparece la necesidad de un componente alternativo para móvil, es señal de que el diseño está mal.
13. **La web no simula nada.** El botón del simulador es un enlace externo controlado por la columna `SIMULADOR_URL` de la hoja.
14. **El azul nunca es un estado.** Es cromo: retícula, navegación, selección, "ahora". Los estados son verde, carmesí y ámbar, y no se usan para nada más.
15. **El carmesí `#F5233C` no lleva texto encima** — 4.05:1, por debajo de AA. Es relleno decorativo. Todo texto rojo usa `#C41230`.
16. **Sin vidrio esmerilado ni `backdrop-filter`.** La única transparencia permitida es el resalte de selección y el fondo de las tarjetas-día, que deja ver la retícula.
17. **Un componente por vista; el ancho lo resuelven las `container query`, no las `media query` de pantalla.** Si aparece un componente alternativo para móvil, el diseño está mal.

## Al trabajar en este proyecto

- Antes de agregar una dependencia, resolverlo con lo que ya está.
- Señalar la sobre-ingeniería de forma explícita y proponer la versión simple, aunque el pedido venga en sentido contrario.
- Cambios grandes: explicar el plan antes de escribir código.
- Si algo del blueprint ya no aplica, decirlo en vez de improvisar en silencio.

## Estado actual

**Listo:** nada todavía.
**Pendiente:** los 16 pasos de la sección 9 del blueprint.
```

---

## 16. Reglas no negociables de este proyecto

1. Seguir el orden de construcción de la sección 9. No saltarse pasos ni reordenarlos.
2. No agregar ninguna dependencia. La sección 3 lista qué se descartó y por qué.
3. **Ningún dato personal más allá de los siete campos publicables de la sección 5.3.** `INCIDENTES` no se lee jamás. Verificar buscando `@` en la respuesta del endpoint después de cada cambio al Apps Script.
4. La hoja de Google Sheets es la única fuente de verdad. Ni un recurso, ni una categoría, ni un horario escrito en el código.
5. Todo estado de carga y de error tiene su interfaz. Nunca una pantalla en blanco ni un error técnico frente al alumno.
6. Zona horaria `America/Lima` calculada explícitamente, nunca heredada del dispositivo.
7. Cero scroll horizontal en móvil, en cualquier ancho desde 320 px.
8. Probar en un celular real antes de dar cualquier paso por terminado.
9. No re-abrir las decisiones cerradas: sin reservas desde la web, sin login, sin backend, sin base de datos, hosting gratuito, español, mobile-first.
10. Si el blueprint pide algo que resultó ser mala idea al construirlo, **decirlo** en vez de improvisar en silencio.

---

## 17. Historial de versiones

| Versión | Fecha | Cambios |
|---------|-------|---------|
| 1.0 | 2026-08-05 | Versión inicial. Calendario mensual + línea de tiempo horizontal del día. |
| **1.3** | **2026-08-05** | **Sistema visual completo**, a partir de las referencias del responsable. Paleta nueva con contrastes **verificados numéricamente**: azul `#2B3FD9` como cromo, carmesí como *ocupado*, verde *libre*, ámbar *bloqueado*; hallazgo: el carmesí puro no puede llevar texto. **Lateral en acordeón** con contador de máquinas y de libres por grupo. **Semana: retícula de horas al fondo + una tarjeta translúcida por día**, con los tres estados dibujados y rótulo condicionado por `container query`. **Se elimina el redondeo a la media hora** de la v1.2 — ya no hace falta. **Detalle en riel de tiempo** con nodo azul para "ahora". Tipografía del sistema trabajada a pesos 800; sin fuentes web. **Descartado el vidrio esmerilado** por contraste no calculable y jank en móvil. |
| 1.2 | 2026-08-05 | **El detalle del día deja de ser una columna proporcional** y pasa a **franja de resumen + lista cronológica de filas uniformes** (totales por estado y próxima ventana libre). Motivo: la columna proporcional repetía la forma que ya daba la rejilla semanal, y esa redundancia era la causa real de que se viera deforme. Baja de ~480 px a ~200 px en celular, y ahora rejilla y detalle entran juntos en una pantalla. **Rejilla semanal con retícula:** líneas de hora, redondeo a la media hora hacia afuera (solo en la rejilla) y bandas de jornada alineadas con la vista mensual. Se elimina un CSS grid de 720 filas — **menos código que la v1.1**. |
| 1.1 | 2026-08-05 | **Calendario de tres niveles:** vista semanal en rejilla horas × días (por defecto), vista mensual de densidad, y conmutador entre ambas. **Detalle del día pasa de barra horizontal a columna vertical**, con el texto dentro del bloque en vez de en una lista auxiliar. **Domingo fuera de la rejilla.** Rejilla semanal sin texto, con el mismo componente en escritorio y celular. Nueva columna `SIMULADOR_URL` en `RECURSOS` y botón de enlace a simulador externo. Requisitos de accesibilidad específicos para la rejilla sin texto. |

---

*Blueprint generado por El Arquitecto · Krea Lab · 2026-08-05*
