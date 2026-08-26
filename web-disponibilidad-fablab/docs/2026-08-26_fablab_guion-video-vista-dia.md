# Guion · Vídeo explicativo de la vista "Todos los equipos — Día"

**Audiencia:** docentes que reservan equipos para sus cursos.
**Duración objetivo:** ~95 s.
**Archivo a animar:** `2026-08-26_fablab_vista-dia-congelada.html`
(autocontenido, cero peticiones externas salvo la tipografía Inter).

---

## La pregunta que responde el vídeo

No es «cómo funciona la web». Es **«¿a qué hora traigo a mi clase al Fab Lab?»**.
Todo lo demás cuelga de ahí. Un docente no necesita entender la interfaz:
necesita elegir una franja horaria y que no le salga mal.

El día congelado está construido para que esa pregunta tenga una respuesta
incómoda y luego una buena:

- **11:00–14:00 · CAD/CAM** es la clase del docente. Cae en el **peor momento
  del día**: a las 11:00 hay **4 equipos funcionando a la vez**.
- **De 14:00 en adelante** el taller está prácticamente vacío.

Ese contraste es el vídeo entero.

---

## Escenas

### 1 · El problema — 6 s
**Pantalla:** negro o la página desenfocada. Solo el texto.
**Rótulo:** *¿A qué hora llevo a mis alumnos al Fab Lab?*
**Locución:** «Reservar una máquina es fácil. Elegir la hora, no tanto.»

### 2 · Las tres columnas — 9 s
**Pantalla:** la página completa. Resaltar por turnos, ~2 s cada una:
`#lateral` → `#centro` → `#detalle`.
**Rótulo, uno por columna:** *Qué equipos hay* · *Cuándo están ocupados* ·
*Cómo está el día*
**Locución:** «Cada columna responde una sola pregunta. Izquierda: qué equipos
existen. Centro: cuándo están ocupados. Derecha: el resumen del día.»

### 3 · Un carril = un equipo — 10 s
**Pantalla:** aislar una fila (`#centro .tf`, la de *Cortadora y grabadora
láser*). Barrido de izquierda a derecha sobre `.tv` mientras aparece el eje.
**Rótulo:** *Una fila por equipo · de 09:00 a 21:00*
**Locución:** «Cada fila es un equipo, y se lee como una línea de tiempo: de
nueve de la mañana a nueve de la noche. Lo verde son reservas. Lo rayado,
mantenimiento.»
**Nota para la animación:** el bloque verde es `.tp.o`, el rayado `.tp.b`. El
rayado importa: en este sitio un bloqueo **nunca** se distingue solo por color.

### 4 · La rejilla horaria — 7 s
**Pantalla:** hacer pulsar las líneas verticales del fondo de `.tv`, y los
rótulos de `#centro .tod-eje` uno a uno.
**Rótulo:** *Cada línea es una hora*
**Locución:** «Las líneas del fondo marcan cada hora, así que puedes leer el
inicio y el final de una reserva sin contar.»

### 5 · La cinta — 12 s
**Pantalla:** entra `#centro .cinta` desde arriba. Las barras crecen de
izquierda a derecha, una por hora.
**Rótulo:** *Equipos ocupados a la vez, hora por hora*
**Locución:** «Arriba, una barra por hora. No cuenta reservas: cuenta cuántos
equipos están funcionando **al mismo tiempo**. La barra más alta es el momento
más cargado del día.»
**Beat:** la barra de las 11:00 se queda destacada (ya lleva la clase `.pico`).

### 6 · Las franjas — 13 s
**Pantalla:** aparecen las cuatro bandas (`#centro .simul`) de izquierda a
derecha, y encima los chips (`#centro .rotulos b`): **2 · 3 · 4 · 3**.
Zoom suave sobre el chip del **4**.
**Rótulo:** *4 equipos a la vez · 11:00 – 12:00*
**Locución:** «Cuando dos o más equipos coinciden, la franja se sombrea y lleva
su número. La franja atraviesa todas las filas, así que los bloques que cruza
son, literalmente, los equipos que coinciden.»
**Beat clave:** con el **4** en pantalla, subrayar los cuatro bloques que la
franja cruza. Esa es la idea central del vídeo.

