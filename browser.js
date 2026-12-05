/*
Biblioteca javascript core para el cliente Fluye

Fresh:
https://cdn.fluye.ar/ghf/fluye/browser.js?_fresh=1
https://cdn.cloudycrm.net/gh/fluye-ar/fluye/browser.js?_fresh=1
*/


// Auto-marcado del propio <script>, para convivir con include.js (CDN legacy)
//
// Cuando nos cargan con un <script> clasico —form.htm mete
// <script src="browser.js" id="script_fluye-client">— el nodo no pasa por
// fluye.load() y no recibe el shim .loaded(). Si despues alguien hace
// include([{ id: 'fluye-client', ... }]), include.js lo encuentra por id y le
// llama scriptNode.loaded(cb): tira TypeError adentro de un new Promise, la
// promesa NO se settlea (ni resuelve ni rechaza) y el await que la espera queda
// colgado para siempre. Sintoma: pagina en blanco, sin mas rastro que el
// TypeError. Le pasaba a crm/desarrollos/plano.js:78 (2026-08-05).
//
// Si este codigo esta corriendo, el script ya cargo: nos auto-marcamos.
(function () {
    const el = document.currentScript;   // null si nos cargan como modulo o dinamicamente
    if (!el) return;
    if (!el.id) el.id = 'script_fluye-client';   // id estandar: sin esto findEl() no nos encuentra y se recarga duplicado
    el._loaded = true;
    el.dataset.loaded = 'true';
    if (typeof el.loaded !== 'function') el.loaded = function (cb) { if (cb) cb(this); };
})();

// Actualiza meta tags e icons de form.htm al cargar browser.js
(function() {
    const fluyeIcon = 'https://cdn.fluye.ar/ghf/fluye/brand/iso-logo.png';

    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta && descMeta.content === 'Cloudy CRM') descMeta.content = 'Fluye';

    const ogImage = document.querySelector('meta[property="og:image"]');
    if (ogImage && ogImage.content.includes('cdn.cloudycrm.net')) ogImage.content = fluyeIcon;

    // Actualiza favicons solo si son de cloudycrm
    document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]').forEach(link => {
        if (link.href.includes('cdn.cloudycrm.net')) link.href = fluyeIcon;
    });
})();

