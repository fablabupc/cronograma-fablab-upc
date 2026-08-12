# Prompt para Claude Design

> Copiar todo lo que sigue y adjuntar `2026-08-10_fablab_entrega-claude-design.html`.

---

Necesito que diseñes desde cero la interfaz de una web. Te doy el problema, los datos y las restricciones técnicas reales. **No te doy dirección estética: esa es tuya.** Lo que existe hoy es una primera versión mía sin criterio de diseño; tómala como referencia de qué información hay que mostrar, no como algo que respetar.

## El problema

Es la **cara pública de solo lectura** del sistema de reservas de un Fab Lab universitario (UPC Monterrico, Lima, Perú). La web **no reserva nada**: el alumno consulta si una máquina está libre y luego pide la reserva por otro canal.

Quien la usa es un alumno **de pie en un pasillo, con el celular, con prisa**, y trae una sola pregunta:

> **¿Cuándo puedo usar esta máquina?**

El éxito se mide en segundos hasta esa respuesta. Un diseño más bonito que tarde más en responderla es un peor diseño.

Un segundo caso de uso, menos frecuente: el alumno que **planifica** — quiere ver la semana o el mes para elegir cuándo venir.

## Los datos que existen

- **23 recursos** (máquinas y ambientes) repartidos en **9 grupos**: Ambientes, CNC, Diseño, Drones, Electrónica, Impresión 3D, Diseño de moda, Robótica, Escáner 3D. Los grupos pueden crecer o cambiar de nombre desde una hoja de cálculo, sin tocar código.
- Cada recurso tiene: nombre, grupo, una lista de **condiciones de uso** (texto libre, entre 0 y ~6 puntos) y, opcionalmente, el enlace a un **simulador** externo.
- Cada recurso tiene un **estado en vivo** calculado contra la hora actual: libre, ocupado (con la hora a la que se libera), bloqueado (con motivo) o cerrado.
- Cada día se parte en **tramos consecutivos** que cubren el horario completo. Cada tramo tiene hora de inicio, hora de fin y uno de tres estados: **libre**, **reservado**, **bloqueado**.
- Un tramo reservado puede traer: nombre del alumno, curso, carrera y docente. Puede venir sin ninguno de esos datos.
- Un tramo bloqueado trae un motivo (mantenimiento, limpieza, evento…).
- Horario: **09:00 a 21:00, de lunes a sábado**. Domingo cerrado. Algunos días cierran antes.
- Los tramos duran lo que duran: **hay reservas de 11:45 a 14:45 y de 30 minutos**. No hay redondeo a media hora.

## Qué tiene que poder hacer el usuario

1. Encontrar un recurso entre 23, por grupo o buscando por nombre.
2. Ver de un vistazo cuáles están libres **ahora**.
3. Para un recurso, ver su disponibilidad de un día concreto con el detalle de cada tramo.
4. Ver una semana completa para planificar.
5. Saltar rápido a una fecha futura (vista mensual o equivalente).
6. Leer las condiciones de uso del recurso y abrir su simulador si lo tiene.

Cómo se organice todo eso en pantalla es decisión tuya. Puede ser una pantalla, pueden ser varias, puede no haber calendario si encuentras algo mejor.

## Estados de interfaz que hay que diseñar

Se ven poco pero se ven, y hoy están sin diseñar: carga inicial, error de conexión, aviso de "datos guardados sin conexión", búsqueda sin resultados, y día cerrado.

## Restricciones técnicas — son hechos del código, no preferencias

- **HTML + CSS + JavaScript vanilla.** Sin framework, sin build, sin Tailwind, sin librerías. Se despliega estático en Vercel. **La entrega es un único archivo `estilos.css`.**
- El HTML **lo genera el JavaScript**. En el archivo adjunto tienes ese marcado exacto, con datos realistas, todas las vistas y todos los estados, más el inventario completo de las 106 clases que hay que cubrir. Si una clase se queda sin regla, ese elemento aparece sin diseñar en producción.
- **Puedes cambiar la disposición libremente desde CSS** (grid, subgrid, `order`, `display:contents`, posicionamiento). No estás atado al orden del DOM.
- **Si tu concepto necesita cambiar el HTML, dilo y explica por qué.** Se puede tocar el JavaScript; solo deja de ser un cambio reversible y hay que decidirlo a propósito.

### Cuatro cosas que rompen el sitio si se tocan

1. **`.dia` es un grid de 720 filas** (`grid-template-rows:repeat(720,1fr)`). Cada bloque de tiempo lleva un `grid-row` en línea calculado en minutos desde las 09:00 — así es como un bloque cae en su hora real. Esto fija **solo la extensión vertical del bloque**: forma, esquinas, contorno, relleno, `clip-path`, `mask` y transformaciones son libres.
2. **`container-type:inline-size` en `.dia`.** No hay variante móvil separada: el mismo componente oculta sus rótulos cuando la columna se estrecha.
3. **`#banner:empty{display:none}`.**
4. **Define `--verde`, `--reserv` y `--bloq` en `:root`.** El JavaScript las escribe como estilo en línea. Hoy `--verde` no existe y por eso una cifra pierde el color en silencio.

## Requisitos de calidad — se verifican con script antes de adoptar nada

- **Contraste calculado**, no estimado: texto ≥ 4.5:1, marcas de interfaz ≥ 3:1, con luminancia relativa WCAG. Esto se lee al sol de un pasillo.
- Si dos estados quedan por debajo de **3:1 entre sí**, la distinción **no puede descansar en el color**: hacen falta forma, trama, peso o rótulo. Entrega los números junto al diseño.
- **Los grupos de recursos no pueden tener color propio**: añadir un grupo en la hoja no puede obligar a tocar código.
- **Presupuesto de carga:** una fuente web como mucho, subseteada a latín, autoalojada en woff2. Los iconos ya son un sprite SVG en línea.
- **Movimiento:** solo propiedades que no fuercen recálculo de diseño, y todo se apaga con `prefers-reduced-motion`.
- **Privacidad:** se muestran nombre, curso, carrera y docente. Nunca correos ni notas internas.
- **Densidad móvil:** el caso principal es una pantalla de 360 px de ancho. Cada píxel de aire se paga en scroll, y el alumno con prisa no hace scroll.

## Libertad

Paleta, tipografía, forma, textura, disposición, jerarquía, movimiento y el concepto entero son tuyos. La versión actual —tres columnas, semana como rejilla horaria, lista lateral en acordeón— es una hipótesis mía sin criterio de diseño detrás. **Si tienes una forma mejor de responder "¿cuándo puedo usar esta máquina?", cámbialo todo.**

## Qué entregar

1. El `estilos.css` completo, cubriendo las 106 clases del inventario.
2. Una explicación breve del concepto y de por qué responde mejor a la pregunta del alumno.
3. La tabla de contrastes calculados de los pares de texto y de estado.
4. Si propones cambios de HTML: cuáles y por qué.
