# Guía de despliegue — Web de Disponibilidad Fab Lab UPC

> Objetivo: reconstruir el sitio desde cero en **menos de 15 minutos**.
> Necesitas: cuenta de GitHub, cuenta de Vercel (plan gratuito) y acceso de edición
> a la hoja **"Reservas FabLab"**. Nada más — no se instala nada.

---

## Parte A — El endpoint de datos (Apps Script)

Esto se hace **una sola vez**. Es lo único que no puede automatizarse desde el repo.

1. Abre la hoja **"Reservas FabLab"** en Google Sheets.
2. Menú **Extensiones → Apps Script**. Se abre el editor del proyecto que ya gestiona las reservas.
3. Crea un archivo nuevo: **➕ → Script**, nómbralo `ApiPublica`. Pega **todo** el contenido de `apps-script/ApiPublica.gs` de este repositorio.
4. En la línea `var ID_HOJA = '...'`, reemplaza por el **ID de la hoja**: es el tramo largo de su URL, entre `/d/` y `/edit`.
   - `https://docs.google.com/spreadsheets/d/`**`ESTE_ES_EL_ID`**`/edit`
5. Guarda (💾). Luego **Implementar → Nueva implementación**:
   - Tipo: **Aplicación web**
   - Ejecutar como: **Yo** (el dueño de la hoja)
   - Quién tiene acceso: **Cualquier usuario**
6. Autoriza los permisos cuando lo pida. Al terminar, copia la **URL que termina en `/exec`**.

> ⚠️ **La trampa más común de Apps Script.** Para actualizar el script más adelante,
> usa **Administrar implementaciones → Editar (lápiz) → Nueva versión**. Si en cambio
> creas una *implementación nueva*, Google te da una **URL distinta** y la web queda
> mostrando datos viejos hasta que actualices `URL_API`.

### Verificación del endpoint (obligatoria)

Abre la URL `/exec` en el navegador. Debes ver JSON con los 23 recursos y los bloques
del periodo. **Busca `@` en la página (Ctrl+F): debe dar CERO resultados.** Si aparece
un correo, **detente y corrige** antes de seguir — hay un dato personal filtrándose.

---

## Parte B — Conectar la URL a la web

7. En `js/datos.js`, reemplaza la constante `URL_API` por la URL `/exec` del paso 6.
8. Guarda y sube el cambio (`git commit` + `git push`).

---

## Parte C — Publicar en Vercel

9. Sube el repositorio a GitHub (si aún no está).
10. En [vercel.com](https://vercel.com) → **Add New → Project → Import** el repositorio.
11. Configuración:
    - **Framework Preset:** `Other`
    - **Build Command:** *(vacío)*
    - **Output Directory:** la raíz (`.`)
12. **Deploy.** En menos de un minuto tienes una URL `*.vercel.app`.

Desde aquí, **cada `git push` a `main` vuelve a desplegar solo.**

---

## Verificación final (en el sitio publicado, NO en local)

1. Abre la URL en un **celular con datos móviles** (no WiFi). Los 23 recursos aparecen.
2. Vuelve a buscar `@` en la respuesta del endpoint: cero resultados.
3. Edita una celda de la hoja y mírala reflejada en la web en **menos de 60 s** (sin recargar).
4. Activa el **modo avión** y recarga: aparece el **banner ámbar** con datos en caché — nunca una pantalla en blanco.
5. Ábrelo en **Safari de iPhone** y en **Chrome de Android**: es donde aparecen las diferencias entre motores.

---

## Vista previa sin endpoint (para revisar el diseño)

Antes de tener la URL real, puedes ver la web con datos de ejemplo:

```bash
python -m http.server 8000
```

y abrir `http://localhost:8000/index.html?demo=1`. El modo demo es solo para revisar;
no toca el endpoint ni la hoja.

---

## Si algo sale mal

| Síntoma | Causa probable | Solución |
|---|---|---|
| Banner ámbar permanente | `URL_API` mal puesta o implementación nueva con otra URL | Revisar la URL `/exec` vigente en *Administrar implementaciones*. |
| "No pudimos cargar" | El script no responde o `ID_HOJA` incorrecto | Abrir el `/exec` a mano y leer el error. |
| Un correo en el JSON | El script expone una columna que no debe | Revisar `ApiPublica.gs`: solo salen los campos de la sección de privacidad. |
| La web no cambia tras editar la hoja | Caché del script (hasta 55 s) | Esperar un minuto; es el comportamiento esperado. |

---
*Fab Lab UPC Monterrico · Web de Disponibilidad · v1.3*
