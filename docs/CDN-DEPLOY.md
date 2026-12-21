# CDN (cdn.fluye.ar) — deploy push + fresh

Aplica a **cualquier** archivo del repo `fluye` servido por el CDN (`https://cdn.fluye.ar/ghf/fluye/<path>`, backend R2 + edge): `doorsClient.mjs`, `browser.js`, liveforms7, etc.

## Procedimiento

1. **Push** a `main` (`git push origin main`) — el workflow `.github/workflows/cdn-index.yml` corre solo.
2. **Fresh + verificación:** `curl` a la URL con `?_fresh=1` (fuerza a R2 a re-pullear de GitHub) y **confirmar que el retorno trae los cambios** — no dar el deploy por hecho:

```bash
curl -s "https://cdn.fluye.ar/ghf/fluye/<path>?_fresh=1" | grep -c "<marcador del cambio>"   # esperar > 0
```

Si el retorno no trae el cambio: reintentar el `?_fresh=1` (GitHub raw tarda unos segundos en propagar tras el push).

## ⚠️ Dos CDN — freshear los DOS

Las instancias **Cloudy** (Antun/Turin, etc.) cargan los `.js` de fluye-lib (ej: `broadcast.js`, vía `jsactions.asp` → gitCdn del server Cloudy) desde **`cdn.cloudycrm.net/gh/fluye-ar/<repo>/<path>`**, un CDN con cache **independiente** de `cdn.fluye.ar`. Al cambiar un `.js` que usan instancias Cloudy, freshear ambos:

```bash
curl -s "https://cdn.fluye.ar/ghf/fluye-lib/<path>?_fresh=1" | grep -c "<marcador>"
curl -s "https://cdn.cloudycrm.net/gh/fluye-ar/fluye-lib/<path>?_fresh=1" | grep -c "<marcador>"
```

Los `.mjs` (cargados por `fdSession.import`) van siempre por `cdn.fluye.ar` → con freshear ese alcanza. El desfasaje es solo para los `.js` del gitCdn legacy.

Tras freshear el CDN, el browser igual puede tener el viejo cacheado → hard-refresh (Cmd+Shift+R).

## cdn-old: deploy por tag

El repo **`fluye-ar/cdn-old`** (el CDN viejo: `app7/`, `wapp/`, `jslib.js`…) **no se deploya con push + fresh.** El registro de `include.js` pinea cada archivo a un tag de git:

```js
scripts.push({ id: 'app7-explorer', path: '/app7/explorer.js', version: 601 });
```

Eso resuelve a `cdn.fluye.ar/ghf/cdn-old@601/app7/explorer.js`. **Pushear a master no cambia lo que carga la app**: el tag viejo se sigue sirviendo.

⚠️ **El número es el próximo tag libre del repo, no el del archivo + 1.** La serie es **global**: todos los archivos comparten la misma numeración, y cada línea apunta al tag donde quedó *ese* archivo. Sacarlo así:

```bash
git tag --sort=-v:refname | head -1      # el último; el nuevo es ese + 1
```

Procedimiento:

```bash
git commit -am "..." && git push origin master
git tag <n> && git push origin <n>                       # <n> = próximo tag libre
# bumpear version: <n> en include.js para ese archivo
git commit -am "..." && git push origin master
curl -s "https://cdn.fluye.ar/ghf/cdn-old/include.js?_fresh=1" | grep "<id del script>"
curl -s "https://cdn.fluye.ar/ghf/cdn-old@<n>/<path>" | grep -c "<marcador del cambio>"   # > 0
```

⚠️ **Verificar con la ref, no con `?_fresh=1`.** El fresh va al origin y devuelve **master**, así que da verde aunque el `version:` apunte a un tag viejo sin el cambio. La única verificación válida es pedir `…/cdn-old@<n>/<path>`.

`include.js` es la excepción: se sirve sin tag (es el bootstrap), así que su cambio toma efecto al pushear + freshear.

### ⚠️ Dos cascarones de app7 — y cargan repos distintos

| App Android | Su `index.html` carga | Repo que termina sirviendo el código |
|---|---|---|
| `ar.fluye.app` (Fluye Doors, la nueva) | `cdn.fluye.ar/ghf/cdn-old/include.js` | `fluye-ar/cdn-old` |
| `net.cloudycrm7` (Cloudy CRM7, la que tiene hoy la mayoría) | `cdn.cloudycrm.net/ghcv/cdn/include.js` | `CloudyVisionArg/cdn` |