window.fluye = {
    /**
    Carga el client y crea la session
    */
    init: async function() {
        let fresh = (fluye.urlParams.get('_fresh') == '1' ? '?_fresh=1' : '');

        // client.mjs y doorsClient.mjs son imports independientes: los lanzamos en paralelo y
        // awaiteamos en orden (doorsClient se solapa con client en vez de esperarlo). ~400ms.
        let clientP, doorsP;
        if (!fluye.client) {
            let branch = localStorage.getItem('fluyeClientBranch');
            let url = branch ? `https://cdn.fluye.ar/ghf/fluye@${branch}/client.mjs` : 'https://cdn.fluye.ar/ghf/fluye/client.mjs';
            clientP = import(url + fresh);
        }
        if (!fluye.doorsClient) {
            let branch = localStorage.getItem('fluyeDoorsClientBranch');
            let url = branch ? `https://cdn.fluye.ar/ghf/fluye@${branch}/doorsClient.mjs` : 'https://cdn.fluye.ar/ghf/fluye/doorsClient.mjs';
            doorsP = import(url + fresh);
        }

        if (clientP) fluye.client = await clientP;
        if (!fluye.session) {
            fluye.session = new fluye.client.FluyeSession();
            window.fSession = fluye.session;
        }

        if (doorsP) {
            fluye.doorsClient = await doorsP;
            fluye.client = fluye.doorsClient; // backward compat, sacar el 1/4
        }
        if (!fluye.doorsSession) {
            fluye.doorsSession = new fluye.doorsClient.Session();
            //fluye.session = fluye.doorsSession;      // backward compat, sacar el 1/4
            window.fdSession = fluye.doorsSession;
            window.fSession = fluye.doorsSession;    // backward compat, sacar el 1/4
        }
    },

    /**
    Utilidades para bootstrap
    */
    bs: {
        _preloader: null,

        /**
        Muestra un modal de confirmación Bootstrap 5.
        @param {string} text - Contenido (texto plano o HTML)
        @param {object} [options] - Opciones
        @param {string} [options.title='Fluye'] - Título del modal (con logo)
        @param {string} [options.icon] - URL del icono del título (def: logo Fluye)
        @param {Array} [options.buttons] - Botones custom. Cada uno: { text, class, value }
        @returns {Promise} Resuelve con el value del botón clickeado, o false si se cierra con X/Escape
        @example
        // Simple (como confirm nativo)
        if (await fluye.bs.confirm('¿Borrar este plan?')) { ... }

        // Con opciones
        let result = await fluye.bs.confirm('Se borrarán 24 cuotas', {
            title: 'Borrar plan',
            buttons: [
                { text: 'Cancelar', class: 'btn-secondary', value: false },
                { text: 'Borrar', class: 'btn-danger', value: 'delete' },
            ]
        });
        // result = false (cancelar/X/escape) o 'delete'
        */
        confirm: function (text, options) {
            let opt = Object.assign({
                title: 'Confirmar',
                icon: 'https://cdn.fluye.ar/ghf/fluye/brand/iso-logo.png',
                buttons: [
                    { text: 'Cancelar', class: 'btn-secondary', value: false },
                    { text: 'Aceptar', class: 'btn-primary', value: true },
                ],
            }, options);

            let iconHtml = opt.icon ? `<img src="${opt.icon}" class="rounded me-2" style="width:20px;">` : '';
            let btnsHtml = opt.buttons.map((b, i) =>
                `<button type="button" class="btn ${b.class || 'btn-secondary'}" data-btn-idx="${i}">${b.text}</button>`
            ).join('');

            let $modal = $(`
                <div class="modal fade" tabindex="-1">
                  <div class="modal-dialog modal-dialog-centered">
                    <div class="modal-content">
                      <div class="modal-header">
                        ${iconHtml}<h5 class="modal-title">${opt.title}</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                      </div>
                      <div class="modal-body">${text}</div>
                      <div class="modal-footer">${btnsHtml}</div>
                    </div>
                  </div>
                </div>
            `);

            $('body').append($modal);
            let modal = new bootstrap.Modal($modal[0]);
            modal.show();

            return new Promise(resolve => {
                let result = false;
                $modal.find('[data-btn-idx]').on('click', function () {
                    result = opt.buttons[$(this).data('btn-idx')].value;
                    modal.hide();
                });
                // Resuelve cuando el modal ya cerró del todo (evita que la acción siguiente lo deje colgado)
                $modal.on('hidden.bs.modal', () => {
                    $modal.remove();
                    resolve(result);
                });
            });
        },

        /**
        Muestra un alert modal Bootstrap 5 (reemplazo de window.alert).
        @param {string} text - Contenido (texto plano o HTML)
        @param {object} [options] - Opciones
        @param {string} [options.title='Fluye'] - Título del modal
        @param {string} [options.icon] - URL del icono del título
        @param {string} [options.btnText='Aceptar'] - Texto del botón
        @param {string} [options.btnClass='btn-primary'] - Clase del botón
        @returns {Promise} Resuelve cuando se cierra el modal
        @example
        await fluye.bs.alert('Operación completada');
        await fluye.bs.alert('Error al guardar', { title: 'Error', btnClass: 'btn-danger' });
        */
        alert: function (text, options) {
            let opt = Object.assign({
                title: 'Fluye',
                icon: 'https://cdn.fluye.ar/ghf/fluye/brand/iso-logo.png',
                btnText: 'Aceptar',
                btnClass: 'btn-primary',
            }, options);

            let iconHtml = opt.icon ? `<img src="${opt.icon}" class="rounded me-2" style="width:20px;">` : '';

            let $modal = $(`
                <div class="modal fade" tabindex="-1">
                  <div class="modal-dialog modal-dialog-centered">
                    <div class="modal-content">
                      <div class="modal-header">
                        ${iconHtml}<h5 class="modal-title">${opt.title}</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                      </div>
                      <div class="modal-body">${text}</div>
                      <div class="modal-footer">
                        <button type="button" class="btn ${opt.btnClass}" data-bs-dismiss="modal">${opt.btnText}</button>
                      </div>
                    </div>
                  </div>
                </div>
            `);

            $('body').append($modal);
            let modal = new bootstrap.Modal($modal[0]);
            modal.show();

            return new Promise(resolve => {
                $modal.on('hidden.bs.modal', () => {
                    $modal.remove();
                    resolve();
                });
            });
        },

        /**
        Carga los archivos de un input file como adjuntos al documento
        options = {
            input, // Elemento input file con los archivos a cargar
            doc, // Documento donde se cargan los adjuntos
            tag, // Opcional, tag a asignar a los adjuntos
            storage, // Opcional, s3 (def) / db
            callback(att), // Opcional, funcion que se llama por cada adjunto cargado
        }
        */
        inputFileAttachments: async function (options) {
            let opt = Object.assign({
                storage: 's3',
            }, options);

            for (file of opt.input.files) {
                let att = opt.doc.attachmentsAdd(file.name);

                let blb = await new Promise(resolve => {
                    let reader = new FileReader();
                    reader.onloadend = async function (e) {
                        resolve(new Blob([this.result], { type: file.type }));
                    };
                    reader.readAsArrayBuffer(file);
                });

                if (opt.storage == 's3' && att.fileStream2) {
                    let $prog = $(`
                        <div class="mb-2">Subiendo ${ file.name } (${ opt.doc.session.utils.fileSize(blb.size) })</div>
                        <div class="progress">
                            <div class="progress-bar" style="width: 0%;" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100"></div>
                        </div>
                    `);
                    let t = fluye.bs.toast($prog, { autohide: false });
                    await att.fileStream2(blb, progress => {
                        $prog.find('.progress-bar')
                            .css('width', progress + '%')
                            .attr('aria-valuenow', progress)
                            .text(progress + "%");
                    });
                    t.hide();

                } else if (opt.storage == 'db') {
                    att.fileStream = blb;

                } else {
                    throw new Error('Invalid storage option');
                }

                let tag = opt.tag;
                if (tag || tag == 0) {
                    att.description = tag;
                    att.group = tag;
                }

                if (opt.callback) opt.callback(att);
            }
        },

        /**
        Carga las bibliotecas de Bootstrap 5
        */
        load: async function () {
            await fluye.load(['bootstrap', 'bootstrap-css', 'bootstrap-icons']);
        },

        /**
        Spinner que tapa toda la pagina (jQuery element, requiere Bootstrap 5 y jQuery)
        @example
        fluye.bs.preloader.show();
        fluye.bs.preloader.hide();
        */
        get preloader() {
            if (!this._preloader && typeof jQuery != 'undefined') {
                this._preloader = $('<div/>', {
                    style: 'position:fixed; top:0; left:0; z-index:9999; display:none; width:100%; height:100%;',
                }).appendTo($('body'));
                this._preloader.css('background-color', $('body').css('background-color') || '#fff');
                this._preloader.css('opacity', '0.5');
                this._preloader.append('<div style="position:fixed; top:50%; left:50%; transform:translate(-50%,-50%);"><div class="spinner-border"></div></div>');
            }
            return this._preloader;
        },

        /**
        Selecciona el tab correspondiente a un nav clickeado.
        Soporta Bootstrap 5.3 y Framework7 7.0.
        Los navs y tabs deben estar dentro de un contenedor con clase doors-control-container.
        @param {Event} ev - Evento click
        @example
        $tabs.find('.nav-link').on('click', fluye.bs.tabClick); // Bootstrap
        $tabs.find('.tab-link').on('click', fluye.bs.tabClick); // Framework7
        */
        tabClick: function (ev) {
            let $this = $(ev.currentTarget);

            if (typeof app7 == 'object') {
                let ix = $this.index();
                let $root = $this.closest('.doors-control-container');
                $root.find('.tab-link-active').removeClass('tab-link-active');
                $root.find('.tab-active').removeClass('tab-active');
                $root.find('.tab-link').eq(ix).addClass('tab-link-active');
                app7.toolbar.setHighlight($root.find('.toolbar')[0]);
                $root.find('.tab').eq(ix).addClass('tab-active');
            } else {
                let ix = $this.parent().index();
                let $root = $this.closest('.doors-control-container');
                $root.find('.active').removeClass('active');
                $root.find('.show').removeClass('show');
                $root.find('.nav-link').eq(ix).addClass('active');
                $root.find('.tab-pane').eq(ix).addClass('show active');
            }
        },

        /**
        Muestra un toast de Bootstrap 5 (requiere jQuery)
        @param {string|jQuery} text - Texto o elemento jQuery a mostrar en el body
        @param {object} [options] - Opciones
        @param {boolean} [options.autohide=true] - Ocultar automaticamente
        @param {number} [options.delay=3000] - Delay en ms antes de ocultar
        @param {string} [options.title='Cloudy CRM'] - Titulo del toast
        @param {string} [options.subtitle=''] - Subtitulo
        @param {string} [options.icon] - URL del icono
        @returns {bootstrap.Toast} Instancia del toast
        @example
        fluye.bs.toast('Guardado exitosamente');
        fluye.bs.toast('Procesando...', { autohide: false });
        let t = fluye.bs.toast($progress, { autohide: false });
        t.hide();
        */
        toast: function (text, options) {
            var bsver = fluye.bs.version;

            if (bsver[0] < 5) {
                console.warn('Bootstrap 5 es requerido para toast');
                alert(text);
                return;
            };

            var opt = {
                autohide: true,
                delay: 3000,
                title: 'Fluye',
                subtitle: '',
                icon: 'https://cdn.fluye.ar/ghf/fluye/brand/iso-logo.png',
            }
            Object.assign(opt, options);

            var $cont = $('.toast-container');
            if (!$cont.length) {
                $cont = $('<div class="toast-container p-3" style="position:fixed; top:15px; right:0; z-index:2000;"></div>').appendTo('body');
            }

            var $toast = $(`
                <div class="toast">
                    <div class="toast-header">
                        <img src="${ opt.icon }" class="rounded me-2" style="width: 20px;">
                        <strong class="me-auto">${ opt.title }</strong>
                        <small class="text-muted">${ opt.subtitle }</small>
                        <button type="button" class="btn-close" data-bs-dismiss="toast"></button>
                    </div>
                    <div class="toast-body"></div>
                </div>
            `).appendTo($cont);

            $toast.find('.toast-body').append(text);

            var t = new bootstrap.Toast($toast, opt);

            $toast.on('hidden.bs.toast', function () {
                $(this).remove();
            });

            t.show();
            return t;
        },

        /**
        Devuelve la version de Bootstrap cargada
        @returns {number[]} Array con [major, minor, patch], ej: [5, 3, 3]
        @example
        fluye.bs.version       // [5, 3, 3]
        fluye.bs.version[0]    // 5
        */
        get version() {
            let ver, ret;
            try {
                if (typeof bootstrap == 'object') {
                    ver = bootstrap.Button.VERSION;
                } else {
                    ver = $.fn.button.Constructor.VERSION;
                }
                ret = ver.split('.').map(el => parseInt(el));
                return ret;

            } catch (er) {
                console.warn('Bootstrap not found');
                return [];
            };
        }
    },

    connect: this.openDoors, // backward compat, sacar el 1/4

    /**
    Consola remota: manda los console.log/warn/error del usuario a la consola del server
    (tabla node_console en Neon), para diagnosticar lo que no se reproduce del lado nuestro.

    El override de console se instala SIEMPRE al cargar browser.js (bloque al final del
    archivo) y por default solo llama a la consola nativa: apagado no cuesta nada. start()
    es lo que prende el envio, y solo para los usuarios de enabledFor.
    */
    console: {
        _send: null,        // sconsole de la sesion cuando esta prendida; null = apagada
        tag: 'web',         // consoleTag1 con el que se marcan las lineas

        /**
        A quien se le captura la consola. Editar esto y pushear es todo lo que hace falta
        para prender o apagar: browser.js se sirve por CDN, no necesita deploy de Doors.

            'INSTANCIA': { logins: ['LOGIN', ...], until: 'YYYY-MM-DD' }

        Se compara sin acentos ni distincion de mayusculas (el login de Jazmin es 'JAZMÍN').
        until es la fecha en que deja de enviar sola, para que no quede alguien logueando
        para siempre si nos olvidamos. Para cortar ya: vaciar logins, push + ?_fresh=1.
        */
        enabledFor: {
            // Vacio = apagado para todos. Para prender: 'INSTANCIA': { logins: ['USUARIO'], until: 'YYYY-MM-DD' }
        },

        /**
        Prende el envio si el usuario esta en enabledFor. Corre una vez y termina; es
        idempotente, asi que se puede llamar desde donde se inicialice la sesion. En Doors
        lo llama openDoors, no hace falta invocarlo a mano.

        El envio lo hace fdSession.sconsole: postea a /api/console con el AuthToken de la
        sesion, autocompleta instancia y usuario en los tags, y es fire-and-forget. Se le
        pone noEcho porque de imprimir ya se encargo el override.

        @returns {Promise<boolean>} Si quedo prendida
        @example
        await fluye.console.start();
        */
        start: async function () {
            if (fluye.console._send) return true;
            try {
                let ses = fluye.doorsSession;
                if (!ses || !await ses.isLogged) return false;
                let inst = await ses.instance;
                let user = await ses.currentUser;
                if (!inst || !user) return false;

                // 'JAZMÍN' y 'jazmin' tienen que matchear
                let plain = (s) => String(s == null ? '' : s).normalize('NFD')
                    .replace(/[̀-ͯ]/g, '').toUpperCase().trim();

                let entry = null;
                for (let key in fluye.console.enabledFor) {
                    if (plain(key) === plain(inst.Name)) { entry = fluye.console.enabledFor[key]; break; }
                }
                if (!entry || !entry.logins) return false;
                if (!entry.logins.some(l => plain(l) === plain(user.login))) return false;
                if (entry.until && new Date() > new Date(entry.until + 'T23:59:59')) return false;

                let sc = ses.sconsole;
                sc.noEcho = true;
                fluye.console._send = sc;
                return true;
            } catch (e) {
                return false;   // nunca romper la carga de la pagina por esto
            }
        },

        /**
        Buffer local de la consola, para el reporte que manda el usuario.

        A diferencia del envio en vivo de arriba -- que hay que prender ANTES de que el
        problema pase y solo sirve si el usuario lo puede reproducir --, esto graba siempre
        en el browser y no manda nada. Cuando algo falla, lo que ya ocurrio esta guardado.

        Vive en localStorage y no solo en memoria porque el usuario suele recargar antes de
        avisar: con el buffer en memoria se pierde justo lo que ibamos a leer. Se escribe
        espaciado (no en cada linea) porque localStorage es sincronico y escribir en cada
        console.* bloquea el hilo -- es lo que hace app7 y es caro.

        Las lineas se guardan de la mas nueva a la mas vieja: asi recortar es quedarse con
        el principio del string, y lo que se tira es siempre lo mas viejo.
        */
        buffer: {
            // Una key por contexto, no una sola. browser.js se carga tambien en form.htm y
            // form.asp, que corren adentro de un iframe, y localStorage es del ORIGEN: con una
            // key compartida el shell y el form se pisan al volcar (los dos leen, anteponen lo
            // suyo y escriben; el ultimo gana y el otro pierde sus lineas). Ademas sirve para
            // saber donde paso cada cosa: "se rompio al abrir el documento" es el form, no el
            // shell. read() junta todas las keys y las ordena por hora.
            prefix: 'fluye.consoleLog',
            get key() {
                let b = fluye.console.buffer;
                if (!b._key) {
                    let top = false;
                    try { top = window.self === window.top; } catch (e) { }   // cross-origin: tratar como iframe
                    b._key = b.prefix + (top ? '' : '.' + (b._contextName() || 'frame'));
                }
                return b._key;
            },
            maxTotal: 128 * 1024,   // tope del buffer entero, como app7
            maxLine: 2 * 1024,      // una linea sola no se puede comer el buffer
            delay: 2000,            // ms entre flushes a localStorage

            _mem: [],               // lineas todavia no flusheadas, mas nueva primero
            _last: null,            // para deduplicar repetidas consecutivas
            _timer: null,
            _broken: false,         // localStorage no disponible: se sigue solo en memoria

            /** Agrega una linea. La llama el override de console; no hace falta usarla a mano. */
            push: function (method, args) {
                try {
                    let b = fluye.console.buffer;
                    let text = args.map(b._toText).join(' ');
                    if (text.length > b.maxLine) text = text.slice(0, b.maxLine) + '...[cortado]';

                    // Repetida consecutiva: sube el contador en vez de agregar otra. Un
                    // console.log adentro de un for llenaba el buffer con la misma linea.
                    if (b._last && b._last.method === method && b._last.text === text) {
                        b._last.times++;
                        b._scheduleFlush();
                        return;
                    }
                    b._last = { method: method, text: text, times: 1, at: new Date() };
                    b._mem.unshift(b._last);
                    b._scheduleFlush();
                } catch (e) { }     // el buffer nunca puede romper un console.log
            },

            /**
            Todo lo grabado, mas nuevo primero, listo para mandar o mostrar. Junta lo de
            todos los contextos (shell + los iframes de los forms) en una sola tira ordenada
            por hora, que es como se lee un incidente: sin saber de antemano donde paso.
            */
            read: function () {
                let b = fluye.console.buffer;
                let parts = [];
                let mine = b._mem.map(b._toLine);
                if (mine.length) parts.push({ from: b._whoFrom(b.key), lines: mine });
                for (let k of b._keys()) {
                    let txt = '';
                    try { txt = localStorage.getItem(k) || ''; } catch (e) { }
                    if (txt) parts.push({ from: b._whoFrom(k), lines: txt.split('\n') });
                }
                if (parts.length === 1) return parts[0].lines.join('\n');

                // Varias fuentes: se marca cada linea con su contexto y se ordena por hora.
                // Las lineas arrancan con HH:MM:SS.mmm, asi que alcanza con comparar el texto.
                let all = [];
                for (let p of parts) for (let l of p.lines) if (l) all.push((p.from ? '[' + p.from + '] ' : '') + l);
                return all.sort(function (x, y) {
                    let a = x.slice(x.indexOf(']') + 1).trim(), c = y.slice(y.indexOf(']') + 1).trim();
                    return a < c ? 1 : (a > c ? -1 : 0);     // descendente: mas nuevo primero
                }).join('\n');
            },

            /** Vacia el buffer: memoria y lo guardado por todos los contextos. */
            clear: function () {
                let b = fluye.console.buffer;
                b._mem = []; b._last = null;
                try { for (let k of b._keys()) localStorage.removeItem(k); } catch (e) { }
            },

            /** Las keys de todos los contextos que hayan grabado algo en este origen. */
            _keys: function () {
                let b = fluye.console.buffer, r = [];
                try {
                    for (let i = 0; i < localStorage.length; i++) {
                        let k = localStorage.key(i);
                        if (k && k.indexOf(b.prefix) === 0) r.push(k);
                    }
                } catch (e) { }
                return r;
            },

            _whoFrom: function (k) {
                let b = fluye.console.buffer;
                return k === b.prefix ? '' : k.slice(b.prefix.length + 1);
            },

            // De donde sale el nombre del iframe: el name del window, el id del propio script
            // o, si no hay nada, el archivo de la URL. Solo para distinguirlos en el reporte.
            _contextName: function () {
                try {
                    if (window.name) return String(window.name).slice(0, 40);
                    let s = document.currentScript;
                    if (s && s.id) return s.id.slice(0, 40);
                    let p = (location.pathname || '').split('/').pop();
                    return (p || 'frame').slice(0, 40);
                } catch (e) { return 'frame'; }
            },

            /** Baja lo que haya en memoria a localStorage. Se llama sola; sirve para forzarlo. */
            flush: function () {
                let b = fluye.console.buffer;
                clearTimeout(b._timer); b._timer = null;
                if (!b._mem.length || b._broken) return;
                let newLines = b._mem.map(b._toLine).join('\n');
                b._mem = []; b._last = null;        // la proxima linea ya no dedupea contra lo flusheado
                try {
                    let all = newLines + '\n' + (localStorage.getItem(b.key) || '');
                    if (all.length > b.maxTotal) all = all.slice(0, b.maxTotal);
                    localStorage.setItem(b.key, all);
                } catch (e) {
                    // Sin lugar (quota) o localStorage bloqueado: se intenta con la mitad y,
                    // si tampoco entra, se deja de persistir en vez de tirar errores por pagina.
                    try {
                        localStorage.setItem(b.key, newLines.slice(0, Math.floor(b.maxTotal / 2)));
                    } catch (e2) { b._broken = true; }
                }
            },

            _scheduleFlush: function () {
                let b = fluye.console.buffer;
                if (b._timer) return;
                b._timer = setTimeout(b.flush, b.delay);
            },

            /**
            Manda el reporte al endpoint POST /api/v9/issue-report, que graba la fila en
            node_console (tag1='issue-report-web', tag2=instance, tag3=login) y dispara
            el mail a soporte@fluye.ar con la captura como adjunto si vino.

            Se cambio del sconsole.log directo al endpoint porque desde el browser no
            podemos ni mandar mail (el token vive en env de Vercel, no se reparte al
            cliente) ni adjuntar la captura (100-500 KB de base64 no entran en
            node_console.data, que ya pesa GB).

            Para leer los reportes en node_console, igualdad o IN -- nunca LIKE:

                WHERE tag1 IN ('issue-report-web')

            Da Index Only Scan sobre el indice (tag1, tag2). El comodin 'issue-report%'
            NO va: la columna usa collation ci_ai (no determinista), Postgres no admite
            LIKE sobre esas, y forzarlo con COLLATE "C" compila pero se come un Seq
            Scan de la tabla entera (215.000 bloques, ~1 GB, medido 2026-12-04).

            @param {string} what - Lo que escribio el usuario. Sin esto del otro lado
                                   llega un log sin saber que buscar.
            @param {string} [screenshot] - dataURL base64 ('data:image/png;base64,...'). Tope ~2 MB.
            @returns {Promise<boolean>} Si el server recibio el reporte (independiente de
                                        si el mail pudo salir: la fila queda guardada igual).
            */
            report: async function (what, screenshot) {
                let b = fluye.console.buffer;
                b.flush();
                let ses = fluye.doorsSession;
                if (!ses) return false;

                let header = [
                    'what:    ' + (what || '(not specified)'),
                    'where:   ' + location.href,
                    'browser: ' + navigator.userAgent,
                ].join('\n');
                let consoleLog = header + '\n\n--- console ---\n' + b.read();

                try {
                    await ses.fluyeClient.fetch('issue-report', {
                        method: 'POST',
                        params: { what: what || '', consoleLog, screenshot: screenshot || undefined },
                    });
                    return true;
                } catch (e) {
                    return false;
                }
            },

            /**
            Abre el dialogo, pide que paso y manda. Es lo que cuelga del boton.
            @returns {Promise<boolean>} Si se mando
            */
            promptAndReport: async function () {
                let b = fluye.console.buffer;
                let text = await b._prompt();
                if (text === null) return false;        // cancelo

                let ok = await b.report(text);
                await b._notify(ok);
                return ok;
            },

            /**
            El dialogo que pide que paso. Es propio y sin dependencias a proposito: el shell
            de Doors corre Bootstrap 3 (jQuery 2.1.1) y fluye.bs.confirm necesita Bootstrap 5,
            asi que ahi no abria nada -- fallaba mudo justo en la pantalla donde vive el boton.
            Los colores salen de los tokens --fl-* del skin cuando estan, con fallback claro.

            @returns {Promise<string|null>} Lo que escribio, o null si cancelo
            */
            _prompt: function () {
                let b = fluye.console.buffer;
                return new Promise(function (done) {
                    let v = b._vars();
                    let overlay = b._overlay();
                    overlay.innerHTML =
                        '<div role="dialog" aria-modal="true" aria-labelledby="fl-rep-h" style="' + v.box + '">' +
                          '<h2 id="fl-rep-h" style="' + v.title + '">Reportar un problema</h2>' +
                          '<p style="' + v.sub + '">Contanos que estabas haciendo cuando fallo. Con eso sabemos donde mirar.</p>' +
                          '<textarea id="fl-rep-txt" rows="4" style="' + v.field + '" ' +
                            'placeholder="Ej: abri un contacto desde el listado y la pantalla quedo en blanco"></textarea>' +
                          '<p style="' + v.note + '">Se envia tu mensaje y la consola del navegador. ' +
                            'No se envian tus datos ni lo que tengas escrito en pantalla.</p>' +
                          '<div style="' + v.foot + '">' +
                            '<button type="button" id="fl-rep-no" style="' + v.btn + '">Cancelar</button>' +
                            '<button type="button" id="fl-rep-si" style="' + v.btnOk + '">Enviar reporte</button>' +
                          '</div>' +
                        '</div>';
                    document.body.appendChild(overlay);

                    let ta = overlay.querySelector('#fl-rep-txt');
                    let close = function (value) {
                        document.removeEventListener('keydown', onKey, true);
                        overlay.remove();
                        done(value);
                    };
                    let onKey = function (e) {
                        if (e.key === 'Escape') { e.preventDefault(); close(null); }
                        // Ctrl/Cmd+Enter manda, que es lo que espera cualquiera en un textarea
                        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); close(ta.value); }
                    };
                    document.addEventListener('keydown', onKey, true);
                    overlay.querySelector('#fl-rep-no').onclick = function () { close(null); };
                    overlay.querySelector('#fl-rep-si').onclick = function () { close(ta.value); };
                    overlay.onclick = function (e) { if (e.target === overlay) close(null); };
                    setTimeout(function () { try { ta.focus(); } catch (e) { } }, 50);
                });
            },

            /** Avisa como salio. Mismo dialogo, un solo boton. */
            _notify: function (ok) {
                let b = fluye.console.buffer;
                return new Promise(function (done) {
                    let v = b._vars();
                    let overlay = b._overlay();
                    overlay.innerHTML =
                        '<div role="alertdialog" aria-modal="true" style="' + v.box + '">' +
                          '<h2 style="' + v.title + '">' + (ok ? 'Reporte enviado' : 'No se pudo enviar') + '</h2>' +
                          '<p style="' + v.sub + '">' + (ok
                              ? 'Ya lo tenemos. Si hace falta te escribimos.'
                              : 'Revisa la conexion y proba de nuevo. Lo que grabo el navegador sigue guardado.') + '</p>' +
                          '<div style="' + v.foot + '"><button type="button" id="fl-rep-ok" style="' + v.btnOk + '">Entendido</button></div>' +
                        '</div>';
                    document.body.appendChild(overlay);
                    let exit = function () { overlay.remove(); done(); };
                    overlay.querySelector('#fl-rep-ok').onclick = exit;
                    overlay.onclick = function (e) { if (e.target === overlay) exit(); };
                    setTimeout(function () { try { overlay.querySelector('#fl-rep-ok').focus(); } catch (e) { } }, 50);
                });
            },

            /**
            Si la pagina esta en modo oscuro.

            Primero la clase del skin, que es el contrato explicito (fluye-brand.css define
            .fluye-dark y .fluye-light sobre el body). Si no esta -- otra web, una pantalla
            vieja --, se mide el fondo real por luminancia, y como ultimo recurso se respeta
            lo que tenga configurado el sistema.
            */
            _isDark: function () {
                try {
                    let cl = (document.body.className || '') + ' ' + (document.documentElement.className || '');
                    if (/\bfluye-dark\b/.test(cl)) return true;
                    if (/\bfluye-light\b/.test(cl)) return false;

                    let n = document.body;
                    while (n) {
                        let c = getComputedStyle(n).backgroundColor;
                        let m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(c || '');
                        if (m && (m[4] === undefined || parseFloat(m[4]) > 0.5)) {
                            // luminancia percibida (ITU-R BT.601)
                            let lum = (0.299 * +m[1] + 0.587 * +m[2] + 0.114 * +m[3]) / 255;
                            return lum < 0.5;
                        }
                        n = n.parentElement;
                    }
                    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
                } catch (e) { return false; }
            },

            _overlay: function () {
                let d = document.createElement('div');
                d.id = 'fl-rep-capa';
                d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(8,18,30,.55);' +
                    'display:flex;align-items:center;justify-content:center;padding:16px';
                return d;
            },

            // Un estilo por pieza, inline: el CSS del host varia demasiado entre el shell, los
            // forms viejos y cualquier otra web como para confiar en clases.
            //
            // Los colores salen de los tokens --fl-* cuando el skin esta cargado. Cuando no
            // -- el shell de Doors no los define --, el fallback NO puede ser fijo: hay modo
            // claro y oscuro, y una tarjeta blanca sobre la app en oscuro es un fogonazo. Se
            // decide mirando el fondo real de la pagina, que es cierto en los dos modos y no
            // depende de que nadie mantenga una clase.
            _vars: function () {
                let readVar = function (n, def) {
                    try {
                        let v = getComputedStyle(document.documentElement).getPropertyValue(n).trim();
                        return v || def;
                    } catch (e) { return def; }
                };
                let dark = fluye.console.buffer._isDark();
                let def = dark
                    ? { sup: '#1b3049', ink: '#e6edf5', dim: '#9fb0c2', faint: '#647688',
                        glow: '#6fa8dc', hair: 'rgba(255,255,255,.14)' }
                    : { sup: '#ffffff', ink: '#15263b', dim: '#51688a', faint: '#8795a6',
                        glow: '#3d7fbf', hair: 'rgba(21,38,59,.16)' };
                let surface = readVar('--fl-surface', def.sup);
                let ink = readVar('--fl-ink', def.ink);
                let inkDim = readVar('--fl-ink-dim', def.dim);
                let inkFaint = readVar('--fl-ink-faint', def.faint);
                let accent = readVar('--fl-glow', def.glow);
                let hair = readVar('--fl-hair-2', def.hair);
                let base = 'font-family:inherit;box-sizing:border-box;';
                return {
                    box: base + 'background:' + surface + ';color:' + ink + ';width:100%;max-width:440px;' +
                        'border-radius:12px;padding:22px;box-shadow:0 18px 50px rgba(0,0,0,.35);max-height:90vh;overflow:auto',
                    title: base + 'margin:0 0 8px;font-size:18px;font-weight:600;color:' + ink,
                    sub: base + 'margin:0 0 12px;font-size:14px;line-height:1.5;color:' + inkDim,
                    field: base + 'width:100%;padding:9px 11px;border-radius:8px;border:1px solid ' + hair +
                        ';background:transparent;color:' + ink + ';font-size:14px;resize:vertical',
                    note: base + 'margin:10px 0 0;font-size:12px;line-height:1.45;color:' + inkFaint,
                    foot: base + 'display:flex;gap:8px;justify-content:flex-end;margin-top:18px',
                    btn: base + 'padding:8px 16px;border-radius:8px;cursor:pointer;font-size:14px;' +
                        'border:1px solid ' + hair + ';background:transparent;color:' + inkDim,
                    btnOk: base + 'padding:8px 16px;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600;' +
                        'border:1px solid ' + accent + ';background:' + accent + ';color:#fff',
                };
            },

            _toLine: function (l) {
                let hh = l.at.toTimeString().slice(0, 8) + '.' + String(l.at.getMilliseconds()).padStart(3, '0');
                return hh + ' ' + l.method.toUpperCase() + ' ' + l.text + (l.times > 1 ? ' (x' + l.times + ')' : '');
            },

            // Los objetos se guardan legibles, sin reventar con referencias circulares ni
            // perder el stack de un Error, que es lo unico que importa cuando algo falla.
            _toText: function (v) {
                try {
                    if (v === null) return 'null';
                    if (v === undefined) return 'undefined';
                    let t = typeof v;
                    if (t === 'string') return v;
                    if (t === 'number' || t === 'boolean' || t === 'function') return String(v);
                    // Por toString y no por instanceof: un Error que viene de otro realm (un
                    // iframe -- los forms legacy de Doors viven en uno -- o un worker) no es
                    // instancia del Error de esta ventana, y se perdia el stack, que es lo
                    // unico que importa cuando algo se rompe.
                    if (Object.prototype.toString.call(v) === '[object Error]' || (v.stack && v.message !== undefined)) {
                        return (v.stack || (v.name + ': ' + v.message));
                    }
                    let seen = new WeakSet();
                    return JSON.stringify(v, function (k, val) {
                        if (typeof val === 'object' && val !== null) {
                            if (seen.has(val)) return '[circular]';
                            seen.add(val);
                        }
                        return val;
                    });
                } catch (e) { return '[no serializable]'; }
            },
        },
    },


    /**
    Descarga un buffer como archivo
    @example
    downloadFile(buffer, 'logo.jpg');
    */
    downloadFile: function (buffer, fileName) {
        var url = URL.createObjectURL(buffer);
        var a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();    
        a.remove();
        URL.revokeObjectURL(url);
    },

    /**
    Devuelve un buffer con un elemento de GitHub o su url
    @example
    gitCdn({
        owner // def fluye-ar
        repo // 
        path // Ruta al archivo, no poner el slash inicial
        ref // Branch / tag
        fresh // Actualiza el cache
        url // Devuelve la url en vez del buffer. Def false
        server // Opcional, def https://cdn.fluye.ar
    }
    @returns {string|Promise<SimpleBuffer>}
    */
    gitCdn: async function (options) {
        if (!fluye.doorsSession) await fluye.init();

        let utils = fluye.doorsSession.utils;
        let url = utils.ghCodeUrl(options);

        if (options.url) {
            return url;
            
        } else {
            let res = await fetch(url);
            if (res.ok) {
                return utils.newSimpleBuffer(await res.arrayBuffer());

            } else {
                try {
                    var txt = await res.text();
                    var json = JSON.parse(txt);
                    // importa serialize si no esta
                    if (!window.serializeError) {
                        let mod = await import('https://cdn.jsdelivr.net/npm/serialize-error-cjs@0.1.3/+esm');
                        window.serializeError = mod.default;
                    }
                    var err = serializeError.deserializeError(json);
                    throw err;

                } catch(err) {
                    throw new Error(res.status + ' (' + res.statusText + ')');
                }
            }
        }
    },

    inApp: typeof window.app7 == 'object',

    /**
    Carga scripts o css dinamicamente
    @param {string|object|array} assets - 'id', { id, src } o [ { id, src, depends } ]
    @returns {Promise<number>}
    */
    load: async function(assets) {
        // Sources: string (URL) o { src, tag: 'link'|'script' }
        const sources = {
            'jquery': 'https://code.jquery.com/jquery-3.7.1.min.js',
            'bootstrap': 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js',
            'bootstrap-css': 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css',
            'bootstrap-icons': 'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css',
            'inter-font': { src: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap', tag: 'link' },
            'maps': 'https://cdn.fluye.ar/ghf/fluye-lib/client/maps.js',
            'tailwind': 'https://cdn.tailwindcss.com',
            'wiz': { src: { repo: 'fluye-lib', path: 'ai/wiz/wiz.js' } },
        };

        if (!Array.isArray(assets)) assets = [assets];

        // Normaliza: string -> { id, src, tag }
        assets = assets.map(a => {
            if (typeof a === 'string') {
                const source = sources[a];
                if (typeof source === 'object') {
                    let src = source.src;
                    if (src && typeof src === 'object') src = fluye.doorsSession.utils.ghCodeUrl(src);
                    return { id: a, src, tag: source.tag };
                }
                return { id: a, src: source };
            }
            // src como objeto → ghCodeUrl
            if (a.src && typeof a.src === 'object') {
                a.src = fluye.doorsSession.utils.ghCodeUrl(a.src);
            }
            if (!a.src && sources[a.id]) {
                const source = sources[a.id];
                if (typeof source === 'object') {
                    a.src = source.src;
                    a.tag = source.tag;
                } else {
                    a.src = source;
                }
            }
            return a;
        });

        const findEl = (id) => document.getElementById('script_' + id);
        const isLoaded = (el) => el && (el.dataset.loaded === 'true' || el._loaded);

        const loadOne = (asset) => {
            return new Promise((resolve) => {
                const existingEl = findEl(asset.id);
                if (existingEl) {
                    // Ya existe, esperar a que se cargue (max 3 segundos)
                    let waiting = 0;
                    const checkLoaded = () => {
                        waiting += 50;
                        if (isLoaded(existingEl)) {
                            asset.loaded = true;
                            resolve();
                        } else if (existingEl.dataset.loaded === 'error') {
                            resolve();
                        } else if (waiting > 3000) {
                            console.log(asset.id + ' timeout');
                            asset.loaded = true;
                            existingEl.dataset.loaded = 'true';
                            resolve();
                        } else {
                            setTimeout(checkLoaded, 50);
                        }
                    };
                    checkLoaded();
                    return;
                }

                // Determinar tag: explícito, o por extensión
                let tag = asset.tag;
                if (!tag) {
                    const ext = asset.src.split('?')[0].split('.').pop().toLowerCase();
                    tag = (ext === 'css') ? 'link' : 'script';
                }

                let el;
                if (tag === 'link') {
                    el = document.createElement('link');
                    el.rel = 'stylesheet';
                    el.href = asset.src;
                } else {
                    el = document.createElement('script');
                    el.async = true;
                    el.src = asset.src;
                }

                el.id = 'script_' + asset.id;

                // Compatibilidad con include.js: espera .loaded(callback) y ._loaded
                el.loaded = function (callback) {
                    var self = this;
                    var waiting = 0;
                    var interv = setInterval(function () {
                        waiting += 10;
                        if (self._loaded || waiting > 5000) {
                            clearInterval(interv);
                            if (callback) callback(self);
                        }
                    }, 10);
                };

                let resolved = false;
                el.onload = () => {
                    if (resolved) return;
                    resolved = true;
                    asset.loaded = true;
                    el._loaded = true;
                    el.dataset.loaded = 'true';
                    console.log(asset.id + ' loaded - ' + asset.src);
                    resolve();
                };
                el.onerror = () => {
                    if (resolved) return;
                    resolved = true;
                    console.error(asset.id + ' failed - ' + asset.src);
                    el.dataset.loaded = 'error';
                    resolve();
                };

                // Timeout 3s (para debugging cuando onload no se dispara)
                setTimeout(() => {
                    if (resolved) return;
                    resolved = true;
                    console.log(asset.id + ' timeout');
                    asset.loaded = true;
                    el.dataset.loaded = 'true';
                    resolve();
                }, 3000);

                document.head.appendChild(el);
            });
        };

        // Carga respetando dependencias
        const pending = [...assets];
        let iterations = 0;

        while (pending.length) {
            iterations++;
            const ready = pending.filter(a => {
                if (!a.depends) return true;
                return a.depends.every(dep => isLoaded(findEl(dep)));
            });

            if (!ready.length) {
                if (iterations > 100) {
                    console.error('[fluye.load] TIMEOUT - stuck in dependency loop!', pending.map(a => ({ id: a.id, depends: a.depends })));
                    break;
                }
                await new Promise(r => setTimeout(r, 50));
                continue;
            }

            await Promise.all(ready.map(loadOne));
            ready.forEach(a => pending.splice(pending.indexOf(a), 1));
        }

        return assets.length;
    },

    /**
    Espera a que un script (cargado vía fluye.load) termine de inicializarse.
    Equivalente al scriptLoaded() legacy, en formato promise.
    @param {string} id - id del script (sin el prefijo 'script_')
    @returns {Promise<HTMLElement>} resuelve con el elemento cuando está cargado
    @example
    await fluye.loaded('mapsapi');
    var ac = new google.maps.places.Autocomplete(el, { types: ['geocode'] });
    */
    loaded: async function (id) {
        const el = document.getElementById('script_' + id);
        if (!el) {
            console.log('script_' + id + ' node not found');
            return null;
        }
        if (typeof el.loaded === 'function') {
            return new Promise(resolve => el.loaded(resolve));
        }
        return el;
    },

    /**
    Cache de módulos con lazy loading
    @param {string} key - Identificador del módulo
    @param {Function} loader - Función async que carga el módulo
    @param {Object} [context] - Si viene, llama a setContext del módulo
    @returns {Promise<any>} El módulo cargado
    @example
    const aiChat = await fluye.mod('ai/chat', () => fdSession.import({ ... }), ctx);
    */
    mod: async function(key, loader, context) {
        if (!this.mods[key]) {
            this.mods[key] = await loader();
        }
        if (context && this.mods[key].setContext) {
            await this.mods[key].setContext(context);
        }
        return this.mods[key];
    },

    // Cache de modulos
    mods: {},

    /**
    Se conecta a la sesion web, hace un redirect al login si no esta logueado
    */
    openDoors: async function() {
        //todo: falta soporte app
        if (!fluye.doorsSession) await fluye.init();
        if (!await fluye.doorsSession.webSession() || !await fluye.doorsSession.isLogged) {
            let path = location.pathname.replace(/^\/[^\/]+/, ''); // Saca el /c
            location.href = '/w/auth/login?request=' + encodeURIComponent(path + location.search);
            return;
        }
        await fluye.doorsSession.runSyncEventsOnClient(false);
        fluye.console.start();   // no-op salvo que el usuario este en fluye.console.enabledFor
    },

    // Aplica el tema (data-bs-theme en <html>) con criterio unico para todas las paginas/runtimes.
    // Web: param(?darkmode=0/1) > localStorage['dark-mode'] > user_setting server > dia.
    // App: flag darkTheme de Framework7. Devuelve el booleano (las paginas lo usan p/ body classes).
    // Ticket 260925.
    applyTheme: async function() {
        let dark;
        if (typeof window.app7 == 'object') {
            dark = localStorage.getItem('darkTheme') == 'on';
        } else {
            let qs = new URLSearchParams(location.search).get('darkmode');
            let ls = localStorage.getItem('dark-mode');
            if (qs != null) dark = qs == '1';
            else if (ls != null) dark = ls == '1';
            else { try { dark = (await fluye.doorsSession.userSettings('dark-mode')) == '1'; } catch (e) { dark = false; } }
        }
        document.documentElement.setAttribute('data-bs-theme', dark ? 'dark' : 'light');
        return dark;
    },

    /**
    Crea un formulario, hace submit de los datos y lo borra
    Se puede usar para abrir una nueva ventana haciendo POST
    @example
    submitData({
        url: 'http://my.url/path',
        data: {
            param1: 'value1',
            param2: 'value2',
        },
        method: 'GET', // Opcional, default POST
        target: '_self', // Opcional, default _blank
    });
    */
    submitData: function (options) {
        var opt = {
            method: 'POST',
            target: '_blank',
        }
        Object.assign(opt, options);

        var form = document.createElement('form');
        form.target = opt.target;
        form.method = opt.method;
        form.action = opt.url;
        form.style.display = 'none';

        for (var key in opt.data) {
            var input = document.createElement('input');
            input.type = 'hidden';
            input.name = key;
            input.value = opt.data[key];
            form.appendChild(input);
        }
        document.body.appendChild(form);
        form.submit();
        document.body.removeChild(form);
    },

    /**
    Utilidades para Tailwind
    */
    tw: {
        /**
        Configura Tailwind con el tema Fluye (llamar después de tw.load())
        */
        config: function() {
            if (typeof tailwind !== 'undefined' && tailwind.config) {
                tailwind.config = {
                    theme: {
                        extend: {
                            colors: {
                                fluye: {
                                    dark: '#1e4c76',
                                    mid: '#2d5a87',
                                    light: '#547797',
                                    bg: '#dbe7f6',
                                    accent: '#708eac',
                                }
                            },
                            fontFamily: {
                                sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
                            }
                        }
                    }
                };
            }
        },

        /**
        Carga Tailwind
        */
        load: async function () {
            await fluye.load('tailwind');
        },

    },

    urlParams: new URLSearchParams(window.location.search),
};

