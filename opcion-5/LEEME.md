# Opción 5 — "El taller en movimiento" · versión final

Copia **completa y autónoma** de la web, congelada el 2026-08-12.

Esta carpeta no es un fragmento ni un archivo de estilos suelto: es la web
entera. Si la copias a cualquier sitio y la sirves, funciona. No hay nada que
importar de fuera, no hay `package.json`, no hay compilación.

---

## Cómo verla en un minuto

**No abras `index.html` con doble clic.** No va a funcionar, y no es culpa del
vídeo: la web usa `<script type="module">`, y los navegadores bloquean los
módulos ES cuando la página se abre con `file://`. Verás la página en blanco.

Hace falta un servidor. Con Python, que ya tienes:

```
cd opcion-5
python -m http.server 8000
```

Y en el navegador:

- **http://localhost:8000/?demo=1** — con datos de ejemplo, sin tocar la hoja
- **http://localhost:8000/** — con los datos reales del Apps Script

Para parar el servidor: `Ctrl + C`.

---

## Qué hay dentro

```
opcion-5/
├── index.html              la página; incluye el sprite de iconos en línea
├── css/
│   └── estilos.css         TODO el diseño, en un solo archivo
├── js/
│   ├── app.js              arranque y orquestación
│   ├── datos.js            carga del endpoint, caché y normalización
│   ├── demo.js             datos de ejemplo (solo con ?demo=1)
│   ├── estado.js           estado en memoria y lecturas derivadas
│   ├── recursos.js         panel lateral y ficha del equipo
│   ├── semana.js           vista de semana
│   ├── mes.js              vista de mes
│   ├── detalle-dia.js      detalle del día seleccionado
│   └── util.js             fechas, horas y calendario académico
├── assets/
│   ├── fondo-video.webm    38 KB · fondo en bucle de ida y vuelta
│   ├── fondo-video.mp4     88 KB · respaldo para navegadores sin VP9
│   ├── bg-poster.webp      póster del vídeo mientras carga
│   ├── bg-completa.webp    foto fija; sustituye al vídeo cuando no se sirve
│   ├── favicon.svg
│   ├── upc.svg             el logo suelto (la web lo lleva incrustado)
│   └── equipos/
│       └── LEEME.md        cómo añadir las fotos de las máquinas
├── COMO-VERLO.md           publicar en Vercel y avisos antes de subir
└── HISTORIAL.md            todas las decisiones de diseño, con las medidas
```

**Peso total: 328 KB**, y de esos 126 KB son los dos vídeos. La página que ve
un alumno pesa mucho menos: el `.mp4` solo se descarga si el navegador no
soporta VP9, y en celular no se descarga ninguno de los dos.

---

## Lo único que hay que tocar para ponerla en producción

**La URL del Apps Script**, en `js/datos.js`. Mientras no esté, la web funciona
con `?demo=1` y muestra datos de ejemplo.

Todo lo demás está listo.

---

## Cuatro cosas que conviene saber antes de tocar nada

Están explicadas a fondo en `HISTORIAL.md`, pero estas cuatro hacen que algo
falle **en silencio** si se ignoran:

1. **Al publicar un cambio en el JS hay que subir el número de versión en todos
   los archivos a la vez.** `?v=N` en el `<link>` del CSS solo refresca el CSS;
   los módulos `js/*.js` se los queda el navegador. El síntoma despista: la web
   se ve con los estilos nuevos y se comporta con la lógica vieja.

   ```
   sed -i "s/?v=12/?v=13/g" index.html js/*.js
   ```

2. **`--verde`, `--reserv`, `--bloq` y `--llen` los escribe el JavaScript como
   estilo en línea.** Si desaparecen de `:root`, esas cifras pierden el color
   sin dar ningún error.

3. **Los tokens del tema noche viven tres veces** — en `html.t-noche body`, en
   `body.noche` y en el `@media (prefers-color-scheme: dark)`. CSS plano no
   permite compartirlos. Si tocas uno, toca los tres.

4. **Las horas de la rejilla y el eje están alineadas al píxel a base de una
   cuenta frágil**: `.dia` mide `--hh*12` **con** borde de 1px, así que su
   rejilla de 720 minutos solo ocupa `--hh*12 - 2px`, y el eje necesita
   `padding:1px 0` para tener la misma caja interior. Si cambia el grosor del
   borde de `.dia`, hay que rehacerla.

---

## Privacidad — la regla que no se negocia

La hoja tiene correos `@upc.edu.pe` y notas de incidencias. **No pueden salir
nunca.** Lo publicable es: recurso, fecha, hora de inicio y fin, tipo, alumno,
carrera, curso y docente. Nunca: correos, notas, aceptación de condiciones ni
nada de la hoja de incidentes.

**Prueba de humo obligatoria antes de publicar con datos reales:** buscar `@` en
la respuesta del Apps Script. Cero resultados, o no se sube.

Ojo con dónde se busca: la prueba es sobre **la respuesta del endpoint**, no
sobre el HTML. El pie de página lleva a propósito el correo de contacto de Jose
(`jose.anglas@upc.pe`), y es el único que aparece en toda la web.

---

## Verificado antes de congelar esta carpeta

Servida en un servidor real y renderizada en Chromium, en los dos temas:

- Vídeo de 20 s reproduciéndose, con movimiento comprobado entre capturas.
- Bucle de ida y vuelta: palíndromo exacto, comprobado fotograma a fotograma.
- 0 errores de consola, 0 peticiones fallidas, 0 selectores huérfanos.
- Contrastes sobre **50 004 muestras de fondo** — los 300 fotogramas del bucle,
  los dos píxeles extremos del vídeo y negro y blanco puros. Todo el texto por
  encima de 4.5:1 en los dos temas.
- Horas alineadas con la rejilla: **0.02 px** de desvío.
- Celular 390×844: el vídeo no se descarga (cero peticiones).
- `prefers-reduced-motion`: vídeo oculto, foto fija en su lugar.
