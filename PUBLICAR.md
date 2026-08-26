# Publicar el cronograma en internet · paso a paso

Escrito el 2026-08-12. Para la Opción 5 final.

---

## Antes de empezar: qué vas a publicar exactamente

La web es **HTML, CSS y JavaScript planos**. No hay compilación, no hay
`npm install`, no hay servidor. Son archivos que se copian tal cual a un
servidor y funcionan. Eso simplifica muchísimo el despliegue: cualquier
alojamiento estático sirve, y casi todos son gratis para algo de este tamaño.

Los datos no viven en la web: los pide en cada carga a un **Apps Script**
publicado que lee la hoja de cálculo. La web es solo la cara.

```
   Hoja de Google  ──►  Apps Script (/exec)  ──►  la web  ──►  el alumno
   (privada)            (público, solo lectura)   (pública)
```

**Publica la carpeta `web-disponibilidad-fablab/`.** Es la carpeta de trabajo,
la que vas a seguir tocando. La carpeta `opcion-5/` es una copia congelada de
respaldo: si algún día rompes algo, ahí está la versión que funcionaba.

---

## Paso 1 · Comprobar el endpoint · **esto es bloqueante**

Antes de publicar nada hay que saber dos cosas: que el Apps Script responde, y
que no está soltando datos personales.

### 1.1 · ¿Responde?

Abre esta URL en el navegador (la que está puesta en `js/datos.js`):

```
https://script.google.com/macros/s/AKfycbz01RGwQ7n5cuuM7fk1hE2uO8Pm3aY8vn3BRLPNgwpCeqkjf0Woo1oYDFImRMD7_GQ/exec
```

**Tienes que ver un JSON**, algo con esta pinta:

```json
{"generado":"2026-08-12T...","ventana":{...},"recursos":[...],"bloques":[...]}
```

Si en vez de eso ves un error, una pantalla de inicio de sesión de Google o un
404, **el despliegue del Apps Script ya no está activo**. Ojo con esto, que es
la trampa clásica de Apps Script: **cada vez que creas un despliegue nuevo, la
URL cambia.** Para conservar la URL hay que ir a *Implementar → Gestionar
implementaciones*, darle al lápiz de la implementación existente y elegir
*Versión: nueva*. Si creas una implementación nueva desde cero, tendrás que
pegar la URL nueva en `js/datos.js`.

Comprueba también, en la configuración del despliegue:

- **Ejecutar como:** yo (tu cuenta).
- **Quién tiene acceso:** *cualquier usuario*. Si dice "solo yo" o "usuarios de
  la organización", los alumnos verán una pantalla de login en vez de datos.

### 1.2 · La prueba de la arroba · **no te la saltes**

Con el JSON abierto en el navegador, pulsa **Ctrl + F** y busca:

```
@
```

**Tiene que salir cero resultados.** Si aparece aunque sea uno, el Apps Script
está devolviendo correos y **no se publica** hasta arreglarlo.

La hoja tiene `CORREO_ALUMNO`, `EMAIL_DOCENTE`, notas e incidencias. Nada de eso
puede salir. Lo que sí es publicable: recurso, fecha, hora de inicio y fin,
tipo, alumno, carrera, curso y docente.

No es una manía: es la Ley N° 29733 de protección de datos personales, y una
web pública de la universidad filtrando correos de alumnos es un problema serio
y muy fácil de evitar.

> **Aviso:** el pie de la web sí lleva un correo, `jose.anglas@upc.pe`. Está
> puesto a mano, es el tuyo y es de contacto. La prueba de la arroba es sobre
> **la respuesta del Apps Script**, no sobre el HTML.

---

## Paso 2 · Verla en tu máquina con los datos reales

Antes de que la vea nadie, míralo tú con los datos de verdad.

Abre PowerShell o el símbolo del sistema:

```
cd "C:\Users\Bienvenido\Documents\Cowork - claude\KreaLab-Workspace\04_REPOS_GitHub\CRONOGRAMA FAB LAB\web-disponibilidad-fablab"
python -m http.server 8000
```

Y en el navegador:

- **http://localhost:8000/** — datos reales
- **http://localhost:8000/?demo=1** — datos de ejemplo

Para parar el servidor: `Ctrl + C`.

**No abras `index.html` con doble clic.** Verás la página en blanco, y no es un
fallo: la web usa `<script type="module">` y los navegadores bloquean los
módulos ES cuando la página se abre con `file://`. Hace falta un servidor,
aunque sea este de una línea.

