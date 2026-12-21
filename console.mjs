/*
Captura de la consola del navegador, para el reporte que manda el usuario.

Esto SOLO captura y guarda. El reporte -- el dialogo, los adjuntos, a donde se manda --
lo arma cada cliente a su manera: Doors tiene su boton y su endpoint, la app movil va a
tener lo suyo. Aca termina en el localStorage y se lee con read().

Es un modulo aparte de browser.js para que lo usen tambien la app (React) y
app7-capacitor, que no cargan browser.js.

    const { console: fc } = await import('https://cdn.fluye.ar/ghf/fluye/console.mjs');

    fc.read();      // JSONL, para mandarlo por donde sea
    fc.toText();    // lo mismo para leer a ojo
    fc.stored();    // lo crudo del localStorage, por contexto
    fc.clear();     // borrar lo grabado

Con importarlo alcanza: el override de console y los listeners de error quedan puestos
solos. No hay nada que prender.

A diferencia del crash reporting (sconsole.wire), que manda solo los crashes en el
momento, esto graba todo y no manda nada: cuando algo falla, lo que ya ocurrio esta
guardado y se puede pedir. Ver fluye/console.md.

Formato: JSONL, una entrada por linea, del mas viejo al mas nuevo.

    {"t":"2026-12-05T11:18:03.142Z","lvl":"error","msg":"TypeError: x...","n":1,"ctx":"form.htm"}

Es JSON y no texto plano porque un stack ocupa varias lineas y rompia cualquier parseo
por linea; adentro de un string JSON entra entero. Ademas lleva fecha completa con zona
(antes era solo la hora, ambiguo cruzando medianoche) y se puede filtrar por nivel o
contexto sin regex. Para leerlo a ojo esta toText().
*/

const PREFIJO = 'fluye.consoleLog';

