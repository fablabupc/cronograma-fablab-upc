# Opción 5 — "El taller en movimiento"

Guardada el 2026-08-11. Revisada el mismo día, cuatro tandas de cambios más.


> ## ⚠ La copia completa está en otra carpeta
>
> Esta carpeta guarda **solo el CSS de la opción y su historial**. La versión
> final, completa y autónoma —con `index.html`, todo el JavaScript y todos los
> medios— está en **`CRONOGRAMA FAB LAB/opcion-5/`**, fuera de la web.
>
> Está fuera a propósito: una copia entera del sitio dentro de `css/` se
> desplegaría en Vercel como una segunda web duplicada.

Deriva de la **Opción 4**: misma paleta Purposium, mismo vidrio esmerilado,
mismos estados, mismos dos temas. Cambia una sola cosa: el fondo es un **vídeo
en bucle** del laboratorio en lugar de una foto fija.

---

## Revisión del 2026-08-11 · segunda tanda

Siete cambios pedidos por Jose. Todos verificados renderizando en Chromium
sobre un servidor real, no mirando el código.

### 1. El vídeo va y vuelve · bucle infinito sin corte

El vídeo ya no salta del final al principio. Ahora dura el doble: se reproduce
hacia delante y **vuelve hacia atrás por donde vino**. Como el último fotograma
del camino de vuelta es el vecino del primero, el bucle no tiene costura.

```
[0:v]…,split[a][b];[b]reverse,trim=start_frame=1:end_frame=150,setpts=PTS-STARTPTS[rv];[a][rv]concat=n=2:v=1
```

Los dos `trim` no son adorno: sin ellos el fotograma de la vuelta se repetiría
en la costura y el primero se repetiría en el salto del bucle. Dos parones de
66 ms cada 20 s — pequeños, pero se ven.

**Comprobado, no supuesto.** Buscando para cada fotograma de la segunda mitad
cuál de la primera se le parece más:

| salida | se parece más a | esperado |
|---|---|---|
| f151 | f149 | f149 ✔ |
| f160 | f140 | f140 ✔ |
| f200 | f100 | f100 ✔ |
| f250 | f50 | f50 ✔ |
| f299 | f1 | f1 ✔ |

Es un palíndromo exacto. Peso: 300 fotogramas, 20 s, **38 KB** en webm.

### 2. Bloques traslúcidos · el vídeo se ve a través de las reservas

Los bloques pasan de opacos a **72 %**. El número no es estético, es un techo
medido: por debajo de **0.665** el subtítulo del bloque bloqueado en tema día
cae de 4.5:1, y por debajo de **0.659** cae el del bloque reservado en tema
noche. 0.72 deja margen en los dos y no roza el límite.

Peor caso sobre **9004 muestras de fondo** — los 300 fotogramas del bucle, más
los dos píxeles de luminancia extrema del vídeo entero, más negro y blanco
puros por si acaso:

| Tema | reservado | bloqueado | libre |
|---|---|---|---|
| **Día** | 9.42 / 6.87 | 6.62 / 5.34 | 15.35 / 9.86 |
| **Noche** | 6.40 / 5.02 | 13.77 / 10.37 | 6.45 / 5.20 |

(título / subtítulo. El subtítulo va al 85 % de opacidad, y eso está contado.)

El bloque *libre* del tema día también baja: de blanco `.72` a blanco `.55`.

Un detalle que hubo que corregir: el `· Reservado` del título iba al 80 % de
opacidad y en tema noche se quedaba en **4.42**, por debajo del umbral. Ahora
va al 85 % y sube a 5.02. Es el tipo de fallo que solo aparece si se mide.

### 3. Cabecera · el nombre como título

Fuera el subtítulo "Disponibilidad de equipos y ambientes". El título pasa de
16.5 px / 600 a **23 px / 700**, y el logo de 38 a 46 px. Además ahora es un
`<h1>` de verdad, que antes no lo era.

### 4. Lateral · sin estado y con el grupo a la vista

Fuera el "Libre" / "Ocupado hasta…" bajo cada equipo: ya está en la ficha de la
derecha y en el calendario, que es donde se consulta.

