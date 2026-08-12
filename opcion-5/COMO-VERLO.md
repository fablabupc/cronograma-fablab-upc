# Cómo ver la web con el vídeo de fondo

La Opción 5 ya está **aplicada al sitio**: `css/estilos.css` y `index.html`
están modificados y los medios están en `assets/`.

---

## 1. Verla en tu máquina — el paso que falta

**No abras `index.html` con doble clic.** No va a funcionar, y no es culpa del
vídeo: el sitio usa `<script type="module">`, y los navegadores bloquean los
módulos ES cuando la página se abre con `file://`. Verás la página en blanco.

Hace falta un servidor local. Con Python, que ya tienes:

```
cd "C:\Users\Bienvenido\Documents\Cowork - claude\KreaLab-Workspace\04_REPOS_GitHub\CRONOGRAMA FAB LAB\web-disponibilidad-fablab"
python -m http.server 8000
```

Y en el navegador:

- **http://localhost:8000/?demo=1** — con datos de ejemplo, sin tocar la hoja
- **http://localhost:8000/** — con los datos reales del Apps Script

Para parar el servidor: `Ctrl + C`.

### Si el vídeo no se mueve al abrirlo

Tres causas posibles, en orden de probabilidad:

1. **Lo estás viendo en un visor de archivos**, no en un navegador de verdad.
   Los paneles de previsualización no suelen reproducir vídeo. Ábrelo en
   Chrome, Edge o Firefox.
2. **Tu sistema tiene activado "reducir movimiento"**. El CSS lo respeta a
   propósito y muestra la foto fija. En Windows: Configuración → Accesibilidad
   → Efectos visuales → *Efectos de animación*.
3. **La ventana mide menos de 900 px de ancho.** El vídeo solo se sirve en
   escritorio. Agranda la ventana.

---

## 2. Publicarla en internet (Vercel)

El proyecto ya está en `04_REPOS_GitHub`, así que:

```
git add -A
git commit -m "Opción 5: vídeo de fondo del laboratorio, tema día y noche"
git push
```

Si el repo ya está conectado a Vercel, se despliega solo. Si no:

1. Entrar a vercel.com con la cuenta de GitHub.
2. *Add New… → Project* y elegir este repositorio.
3. **Framework Preset: Other.** No hay build: es HTML, CSS y JS planos.
4. *Root Directory*: la carpeta `web-disponibilidad-fablab`.
5. Deploy.

No hace falta configurar nada más. No hay `package.json` ni paso de compilación
a propósito — esa fue una decisión del blueprint desde el principio.

---

## 3. Antes de publicar · dos cosas que conviene revisar

### La foto original de 4.7 MB sigue en `assets/`

`assets/JPG 2K (4).jpg` es el archivo del que salieron los fondos. **No lo usa
la web** — los fondos son `bg-completa.webp` (1.8 KB) y `fondo-video.webm`
(38 KB). Si se sube tal cual, Vercel lo servirá aunque nadie lo pida, y pesa
**280 veces más que todos los fondos juntos**.

Recomendación: moverlo a una carpeta `_fuentes/` fuera de la web, o añadirlo a
`.vercelignore`. No lo borro yo porque es tu original.

### El endpoint del Apps Script

La web sin `?demo=1` pide los datos reales. Comprueba que el endpoint publicado
responde y que la prueba de humo sigue pasando: **buscar `@` en la respuesta y
que no aparezca ninguno.** Es la regla de privacidad del proyecto — la hoja
tiene correos `@upc.edu.pe` y no pueden salir nunca.

**Ojo con dónde se busca.** La prueba es sobre la **respuesta del Apps Script**,
no sobre el HTML: desde 2026-08-11 el pie de página lleva a propósito el correo
de contacto de Jose (`jose.anglas@upc.pe`). Ese está puesto a mano y es el
único que debe aparecer. Comprobado: en todo el código publicado no hay ningún
otro correo.

---

## 4. Lo que se aplicó, para que quede claro

| Archivo | Cambio |
|---|---|
| `css/estilos.css` | Reemplazado por la Opción 5. La 2 sigue intacta en `css/opciones/opcion-2.css`. |
| `index.html` | `<video id="fondo">` tras `<body>`; script guardián antes de `</body>`; `color-scheme: light dark`; favicon; `?v=9` en el CSS y en los módulos. |
| `assets/` | `fondo-video.webm` (ida y vuelta, 38 KB), `fondo-video.mp4`, `bg-completa.webp`, `bg-poster.webp`, `upc.svg`, `favicon.svg`. |

**Sí se tocó JavaScript** (ya no es cierto lo de antes): `js/util.js` tiene el
calendario académico, `js/semana.js` usa el rótulo de semana, `js/estado.js`
cambió `densidadDia` por `ocupacionDia`, y `js/mes.js` pinta el día que se
llena. `app.js`, `datos.js`, `demo.js`, `detalle-dia.js` y `recursos.js` siguen
intactos.

### Verificado antes de entregarlo

Servido en un servidor real y renderizado en Chromium:

- **Escritorio 1440×1020:** vídeo reproduciéndose (20 s, ida y vuelta), sin
  errores de consola, sin 404. Movimiento comprobado entre capturas separadas
  1.4 s.
- **Celular 390×844:** vídeo con `display:none`, **pausado, 0 fuentes y cero
  peticiones del vídeo** — no descarga nada. Queda la foto fija.
- **Movimiento reducido:** vídeo oculto, foto fija en su lugar.
- Los dos temas, día y noche, con los contrastes verificados sobre 9004
  muestras de fondo: los 300 fotogramas del bucle, los dos píxeles extremos del
  vídeo y negro y blanco puros.
- Horas alineadas con la rejilla: desvío máximo **0.02 px**.
- Vista de mes: línea de nivel del relleno alineada al píxel, doble cara
  presente en todos los días con ocupación.

---

---

## 6. ⚠ La caché · por qué a veces ves una versión vieja

`?v=N` en el `<link>` del CSS **solo refresca el CSS**. Los módulos `js/*.js`
se los queda el navegador en caché y siguen sirviendo la versión anterior. El
síntoma es raro y despista: la web se ve con los estilos nuevos pero se
comporta con la lógica vieja.

Por eso ahora **la versión va también en el JavaScript**: en el `<script>` de
`index.html` y en cada `import` de cada módulo. Al publicar un cambio en el JS
hay que subir el número **en todos a la vez**:

```
cd web-disponibilidad-fablab
sed -i "s/?v=9/?v=10/g" index.html js/*.js
```

(En Windows con PowerShell:
`(Get-ChildItem index.html, js\*.js) | %{ (Get-Content $_) -replace '\?v=9','?v=10' | Set-Content $_ }`)

Si algún día ves la web a medias, lo primero que hay que mirar es si todos los
`?v=` tienen el mismo número. Mientras tanto, **Ctrl + Shift + R** fuerza la
recarga completa.

## 5. Para volver atrás

Si algo no convence:

```
copy css\opciones\opcion-2.css css\estilos.css
```

El `<video>` de `index.html` puede quedarse: las opciones 1 a 4 no lo estilan,
así que no se ve. Si quieres quitarlo del todo, borra el bloque `<video>` y el
`<script>` guardián — están comentados en el archivo.