Comprueba que ves tus equipos reales en el lateral y tus reservas en el
calendario. Si el lateral sale vacío o aparece un aviso de error, vuelve al
paso 1.

---

## Paso 3 · Publicarla

Dos caminos. El primero te da una URL en cinco minutos; el segundo es el que
conviene mantener.

### Camino A · Rápido, para enseñarla hoy · Netlify Drop

Sin cuenta, sin git, sin instalar nada.

1. Entra a **https://app.netlify.com/drop**
2. Arrastra la carpeta **`opcion-5`** entera a la ventana.
   *(Aquí sí conviene `opcion-5`: es autónoma y no lleva nada de más.
   `web-disponibilidad-fablab` arrastraría también los mockups y el JPG de
   4.7 MB, porque el `.vercelignore` solo lo entiende Vercel.)*
3. En unos segundos te da una URL tipo `https://algo-random-123.netlify.app`.

Sirve para enseñarla a tu jefe, probarla en el celular y ver que todo carga.
**Para actualizarla hay que volver a arrastrar la carpeta a mano**, así que como
solución definitiva se queda corta.

### Camino B · El definitivo · GitHub + Vercel

Con esto, cada cambio que subas se publica solo. Es media hora la primera vez y
cero esfuerzo a partir de entonces.

> **Ojo:** la carpeta se llama `04_REPOS_GitHub`, pero **todavía no es un
> repositorio de git**. Lo comprobé. Hay que crearlo.

#### B.1 · ¿Tienes git instalado?

```
git --version
```

Si responde con un número de versión, sigue. Si dice que no reconoce el
comando, instálalo desde **https://git-scm.com/download/win** (siguiente,
siguiente, siguiente; los valores por defecto están bien).

#### B.2 · Crear el repositorio local

```
cd "C:\Users\Bienvenido\Documents\Cowork - claude\KreaLab-Workspace\04_REPOS_GitHub\CRONOGRAMA FAB LAB"
git init
git add -A
git commit -m "Cronograma Fab Lab UPC - Opcion 5"
```

Si es la primera vez que usas git en esta máquina, te pedirá identificarte:

```
git config --global user.name "Jose Anglas Santiago"
git config --global user.email "jose.anglas@upc.pe"
```

#### B.3 · Subirlo a GitHub

1. Entra a **https://github.com** y crea una cuenta si no la tienes.
2. Arriba a la derecha, **+ → New repository**.
3. Nombre: `cronograma-fablab-upc`. Déjalo **público** (Vercel gratis lo
   prefiere) y **no marques** ninguna casilla de inicializar con README.
4. *Create repository*. GitHub te enseña unos comandos; usa estos:

```
git remote add origin https://github.com/TU-USUARIO/cronograma-fablab-upc.git
git branch -M main
git push -u origin main
```

Te pedirá usuario y contraseña. **La contraseña de GitHub no vale**: hay que
usar un *token*. Se saca en *Settings → Developer settings → Personal access
tokens → Tokens (classic) → Generate new token*, marcando el permiso `repo`.
Copia el token y pégalo donde pide la contraseña. Guárdalo, que no se vuelve a
mostrar.

#### B.4 · Conectar Vercel

1. Entra a **https://vercel.com** y elige *Continue with GitHub*.
2. **Add New… → Project**, y selecciona `cronograma-fablab-upc`.
3. Configura así:

| Campo | Valor |
|---|---|
| Framework Preset | **Other** |
| Root Directory | **`web-disponibilidad-fablab`** ← importante |
| Build Command | *vacío* |
| Output Directory | *vacío* |
| Install Command | *vacío* |

   El *Root Directory* es el que se equivoca todo el mundo. Sin él, Vercel
   publica la carpeta `CRONOGRAMA FAB LAB` entera — y como en su raíz no hay
   ningún `index.html`, la URL responde **404: NOT_FOUND**. No es que el
   despliegue haya fallado: es que está sirviendo una carpeta sin portada.

   Si ya te pasó, no hay que rehacer nada: *Settings → Root Directory →
   `web-disponibilidad-fablab` → Save*, y luego *Deployments → el último →
   ⋯ → Redeploy*.

4. **Deploy**. En menos de un minuto tienes
   `https://cronograma-fablab-upc.vercel.app`.