Para que se vea de qué grupo cuelga cada equipo, dos señales a la vez:

- los equipos van **sangrados 26 px** y unidos por un **carril vertical**
  continuo (el carril se estira 2 px arriba y abajo para tapar el margen entre
  fichas y leerse como una línea, no como guiones sueltos);
- el encabezado del grupo abierto se pinta en **morado y negrita**.

### 5. Título de semana grande y "Esta semana" aparte

"Semana 7" pasa de 19 px / 600 a **27 px / 700**: es el título de la zona, y el
rango de fechas su apoyo.

El botón **"Esta semana" sale de entre las flechas** y se va al final del grupo
(`order:3`). Las flechas quedan juntas como un par y el botón de volver queda
separado, que es lo que se busca cuando uno se ha perdido navegando. Cero
cambios en el JS: es una línea de CSS.

### 6. Vista de mes · el día se llena

Fuera los cuatro cuadritos de densidad. Ahora cada día lleva un **porcentaje** y
se **llena desde abajo** como un vaso.

**Por qué la cara del día se pinta dos veces.** El relleno sube y acaba tapando
el número. Un solo color de texto no puede servir para la tarjeta vacía y para
el relleno a la vez: en día el relleno es verde claro (pide texto navy) sobre
tarjeta casi blanca; en noche el relleno es verde claro (pide navy) sobre
tarjeta navy (pide texto claro). La salida es pintar la cara dos veces y
recortar la de arriba exactamente a la altura del agua con `clip-path`. Cada
mitad de la cifra lleva el color que le toca y el contraste **nunca baja de
8:1** en ninguno de los dos temas.

Detalles que costaron una pasada de más:

- La tarjeta **no lleva borde**: con `border-box`, el recorte del relleno y la
  línea de nivel se desalineaban 1 px. El filo va como sombra interior.
- La línea de nivel son los 2 px de **arriba del relleno**, no una línea
  flotando encima: `bottom:calc(var(--llen) - 2px)`. Sin el `-2px` quedaba un
  hueco visible entre la línea y el agua. Medido: desalineación 0 px.
- **El "0 %" no se escribe.** Un mes tranquilo son veinte celdas repitiendo la
  misma cifra sin decir nada. La tarjeta vacía ya lo dice.
- El bloque de texto va un poco por encima del centro, así el nivel del agua
  pasa por debajo en los días flojos (hasta ~39 %), que son la mayoría.

El porcentaje se calcula sobre `tramosDia`, no sobre los bloques crudos: así
dos reservas encimadas no cuentan doble y nunca puede pasar de 100.

### 7. Horas centradas y rejilla por detrás

Las etiquetas de hora ahora caen **exactamente** sobre su línea de la rejilla.
El desvío medido antes era de hasta 2 px por una razón tonta pero real: `.dia`
mide `var(--hh)*12` **con** borde de 1 px, así que su rejilla de 720 minutos
solo ocupa `var(--hh)*12 - 2px`. El eje repartía 12 filas sobre la altura
completa. Se arregla dándole al eje la misma caja interior con `padding:1px 0`.

**Desvío tras el arreglo: 0.02 px en las doce horas, en los dos temas.**

La rejilla horaria va en el **fondo de la tarjeta**, una línea por hora con el
mismo paso. Como los bloques ahora son traslúcidos, se ve por debajo de ellos
y se entiende a qué hora empieza cada reserva sin contar cuadros. Las tarjetas
no se tocaron.

---

## Revisión del 2026-08-11 · quinta tanda

### 1. El carril ya no choca con la pastilla azul

Estaba pegado al borde de `.rec`, así que al seleccionar un equipo la pastilla
morada se lo comía. `.rec` pasa a 32 px de margen y el carril a `-4.5px`: su
centro sigue cayendo en los 28.5 px de la flecha del grupo (**0 px de
desalineación**, medido) y quedan **2.5 px de aire** hasta la pastilla.

El relleno izquierdo de `.rec` baja de 14 a 11 para que el nombre del equipo
caiga en 43 px, exactamente donde empieza el nombre del grupo.

### 2 y 3. Dos notas fuera