// Override de console. Se instala SIEMPRE, en cualquier web que cargue browser.js: por
// default lo unico que hace es llamar a la nativa, asi que apagado no cambia nada.
// fluye.console.start() es lo que prende el envio, y solo para los usuarios habilitados.
// El echo lo hace SIEMPRE este override, por eso sconsole va con noEcho: si tambien
// imprimiera, entraria de nuevo aca y se llamaria a si mismo.
(function () {
    ['log', 'warn', 'error'].forEach(method => {
        const native = console[method] ? console[method].bind(console) : function () { };
        console['_orig_' + method] = native;   // para desarmarlo en vivo sin recargar
        console[method] = function (...args) {
            native.apply(console, args);
            // window.fluye y no fluye: un ReferenceError aca rompe cualquier console.log de la app
            let fc = window.fluye && window.fluye.console;
            if (!fc) return;
            fc.buffer.push(method, args);      // el buffer graba siempre, no hay que prenderlo
            if (!fc._send) return;             // el envio en vivo, en cambio, va solo si esta on
            try {
                fc._send[method](...args, { consoleTag1: fc.tag });
            } catch (e) { }                    // el dato ya se vio en la consola nativa
        };
    });

    // Lo que console.* no ve y es lo que mas sirve cuando algo se rompe: excepciones que
    // nadie atrapo y promesas rechazadas sin catch. Van al buffer como si fueran un error.
    let alBuffer = function (method, args) {
        let fc = window.fluye && window.fluye.console;
        if (fc) fc.buffer.push(method, args);
    };
    window.addEventListener('error', function (ev) {
        // Un error de carga de recurso (img/script/css) no tiene ev.error y no burbujea:
        // llega aca por la fase de captura de mas abajo.
        if (ev.error) alBuffer('error', [ev.error]);
        else if (ev.message) alBuffer('error', [ev.message + ' (' + (ev.filename || '?') + ':' + (ev.lineno || 0) + ')']);
    });
    window.addEventListener('error', function (ev) {
        let t = ev.target;
        if (t && t !== window && (t.src || t.href)) alBuffer('error', ['no cargo ' + (t.tagName || '?') + ': ' + (t.src || t.href)]);
    }, true);
    window.addEventListener('unhandledrejection', function (ev) {
        alBuffer('error', ['promesa rechazada sin catch:', ev.reason]);
    });

    // El volcado espaciado deja hasta 2 s sin guardar. Estos dos son los eventos que si
    // disparan cuando el usuario cierra o cambia de pestania (unload ya no es confiable).
    window.addEventListener('pagehide', function () {
        if (window.fluye && window.fluye.console) window.fluye.console.buffer.flush();
    });
    document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden' && window.fluye && window.fluye.console) {
            window.fluye.console.buffer.flush();
        }
    });
})();