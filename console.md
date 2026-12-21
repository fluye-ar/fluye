# fluye/console.mjs — la consola grabada del navegador

**Estado:** ✅ en producción — CDN, 2026-12-05. Usado por el "Reportar un problema" de Doors
(door8 8.5.0.269).

Graba lo que pasa por `console.*` y los errores del browser en el `localStorage`. **Solo captura
y guarda**: no manda nada a ningún lado. Quién lo manda, a dónde y con qué UI lo decide cada
cliente — Doors tiene su botón y su endpoint ([`fluye-lib/client/issue-report.mjs`](../fluye-lib/client/issue-report.mjs)),
la app móvil va a tener lo suyo.

Es un módulo aparte de `browser.js` justamente para eso: lo importan también la app React y
app7-capacitor, que no cargan `browser.js`.

## Quick Start

```js
const { console: fc } = await import('https://cdn.fluye.ar/ghf/fluye/console.mjs');

fc.read();      // JSONL, listo para mandar
fc.toText();    // lo mismo, para leer a ojo
fc.stored();    // lo crudo del localStorage, por contexto
fc.clear();     // borrar lo grabado
```

Con importarlo alcanza: el override de `console` y los listeners de error quedan puestos solos.
No hay nada que prender. En Doors ya está cargado — es `fluye.console`.

## Qué captura

`console.log/warn/error`, excepciones no atrapadas (`window.error`), promesas rechazadas sin
catch, y recursos que no cargan (img/script/css, por fase de captura: esos no burbujean).

Vuelca al `localStorage` cada 2 s, y además en `pagehide` y cuando la pestaña se esconde.

## Formato — JSONL, una entrada por línea

```
{"t":"2026-12-05T11:18:03.142Z","lvl":"error","msg":"TypeError: x...","n":3,"ctx":"form.htm"}
```

Del más viejo al más nuevo, como se lee un log. `n` solo aparece si la línea se repitió
(consecutivas se deduplican con contador); `ctx` solo si vino de un iframe.

Es JSON y no texto plano porque un stack ocupa varias líneas y rompía cualquier parseo por
línea: adentro de un string JSON entra entero. Y se puede filtrar sin regex:

```js
fc.entries().filter(e => e.lvl === 'error');
```

## API

| | |
|---|---|
| `read()` | lo grabado, en JSONL |
| `toText()` | lo mismo en texto legible (`11:18:03.142 ERROR [form.htm] ...`) |
| `entries()` | array de objetos, ordenado por fecha |
| `stored()` | lo crudo del `localStorage`, por contexto |
| `flush()` | fuerza el volcado (se llama sola) |
| `clear()` | borra memoria y `localStorage` |
| `install(opts)` | pone el override. Ya se llamó al importar; es idempotente |
| `drain(cola)` | absorbe lo que se haya encolado antes de que el módulo cargara |
| `key` · `config` | la key de este contexto · los topes |

`createConsole(opts)` crea una instancia con otro `storage` o topes distintos — es para los
tests; el uso normal es la instancia que ya viene instalada.

## Lo que conviene saber

**Una key por contexto, no una sola.** En Doors esto corre también adentro de los iframes de
los forms, y el `localStorage` es del **origen**: con una key compartida el shell y el iframe
se pisan al volcar. Las keys son `fluye.consoleLog` (top) y `fluye.consoleLog.<contexto>`.
`read()` y `entries()` juntan todas en una sola tira ordenada por fecha, así se lee el
incidente sin saber de antemano dónde pasó.

**Topes:** 128 KB en total y 2 KB por línea. Al pasarse recorta por el principio (lo viejo) sin
partir una línea JSON. Si el `localStorage` está lleno reintenta con la mitad y, si tampoco
entra, deja de persistir en silencio — nunca tira errores por página.

**`install({ console: false })`** instala solo los listeners de error, sin tocar `console.*`.
Es para cuando la app ya tiene su propio override: dos overrides encadenados se llaman entre sí
y duplican cada línea.

## Esto no es crash reporting

Son dos cosas distintas y conviene no mezclarlas:

| | Cuándo actúa | A dónde va |
|---|---|---|
| **`fluye/console.mjs`** | graba siempre, en el browser del usuario | `localStorage`, hasta que alguien lo pida |
| **`sconsole.wire()`** | cuando hay un crash | `node_console` (Neon), solo |

El primero sirve para lo que ya pasó y no se repite; el segundo, para enterarte sin que nadie
te avise. Ver [`docs/crash-reporting.md`](docs/crash-reporting.md).

## Ver también

- [`browser.md`](browser.md) — `fluye.console` y `fluye.issueReport`
- [`fluye-lib/client/issue-report.mjs`](../fluye-lib/client/issue-report.mjs) — el reporte de Doors (diálogo + endpoint + mail)
- Ticket: [`doors/tickets/261203 - Server console on-demand por usuario/`](../doors/tickets/261203%20-%20Server%20console%20on-demand%20por%20usuario/README.md)

---

**Jorge Pagano - Fluye Labs**