- Fuera *"El rayado marca los días bloqueados"* de la leyenda del mes.
- Fuera *"Fab Lab cerrado los domingos"* de la vista de semana.

La columna del domingo no existe en la rejilla, así que la nota explicaba algo
que ya se veía solo.

### 4. Simulador en todo el grupo CNC

Las cinco máquinas del grupo muestran ya el botón. **Ojo con esto:** el enlace
sale del endpoint, no del código — en producción hay que rellenar la columna
del simulador en la hoja para las cinco. Lo que se ha cambiado son los datos de
ejemplo (`?demo=1`), para poder verlo.

Si las cinco comparten el mismo simulador, se puede poner una URL por grupo en
vez de una por máquina; es un cambio de cinco líneas, pero hace falta la URL.

### 5. Marco de foto en la ficha

El cuadrito azul con el icono se sustituye por un **marco 4:3 de esquinas
redondeadas** (18 px, el mismo radio que las tarjetas del calendario).

Dos decisiones que conviene entender:

- **Si no hay foto, el mismo marco muestra el icono del grupo.** La ficha no
  cambia de forma según haya imagen o no — que es lo que hace que un catálogo a
  medio llenar se vea roto.
- **La foto solo se pide si el id está en la lista `CON_FOTO`** de
  `recursos.js`. Un `<img>` apuntando a un archivo que no existe es una
  petición fallida; con 23 equipos sin foto serían 23 errores en cada carga.
  La lista es el precio de no tener eso.

Todo el procedimiento —nombre del archivo, formato, peso objetivo y de dónde
sacar las fotos— está en **`assets/equipos/LEEME.md`**.

**Las fotos no las puedo descargar yo.** Este entorno no permite bajar imágenes
de internet, así que el marco está hecho y vacío. Y la recomendación de fondo:
mejor fotos de las máquinas reales del laboratorio que renders de catálogo — el
alumno reconoce el equipo que se va a encontrar, y no hay problema de derechos.

### 6. "Ahora" en la leyenda: una raya con un punto

Era un bloque de color como los otros tres estados, y no lo es: sobre la
rejilla es una línea con un punto. Ahora la muestra se parece a la cosa —
2 px de raya y un punto de 8 px, los mismos que la marca real.

### 7. Las líneas separadoras, visibles en tema día

Mismo fallo que tenía el carril del lateral: usaban `--filo`, que es **el canto
de cristal** (blanco). Sobre un panel casi blanco no se ven. Afectaba al riel
vertical del detalle del día, a los separadores entre tramos, al borde superior
de las leyendas y al del acordeón de condiciones.

Token nuevo, **`--linea`**: `rgba(27,27,57,.16)` en día, `rgba(255,255,255,.18)`
en noche. Un separador tiene que contrastar con el panel; un canto de cristal
tiene que brillar sobre él. Son dos trabajos distintos y ahora son dos tokens
distintos.

---

## Revisión del 2026-08-11 · cuarta tanda

### 0. Primero, un fallo que escondía a los demás

Jose reportó que la vista de mes seguía con las barras viejas y la leyenda de
"mañana · mediodía · tarde · noche". No era un cambio que faltara: era **la
caché del navegador**.

`?v=N` en el `<link>` del CSS solo refresca el CSS. Los módulos `js/*.js` se
los quedaba el navegador y seguía sirviendo la versión anterior. El síntoma
despista mucho porque la web se ve con los estilos nuevos y se comporta con la
lógica vieja — que es exactamente lo que pasaba: la cabecera de zona salía en
rejilla de tres columnas (CSS nuevo) pero con el `<h3>`, `.nav` y `.conm` de
antes (JS viejo).

Arreglado poniendo la versión **también en el JavaScript**: en el `<script>` de
`index.html` y en cada `import` de cada módulo. Al publicar hay que subirla en
todos a la vez — el comando exacto está en `COMO-VERLO.md`. Hay una
comprobación que verifica que todos los `?v=` llevan el mismo número y que
ningún módulo importa sin versión.

### 1. El carril del lateral, alineado con la flecha del grupo