No hay que configurar nada más. No hay `package.json` ni paso de compilación
**a propósito** — fue una decisión del blueprint desde el principio, y es la
razón de que esto sea tan corto.

---

## Paso 4 · Comprobar la web ya publicada

Cinco minutos que ahorran disgustos. Con la URL abierta:

- [ ] **Carga con datos reales** — tus equipos, tus reservas.
- [ ] **En el celular**, con datos móviles, no con el wifi del laboratorio.
- [ ] **El botón de tema** (Automático → Claro → Oscuro) funciona y se
      mantiene al recargar.
- [ ] **El vídeo de fondo se mueve** en escritorio. En celular no se ve, y es a
      propósito: no se descarga para no gastar datos.
- [ ] **La semana académica es la correcta.** El 24 de agosto tiene que decir
      "Semana 1".
- [ ] **El botón Inicio** lleva a la web del Fab Lab.
- [ ] **Ctrl + F, buscar `@`** en el JSON del endpoint. Otra vez. Es rápido.

---

## Paso 5 · Dominio propio (opcional)

La URL `.vercel.app` funciona perfectamente. Si quieres algo como
`cronograma.fablabupc.pe`, hace falta que alguien con acceso al dominio de la
UPC añada un registro DNS. En Vercel: *Settings → Domains → Add*, y ahí te dice
exactamente qué registro pedir.

Esto sí depende de terceros, así que no lo pongas en el camino crítico:
publica primero con la URL de Vercel y cambia el dominio después si llega.

---

## A partir de ahora: cómo publicar un cambio

Actualizado el 2026-08-24, después de pelearnos con esto de verdad.

### El mapa: qué se actualiza con git y qué no

```
  tu laptop                GitHub                    Vercel
  (la carpeta) ──push──►  (el repositorio) ──auto──► (la web publicada)

  Google Apps Script  ──────────────────────────────► los datos
  (NO pasa por git; se edita y se implementa en script.google.com)
```

**Lo que git sí lleva:** HTML, CSS, JS, documentación. Al hacer `push`, Vercel
lo detecta solo y republica en menos de un minuto. No hay que tocar Vercel.

**Lo que git NO lleva:** el Apps Script. La copia que hay en
`web-disponibilidad-fablab/apps-script/ApiPublica.gs` es un **espejo para
tenerlo versionado**, pero el código que de verdad corre vive en
script.google.com. Si cambias esa ventana de días y solo haces push, no pasa
nada: hay que pegarlo en el editor de Apps Script y **volver a implementar**
(Implementar → Administrar implementaciones → el lápiz → Versión: *Nueva
versión*). Guardar no basta.

### El ciclo normal

Abre CMD y:

```
cd "C:\Users\Bienvenido\Documents\Cowork - claude\KreaLab-Workspace\04_REPOS_GitHub\CRONOGRAMA FAB LAB"
git status
git add -A
git commit -m "lo que cambiaste"
git push origin main
```

`git status` antes de nada: te dice qué vas a subir. Si aparece algo que no
esperabas, párate ahí.

Comprobar que llegó: en la web de Vercel, *Production Deployment* debe mostrar
el hash de tu commit. O desde la consola, `git log origin/main --oneline -1`
debe coincidir con `git log --oneline -1`.

### Tres reglas que no son opcionales

**1. Si tocas JS o CSS, sube el `?v=N` en TODOS los archivos a la vez.**

Es la trampa que ya nos mordió. El navegador se queda con los módulos `js/*.js`
en caché y el síntoma despista: la web se ve con los estilos nuevos y se
comporta con la lógica vieja. Desde `web-disponibilidad-fablab`, en PowerShell:

```
(Get-ChildItem index.html, js\*.js) | %{ (Get-Content $_ -Raw) -replace '\?v=21','?v=22' | Set-Content $_ -NoNewline }
```

Ahora mismo van por `?v=21`.

**2. Las dos carpetas van sincronizadas.**

`web-disponibilidad-fablab/` es la que se publica. `opcion-5/` es la copia de
respaldo. Un cambio que entre en una tiene que entrar en la otra, o el día que
necesites el respaldo te encuentras una versión de hace meses.

**3. `INSTRUCCIONES.txt` a veces aparece modificado sin que lo hayas tocado.**

Es un cambio de fin de línea, no de contenido (155 líneas fuera, 155 dentro, el
mismo texto). Algún editor lo reescribe. Si lo commiteas, metes 310 líneas de
ruido. Para descartarlo: `git checkout -- INSTRUCCIONES.txt`.

