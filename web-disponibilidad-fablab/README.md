# Web de Disponibilidad — Fab Lab UPC Monterrico

Web pública de **solo consulta** de la disponibilidad horaria de los 23 ambientes y
equipos del Fab Lab UPC Monterrico. Lee las reservas de una hoja de Google Sheets y
las dibuja en un calendario. **No reserva nada**: el alumno consulta y luego le pide a
su docente que reserve por el canal de siempre.

**En producción:** _{pegar aquí la URL de Vercel}_

## Cómo funciona

```
Hoja "Reservas FabLab"  →  Apps Script (/exec, filtra lo privado)  →  JSON  →  web estática
```

- Sin backend, sin base de datos, sin login. La hoja es la única fuente de verdad.
- Actualización automática por *polling* cada 60 s. Si el endpoint no responde, se
  muestran los últimos datos en caché con un aviso ámbar.
- HTML + CSS + JavaScript vanilla (módulos ES). **Sin build, sin dependencias.**

## Correr en local

Los módulos ES no cargan desde `file://`, así que hace falta un servidor:

```bash
python -m http.server 8000
```

- App real: `http://localhost:8000` (necesita `URL_API` configurada en `js/datos.js`).
- Vista previa con datos de ejemplo: `http://localhost:8000/index.html?demo=1`.

## Cómo se actualiza

1. **Los datos** los edita el staff en la hoja de Google Sheets. La web se refresca
   sola en menos de 60 s. Ver `docs/…_manual-mantenimiento-hoja.md`.
2. **El código** se edita en este repo. Cada `git push` a `main` despliega en Vercel
   automáticamente. Ver `docs/…_guia-despliegue.md`.

## Estructura

Ver [`CLAUDE.md`](CLAUDE.md) para el mapa completo del código, el stack, las reglas del
proyecto y el estado actual.

## Privacidad

La hoja contiene correos e incidentes de alumnos. **Nunca se comparte públicamente:**
un Apps Script corre con los permisos del dueño y devuelve solo campos publicables.
Prueba de humo tras cada cambio al script: abrir `/exec` y buscar `@` → cero resultados.

## Documentación

- `docs/2026-08-05_fablab_blueprint-web-disponibilidad.md` — el plan completo (v1.3).
- `docs/2026-08-05_fablab_mockup-web-disponibilidad.html` — la especificación visual ejecutable.
- `docs/2026-08-05_fablab_manual-mantenimiento-hoja.md` — para el staff de la hoja.
- `docs/2026-08-05_fablab_guia-despliegue.md` — para reconstruir el sitio en < 15 min.

---
*Fab Lab UPC Monterrico · Jose Anglas Santiago · 2026*