La cuenta, desde el borde del panel: `.gh` tiene margen 10 + relleno 14, y la
flecha mide 9 de ancho, o sea que su centro cae en **28.5 px**. Con `.rec` a
30 px de margen y el carril en `-2.5px`, el centro del carril cae también en
28.5. Medido en el navegador: **0 px de desalineación** en los dos temas.

Está anotado en el CSS con la aritmética, porque si algún día cambia el relleno
de `.gh` o el ancho de `.chev` hay que rehacerla.

### 2. Vista de mes ordenada

- **El mes también centrado entre las flechas**, igual que la semana. Antes no
  lo estaba por el problema de caché de arriba, no por diseño. Medido: 0 px.
- **Fuera el muestrario de colores.** Ya no hace falta: el relleno y la cifra se
  explican solos. Queda una sola línea: *"El porcentaje es el nivel de uso de
  ese día, sobre las 12 h de operación (09:00 – 21:00). El rayado marca los
  días bloqueados."*
- **Número arriba a la izquierda, porcentaje abajo a la derecha**, en esquinas
  opuestas. Antes iban juntos en el centro y el nivel del agua los cortaba a
  los dos a la vez. Ahora hay **38.5 px de separación** y el número —que es lo
  que se busca al ojear el mes— está en la esquina que no se moja hasta el
  100 %. La celda crece de 74 a 86 px para que quepa la separación.

### 3. El botón del simulador

"Simulador de uso" → **"Simula el tiempo de uso"**, y fuera el "Se abre en otra
pestaña" de debajo.

Sigue abriéndose en otra pestaña —dejar el cronograma para ir al simulador y
perder la semana que estabas mirando sería peor— pero el aviso ya no se ve. Va
en el `aria-label`, así que quien use lector de pantalla lo sigue oyendo. Es el
compromiso honesto: no se ve, pero no se oculta.

### 4. Pie de página

Pastilla flotante de cristal, igual que la cabecera. No podía ir como texto
suelto sobre el vídeo: ahí el contraste no se puede acotar.

> Diseñado y elaborado por **Jose Anglas Santiago**
> ¿Ves algo raro en el cronograma? Escribe a jose.anglas@upc.pe

**Nota de privacidad.** Este correo es la única dirección que aparece en toda la
web, está puesta a mano y es la de contacto de Jose — no sale de la hoja. La
prueba de humo del proyecto (buscar `@` y que no aparezca ninguno) sigue siendo
sobre **la respuesta del Apps Script**, no sobre el HTML. Comprobado: en todo el
código publicado no hay ningún otro correo.

---

## Revisión del 2026-08-11 · tercera tanda

Cuatro cambios más.

### 1. La línea que agrupa los equipos, ahora visible en tema día

El carril del lateral usaba `--filo`, que en tema día es **blanco al 72 %**:
blanco sobre un panel casi blanco. En noche se veía; en día no existía.

Ahora tiene su propio token, `--carril`: `rgba(27,27,57,.28)` en día y
`rgba(255,255,255,.30)` en noche. Un token por trabajo, no un token reutilizado
porque "más o menos vale".

### 2. El título entre las flechas, "Esta semana" a la izquierda

La cabecera de zona pasa de flex a **rejilla de tres columnas**:

```
[Esta semana]        ‹  Semana 7  ›        [Semana | Mes]
                        24 – 29 ago
```

Las columnas de los lados son `1fr` para que el centro esté centrado de
verdad y no se desplace según lo que midan los botones. Medido: el centro del
título coincide con el centro de la cabecera al **píxel exacto** (0 px de
desvío) en los dos temas y en las dos vistas.

El `min-width:210px` del `<h3>` no es un capricho: sin él las flechas bailan al
pasar de "Semana 9" a "Vacaciones", o de "mayo" a "septiembre".

Por debajo de 1180 px el título se pone en su propia fila y los dos controles
debajo, uno a cada lado.

### 3. Más cristal · panel del 86 % al 76 %

Y aquí es donde el trabajo se puso interesante, porque **no es gratis**.

Barrido del peor caso sobre 50 004 muestras de fondo:

| Panel | peor texto DÍA | peor texto NOCHE |
|---|---|---|
| .86 (antes) | 4.90 | 5.04 |
| .82 | 4.44 ✗ | 5.03 |
| .78 | 4.00 ✗ | 4.44 ✗ |