### 7 · Tu clase — 14 s
**Pantalla:** resaltar el bloque **11:00–14:00 · CAD/CAM** y, a la vez, dejar
visible la franja del 4 justo debajo.
**Rótulo:** *Tu clase entra en el momento más cargado del día*
**Locución:** «Aquí está el problema. Esta clase de CAD/CAM entra a las once, y
a las once hay cuatro equipos funcionando. El técnico de sala está repartido
entre cuatro máquinas, y tus alumnos esperan.»

### 8 · La alternativa — 11 s
**Pantalla:** desplazar la atención a la mitad derecha del Gantt (14:00–21:00),
donde no hay ninguna banda. Que se note el vacío.
**Rótulo:** *De 14:00 en adelante: el taller casi para ti*
**Locución:** «Y aquí está la respuesta. A partir de las dos de la tarde no hay
ninguna franja: el taller está prácticamente libre. La misma clase, tres horas
más tarde, es otra clase.»

### 9 · Por qué se hizo así — 14 s
**Pantalla:** tres tarjetas de texto encadenadas, ~4,5 s cada una, sobre la
página desenfocada.
**Rótulo 1:** *No se suman horas.* — cuatro equipos en paralelo acumulan ocho
horas dentro de una jornada de doce. La suma no dice nada; la coincidencia sí.
**Rótulo 2:** *El azul no es un estado.* — verde es reservado, rayado es
bloqueado. El azul es una anotación, como la línea de «Ahora».
**Rótulo 3:** *La franja va por detrás.* — resalta el momento sin tapar ni un
solo bloque.
**Locución:** «Tres decisiones detrás de esto. Las horas de equipos que
funcionan en paralelo no se pueden sumar. El azul no es un estado nuevo: los
colores de las reservas siguen significando lo mismo. Y la franja se pinta por
detrás, para señalar sin estorbar.»

### 10 · Cierre — 6 s
**Pantalla:** la vista completa otra vez, ya sin resaltados.
**Rótulo:** *Mira la cinta antes de elegir la hora.*
**Locución:** «Antes de reservar, mira la cinta. Te ahorra la clase.»

---

## Anclas para animar

| Pieza | Selector |
|---|---|
| Columnas | `[data-paso="lateral"]` · `[data-paso="centro"]` · `[data-paso="detalle"]` |
| Eje horario | `#centro .tod-eje span` |
| Cinta | `#centro .cinta .g i` (la del pico lleva `.pico`) |
| Chips | `#centro .rotulos b` |
| Franjas | `#centro .simul` |
| Un carril | `#centro .tf` |
| Reserva / bloqueo | `.tp.o` / `.tp.b` |

Cada franja lleva `--i` (inicio) y `--w` (ancho) como fracción de la jornada:
sirven para sincronizar la animación con la hora real.

---

## ⚠ Lo que el vídeo NO debe prometer

**La columna derecha todavía no está rehecha.** Muestra los tres contadores
viejos —*16 libres / 6 reservados / 1 bloqueado*—, que son un recuento de
inventario y no la información que acordamos poner ahí. En la escena 2 aparece
de pasada y no pasa nada, pero **no le dediques una escena propia ni la
expliques**: cambiará en el siguiente paso y el vídeo quedaría desactualizado.

Tampoco menciones la vista de Semana: este vídeo es solo de la vista de Día.

---

## Prompt listo para pegar en Claude Design

> Anima este HTML como un vídeo explicativo de ~95 segundos en español, para
> docentes universitarios que reservan equipos de un laboratorio de fabricación
> digital. No rediseñes la interfaz: la página es el sujeto, anímala tal cual
> está, con zooms, resaltados y rótulos superpuestos.
>
> El hilo narrativo es una pregunta: «¿a qué hora llevo a mis alumnos al Fab
> Lab?». La respuesta está en la cinta de barras y en las franjas azules del
> panel central: la clase de CAD/CAM de 11:00 a 14:00 coincide con el momento
> de más carga del día (4 equipos a la vez), mientras que de 14:00 en adelante
> el taller está casi vacío. Ese contraste es el clímax.
>
> Sigue las diez escenas del guion adjunto, con sus duraciones, rótulos y
> locución. Usa los selectores de la tabla de anclas para resaltar cada pieza.
> Ritmo tranquilo, sin transiciones llamativas: el contenido ya es denso.
> Tipografía Inter, que es la de la página. No inventes datos ni cifras que no
> estén en el HTML. No dediques ninguna escena a la columna derecha.
