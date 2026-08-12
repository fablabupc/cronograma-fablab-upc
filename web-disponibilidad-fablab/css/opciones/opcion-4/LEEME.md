# Opción 4 — "Purposium sobre el taller"

Guardada el 2026-08-11.

Fotografía del Fab Lab desenfocada de fondo, paneles de vidrio esmerilado
encima, y la paleta de marca **Purposium**. Es la primera opción con **dos
temas** y la primera que depende de un asset de imagen.

## Contenido de la carpeta

| Archivo | Qué es |
|---|---|
| `opcion-4.css` | La opción completa. Se copia sobre `css/estilos.css`. |
| `vista-semana.html` | Vista previa con controles de tema, foto y desenfoque. |
| `vista-mes.html` | Lo mismo con el calendario mensual. |

Los fondos viven en `assets/`, no aquí, porque los referencia el CSS:
`bg-completa.webp` (1.8 KB) y `bg-recorte.webp` (3.5 KB).

## Cómo activarla

```
copy css\opciones\opcion-4\opcion-4.css css\estilos.css
```

**Ojo con la ruta del fondo.** El CSS apunta a `../assets/bg-completa.webp`,
que es correcto **una vez copiado a `css/estilos.css`**. Si abres
`opcion-4.css` desde esta carpeta el fondo no cargará: es lo esperado, no un
error. Para probar, usa los dos `.html` de aquí, que llevan la imagen
incrustada.

Para cambiar de foto, una línea en `:root`:

```css
--foto:url(../assets/bg-recorte.webp);
```

## Los dos temas

| | Velo | Vidrio | Tinta |
|---|---|---|---|
| **Día** | blanco `.68` | blanco `.55` | navy `#1B1B39` |
| **Noche** | navy `.70` | blanco `.05` | `#F2F4F7` |

El tema se resuelve **solo** con `prefers-color-scheme`. La clase `.dia` sobre
el `<body>` fuerza el claro y `.noche` fuerza el oscuro, por si algún día
quieres un conmutador manual.

**Pendiente de una línea en `index.html`:** cambiar
`<meta name="color-scheme" content="light">` por `content="light dark"`.
Sin ese cambio la web funciona igual, pero los controles nativos del navegador
—el campo de búsqueda, la barra de scroll— se quedan en claro dentro del tema
noche. Es el único cambio de HTML que pide esta opción, y es reversible.

## Paleta

De la guía Purposium. **Descartados como superficie:** Dark Gray `#202020`,
verde petróleo `#215452` y marrón `#6F3432`.

`#1B1B39` (Navy) se conserva en **tres papeles estructurales, no decorativos**:
tinta del texto en tema día, velo del tema noche, y relleno del estado
*bloqueado*. Sin un tono oscuro no existen ni el tema noche ni el texto legible.

| Rol | Hex |
|---|---|
| Cromo: selección, "ahora", simulador | Purposium `#3965FA` |
| Cromo en tema noche | Soft Blue `#99B7FC` |
| Reservado | Verde `#8CC63E` |
| Bloqueado | Navy `#1B1B39` + trama |
| Densidad parcial (mes) | Verde claro `#E0FFB7` |
| Aviso de caché | Ámbar `#FFD16B` |
| Botón de error | Coral `#FF6D47` |

## Tres reglas que no son decorativas

**1. El bloqueado es el navy, no el coral.** Coral y verde quedan a **1.36:1**
entre sí — el mismo tono en escala de grises. Con el coral como bloqueado,
*reservado* y *bloqueado* serían indistinguibles. El navy da 8.13 contra el
verde. El coral queda solo para el botón de error, donde no compite con nada.

**2. El bloque reservado dice siempre "Reservado"** (`.blk.o .bt::after`).
La separación entre el libre y el verde es de **2.05:1**: el color por sí solo
no alcanza. Es la mitigación del esquema B, la misma de la Opción 3.

**3. `backdrop-filter` solo en los paneles y la cabecera.** Las tarjetas-día
son translúcidas sin desenfoque propio. Anidar desenfoques multiplica el coste
y con seis columnas más veinte bloques se nota en Android de gama media.
Respaldo sin `backdrop-filter`: `body.sinblur` sube la opacidad del panel.

## Contrastes verificados

Medidos sobre los **píxeles reales** de las dos fotos, en los cuatro cruces:

| | título | secundario | rótulo | texto libre |
|---|---|---|---|---|
| Día · completa | 12.41 | 6.55 | 5.05 | 15.89 |
| Día · recorte | 12.20 | 6.44 | 4.96 | 15.85 |
| Noche · completa | 6.73 | 5.45 | **4.62** | 5.69 |
| Noche · recorte | 7.24 | 5.86 | 4.97 | 6.10 |

Estados (opacos, no dependen del fondo): reservado 8.13 · bloqueado 16.63 ·
cromo 4.76 · aviso 11.55 · error 5.96.

El margen más ajustado es el rótulo pequeño en tema noche. **Si algún día
cambias la foto por una más clara, ese es el número a vigilar.**

## Dos ajustes que hicieron viable el velo al 70 %

1. **En tema noche el bloque *libre* no lleva relleno**, solo contorno soft
   blue. Con relleno translúcido al 18 % daba 3.88 y obligaba a subir el velo
   al 80 %.
2. **El recorte izquierdo se exporta con el brillo al 75 %.** El ventanal
   quemado lo dejaba en 3.85; a 0.75 sube a 4.95. Se arregla el asset, no el
   velo.

Las dos fotos van **desaturadas** (40 % y 45 %). Eso baja los píxeles rojizos
del brazo robótico de 3.5 % a **0.0 %**, eliminando la competencia con el verde
de *reservado*, sin coste de contraste ni de peso.

## Cómo se generan los fondos

Receta, desde la foto original de 2898×1440 y 4.51 MB:

1. Reducir a **640 px** de ancho.
2. `GaussianBlur(radius=26)`.
3. Desaturar al 40 % (o 45 % para el recorte).
4. WebP calidad 68.

Resultado: **4.51 MB → 1.8 KB**. Como la imagen va desenfocada tras el vidrio,
la resolución no importa; el desenfoque disimula la falta de detalle.

## Verificación hecha antes de guardar

- **Cobertura de selectores:** 0 huérfanos contra la opción activa. Dos rondas
  hicieron falta — la primera dejó 9 clases sin estilo.
- **Las cuatro reglas estructurales del contrato:** presentes. `--verde`,
  `--reserv` y `--bloq` se me habían olvidado en la primera pasada y se
  corrigieron; son las que `detalle-dia.js` escribe en línea.
- **`--reserv` como texto** tuvo que oscurecerse a `#496D18`: el verde de marca
  `#8CC63E` sirve de relleno pero como texto da 1.9 sobre el panel claro.
