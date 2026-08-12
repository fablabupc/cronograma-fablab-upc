# Opciones de diseño visual

Cada entrada de esta carpeta es un **sistema visual completo e intercambiable**.
La estructura del sitio no cambia entre opciones: cambian los tokens del bloque
`:root` y las reglas que dependen de ellos.

## Cómo probar una opción

Copiar el CSS elegido sobre `css/estilos.css` y recargar el navegador con la
caché desactivada (F12 → Network → *Disable cache*).

```
copy css\opciones\opcion-1.css        css\estilos.css
copy css\opciones\opcion-4\opcion-4.css  css\estilos.css
```

Para volver atrás, se copia otra. Ninguna opción toca el JavaScript, así que
cambiar de una a otra nunca puede romper el sitio ni afectar a los datos.

## Opciones guardadas

| Archivo | Nombre | Carácter |
|---------|--------|----------|
| `opcion-1.css` | Pistacho y naranja | Campo pistacho, cromo carbón, naranja para reservado. Base D350. |
| `opcion-2.css` | Ficha técnica | Campo gris frío, bordes duros, carmesí para reservado. Base póster. |
| `opcion-3.css` | Nube | Campo gris claro, radio grande y sombras difusas, cromo negro, **verde para reservado**. Base SugarCRM / Ron Design. |
| `opcion-4/` | **Purposium sobre el taller** | **Es una carpeta, no un solo archivo.** Foto del Fab Lab desenfocada de fondo + vidrio esmerilado, paleta de marca Purposium, **dos temas** automáticos por `prefers-color-scheme`. Requiere `assets/bg-*.webp`. Su propio LEEME está dentro. |

## Por qué la Opción 4 es una carpeta

Es la primera opción que **no cabe en un solo `.css`**: depende de dos imágenes
de fondo que viven en `assets/`, y trae sus propias vistas previas con
controles de tema y foto. También es la primera con **dos temas**; las tres
anteriores son de tema único.

Es además la única que pide **un cambio de una línea en `index.html`** —
`<meta name="color-scheme" content="light dark">` en vez de solo `"light"`—
para que los controles nativos del navegador acompañen al tema noche. Sin ese
cambio funciona igual; está explicado en su LEEME.

## Mockups

Se miran en el navegador antes de bajar nada a `estilos.css`.

| Archivo | Qué muestra |
|---------|-------------|
| `catalogo-formas.html` | Variantes de forma con la paleta de la Opción 2. |
| `2026-08-10_fablab_mockup-opcion-2-CFP4.html` | Opción 2 con tarjeta C, bloque F y panel P4. |
| `2026-08-10_fablab_mockup-opcion-3.html` | Paleta, botones, tarjetas, bloques, paneles y semana a escala. |
| `2026-08-10_fablab_mockup-opcion-3-esquemas-color.html` | Los tres esquemas de color de estado + prueba en gris. |
| `2026-08-10_fablab_mockup-opcion-3-verdes.html` | Los cuatro verdes comparados. |
| `opcion-4/vista-semana.html` y `vista-mes.html` | Opción 4 con controles de tema, foto y desenfoque. |

## Regla que toda opción debe cumplir

Sea cual sea la paleta, estos contrastes se verifican **antes** de adoptarla,
con el cálculo de luminancia relativa de WCAG:

1. Texto sobre cada relleno de estado: **≥ 4.5:1**
2. Texto principal sobre fondo y sobre tarjeta: **≥ 4.5:1**
3. Separación entre los rellenos de estado entre sí — si baja de 3:1, **la
   distinción no puede descansar en el color**: hacen falta trama, borde, peso
   o rótulo explícito.
4. El bloqueado lleva **siempre** trama diagonal. No es decoración: es lo único
   que lo separa del reservado en escala de grises.

Y dos comprobaciones de integridad, las dos automatizables:

5. **Cobertura de selectores**: comparar el conjunto de clases de la opción
   nueva contra el de `estilos.css`. No puede faltar ninguna, o ese elemento
   aparece sin diseñar en producción.
6. **Las tres variables que escribe el JavaScript** — `--verde`, `--reserv` y
   `--bloq` — tienen que existir en `:root`. `detalle-dia.js` las usa como
   estilo en línea en las cifras del resumen del día.

Una paleta que se ve bien pero no pasa el punto 1 no es una opción, es un
problema que aparecerá en el celular de un alumno bajo el sol del pasillo.

## Nota específica de las Opciones 3 y 4

Ambas usan **verde para reservado** (esquema B), decidido el 2026-08-10. Es la
única familia de opciones que **no cumple el punto 3** por color: la separación
entre libre y reservado es de 2.45:1 en la 3 y 2.05:1 en la 4.

Se compensa por forma, con cosas que **no son decorativas**:

1. El bloque dice siempre la palabra **"Reservado"** — regla `.blk.o .bt::after`.
2. Un **filo o contorno** que el libre no tiene.
3. El reservado es el único relleno macizo claro.

Quitar cualquiera rompe la lectura en escala de grises. Además, en interfaces
de reserva el verde suele significar "disponible": aquí significa lo contrario,
y el rótulo explícito es lo que sostiene la decisión.

Si una prueba con alumnos confirma la confusión, pasar a verde = libre son
cuatro variables del `:root`.
