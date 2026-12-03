**Estado:** CERRADO -- 2026-12-03. Setter `doorsLogon` (escribe DoorsLogon + GestarLogon, lee `??`) + alias `gestarLogon`. Verificado read-after-write en door9 v9 (persiste DoorsLogon) y muros-dev v8.5 (persiste GestarLogon). Deploy: cdn.fluye.ar.

# doorsClient: `gestarLogon` escribe una propiedad que el server ignora

**Fecha:** 2026-12-03
**Detectado en:** ORCOVI (door9, PostgreSQL)
**Archivo:** [`doorsClient.mjs`](../../doorsClient.mjs) lineas 5819-5824

## TL;DR

El server renombro `GestarLogon` -> `DoorsLogon` en v9. El SDK quedo con el nombre viejo:

```javascript
    get gestarLogon() {
        return this.toJSON().GestarLogon;
    }
    set gestarLogon(value) {
        this.toJSON().GestarLogon = value;
    }
```

El GET de una cuenta devuelve `DoorsLogon`, asi que:

- **El getter siempre devuelve `undefined`.** No existe `GestarLogon` en el payload.
- **El setter no hace nada.** Escribe una propiedad que el server descarta al guardar, y
  `save()` devuelve OK.

Es el peor modo de falla posible: un campo que se setea, no da error, y no se aplica.
`gestarLogon` es **el unico** nombre de la epoca Gestar que quedo en el SDK -- el resto
de las propiedades ya estan renombradas.

## Por que importa

`DoorsLogon` es el flag que habilita el login propio de Doors. Una cuenta nueva nace con
`false`, y la pantalla de login la rebota con *"Logon manual no autorizado"*. Si el alta de
usuarios usa `acc.gestarLogon = true` creyendo que lo prende, **crea cuentas que no pueden
entrar**, sin una sola senal de que algo salio mal.

## Evidencia

**Server v9** -- `doors/server/Doors.Api/Doors.API.ObjectModelW/UserW.cs:181`:

```csharp
        [DataMember]
        public bool DoorsLogon
```

`GestarLogon` ya no existe en el server actual (`grep -rn "GestarLogon" doors --include=*.cs`
no devuelve nada). Sobrevive solo en `doors8/`, que es la version anterior:
`doors8/wrapper/dotnetcore/.../UserW.cs:184`.

**El GET de la cuenta** (ORCOVI, `admin`, acc_id 13) devuelve, entre otras:

```json
 "LngId": 3082,
 "Theme": "default",
 "DoorsLogon": true,
```

No hay `GestarLogon` en la respuesta.

**El caso real:** el 2026-11-16 se crearon dos usuarios de ORCOVI (JMERLO, NGAGNOLO) con un
script que no tocaba el campo. Nacieron con `doorslogon = 0` y nadie se dio cuenta hasta que
Jorge los probo en una reunion el 3/12 y no pudo entrar con ninguno de los dos. Al querer
arreglarlos con `acc.gestarLogon = true`, el `save()` dio OK y la base siguio diciendo 0.

**Ya habia pasado**, y con el mismo diagnostico, el 2026-10-24 creando el usuario revisor de
fbcnn: `fluye-lib/tickets/261024 - Lead Ads sin receptor (portar fbcnn a Vercel)/create_reviewer_user.mjs:55`.
Como el workaround quedo enterrado en el comentario de un script, se volvio a pisar el mismo
pozo seis semanas despues.

## El workaround que se usa hoy

Escribir el JSON crudo, salteando el setter:

```javascript
acc.toJSON().DoorsLogon = true;
await acc.save();
```

Documentado en [`doors/docs/USUARIOS.md`](../../../doors/docs/USUARIOS.md), junto con los otros
dos campos que el alta por API no pone (`LngId` y `Theme`).

## Fix propuesto

Agregar el par con el nombre correcto, y dejar `gestarLogon` como alias para no romper lo que
ya lo usa:

```javascript
    get doorsLogon() {
        return this.toJSON().DoorsLogon;
    }
    set doorsLogon(value) {
        this.toJSON().DoorsLogon = value;
    }

    // Alias historico: el server renombro GestarLogon -> DoorsLogon en v9.
    get gestarLogon() {
        return this.doorsLogon;
    }
    set gestarLogon(value) {
        this.doorsLogon = value;
    }
```

El alias **arregla** a los dos scripts que hoy lo usan, porque ninguno de los dos funciona:

| Quien usa `gestarLogon` | Estado |
|---|---|
| `doors/tickets/260414 - Delete con formula/test_delete_noadmin_muros_dev.mjs:51` | Setea `user.gestarLogon = true` con un comentario que dice que habilita el logon manual. No lo habilita |
| `fluye-lib/tickets/261024 - .../create_reviewer_user.mjs:55` | Ya usa el workaround del JSON crudo. Sigue andando igual |

Las copias en `Freemium/_types/doorsapi2.mjs`, `Template/_types/doorsapi2.mjs` y
`Events.v8/server/mod-cache/` son snapshots viejos del SDK, no fuentes: se regeneran.

## Criterio de cierre

1. `acc.doorsLogon = true` + `save()` + **releer del server** devuelve `true`, y
   `sys_acc_users.doorslogon` queda en 1.
2. `acc.gestarLogon = true` hace lo mismo (el alias funciona).
3. El getter de una cuenta recien leida devuelve un booleano, no `undefined`.

Sin el paso 1 hecho contra una instancia de verdad no se cierra: este bug consiste
precisamente en que el `save()` da OK.

---

Jorge Pagano - Fluye Labs
