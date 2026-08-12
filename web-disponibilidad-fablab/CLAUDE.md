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
- **Estilos:** CSS moderno en `css/estilos.css`. Custom properties, grid, container queries.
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
index.html              # Única página (incluye el sprite SVG en línea)
css/estilos.css         # Todo el CSS
js/app.js               # Punto de entrada: carga → estado → render, polling, URL
js/datos.js             # fetch + caché en localStorage + normalización
js/estado.js            # Estado en memoria + lecturas derivadas (tramos, densidad, estado en vivo)
js/semana.js            # Rejilla semanal: 720 filas × 6 columnas, sin texto
js/mes.js               # Vista mensual de densidad + conmutador
js/detalle-dia.js       # Resumen del día + riel de tiempo cronológico
js/recursos.js          # Panel lateral en acordeón, ficha y botón del simulador
js/util.js              # Hora de Lima, formateo, normalización
js/demo.js              # Datos de ejemplo para ?demo=1 (no es producción)
assets/iconos.svg       # Fuente del sprite (el sprite real va inline en index.html)
apps-script/ApiPublica.gs   # El doGet. Se pega en el editor de Apps Script.
docs/                   # Blueprint, mockup, manual de la hoja y guía de despliegue
```

## Comandos

```bash
python -m http.server 8000   # servidor local (los módulos ES no cargan con file://)
# no hay instalación, ni build, ni tests automatizados
```

Vista previa sin endpoint: abrir `http://localhost:8000/index.html?demo=1`.

## Configuración

| Constante | Archivo | De dónde sale |
|-----------|---------|---------------|
| `URL_API` | `js/datos.js` | URL `/exec` que devuelve Apps Script al desplegar. |
| `ID_HOJA` | `apps-script/ApiPublica.gs` | ID del archivo de Sheets (entre `/d/` y `/edit`). |
| `MOSTRAR_NOMBRES` | `apps-script/ApiPublica.gs` | `completo`, `iniciales` o `ninguno`. Arranca en `completo`. |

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

**Nunca se publican:** `EMAIL_DOCENTE`, `CORREO_ALUMNO`, `NOTAS` (salvo el motivo de
un bloqueo), `ACEPTA_CONDICIONES`, ni nada de `INCIDENTES`.

Prueba de humo obligatoria tras cualquier cambio al script: abrir la URL `/exec` y
buscar `@`. **Cero resultados o no se despliega.**

## Convenciones

- **Idioma del código:** español en nombres de funciones y variables.
- **Idioma de la interfaz:** español. Sin tecnicismos.
- **Archivos:** kebab-case.
- **Fechas visibles:** `DD/MM/AAAA`. Horas en formato 24 h.
- **Zona horaria:** `America/Lima` siempre, calculada con `Intl.DateTimeFormat` y nunca tomada del dispositivo.
- **Nomenclatura de documentos:** `AAAA-MM-DD_fablab_descripcion-corta.ext`, sin espacios ni tildes.

## Reglas del proyecto

1. **La hoja manda.** Nada de datos de recursos, categorías, horarios ni reservas escrito en el código.
2. **Sin backend.** Si algo exige servidor, base de datos o autenticación, está fuera de alcance.
3. **Nunca exponer datos personales.** Ver la sección de privacidad. `INCIDENTES` no se lee jamás.
4. **"Tiempo real" es polling** cada 60 s con timestamp visible y botón de recarga. Sin WebSockets ni Firebase.
5. **Degradación explícita.** Si el endpoint no responde, mostrar el caché con aviso visible. Nunca pantalla en blanco.
6. **Tolerancia a datos sucios.** Una fila mala se descarta con `console.warn` y el resto se dibuja. Nunca un error en pantalla.
7. **La animación se justifica o se elimina.** Máximo 300 ms. `prefers-reduced-motion` siempre respetado.
8. **Sin dependencias de CDN críticas para el render.**
9. **Sin scroll horizontal en móvil**, en ninguna parte, en ningún ancho.
10. **Probar en celular real antes de dar algo por terminado.**
11. **Cada vista del calendario muestra solo lo que la anterior no puede** — incluida la proporción. El mes no muestra horas. La semana no muestra texto. El detalle no muestra proporción (filas uniformes).
12. **Un solo componente por vista, para escritorio y celular.** Solo cambian las alturas por custom property.
13. **La web no simula nada.** El botón del simulador es un enlace externo controlado por la columna `SIMULADOR_URL`.
14. **El azul nunca es un estado.** Es cromo: retícula, navegación, selección, "ahora". Los estados son verde, carmesí y ámbar.
15. **El carmesí `#F5233C` no lleva texto encima** — 4.05:1, por debajo de AA. Es relleno decorativo. Todo texto rojo usa `#C41230`.
16. **Sin vidrio esmerilado ni `backdrop-filter`.** La única transparencia permitida es el resalte de selección y el fondo de las tarjetas-día.
17. **El ancho lo resuelven las `container query`, no las `media query` de pantalla.**

## Al trabajar en este proyecto

- Antes de agregar una dependencia, resolverlo con lo que ya está.
- Señalar la sobre-ingeniería de forma explícita y proponer la versión simple.
- Cambios grandes: explicar el plan antes de escribir código.
- Si algo del blueprint ya no aplica, decirlo en vez de improvisar en silencio.

## Estado actual

**Listo (código local, verificado en modo demo):**
- Estructura y despliegue: `index.html`, `css/estilos.css`, todos los módulos `js/`.
- Capa de datos con caché y normalización tolerante a datos sucios (`datos.js`).
- Panel lateral en acordeón con contador de libres, búsqueda y ficha (`recursos.js`).
- Detalle del día: resumen + riel de tiempo (`detalle-dia.js`).
- Rejilla semanal con tarjetas translúcidas y container query (`semana.js`).
- Vista mensual de densidad + conmutador (`mes.js`).
- Estado en vivo con reloj de Lima, 8 estados de interfaz, polling 60 s y estado en la URL (`app.js`, `util.js`).
- Apps Script con filtro de privacidad y `CacheService` (`apps-script/ApiPublica.gs`).
- Sistema visual v1.3 copiado del mockup; adaptación a móvil; accesibilidad.

**Pendiente (requiere acceso de Jose, no se puede hacer desde el código):**
- **Paso 1–2:** crear el repo, conectar Vercel, y **desplegar el Apps Script** para
  obtener la URL `/exec`. Pegar esa URL en `URL_API` de `js/datos.js` y el `ID_HOJA`
  en `ApiPublica.gs`.
- Agregar la columna `SIMULADOR_URL` a la pestaña `RECURSOS` (opcional, por recurso).
- **Paso 16:** prueba con 3 alumnos reales.
- Ver los `{verificar}` de la sección 14 del blueprint (hex exactos de la paleta,
  color institucional UPC, ventana de días, cuotas).

**Nota de diseño:** el acordeón de "Condiciones de uso" de la ficha arranca **abierto
en escritorio y cerrado en celular** (≤900px), según la sección 7 del blueprint. Si el
usuario lo abre o cierra a mano, se respeta su elección hasta que cambie de recurso
(`condPref` en `recursos.js`).