`/ghcv/` es `/gh/` con owner `CloudyVisionArg`: **otro repo**, con su propia serie de tags y su propio `include.js`. Quedó congelado en el cutover del 2026-11-11, así que los tags de `cdn-old` de ahí en adelante no existen ahí (dan 500).

**Un cambio que tenga que llegar a las dos apps se publica dos veces**, una por repo, cada una con su tag y su bump. Pasó el 2026-12-15 con el tap del push (`data.url`): se publicó en `cdn-old@602`, se verificó andando en la app nueva, y la app vieja siguió sin el fix hasta publicarlo en `CloudyVisionArg/cdn@582`.

Para saber qué carga una app ya instalada, sin adivinar:

```bash
adb shell pm path <paquete>                                   # ubica el APK
adb pull <ruta del base.apk> app.apk
unzip -p app.apk assets/public/index.html | grep include.js   # el repo sale de acá
```

### "Versión de los scripts": el override se resuelve contra el repo del cascarón

Opciones → **Versión de los scripts** escribe `localStorage.scripts` y permite apuntar un módulo a otro tag o branch (`[{"id":"app7-global","version":"mi-branch"}]`). El `version` se resuelve con los defaults de *ese* `include.js`, o sea contra el repo del cascarón, no contra donde esté el branch.

Si la ref no existe en ese repo, el `<script>` da 500, el módulo nunca carga y **la app queda en blanco** — sin error visible. Verificado el 2026-12-15 en `net.cloudycrm7` apuntando a un branch de `fluye-ar/cdn-old`: pantalla en blanco, y también con el branch idéntico al tag que funcionaba, o sea que es la ref y no el contenido. No probé si un branch del repo correcto funciona.

Para salir: Opciones → Versión de los scripts → **REINICIAR**. Si ya no renderiza y no se llega a esa pantalla, `adb shell pm clear <paquete>` — que borra la sesión y obliga a loguear de nuevo.

### Auditar el registro: qué quedó sin publicar

El riesgo del mecanismo es el **código inerte**: commits en master que nadie carga porque el `version:` quedó atrás. No da ningún síntoma — se descubre de casualidad. Esto lo lista:

Guardar como `cdn/audit-registro.py` y correr `cd /Users/jorge/Desarrollo/cdn && git fetch --tags -q && python3 audit-registro.py`:

```python
import re, subprocess, pathlib
src = pathlib.Path('include.js').read_text(encoding='utf8')

i = src.find('Por si hay que volver atras')          # sacar el bloque comentado
if i > 0: src = src[:i] + src[src.find('*/', i):]

entradas = []
for l in src.splitlines():
    if 'scripts.push(' not in l: continue
    i_, p_, v_ = (re.search(p, l) for p in (r"id:\s*'([^']+)'", r"path:\s*'([^']+)'", r"version:\s*(\d+)"))
    if i_ and p_ and v_: entradas.append((i_.group(1), p_.group(1).lstrip('/'), v_.group(1)))

def git(*a): return subprocess.run(['git', *a], capture_output=True, text=True)

for id_, path, ver in entradas:
    if git('rev-parse', '-q', '--verify', f'refs/tags/{ver}').returncode: print(f'SIN TAG   {id_:<24} {ver}'); continue
    if git('cat-file', '-e', f'{ver}:{path}').returncode:                 print(f'SIN PATH  {id_:<24} {ver}'); continue
    d = git('diff', '--numstat', f'{ver}:{path}', f'master:{path}').stdout.strip()
    print((f'PENDIENTE {id_:<24} tag {ver:<5} {d}') if d else f'ok        {id_:<24} tag {ver}')
```

⚠️ **No hacerlo con un `while read` en bash**: en el shell de Claude Code, dentro del `while` de un pipe el `PATH` queda roto (`command not found: git`), cada comparación "falla" y **marca todo como pendiente** — un falso positivo del 100 %.

Corrido el 2026-12-13: 38 de 40 al día. `jslib` (tag 480) y `app7/import.js` (tag 238) tienen cambios sin publicar, los dos inocuos — el de import renombra `pageEl.crm` a `pageEl.drs` y `explorer.js` mantiene `pageEl.crm = pageEl.drs` como alias.

**Por qué existe el mecanismo:** viene de cuando el CDN era jsDelivr y no se podía purgar. Ya no hace falta para eso, pero se mantiene a propósito porque versiona y permite volver atrás — `include.js` tiene un bloque comentado *"Por si hay que volver atrás"* con los números previos. No "simplificarlo" apuntando todo a master.

---

Jorge Pagano - Fluye Labs