### Los problemas reales que nos pasaron

**`Permission to fablabupc/... denied to joseanglassantiago-rgb` (error 403)**

Git conectó bien y se autenticó — pero con la cuenta equivocada. Windows tenía
guardada la credencial personal, que no tiene permiso de escritura en el repo
del Fab Lab. Ojo: esto **no** depende del `user.email` del commit; ese es solo
la firma. Quien empuja lo decide la credencial guardada.

Se resolvió metiendo el usuario en la URL del remoto, para que git pida una
credencial nueva para *esa* cuenta sin borrar la personal:

```
git remote set-url origin https://fablabupc@github.com/fablabupc/cronograma-fablab-upc.git
git push origin main
```

Si aun así entra con la cuenta equivocada, mira qué credenciales hay guardadas
y bórralas (los nombres llevan el usuario dentro, no son genéricos):

```
cmdkey /list | findstr github
cmdkey /delete:git:https://joseanglassantiago-rgb@github.com
cmdkey "/delete:GitHub - https://api.github.com/joseanglassantiago-rgb"
```

Y si el navegador se abre con tu sesión personal puesta, autoriza con esa y
vuelves al 403: entra primero en incógnito con la cuenta del Fab Lab.

**Alternativa más cómoda a futuro:** que la cuenta del Fab Lab agregue a
`joseanglassantiago-rgb` como colaborador con permiso *Write* (repo → Settings
→ Collaborators). Así empujas con tu cuenta de siempre y no tocas credenciales.

**`Failed to connect to github.com port 443` (se queda 21 segundos y se rinde)**

Esto no es git: es la red. Nos pasó en el wifi de donde estábamos. El truco
para distinguirlo: `curl -I https://github.com`. Si curl responde `200` y git
no, es que algo bloquea al ejecutable de git (antivirus, firewall) o rompe su
negociación. Si curl también falla, es la red entera.

Lo que lo destrabó: **compartir datos desde el celular** y repetir el push.

**Una carpeta `_to_delete` que aparece de la nada**

La deja Claude. Cuando Claude corre `git add`/`commit` desde la sesión de
Cowork, git crea archivos `.lock` temporales y **no puede borrarlos** (ese
entorno no tiene permiso de borrado). Si se quedan puestos, bloquean el
siguiente git con *"Another git process seems to be running"*. Claude los
aparta ahí para desatascarlo. Bórrala antes de empujar:

```
rmdir /s /q _to_delete
```

### Si te equivocaste y ya publicaste

- **Volver atrás la web ya**: en Vercel, botón *Instant Rollback*. Es inmediato
  y no toca el repositorio.
- **Deshacer el commit en git**: `git revert HEAD` crea un commit que lo
  invierte, y `git push origin main`. No borra historial, que es lo que quieres
  en un repo compartido.

---

## Si algo falla

| Síntoma | Causa casi segura | Qué hacer |
|---|---|---|
| Página en blanco | Abriste `index.html` con doble clic | Sirve la carpeta (paso 2) |
| Pantalla de error de datos | El Apps Script no responde | Paso 1 |
| Sale una pantalla de login de Google | El despliegue no es público | *Quién tiene acceso: cualquier usuario* |
| Se ve con estilos nuevos y comportamiento viejo | Caché del JS | Sube el `?v=` y publica |
| **404: NOT_FOUND** nada más publicar | Falta el *Root Directory* en Vercel: la raíz del repositorio no tiene `index.html` | *Settings → Root Directory → `web-disponibilidad-fablab` → Save*, y **Redeploy** |
| El vídeo no se mueve | Pantalla < 900 px, o "reducir movimiento" activado en Windows | Es a propósito |
| Los datos son de ayer | El endpoint falló y está tirando de caché | Sale un aviso amarillo arriba; mira el paso 1 |

---

## Lo que queda pendiente, para que no se te olvide

1. **Las fotos de los equipos.** El marco está hecho y vacío. Instrucciones en
   `assets/equipos/LEEME.md`. Mejor fotos de las máquinas reales que renders de
   catálogo.
2. **La columna del simulador en la hoja**, para las cinco máquinas CNC. El
   botón aparece solo si la hoja trae la URL.
3. **Confirmar el inicio del ciclo de marzo de 2027.** Está puesto el lunes 22;
   si el ciclo arranca otro día, se cambia en `js/util.js`, en la tabla
   `CICLOS`.