Con las tintas de antes, **el 86 % ya estaba en el límite**: no había margen
para bajar ni cuatro puntos. Para llegar al 76 % hubo que rehacer la escala de
tintas — con más vídeo detrás, el texto necesita más cuerpo:

| Token | día antes → ahora | noche antes → ahora |
|---|---|---|
| `--tinta` | `#1B1B39` (igual) | `#F2F4F7` (igual) |
| `--tinta2` | `#41496B` → **`#383F5C`** | `#D6DCF5` → **`#E2E6FA`** |
| `--tinta3` | `#525A7A` → **`#464E6B`** | `#C3CBEC` → **`#D2D8F2`** |
| `--reserv` | `#496D18` → **`#355010`** | `#B7E06A` → **`#C6E88A`** |

**El 76 % es el suelo, no una preferencia.** Al 72 %, `--tinta3` tendría que
igualar a `--tinta2` en día; al 68 %, tendría que igualar a `--tinta` en noche.
En los dos casos la escala de tres tintas se colapsa a dos y se pierde la
jerarquía del texto secundario. Se puede bajar más si algún día se acepta eso;
hoy no compensa.

### Un fallo que llevaba tiempo ahí

Midiendo esto salió que **`--purp` (#3965FA) nunca cumplió como color de
texto**: 3.44 sobre el panel al 86 % — es decir, fallaba ya antes de tocar
nada. Afectaba a la hora de la próxima ventana libre, al rótulo del día activo
y a la hora de la fila "ahora". En noche, `--soft` daba 3.82.

Arreglado con un token nuevo, **`--acento-tx`** (`#24429F` en día, `#C6D6FE` en
noche), solo para texto. `--purp` y `--soft` se quedan donde siempre
cumplieron: rellenos, anillos, líneas y marcas.

De paso, las parejas de reglas día/noche de esos cinco sitios se fusionaron en
una sola regla cada una — el token ya cambia con el tema.

### 4. Cabecera flotante con botón de Inicio

La franja pegada a los bordes pasa a ser una **pastilla flotante** con las
mismas esquinas que los paneles (`--r`, 24 px) y margen a los lados.

Reparto en tres columnas: **Inicio a la izquierda**, marca centrada (medido: 0
px de desvío), tema y estado a la derecha. El botón de Inicio apunta a
`https://pagina-fablab-upc-indol.vercel.app/` y abre en la misma pestaña, que es lo
que espera alguien que pulsa "Inicio".

Por debajo de 900 px la marca se pone arriba a lo ancho y los dos controles
debajo, uno a cada lado. **No se oculta nada.**

### Extra · el calendario ya no se queda mudo en portátiles

Al medir el ancho de las tarjetas salió esto: el corte de la *container query*
estaba en 112 px y apagaba **todo** el texto de golpe. En un portátil de
1440 px la columna del día mide 92 px, así que el calendario se quedaba en
barras de color sin una sola hora escrita.

Ahora degrada en tres escalones en vez de uno:

| Ancho de la tarjeta | Qué se ve |
|---|---|
| > 150 px | `12:00 – 16:00 · Reservado` + el curso |
| 112 – 150 px | `12:00 – 16:00` + el curso |
| 72 – 112 px | `12:00 – 16:00` |
| < 72 px | solo el color |

Comprobado a 1920, 1600, 1440, 1366, 1280, 1180, 1100 y 1000 px: **en ninguno
se corta el texto a media palabra**.

---

## ⚠ Esta opción NO es solo CSS

Es la **única** de las cinco que necesita tocar `index.html`. Un vídeo es un
elemento del DOM: el CSS puede poner una imagen de fondo, pero no puede crear
un `<video>`.

El fragmento exacto está en **`index-fragmento.html`**.

**Si no se aplica el fragmento, la opción sigue funcionando** y muestra la foto
fija de la Opción 4. No se rompe nada; solo no hay movimiento.

## ⚠ Corregido el 2026-08-11 · primera tanda

### El vídeo se reproducía pero no se percibía

`readyState 4`, `paused false`, `currentTime` avanzando — el vídeo funcionaba.
El problema era el **velo de pantalla completa**, heredado de la Opción 4.

El velo tenía sentido con una foto fija: acotaba el contraste del texto sin
importar qué hubiera detrás. Con vídeo lo mata. Medido sobre los fotogramas, el
fondo ya compuesto variaba **1.57:1** en tema noche. Una relación de 1.5:1 en la
zona oscura es imperceptible: el vídeo se movía y en pantalla no pasaba nada.

**La solución no fue bajar el velo** —eso rompía el contraste— sino **quitarlo
y mover la responsabilidad al panel**.

| | antes | ahora |
|---|---|---|
| Velo de pantalla | blanco .68 / navy .80 | **ninguno** |
| Panel día | blanco .55 | **blanco .86** |
| Panel noche | blanco .05 | **navy .80** |
| Visibilidad del vídeo | 1.57:1 | **5.63:1** |

### El conmutador de tema no funcionaba

Los botones solo quitaban la clase `.noche`, pero
`@media (prefers-color-scheme: dark){ body:not(.dia){…} }` volvía a aplicar el
tema oscuro. Arreglado: los botones **añaden `.dia` explícitamente**.

---

## Contenido de la carpeta

| Archivo | Qué es |
|---|---|
| `opcion-5.css` | La opción completa. Se copia sobre `css/estilos.css`. |
| `index-fragmento.html` | El cambio exacto que hay que hacer en `index.html`. |
| `vista-semana.html` · `vista-mes.html` | Vistas previas de la primera tanda. |

Los medios viven en `assets/`: `fondo-video.webm` (38 KB), `fondo-video.mp4`
(88 KB) y `bg-completa.webp` (1.8 KB, el respaldo fijo).

## Peso

| Archivo | Peso |
|---|---|
| `fondo-video.webm` | **38.2 KB** |
| `fondo-video.mp4` | 88.3 KB |

Receta: escalar a 640 px → `gblur sigma=14` → `saturation=0.90` → 15 fps →
ida y vuelta → VP9 crf 44 (y H.264 crf 33 de respaldo).

Como va desenfocado tras el vidrio, ni la resolución ni la tasa de fotogramas
importan. Duplicar la duración con la vuelta duplica el peso: es el precio del
bucle sin costura, y sigue siendo menos que un icono mal exportado.

## Cuándo NO se sirve el vídeo — y por qué importa

El caso principal de esta web es **un alumno con prisa, en el pasillo, con
datos móviles**. Un vídeo a pantalla completa detrás de cuatro paneles con
`backdrop-filter` obliga al navegador a **volver a desenfocar en cada
fotograma**: es el escenario más caro que tiene esta interfaz, y cae justo
sobre el usuario que menos margen tiene.

Por eso el vídeo es una **mejora de escritorio, no la base**. Se desactiva en
cuatro casos, y en todos queda la foto fija:

1. Pantallas de menos de 900 px.
2. `prefers-reduced-motion: reduce`.
3. `prefers-reduced-data: reduce`.
4. `body.sinvideo`, escape manual.

**Ocultar con CSS no basta:** un `<video>` con `display:none` puede seguir
descargando. Por eso el fragmento incluye un script que además lo pausa y le
quita las fuentes. Verificado en un celular simulado de 390x844:
`display:none`, pausado, **cero peticiones del vídeo**.

## Verificaciones que pasa esta versión

- 0 selectores huérfanos, llaves y comentarios cuadrados.
- `--verde`, `--reserv`, `--bloq` y `--llen` declaradas en `:root` (las escribe
  el JS como estilo en línea; si faltan, fallan en silencio).
- Los dos temas, sin errores de consola ni 404.
- Vídeo reproduciéndose y con movimiento medido entre capturas.
- Desvío de las horas: 0.02 px. Línea de nivel del mes: 0 px.

## Cómo activarla

```
copy css\opciones\opcion-5\opcion-5.css css\estilos.css
```

Y aplicar el fragmento de `index-fragmento.html`.

## Todo lo demás es igual que la Opción 4

Ver `../opcion-4/LEEME.md` para el detalle de la paleta y de por qué el
bloqueado es el navy y no el coral.
