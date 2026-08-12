# Manual de mantenimiento de la hoja — Web de Disponibilidad Fab Lab UPC

> Una página. Para el staff que mantiene la hoja **"Reservas FabLab"**.
> La web es un espejo de esta hoja: **si un dato no está aquí, no existe en la web.**

## Regla de oro

La web se actualiza sola en **menos de 60 segundos** cada vez que editas la hoja.
No hay que tocar la web ni avisar a nadie. Editas una celda → el alumno lo ve.

## 1. Agregar un recurso (equipo o ambiente)

En la pestaña **`RECURSOS`**, agrega una fila nueva:

| Columna | Qué escribir | Ejemplo |
|---|---|---|
| `RECURSO` | Nombre exacto y completo del equipo. Es la clave que lo une con sus reservas. | `Impresora 3D FDM - PLA & ABS` |
| `GRUPO` | Categoría con la que se agrupa en el panel. | `Impresión 3D` |
| `CONDICIONES` | Reglas de uso, **una por línea** (Alt+Enter dentro de la celda). | `Retirar la pieza al terminar.` |
| `SIMULADOR_URL` | *(Opcional)* Enlace `https://…` a un simulador externo. Si la dejas vacía, no aparece ningún botón. | `https://…` |

Aparece en la web en el próximo refresco. **No hay que tocar el código.**

## 2. Registrar una reserva

Las reservas ya las crea el sistema de reservas en la pestaña **`RESERVAS`**. La web
solo muestra las filas con **`ESTADO = CONFIRMADA`**. Las `CANCELADA` no se ven.

Campos que la web usa de cada reserva: `RECURSO`, `FECHA`, `INI_MIN`, `FIN_MIN`,
`TIPO`, `ALUMNO`, `CARRERA`, `CURSO`, `DOCENTE`.

- `INI_MIN` / `FIN_MIN` son **minutos desde medianoche**: 09:00 = **540**, 13:30 = **810**, 21:00 = **1260**.
- `FECHA` puede ser fecha o texto `AAAA-MM-DD`; ambos funcionan.

## 3. Bloquear un equipo por mantenimiento

Para que una máquina figure **no disponible** (limpieza, avería, mantenimiento),
agrega una fila en **`RESERVAS`** así:

| Campo | Valor |
|---|---|
| `RECURSO` | El nombre exacto del equipo. |
| `FECHA` | El día del bloqueo. |
| `INI_MIN` / `FIN_MIN` | El rango en minutos (día completo: `540` a `1260`). |
| `TIPO` | **`BLOQUEO`** (esto es lo que lo pinta en ámbar, no en rojo). |
| `ESTADO` | `CONFIRMADA` |
| `NOTAS` | El motivo visible: `Mantenimiento`, `Limpieza profunda`, etc. |

> Si nadie registra el bloqueo, la máquina aparece **libre** aunque esté en el taller
> desarmada. El bloqueo es la única forma de avisarlo.

## 4. Qué NO hacer

- **No cambies los nombres de los encabezados** de columna (`RECURSO`, `INI_MIN`, `ESTADO`…). La web los busca por nombre; si renombras uno, deja de leer esa columna. *Agregar* o *mover* columnas sí está bien.
- **No compartas la hoja como "cualquiera con el enlace".** La hoja tiene correos e incidentes. La web los oculta porque los lee a través de un filtro; la hoja debe seguir **privada**.
- **No borres la pestaña `RECURSOS` ni `RESERVAS`.**

## 5. Si algo se ve mal en la web

1. **La web muestra un aviso ámbar "Sin conexión".** El script no respondió. Suele resolverse solo; si no, avisar a quien administra el proyecto.
2. **Una reserva no aparece.** Revisar que su `ESTADO` sea `CONFIRMADA` y que el `RECURSO` esté escrito **igual** que en la pestaña `RECURSOS` (sin espacios de más).
3. **Una fila con la hora mal escrita** (por ejemplo `FIN_MIN` menor que `INI_MIN`) simplemente no se dibuja; el resto sí. Corrige esa fila y listo.

---
*Fab Lab UPC Monterrico · Web de Disponibilidad · v1.3*