function crear(opts) {
    opts = opts || {};

    const cfg = {
        maxTotal: opts.maxTotal || 128 * 1024,   // tope del buffer entero
        maxLine: opts.maxLine || 2 * 1024,       // una linea sola no se come el buffer
        delay: opts.delay || 2000,               // ms entre volcados a localStorage
        storage: opts.storage || (typeof localStorage !== 'undefined' ? localStorage : null),
    };

    // Una key por contexto, no una sola: en Doors esto corre tambien adentro de los
    // iframes de los forms, y localStorage es del ORIGEN. Con una key compartida los dos
    // se pisan al volcar (leen, agregan lo suyo y escriben; el ultimo gana).
    let miKey = null;
    function key() {
        if (miKey) return miKey;
        let esTop = false;
        try { esTop = window.self === window.top; } catch (e) { }   // cross-origin: tratar como iframe
        miKey = PREFIJO + (esTop ? '' : '.' + contextName());
        return miKey;
    }

    function contextName() {
        try {
            if (window.name) return String(window.name).slice(0, 40);
            const s = document.currentScript;
            if (s && s.id) return s.id.slice(0, 40);
            return ((location.pathname || '').split('/').pop() || 'frame').slice(0, 40);
        } catch (e) { return 'frame'; }
    }

    let mem = [];          // entradas todavia no volcadas, en orden
    let last = null;       // para deduplicar repetidas consecutivas
    let timer = null;
    let roto = false;      // storage no disponible: se sigue solo en memoria

    // Los objetos se guardan legibles, sin reventar con circulares ni perder el stack.
    function aTexto(v) {
        try {
            if (v === null) return 'null';
            if (v === undefined) return 'undefined';
            const t = typeof v;
            if (t === 'string') return v;
            if (t === 'number' || t === 'boolean' || t === 'function') return String(v);
            // Por toString y no por instanceof: un Error de otro realm (un iframe, un
            // worker) no es instancia del Error de esta ventana y se perdia el stack.
            if (Object.prototype.toString.call(v) === '[object Error]' || (v.stack && v.message !== undefined)) {
                return v.stack || (v.name + ': ' + v.message);
            }
            const vistos = new WeakSet();
            return JSON.stringify(v, (k, val) => {
                if (typeof val === 'object' && val !== null) {
                    if (vistos.has(val)) return '[circular]';
                    vistos.add(val);
                }
                return val;
            });
        } catch (e) { return '[no serializable]'; }
    }

    /** Agrega una entrada. La llama el override; no hace falta usarla a mano. */
    function push(lvl, args) {
        try {
            let msg = Array.prototype.map.call(args, aTexto).join(' ');
            if (msg.length > cfg.maxLine) msg = msg.slice(0, cfg.maxLine) + '...[cortado]';

            // Repetida consecutiva: sube el contador en vez de agregar otra. Un console.log
            // adentro de un for llenaba el buffer con la misma linea (8.394 veces, medido).
            if (last && last.lvl === lvl && last.msg === msg) {
                last.n++;
                programarVolcado();
                return;
            }
            last = { t: new Date().toISOString(), lvl: lvl, msg: msg, n: 1 };
            mem.push(last);
            programarVolcado();
        } catch (e) { }     // el buffer nunca puede romper un console.log
    }

    function programarVolcado() {
        if (timer) return;
        timer = setTimeout(flush, cfg.delay);
    }

    function aLinea(e) {
        const o = { t: e.t, lvl: e.lvl, msg: e.msg };
        if (e.n > 1) o.n = e.n;
        if (e.ctx) o.ctx = e.ctx;
        return JSON.stringify(o);
    }

    /** Baja lo que haya en memoria al storage. Se llama sola; sirve para forzarlo. */
    function flush() {
        clearTimeout(timer); timer = null;
        if (!mem.length || roto || !cfg.storage) return;
        const nuevas = mem.map(aLinea).join('\n');
        mem = []; last = null;      // la proxima entrada ya no dedupea contra lo volcado
        try {
            let todo = (cfg.storage.getItem(key()) || '');
            todo = todo ? todo + '\n' + nuevas : nuevas;
            // Se recorta por el PRINCIPIO, que es lo viejo: las entradas quedan en orden
            // cronologico, como se lee un log. (app7 las guarda al reves para que recortar
            // sea quedarse con el principio del string; cortar por el otro lado cuesta igual.)
            if (todo.length > cfg.maxTotal) {
                todo = todo.slice(todo.length - cfg.maxTotal);
                const corte = todo.indexOf('\n');            // no dejar media linea rota
                if (corte > 0) todo = todo.slice(corte + 1);
            }
            cfg.storage.setItem(key(), todo);
        } catch (e) {
            // Sin lugar (quota) o storage bloqueado: se intenta con la mitad y, si tampoco
            // entra, se deja de persistir en vez de tirar errores por pagina.
            try {
                cfg.storage.setItem(key(), nuevas.slice(-Math.floor(cfg.maxTotal / 2)));
            } catch (e2) { roto = true; }
        }
    }

    /** Las keys de todos los contextos que hayan grabado algo en este origen. */
    function keys() {
        const r = [];
        try {
            for (let i = 0; i < cfg.storage.length; i++) {
                const k = cfg.storage.key(i);
                if (k && k.indexOf(PREFIJO) === 0) r.push(k);
            }
        } catch (e) { }
        return r;
    }

    /**
    Todo lo grabado, en orden cronologico, como array de entradas. Junta los contextos
    (el shell y los iframes de los forms) en una sola tira: asi se lee un incidente, sin
    saber de antemano donde paso.
    */
    function entries() {
        const todas = [];
        const mio = key();
        for (const k of keys()) {
            const ctx = k === PREFIJO ? '' : k.slice(PREFIJO.length + 1);
            let txt = '';
            try { txt = cfg.storage.getItem(k) || ''; } catch (e) { }
            for (const l of txt.split('\n')) {
                if (!l) continue;
                try { const o = JSON.parse(l); if (ctx) o.ctx = ctx; todas.push(o); } catch (e) { }
            }
        }
        const ctxMio = mio === PREFIJO ? '' : mio.slice(PREFIJO.length + 1);
        for (const e of mem) todas.push(ctxMio ? Object.assign({}, e, { ctx: ctxMio }) : e);
        todas.sort((a, c) => (a.t < c.t ? -1 : a.t > c.t ? 1 : 0));
        return todas;
    }

    /** Lo grabado en JSONL, listo para mandar o guardar. */
    function read() {
        return entries().map(e => JSON.stringify(e)).join('\n');
    }

    /** Lo mismo pero para leer a ojo. */
    function toText() {
        return entries().map(e =>
            e.t.slice(11, 23) + ' ' + e.lvl.toUpperCase() +
            (e.ctx ? ' [' + e.ctx + ']' : '') + ' ' + e.msg +
            (e.n > 1 ? ' (x' + e.n + ')' : '')
        ).join('\n');
    }

    /** Vacia el buffer: memoria y lo guardado por todos los contextos. */
    function clear() {
        mem = []; last = null;
        try { for (const k of keys()) cfg.storage.removeItem(k); } catch (e) { }
    }

    /**
    Instala el override de console y los listeners de error. Idempotente.

    El override llama SIEMPRE a la consola nativa primero: si esto falla, la app no se
    entera. Ademas de console.*, engancha lo que no pasa por ahi y es lo que mas sirve
    cuando algo se rompe: excepciones no atrapadas, promesas rechazadas sin catch y
    recursos que no cargan (esos van por fase de captura, no burbujean).
    */
    function install(o) {
        if (install._done) return api;
        install._done = true;
        o = o || {};

        // Con { console: false } se instalan solo los listeners de error. Es para una app
        // que ya tenga su propio override de console: dos overrides encadenados se llaman
        // entre si y duplican cada linea.
        if (o.console !== false) ['log', 'warn', 'error'].forEach(function (m) {
            const nativa = console[m] ? console[m].bind(console) : function () { };
            console['_orig_' + m] = nativa;        // para desarmarlo en vivo sin recargar
            console[m] = function () {
                nativa.apply(console, arguments);
                push(m, arguments);
            };
        });

        if (typeof window === 'undefined') return api;

        window.addEventListener('error', function (ev) {
            if (ev.error) push('error', [ev.error]);
            else if (ev.message) push('error', [ev.message + ' (' + (ev.filename || '?') + ':' + (ev.lineno || 0) + ')']);
        });
        window.addEventListener('error', function (ev) {
            const t = ev.target;
            if (t && t !== window && (t.src || t.href)) push('error', ['no cargo ' + (t.tagName || '?') + ': ' + (t.src || t.href)]);
        }, true);
        window.addEventListener('unhandledrejection', function (ev) {
            push('error', ['promesa rechazada sin catch:', ev.reason]);
        });

        // El volcado espaciado deja hasta `delay` sin guardar. Estos dos son los eventos
        // que si disparan cuando el usuario cierra o cambia de pestania (unload no).
        window.addEventListener('pagehide', flush);
        if (typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', function () {
                if (document.visibilityState === 'hidden') flush();
            });
        }
        return api;
    }

    /**
    Toma lo que se haya encolado antes de que este modulo cargara. Para una app que ponga
    un override minimo sincrono y encole ahi: entre que arranca la pagina y resuelve el
    import() hay cientos de ms, que es justo donde caen los errores de carga. Doors hoy no
    lo usa (browser.js importa el modulo y listo); queda para la app.
    */
    function drain(cola) {
        if (!cola || !cola.length) return;
        for (const it of cola) {
            try {
                last = { t: it.t || new Date().toISOString(), lvl: it.lvl || 'log', msg: Array.prototype.map.call(it.args || [], aTexto).join(' '), n: 1 };
                if (last.msg.length > cfg.maxLine) last.msg = last.msg.slice(0, cfg.maxLine) + '...[cortado]';
                mem.push(last);
            } catch (e) { }
        }
        mem.sort((a, c) => (a.t < c.t ? -1 : a.t > c.t ? 1 : 0));
        last = null;
        programarVolcado();
    }

    /**
    Lo crudo que hay guardado, por contexto. Para no tener que saber como se llaman las
    keys ni que hay una por iframe.
    @returns {object} { 'fluye.consoleLog': '...', 'fluye.consoleLog.form.htm': '...' }
    */
    function stored() {
        const r = {};
        for (const k of keys()) {
            try { r[k] = cfg.storage.getItem(k) || ''; } catch (e) { }
        }
        return r;
    }

    const api = {
        push, read, toText, entries, stored, flush, clear, install, drain,
        get key() { return key(); },
        get config() { return cfg; },
    };
    return api;
}

/**
La instancia que usa todo el mundo. Se instala sola al importar el modulo: el override de
console y los listeners de error quedan puestos sin que nadie llame a nada, que es lo que
hace falta para no perderse los errores del arranque.
*/
// La fabrica queda exportada para los tests y para quien necesite una instancia con otro
// storage o otros topes; el uso normal es la instancia de abajo.
export { crear as createConsole };

export const console_ = crear();
console_.install();
export { console_ as console };
export default console_;
