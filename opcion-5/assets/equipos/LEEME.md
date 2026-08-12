# Fotos de los equipos

Aquí van las fotos que salen en la ficha de la derecha, dentro de un marco de
esquinas redondeadas con proporción 4:3.

## Cómo añadir una foto — dos pasos, los dos obligatorios

**1. El archivo.** Se llama exactamente como el `id` del recurso, en `.webp`:

```
assets/equipos/cortadora-y-grabadora-laser-boss-hp-3655.webp
```

El `id` sale del nombre del equipo: minúsculas, sin tildes, y los espacios y
símbolos convertidos en guiones. La función que lo genera está en `js/demo.js`
(`idDe`) y el Apps Script hace lo mismo con los nombres de la hoja.

**2. Apuntarlo en `js/recursos.js`**, en la lista `CON_FOTO`:

```js
const CON_FOTO = new Set([
  'cortadora-y-grabadora-laser-boss-hp-3655',
]);
```

**Si no se hace el paso 2, la foto no se pide.** Es a propósito: un `<img>`
apuntando a un archivo que no existe es una petición fallida, y con 23 equipos
sin foto serían 23 errores en cada carga de la web. La lista es el precio de no
tener eso.

Los equipos que no están en la lista muestran el icono de su grupo en el mismo
marco. La ficha no cambia de forma, así que un catálogo a medio llenar no se ve
roto.

## Formato

| | |
|---|---|
| Formato | `.webp` |
| Proporción | **4:3** — el marco recorta al centro con `object-fit:cover` |
| Ancho | 640 px es de sobra; el marco nunca pasa de ~300 px en pantalla |
| Peso objetivo | **por debajo de 40 KB** cada una |

Para convertir y comprimir una foto ya recortada:

```
ffmpeg -i foto-original.jpg -vf "scale=640:-2" -q:v 60 nombre-del-id.webp
```

O con ImageMagick:

```
magick foto-original.jpg -resize 640x -quality 72 nombre-del-id.webp
```

**El peso importa aquí más de lo que parece.** Toda la web pesa hoy menos de
150 KB contando el vídeo de fondo. Veintitrés fotos a 300 KB serían 7 MB — 45
veces el resto del sitio junto, y encima cayendo sobre el alumno con datos
móviles. Por eso van con `loading="lazy"`: solo se descarga la del equipo que
se está mirando.

## De dónde sacar las fotos

En orden de preferencia:

1. **Fotos de las máquinas reales del laboratorio.** Es lo mejor con diferencia:
   el alumno reconoce el equipo que va a encontrarse, no un render de catálogo.
   Con el móvil, luz de día y fondo despejado sobra.
2. **Imágenes de prensa del fabricante**, si su web las ofrece para uso
   editorial. Conviene comprobar los términos antes: una foto de catálogo
   copiada sin permiso en una web pública de la universidad es un problema
   evitable.

No conviene tirar de una búsqueda de imágenes sin más: la mayoría de resultados
son de tiendas o de foros y tienen dueño.
