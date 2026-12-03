/*
Object model

Session
    Folders
        Documents
            Fields
            Attachments
        Views
        SubFolders
    Forms
        Fields
    Directory
        Accounts
            Users


swagger: http://w3.cloudycrm.net/apidocs
types para intelliSense: https://github.com/DefinitelyTyped/DefinitelyTyped
async constructors: https://dev.to/somedood/the-proper-way-to-write-async-constructors-in-javascript-1o8c

Fresh:
https://cdn.fluye.ar/ghf/fluye/doorsClient.mjs?_fresh=1
https://cdn.cloudycrm.net/gh/fluye-ar/fluye/doorsClient.mjs?_fresh=1
*/

var platform, _mainlib, _moment, _numeral, _CryptoJS, _serializeError,
    _fastXmlParser, _URL, _htmlEntities, _contentDisposition;

let serverTimeZone = 'America/Argentina/Cordoba';

export { _moment as moment };
export { _numeral as numeral };
export { _CryptoJS as CryptoJS };
export { _serializeError as serializeError }
export { _fastXmlParser as fastXmlParser }
export { _htmlEntities as htmlEntities }
export { _contentDisposition as contentDisposition }

const fileAtS3 = 'This file is at S3';

//await loadUtils();
var utilsPromise = loadUtils();
var utilsNotLoadedErr = `Utils not loaded, call 'await session.utils.load()' before.`

/*
todo: Safari soporta await at module top level recien en la v15
https://caniuse.com/?search=top%20level%20await
Cuando esta sea estandar reemplazar la linea anterior por:

await loadUtils();

Mientras tanto, si en algun metodo da error xq no esta el modulo esperar la promise asi:

await utilsPromise;
*/

async function loadNumeralLocale(locale) {
    let code = await (await fetch(`https://cdnjs.cloudflare.com/ajax/libs/numeral.js/2.0.6/locales/${locale}.min.js`)).text();
    let fn = new Function(code);
    fn.call({ numeral: _numeral });
}

async function loadUtils() {
    // Polyfills
   
    // String.reverse
    if (typeof String.prototype.reverse !== 'function') {
        String.prototype.reverse = function () {
            return this.split('').reverse().join('');
        };
    }

    // String.replaceAll
    if (typeof String.prototype.replaceAll !== 'function') {
        String.prototype.replaceAll = function (search, replacement) {
            var me = this;
            return me.replace(new RegExp(search, 'g'), replacement);
        };
    }

    // String.repeat
    if (typeof String.prototype.repeat !== 'function') {
        String.prototype.repeat = function (count) {
            var me = this;
            var ret = '';
            for (var i = 0; i < count; i++) ret += me;
            return ret;
        };
    }

    // Array.binaryFind
    if (typeof Array.prototype.binaryFind !== 'function') {
        Array.prototype.binaryFind = function (predicate) {
            let me = this;
            let start = 0;
            let end = me.length - 1;

            while (start <= end) {
                let mid = Math.floor((start + end) / 2);
                let cmp = predicate(me[mid], mid);
                if (cmp == 0) {
                    return me[mid];
                } else if (cmp < 0) {
                    end = mid - 1;
                } else if (cmp > 0) {
                    start = mid + 1;
                } else {
                    return undefined;
                }
            }
            return undefined;
        }
    }


    // Plataforms

    if (typeof window !== 'undefined' && window.document) {
        platform = 'browser';
    } else if (globalThis.fluye) {
        platform = globalThis.fluye.engine; // Vercel
    } else if (globalThis._engine) {
        platform = globalThis._engine; // Ev8
    } else if (typeof process !== 'undefined' && process.versions?.node) {
        platform = 'node';
    }


    // mainlib (solo v8)

    if (platform == 'Ev8') {
        try {
            let mod = await import('../mainlib.mjs');
            _mainlib = mod.default ? mod.default : mod;
        } catch(er) {
            console.error('Error loading mainlib', err)
        }
    }


    // moment - https://momentjs.com/docs/

    try {
        if (inNode()) {
            res = await import('moment-timezone');
        } else {
            res = await import('https://esm.sh/moment-timezone@0.5.46');
        }
        _moment = res.default;
        _moment.tz.setDefault(serverTimeZone);

    } catch(err) {
        console.error('Error loading moment', err);
    }


    // numeral - http://numeraljs.com/

    try {
        if (typeof(numeral) == 'undefined') {
            if (inNode()) {
                res = await import('numeral');
                await import('numeral/locales/es.js');
                _numeral = res.default;
            } else {
                res = await import('https://esm.sh/numeral@2.0.6');
            }
            _numeral = res.default;
            try { _numeral.localeData('es'); } catch { await loadNumeralLocale('es'); }
        } else {
            _numeral = numeral;
        }

    } catch(err) {
        console.error('Error loading numeral', err);
    }


    // CryptoJS - https://cryptojs.gitbook.io/docs

    try {
        if (typeof(CryptoJS) == 'undefined') {
            if (inNode()) {
                res = await import('crypto-js');
            } else {
                res = await import('https://esm.sh/crypto-js@4.2.0');
            }
            _CryptoJS = res.default;
        } else {
            _CryptoJS = CryptoJS;
        }

    } catch(err) {
        console.error('Error loading crypto-js', err);
    }


    // serialize-error - https://github.com/sindresorhus/serialize-error

    try {
        if (typeof(_serializeError) == 'undefined') {
            if (inNode()) {
                res = await import('serialize-error');
                _serializeError = res;
            } else {
                if (window.serializeError) {
                    _serializeError = window.serializeError;
                } else {
                    res = await import('https://cdn.jsdelivr.net/npm/serialize-error-cjs/+esm');
                    _serializeError = res.default;
                    window.serializeError = _serializeError;
                }
            }
        }

    } catch(err) {
        console.error('Error loading serialize-error', err);
    }


    // fast-xml-parser - https://github.com/NaturalIntelligence/fast-xml-parser

    try {
        if (typeof(_fastXmlParser) == 'undefined') {
            if (inNode()) {
                var res = await import('fast-xml-parser');
                _fastXmlParser = res.default || res;
            } else {
                if (window.fastXmlParser) {
                    _fastXmlParser = window.fastXmlParser;
                } else {
                    var res = await import('https://cdn.jsdelivr.net/npm/fast-xml-parser/+esm');
                    _fastXmlParser = res.default ? res.default : res;
                    window.fastXmlParser = _fastXmlParser;
                }
            }
        }

    } catch(err) {
        console.error('Error loading fast-xml-parser', err);
    }


    // html-entities - https://github.com/mdevils/html-entities

    try {
        if (inNode()) {
            if (typeof(_htmlEntities) == 'undefined') {
                var res = await import('html-entities');
                _htmlEntities = res.default;
            }
        }

    } catch(err) {
        console.error('Error loading html-entities', err);
    }


    // content-disposition - https://github.com/jshttp/content-disposition

    try {
        if (typeof(_contentDisposition) == 'undefined') {
            if (inNode()) {
                var res = await import('content-disposition');
                _contentDisposition = res.default;
            } else {
                if (window.contentDisposition) {
                    _contentDisposition = window.contentDisposition;
                } else {
                    var res = await import('https://cdn.jsdelivr.net/npm/content-disposition/+esm');
                    _contentDisposition = res.default;
                    window.contentDisposition = _contentDisposition;
                }
            }
        }

    } catch(err) {
        console.error('Error loading content-disposition', err);
    }


    // URL

    try {
        if (typeof(_URL) == 'undefined') {
            if (inNode()) {
                var res = (await import('url'));
                _URL = res.default.URL;
            } else {
                _URL = window.URL;
            }
        }

    } catch(err) {
        console.error('Error loading url', err);
    }

    return true;
};


export function inNode() {
    return (typeof(window) == 'undefined' && typeof(process) != 'undefined');
}

function parseAdoRecordsetXml(xml, session) {
    let parser = new session.utils.fastXmlParser.XMLParser({
        ignoreAttributes: false,
        ignoreDeclaration: true,
        removeNSPrefix: true,
        trimValues: true,
        parseAttributeValue: true,
        attributeNamePrefix : '',
        attributesGroupName : 'attributes',
    });
    let json = parser.parse(xml);

    let ret = [];
    let rows = json.xml.data.row;
    if (rows) {
        if (Array.isArray(rows)) {
            rows.forEach((el, ix) => {
                ret.push(el.attributes);
            });
        } else {
            ret.push(rows.attributes);
        }
    }
    return ret;
}

/**
Map Case Insensitive
*/
export class CIMap extends Map {
    _parseKey(key) {
        var k;
        if (typeof key === 'string') {
            k = key.toUpperCase();
        } else if (typeof key == 'number') {
            k = Array.from(super.keys())[key];
        }
        return k;
    }

    /** Alias de set */
    add(key, value) {
        return this.set(key, value);
    }

    delete(key) {
        return super.delete(this._parseKey(key));
    }

    /** Alias de has */
    exists(key) {
        return this.has(key);
    }

    /**
    Busca y retorna un elemento.
    @example
    map.find((value, key) => {
        if ... return true
    }
    */
    find(cbFunc) {
        var me = this;
        for (let [key, value] of super.entries()) {
            if (cbFunc(value, key, me)) {
                return value;
            }
        }
        return undefined;
    }

    get(key) {
        return super.get(this._parseKey(key));
    }

    has(key) {
        return super.has(this._parseKey(key));
    }

    /** Alias de get */
    item(key) {
        return this.get(key);
    }

    /** Alias de size */
    get length() {
        return this.size;
    }

    /** Alias de delete */
    remove(key) {
        return this.delete(key);
    }

    set(key, value) {
        return super.set(this._parseKey(key), value);
    }
};


/*
Esta es una implementacion simplificada de la clase Buffer de node
Si hace falta algo mas completo usar https://github.com/feross/buffer

    await include('buffer', 'https://bundle.run/buffer@6.0.3');
    resolve(buffer.Buffer.from(await res.arrayBuffer()));
*/
export class SimpleBuffer extends Uint8Array {
    arrayBuffer() {
        return new Promise((resolve, reject) => {
            resolve(this.buffer);
        });
    }

    toString(encoding) {
        /*
        TODO: Hay que terminar de implementar los encodings, falta el start/end tb
        https://nodejs.org/api/buffer.html#buftostringencoding-start-end
        https://nodejs.org/api/buffer.html#buffers-and-character-encodings
        utf8/utf-8, utf16le/utf-16le, latin1, base64, base64url, hex, ascii, binary/latin1, ucs2/ucs-2/utf16le
        */
        let enc = encoding ? encoding.toLowerCase() : encoding;

        if (enc == 'base64') {
            // Ver: https://developer.mozilla.org/en-US/docs/Glossary/Base64#the_unicode_problem
            let bin = Array.from(this, (byte) => String.fromCodePoint(byte)).join('');
            return btoa(bin);

        } else {
            let td = new TextDecoder('utf-8');
            return td.decode(this);
        }
    }   
}
export class Session {
    #restClient;
    #v8Client;
    #fluyeClient;
    #directory;
    #serverUrl;
    #authToken;
    #apiKey;
    #db;
    #masterDb;
    #utils;
    #currentUser;
    #push;
    #sconsole;
    #instance;
    #node;
    #doorsVersion;
    #billing;
    #s3;
    #attProvider; // SYS_SETTING ATT_STORAGE_PROVIDER ('s3' | 'r2'), cache por sesion
    #v8Disabled; // SYS_SETTING V8_DISABLED
    #aspWebFolder; // SYS_SETTING ASP_WEB_FOLDER (web folder ASP legacy, ej 'c' | 'edi'), cache por sesion
    #timeDiff = 0; // 260724: cache sync del currentUser.timeDiff (lo usan getter/setter de fechas)
    _needsAuth;

    constructor(serverUrl, authToken) {
        this.#restClient = new RestClient(this);
        this.#v8Client = new V8Client(this);
        this.#fluyeClient = new FluyeClient(this);
        this.#serverUrl = serverUrl;
        this.#authToken = authToken;
    }
    
    /**
    Obtiene los attachments de un documento
    y los agrega al Json
    */
    async _attachments(docJson) {
        let me = this;
        let url = 'documents/' + docJson.DocId + '/attachments';
        let res = await me.restClient.fetch(url, 'GET', '', '');
        docJson.Attachments = res;
    }

    /**
    Obtiene los campos de relaciones de un documento
    y los agrega al Json
    */
    async _docRelFields(docJson) {
        let me = this;
        if (!(await me.v8Disabled)) {
            try {
                if (docJson.IsNew) {
                    let fldId = docJson.HeadFields.find(el => el['Name'] == 'FLD_ID').Value
                    let url = 'folders/' + fldId + '/relfields';
                    let res = await me.v8Client.fetch(url);
                    res.forEach(el => {
                        el['Value'] = null;
                        el['ValueOld'] = null;
                    });
                    docJson.RelFields = res;
                } else {
                    let url = 'documents/' + docJson.DocId + '/relfields';
                    let res = await me.v8Client.fetch(url);
                    docJson.RelFields = res;
                }

            } catch(err) {
                console.error(err, { consoleTag1: 'fluye-client.Session._docRelFields' });
            }
        }
    }

    _reset() {
        this.#apiKey = undefined;
        this.#authToken = undefined;
        this.#currentUser = undefined;
        this.#instance = undefined;
        this.#utils = undefined;
        this.#doorsVersion = undefined;
        this.#billing = undefined;
        this.#v8Disabled = undefined;
        this.#attProvider = undefined;
        this._needsAuth = false;
        this.#restClient?.clearCookies();   // cambio de host/sesion -> jar limpio
    }

    async _userChange() {
        let me = this;
        me._needsAuth = true;

        await utilsPromise;
        _numeral.locale('es'); // es / en
        _numeral.defaultFormat('0,0.[00]');
        _moment.locale('es');
        _moment.tz.setDefault(serverTimeZone);

        // 260915: el isLogged va DENTRO del try. Los dos call sites (setters de authToken y apiKey)
        // llaman a _userChange() sin await ni catch, asi que una promesa rechazada aca no la agarra
        // nadie y tumba el proceso en Node. Pasaba al final de cualquier script: logon() dispara este
        // islogged, el script hace lo suyo y llama a logoff(), y el islogged se resuelve despues ->
        // "Could not find SessionId in message header" con todo el trabajo ya terminado OK.
        try {
            if (await me.isLogged) {
                let usr = await me.currentUser;
                // 260724: cacheamos el td del user (sync) para que el getter/setter de fechas lo apliquen
                // por-valor (ver Field.value). NO tocamos el default tz de _moment: queda en serverTimeZone,
                // que es module-level y compartido por todas las sesiones -> asi una sub-sesion (ej la del
                // controlsHub, con apiKey de servicio y td=0) no pisa el tz de la sesion del usuario.
                me.#timeDiff = usr.timeDiff || 0;
            }
        } catch(er) {}
    }

    /** 260724: td del user cacheado (sync). Lo usan getter/setter de fechas. */
    get timeDiff() {
        return this.#timeDiff || 0;
    }

    /**
    @returns {string}
    */
    get apiKey() {
        return this.#apiKey;
    }
    set apiKey(value) {
        if (this.#apiKey === value) return; // mismo valor: evitar _reset() (tira utils/caches y re-detecta execapiAcao en cada checkToken)
        this._reset();
        this.#apiKey = value;
        this._userChange();
    }

    asyncEventsDisabled(value) {
        let url = 'session/asyncevents/disabled';
        if (value === undefined) {
            return this.restClient.fetch(url, 'GET', '', '');
        } else {
            return this.restClient.fetch(url + (value ? '/true' : '/false'), 'POST', {}, '');
        }
    };

    /**
    @returns {string}
    */
    get authToken() {
        return this.#authToken;
    }
    set authToken(value) {
        if (this.#authToken === value) return; // mismo valor: evitar _reset() (tira utils/caches y re-detecta execapiAcao en cada checkToken)
        this._reset();
        this.#authToken = value;
        this._userChange();
    }

    get billing() {
        let me = this;
        return new Promise(async (resolve, reject) => {
            try {
                if (!me.#billing) {
                    let modBil = await me.import({ repo: 'Global', path: 'billing/billing.mjs' });
                    me.#billing = new modBil.Billing(me);
                }
                resolve(me.#billing);

            } catch(err) {
                reject(err);
            }
        });
    }

    /**
    Cambia la contraseña del usuario logueado.
    @returns {Promise}
    */
    async changePassword(login, oldPassword, newPassword, instance) {
        let me = this;
        let url = 'session/changepassword';

        let data = {
            login: login,
            oldPassword: oldPassword,
            newPassword: newPassword,
            instanceName: instance,
        };
        let ret = await this.restClient.fetch(url, 'POST', data, '');

        //await me.utils.execVbs(`dSession.Db.Execute "update SYS_ACC_USERS set PASSWORD = '" & dSession.Encrypt("${ newPassword}", "${ newPassword.reverse() }") & "' where ACC_ID = ${ (await me.currentUser).id }"`);
        
        return ret;
    };

    /**
    Devuelve el usuario logueado.
    @returns {Promise<User>}
    */
    get currentUser() {
        var me = this;
        if (!me.#currentUser) {
            return (async () => {
                var url = 'session/loggedUser';
                let res = await me.restClient.fetch(url, 'GET', '', '');
                me.#currentUser = new User(res, me);
                return me.#currentUser;
            })();
        } else {
            return Promise.resolve(me.#currentUser);
        }
    }

    /**
    Metodos de base de datos.
    @returns {Database}
    */
    get db() {
        if (!this.#db) {
            this.#db = new Database(this);
        };
        return this.#db;
    }

    /** Alias de directory */
    get dir() {
        return this.directory;
    }

    /**
    Metodos de manejo del directorio.
    @returns {Directory}
    */
    get directory() {
        if (!this.#directory) {
            this.#directory = new Directory(this);
        };
        return this.#directory;
    }

    /** Alias de documentsGetFromId */
    doc(docId) {
        return this.documentsGetFromId(docId);
    }

    /** Alias de documentsGetFromId */
    document(docId) {
        return this.documentsGetFromId(docId);
    }

    /** Alias de documentsGetFromId */
    documents(docId) {
        return this.documentsGetFromId(docId);
    }

    /**
    Obtiene un documento por su doc_id.
    @returns {Promise<Document>}
    */
    async documentsGetFromId(docId) {
        var me = this;
        let url = 'documents/' + docId;
        let res = await me.restClient.fetch(url, 'GET', '', '');
        await me._docRelFields(res);
        if ((await me.doorsVersion) < '008') await me._attachments(res);
        let doc = new Document(res, me);
        await doc._dispatchEvent('Document_Open');
        return doc;
    }

    get doorsVersion() {
        var me = this;
        if (me.#doorsVersion !== undefined) {
            return Promise.resolve(me.#doorsVersion);
        } else {
            return (async () => {
                let url = 'doorsversion';
                let res = await me.restClient.fetch(url, 'GET', '', '');
                let ver = res.split('.');
                ver.forEach((el, ix) => {
                    ver[ix] = me.utils.lZeros(el, 3);
                });
                me.#doorsVersion = ver.join('.');
                return me.#doorsVersion;
            })();
        }
    }

    /**
    Llama a foldersGetFromId o foldersGetFromPath (segun los parametros).
    Almacena en cache por 60 segs.
    @returns {Promise<Folder>}
    */
    folder(folder, curFolderId) {
        var key = 'folder|' + folder + '|' + curFolderId;
        var cache = this.utils.cache(key);
        if (cache === undefined) {
            if (!isNaN(parseInt(folder))) {
                cache = this.foldersGetFromId(folder);
            } else {
                cache = this.foldersGetFromPath(folder, curFolderId);
            }
            this.utils.cache(key, cache, 60); // Cachea por 60 segundos
        };
        return cache;
    }

    /** Alias de folder */
    folders(folder, curFolderId) {
        return this.folder(folder, curFolderId);
    }

    /**
    Retorna un folder por su fld_id.
    @returns {Promise<Folder>}
    */
    async foldersGetFromId(fldId) {
        var me = this;
        var url = 'folders/' + fldId;
        let res = await me.restClient.fetch(url, 'GET', '', '');
        return new Folder(res, me);
    };

    /**
    Retorna un folder por su path.
    Si curFolderId no se envia se asume 1001.
    @returns {Promise<Folder>}
    */
    async foldersGetFromPath(fldPath, curFolderId) {
        var me = this;
        var url = 'folders/' + (curFolderId ? curFolderId : 1001) + '/children?folderpath=' + me.utils.encUriC(fldPath);
        let res = await me.restClient.fetch(url, 'GET', '', '');
        return new Folder(res, me);
    };

    /**
    Retorna el arbol de carpetas.
    @returns {Promise<Object>}
    */
    /**
    Retorna el árbol completo de carpetas.
    @returns {Promise<Object[]>}
    */
    foldersTree() {
        return this.restClient.fetch('folders', 'GET', '', '');
    }

    /**
    Retorna la lista de formularios, un formulario por id, o uno por GUID.
    @param {number|string} [id] - FRM_ID (number) o GUID (string sin guiones, 32 chars)
    @returns {Promise<Form[]>|Promise<Form>}
    */
    async forms(id) {
        if (id !== undefined) {
            // Si es string largo (32+ chars) → buscar por GUID
            if (typeof id === 'string' && id.replaceAll('-', '').length >= 32) {
                var guid = id.replaceAll('-', '').toUpperCase();
                var list = await this.restClient.fetch('forms', 'GET', '', '');
                var found = list.find(f => (f.Guid || '').replaceAll('-', '').toUpperCase() === guid);
                if (!found) throw new Error('Form not found: GUID ' + guid);
                return new Form(found, this);
            }
            var result = await this.restClient.fetch('forms/' + id, 'GET', '', '');
            return new Form(result, this);
        }
        var list = await this.restClient.fetch('forms', 'GET', '', '');
        return list.map(f => new Form(f, this));
    }

    /**
    Crea un nuevo formulario.
    @returns {Promise<Form>}
    */
    async formsNew() {
        var result = await this.restClient.fetch('forms/new', 'GET', '', '');
        return new Form(result, this);
    }

    /**
    searchForms As String, searchText As String, [Formula As String], [orderField As String], [orderDirection As DoorsOrderFieldDirection])
    */
    /*
    globalSearch(options) {
        //todo
    }
    */

    /**
    Alias de utils.import
    */
    import(module) {
        return this.utils.import(module);
    };

    /**
    Retorna la instancia actual.
    @returns {Promise<Object>}
    { 
        AdfsLogon, Description, Disabled, GoogleLogon, InsId, 
        MaxConnections, Name, SupportedDomanis, Theme, WinLogon
    }
    */
    get instance() {
        var me = this;
        if (!me.#instance) {
            return (async () => {
                var url = 'instance';
                let res = await me.restClient.fetch(url, 'GET', '', '');

                if (await me.node.isFluye) {
                    try {
                        res.fluye = await me.fluyeClient.fetch('instance/config');
                    } catch (e) {
                        // No bloquea — PG no disponible no rompe la sesión
                        console.warn(e);
                    }
                }

                me.#instance = res;
                return me.#instance;
            })();
        } else {
            return Promise.resolve(me.#instance);
        }
    }

    /**
    Devuelve true si estoy logueado.
    @returns {Promise<boolean>}
    */
    get isLogged() {
        // Cache de 1 min: el boot accede a isLogged varias veces y cada acceso hacia un POST a
        // session/islogged. Cacheamos la promesa por 60s (dedup concurrente + secuencial).
        // Trade-off: un logout en otra pestana tarda hasta 1 min en reflejarse aca.
        let now = Date.now();
        if (this._isLoggedCache && (now - this._isLoggedTime) < 60000) {
            return this._isLoggedCache;
        }
        this._isLoggedTime = now;
        this._isLoggedCache = this.restClient.fetch('session/islogged', 'POST', {}, '')
            .catch(err => { this._isLoggedCache = null; throw err; });
        return this._isLoggedCache;
    };

    /*
    get liteMode() {
        //todo
    }
    */

    /**
    Cierra la sesion.
    @returns {Promise}
    */
    async logoff() {
        var me = this;
        var url = 'session/logoff';
        let res = await me.restClient.fetch(url, 'POST', {}, '');
        me._reset();
        return res;
    };

    /**
    Inicia la sesion. Devuelve el authToken.
    @returns {Promise<string>}
    */
    async logon(login, password, instance, liteMode) {
        var me = this;
        var url = 'session/logon';
        var data = {
            loginName: login,
            password: password,
            instanceName: instance,
            liteMode: liteMode ? true : false,
        };
        /* session/logon contesta HTTP 200 aunque el logon falle: el motivo
           viaja solo en el cuerpo, con InternalObject en null. Si no se
           chequea aca, ese null se guarda como token y la llamada siguiente
           muere descifrandolo, con un ArgumentException que no tiene nada que
           ver y aparece un paso despues. Ver ticket doors 261116. */
        let res = await me.restClient.fetch(url, 'POST', data, '', true);
        let token = res ? res.InternalObject : null;

        if (!token) {
            let err = new Error((res && res.ExceptionMessage)
                ? res.ExceptionMessage
                : 'No se pudo iniciar sesion.');
            if (res) err.doorsException = res;
            throw err;
        }

        me.authToken = token;
        return token;
    };

    /**
    Metodos de base de datos master.
    @returns {MasterDatabase}
    */
    get masterDb() {
        if (!this.#masterDb) {
            this.#masterDb = new MasterDatabase(this);
        };
        return this.#masterDb;
    }

    /**
    Devuelve un setting del master (solo lectura).
    @returns {Promise}
    */
    masterSettings(setting) {
        return this.restClient.fetch('mastersettings/' + this.utils.encUriC(setting), 'GET', '', '');
    }

    /**
    Ejecucion de codigo en el servidor.
    @returns {Node}
    */
    get node() {
        if (!this.#node) {
            this.#node = new Node(this);
        };
        return this.#node;
    }

    /**
    Metodos para manejo de notificaciones push.
    @returns {Push}
    */
    get push() {
        if (!this.#push) {
            this.#push = new Push(this);
        };
        return this.#push;
    }

    /** Backward compat. Usar dSession.push.register. */
    pushRegistration(settings) {
        return this.push.register(settings);
    }

    /** Backward compat. Usar dSession.push.unreg. */
    pushUnreg(regType, regId) {
        return this.push.unreg(regType, regId);
    }

    get restClient() {
        return this.#restClient;
    }

    /**
    Devuelve o setea runSyncEventsOnClient.
    @returns {Promise}
    */
    runSyncEventsOnClient(value) {
        if (value === undefined) {
            var url = 'session/syncevents/runOnClient';
            return this.restClient.fetch(url, 'GET', '', '');
        } else {
            var url = 'session/syncevents/runOnClient/' + (value ? 'true' : 'false');
            return this.restClient.fetch(url, 'POST', {}, '');
        }
    }
    
    /**
    Devuelve el modulo s3
    */
    get s3() {
        let me = this;
        return new Promise(async (resolve, reject) => {
            try {
                if (!me.#s3) {
                    me.#s3 = await me.import({ repo: 'fluye-lib', path: 's3.mjs' });
                    await me.#s3.setContext({ fdSession: me });
                }
                resolve(me.#s3);

            } catch(err) {
                reject(err);
            }
        });
    }

    /**
    Devuelve el nombre del bucket S3
    */
    get s3Bucket() {
        let me = this;
        return new Promise(async (resolve, reject) => {
            let ret = 'att-' + (await me.instance).Name.toLowerCase();
            resolve(ret.replaceAll(/[^a-z0-9.-]/g, '-'));
        });
    }

    /**
    Provider de storage de adjuntos externos: 's3' (Cloudy) | 'r2' (Fluye).
    Lo define el campo `provider` del setting consolidado ATT_CONFIG (JSON); fallback al viejo
    ATT_STORAGE_PROVIDER. Default 's3'; se cachea por sesion. En 'r2' los adjuntos externos se
    bajan/suben con presigned URLs que firma Vercel (/api/v9/r2/*), no via el SDK de S3 (s3.mjs).
    @returns {Promise<string>}
    */
    get attProvider() {
        let me = this;
        return (async () => {
            if (me.#attProvider === undefined) {
                let val;
                try {
                    // ATT_CONFIG (JSON) mergeado instancia sobre master (igual que el server); fallback al viejo ATT_STORAGE_PROVIDER.
                    let prov = (cfg) => { try { return (JSON.parse(cfg) || {}).provider; } catch (e) { return null; } };
                    let instCfg, masterCfg;
                    try { instCfg = await me.settings('ATT_CONFIG'); } catch (e) { instCfg = null; }
                    try { masterCfg = await me.masterSettings('ATT_CONFIG'); } catch (e) { masterCfg = null; }
                    val = (instCfg ? prov(instCfg) : null) || (masterCfg ? prov(masterCfg) : null);
                    if (!val) val = await me.settings('ATT_STORAGE_PROVIDER');
                } catch (er) {
                    return 's3'; // sin setting o error transitorio: S3 (no cachea, reintenta la proxima)
                }
                me.#attProvider = (val || '').toString().toLowerCase() == 'r2' ? 'r2' : 's3';
            }
            return me.#attProvider;
        })();
    }

    /**
    Web folder de la app ASP legacy de la instancia (setting ASP_WEB_FOLDER: 'c' Cloudy, 'edi' Edisur, etc).
    Es lo que reemplaza al placeholder [APPVIRTUALROOT] en las URLs de form. Default 'c'. Cache por sesion.
    @returns {Promise<string>}
    */
    get aspWebFolder() {
        let me = this;
        return (async () => {
            if (me.#aspWebFolder === undefined) {
                let val;
                try {
                    val = await me.settings('ASP_WEB_FOLDER');
                } catch (er) {
                    return 'c'; // sin setting o error transitorio: default 'c' (no cachea, reintenta)
                }
                me.#aspWebFolder = (val || '').toString().trim() || 'c';
            }
            return me.#aspWebFolder;
        })();
    }

    /**
    Consola server-side de Fluye Compute (tabla node_console en Neon PG).
    Escribe directo desde browser/Node sin pasar por node.exec.

    Firma variadica identica a console.log: el objeto de tags ({ consoleTag1,
    consoleTag2, consoleTag3 }) se detecta en cualquier posicion y se separa; el
    resto son los datos. Ademas de enviar al server, llama a la consola nativa
    (console.log/warn/error) con los datos, para verlo tambien en devtools/terminal.

    Los datos se serializan y unen con NBSP, igual que dbConsole del lado server
    (app/api/_lib/dbConsole.js), asi una entrada de sconsole se ve identica a un
    console.log interceptado. Fire-and-forget: el envio nunca rompe al caller;
    devuelve la Promise por si se quiere await. consoleTag2/consoleTag3 se
    autocompletan con instancia/usuario desde el cache de la sesion (sin red extra:
    solo si ya estan resueltos).

    Kill-switch: fdSession.sconsole.disabled = true corta el envio al server (la
    consola nativa se sigue llamando).

    fdSession.sconsole.noEcho = true: solo envia, no llama a la consola nativa. Es para
    quien ya imprimio por su cuenta -- el override de console de browser.js --, donde este
    echo entraria de nuevo a ese override y se llamaria a si mismo.

    @example
    fdSession.sconsole.log('caso creado', doc, { consoleTag1: 'ventas' });
    fdSession.sconsole.error('sync fallo', err, { consoleTag1: 'sync' });
    @returns {{ log: Function, warn: Function, error: Function, disabled: boolean }}
    */
    get sconsole() {
        let me = this;
        if (!me.#sconsole) {
            const NBSP = String.fromCharCode(160);
            // serializa un arg igual que dbConsole (app/api/_lib/dbConsole.js)
            let toEntry = (val) => {
                let type = typeof val;
                if (type === 'string') return val;
                if (type === 'number' || type === 'boolean') return val.toString();
                if (type === 'undefined') return 'undefined';
                if (type !== 'object') return String(val);   // function, symbol, bigint
                let prot = Object.prototype.toString.call(val);
                if (prot === '[object Null]') return 'null';
                if (prot === '[object Date]') return val.toString();
                if (prot === '[object Error]') {
                    // serializeError (full, = dbConsole) una vez que cargo async (utilsPromise);
                    // hasta entonces fallback sync a errMsg
                    return _serializeError
                        ? JSON.stringify(_serializeError.serializeError(val))
                        : me.utils.errMsg(val);
                }
                let seen = new WeakSet();
                return JSON.stringify(val, (k, v) => {
                    if (typeof v === 'object' && v !== null) {
                        if (seen.has(v)) return '[Circular]';
                        seen.add(v);
                    }
                    return v;
                });
            };
            // async: el caller no la espera (fire-and-forget), asi que podemos await
            // instance/currentUser adentro sin bloquearlo. try/catch para no dejar
            // rejection sin manejar si no hay sesion.
            let send = async (method, args) => {
                // separar el objeto de tags (el que trae consoleTagN) del resto,
                // igual que console.log(data1, data2, { consoleTag1: 't1' }, data3)
                let tags = {};
                let raw = [];
                for (let a of args) {
                    if (a && typeof a === 'object' && !Array.isArray(a) &&
                        (a.consoleTag1 !== undefined || a.consoleTag2 !== undefined || a.consoleTag3 !== undefined)) {
                        tags = a;
                    } else {
                        raw.push(a);
                    }
                }
                // consola nativa PRIMERO (inmediata, antes de cualquier await): solo los
                // datos, sin el obj de tags (como dbConsole con retArgs).
                // noEcho la saltea: la usa quien ya imprimio por su cuenta -- el override de
                // console de browser.js --, donde este echo entraria de nuevo a ese override.
                if (!me.#sconsole.noEcho) console[method](...raw);
                if (me.#sconsole.disabled) return;
                // esperar utils (serializeError) e instancia/usuario resueltos; sin bloquear
                // al caller y sin romper si algo falla
                try { await utilsPromise; } catch (e) {}
                let inst, user;
                try { inst = await me.instance; } catch (e) {}
                try { user = await me.currentUser; } catch (e) {}
                let headers = { 'Content-Type': 'application/json' };
                if (me.authToken) headers['AuthToken'] = me.authToken;
                else if (me.apiKey) headers['ApiKey'] = me.apiKey;
                return fetch('https://fluye.ar/api/console', {
                    method: 'POST',
                    headers,
                    body: JSON.stringify({
                        method,
                        data: raw.map(toEntry).join(NBSP),
                        tag1: tags.consoleTag1,
                        tag2: tags.consoleTag2 ?? inst?.Name,
                        tag3: tags.consoleTag3 ?? user?.login,
                    }),
                }).catch(() => {});   // fire-and-forget: el dato ya se vio en consola nativa
            };
            me.#sconsole = {
                log:   (...args) => send('log',   args),
                warn:  (...args) => send('warn',  args),
                error: (...args) => send('error', args),
                disabled: false,
                noEcho: false,

                /**
                Hookea errores no capturados a sconsole.error. Idempotente (segunda
                llamada = no-op). Browser: window.error + unhandledrejection.
                Node: process.on('uncaughtException') + process.on('unhandledRejection').
                @param {string} appName - Nombre corto para consoleTag1 (ej. 'wiz')
                @param {object} [opts] - { maxPerMin=20, dedupMs=60000 }
                */
                wire: (appName, opts = {}) => {
                    if (me.#sconsole._wired) return;
                    me.#sconsole._wired = appName;

                    const isBrowser = typeof window !== 'undefined' && typeof window.addEventListener === 'function';
                    const isNode = typeof process !== 'undefined' && typeof process.on === 'function';
                    if (!isBrowser && !isNode) {
                        console.warn('sconsole.wire: entorno no soportado');
                        return;
                    }

                    const maxPerMin = opts.maxPerMin ?? 20;
                    const dedupMs = opts.dedupMs ?? 60_000;
                    const seen = new Map();
                    let sentThisMin = 0;
                    let minStart = Date.now();

                    const wireSend = (type, payload) => {
                        const now = Date.now();
                        if (now - minStart > 60_000) { minStart = now; sentThisMin = 0; }
                        if (sentThisMin >= maxPerMin) return;

                        const key = type + '|' + (payload.stack || payload.message || '').split('\n')[0];
                        const last = seen.get(key);
                        if (last && now - last < dedupMs) return;
                        seen.set(key, now);

                        sentThisMin++;
                        me.#sconsole.error(type, {
                            ...payload,
                            ...(isBrowser
                                ? { url: location.href, ua: navigator.userAgent }
                                : { pid: process.pid, node: process.version }),
                        }, { consoleTag1: appName });
                    };

                    if (isBrowser) {
                        window.addEventListener('error', (ev) => {
                            // Ignorar assets externos con CORS opaco (Script error.)
                            if (ev.filename && !ev.filename.startsWith(location.origin) &&
                                !ev.filename.startsWith('https://cdn.fluye.ar') &&
                                !ev.filename.startsWith('https://cdn.cloudycrm.net')) return;
                            wireSend('window.error', {
                                message: ev.message,
                                file: ev.filename,
                                line: ev.lineno,
                                col: ev.colno,
                                stack: ev.error?.stack,
                            });
                        });
                        window.addEventListener('unhandledrejection', (ev) => {
                            const r = ev.reason;
                            wireSend('unhandled.rejection', {
                                message: r?.message || String(r),
                                stack: r?.stack,
                            });
                        });
                    } else {
                        process.on('uncaughtException', (err) => {
                            wireSend('uncaught.exception', {
                                message: err?.message || String(err),
                                stack: err?.stack,
                            });
                        });
                        process.on('unhandledRejection', (reason) => {
                            const r = reason;
                            wireSend('unhandled.rejection', {
                                message: r?.message || String(r),
                                stack: r?.stack,
                            });
                        });
                    }
                },
            };
        }
        return me.#sconsole;
    }

    /**
    @returns {string}
    */
    get serverUrl() {
        return this.#serverUrl;
    }
    set serverUrl(value) {
        this._reset();
        this.#serverUrl = value;
    }

    /**
    Devuelve o setea un setting de instancia.
    @returns {Promise}
    */
    settings(setting, value) {
        var url = 'settings';
        var method, param, paramName;

        if (value === undefined) {
            url += '/' + this.utils.encUriC(setting);
            method = 'GET';
            param = '';
            paramName = ''
            
        } else {
            method = 'POST';
            param = { 
                Setting: setting,
                Value: value
            };
            paramName = 'setting';
        }

        return this.restClient.fetch(url, method, param, paramName);
    }

    syncEventsDisabled(value) {
        let url = 'session/syncevents/disabled';
        if (value === undefined) {
            return this.restClient.fetch(url, 'GET', '', '');
        } else {
            return this.restClient.fetch(url + (value ? '/true' : '/false'), 'POST', {}, '');
        }
    };

    /**
    Devuelve o setea tags de session.
    @returns {Promise<Object>}
    */
    async tags(key, value) {
        var me = this;
        if (value === undefined) {
            // Devuelve
            var url = 'session/tags';
            let res = await me.restClient.fetch(url, 'GET', '', '');
            return key === undefined ? res : res[key];
        } else {
            // Setea
            var url = 'session/tags';
            return await me.restClient.fetch(url, 'POST', { key, value }, '');
        }
    }

    tagsAdd(key, value) {
        console.warn('Metodo deprecado, usar dSession.tags');
        return this.tags(key, value);
    }

    /**
    Agrega un token de sesion
    */
    async tokensAdd(token, value) {
        return this.utils.execVbs(`dSession.TokensAdd ${ this.utils.vbsEncodeString(token) }, ${ this.utils.vbsEncodeString(value) }`);
    }

    /**
    Borra un token de sesion
    */
    tokensDelete(token) {
        return this.utils.execVbs(`dSession.TokensDelete ${ this.utils.vbsEncodeString(token) }`);
    }

    /**
    Reemplaza los tokens de text
    @returns {Promise<string>}
    */
    async tokensReplace(text) {
        var url = 'session/tokens/replaced?text=' + encodeURIComponent(text ? text : '');
        return await this.restClient.fetch(url, 'POST', {}, '');
    }        

    /**
    Devuelve o setea un setting de usuario.
    @returns {Promise}
    */
    userSettings(setting, value) {
        var url = 'user/settings/' + this.utils.encUriC(setting);
        var method, param, paramName;

        if (value === undefined) {
            method = 'GET';
            param = '';
            paramName = ''
        } else {
            method = 'POST';
            param = { 
                Setting: setting,
                Value: value
            };
            paramName = 'setting';
        }

        return this.restClient.fetch(url, method, param, paramName);
    }


    /**
    Metodos varios.
    @returns {Utilities}
    */
    get utils() {
        if (!this.#utils) {
            this.#utils = new Utilities(this);
        };
        return this.#utils;
    }

    /**
    Identifica el SDK. Usar para distinguir fluye de doorsapi2.
    @returns {{ sdk: string, version: string }}
    @example
    if (session.version?.sdk === 'fluye') { ... }
    */
    get version() {
        return { sdk: 'fluye', version: '1.0' };
    }

    get v8Client() {
        return this.#v8Client;
    }

    get fluyeClient() {
        return this.#fluyeClient;
    }

    get v8Disabled() {
        var me = this;
        return new Promise(async (resolve, reject) => {
            try {
                if (me.#v8Disabled === undefined) {
                    me.#v8Disabled = await me.settings('V8_DISABLED') == '1';
                }
                resolve(me.#v8Disabled);
            } catch(err) {
                reject(err);
            }
        });
    }
    /**
    Obtiene serverUrl del window.location y authToken de las cookies.
    @returns {Promise<boolean>}
    */
    webSession() {
        var me = this;
        return new Promise(async (resolve, reject) => {
            me.serverUrl = window.location.origin + '/restful';

            let tkn = me.utils.cookie('AuthToken');
            if (tkn) {
                me.authToken = tkn;
                resolve(true);
            } else {
                try {
                    let seg = (location.pathname.split('/')[1] || 'c');
                    if (seg === 'w') seg = 'c';
                    let res = await fetch('/' + seg + '/tkn.asp');
                    let txt = await res.text();
                    if (txt.length < 70) {
                        me.authToken = txt;
                        resolve(true);
                    } else {
                        resolve(false);
                    }
                } catch(err) {
                    reject(err);
                }
            }
        });
    }
};


export class Account {
    static objectType = 6;
    #json;
    #session;
    #properties;
    #userProperties;

    constructor(account, session) {
        this.#json = account;
        this.#session = session;
    }

    /** Metodo interno, no usar */
    async _accountsGet(listFunction, account) {
        var me = this;
        let res = await me[listFunction]();
        if (res.has(account)) {
            return res.get(account);
        } else {
            // Busca por id
            var acc;
            if (!isNaN(parseInt(account)) && (acc = res.find(el => el.id == account))) {
                return acc;
            } else {
                return undefined;
            }
        }
    }

    /** Metodo interno, no usar */
    async _accountsList(property, endPoint) {
        var me = this;
        if (me.#json[property]) {
            return me._accountsMap(me.#json[property]);
        } else {
            var url = 'accounts/' + me.id + '/' + endPoint;
            let res = await me.session.restClient.fetch(url, 'GET', '', '');
            me.#json[property] = res;
            return me._accountsMap(me.#json[property]);
        }
    }

    /** Metodo interno, no usar */
    _accountsMap(accounts) {
        var me = this;
        var map = new CIMap();
        accounts.forEach(el => {
            var acc = new Account(el, me.session);
            map.set(acc.name, acc);
        });
        return map;
    }

    get accountType() {
        return this.type;
    }

    /**
    Convierte a User. Idempotente: si ya es un User se devuelve a si mismo, asi
    el codigo que lo aplica por las dudas no depende de que le haya llegado un
    Account "pelado".
    @returns {User}
    */
    cast2User() {
        if (this instanceof User) return this;

        if (this.type == 1) {
            return new User(this.#json, this.#session);
        } else {
            throw new Error('User account required')
        }
    }

    /**
    @example
    childAccounts() // Devuelve un map de cuentas hijas.
    childAccounts(account) // Devuelve una cuenta hija. Puedo pasar name o id. Si no esta devuelve undefined.
    @returns {(Promise<Account>|Promise<CIMap>)}
    */
    childAccounts(account) {
        if (account === undefined) {
            return this._accountsList('ChildAccountsList', 'childAccounts');
        } else {
            return this._accountsGet('childAccounts', account);
        }
    }

    /**
    Agrega una o varias (array) cuentas hijas.
    @returns {Promise}
    */
    async childAccountsAdd(accounts) {
        var accs = Array.isArray(accounts) ? accounts : [accounts];
        var url = 'accounts/' + this.id + '/childAccounts';
        var res = await this.session.restClient.fetch(url, 'PUT', accs, 'arrayChildAccountIds');
        this.#json.ChildAccountsList = undefined;
        return res;
    }

    /**
    @example
    childAccountsRecursive() // Devuelve un map de cuentas hijas recursivo.
    childAccountsRecursive(account) // Devuelve una cuenta hija. Puedo pasar name o id. Si no esta devuelve undefined.
    @returns {(Promise<Account>|Promise<CIMap>)}
    */
    childAccountsRecursive(account) {
        if (account === undefined) {
            return this._accountsList('ChildAccountsRecursive', 'childAccountsRecursive');
        } else {
            return this._accountsGet('childAccountsRecursive', account);
        }
    }

    /**
    Quita una o varias cuentas hijas.
    @returns {Promise}
    */
    async childAccountsRemove(accounts) {
        var accs = Array.isArray(accounts) ? accounts : [accounts];
        var url = 'accounts/' + this.id + '/childAccounts';
        var res = await this.session.restClient.fetch(url, 'DELETE', accs, 'arrayChildAccountIds');
        this.#json.ChildAccountsList = undefined;
        return res;
    }

    /**
    Borra la cuenta.
    @returns {Promise}
    */
    delete(expropiateObjects) {
        var expObj = expropiateObjects ? true : false;
        var url = 'accounts/' + this.id + '?expropiateObjects=' + expObj;
        return this.session.restClient.fetch(url, 'DELETE', '', '');
    }

    /**
    @returns {string}
    */
    get description() {
        return this.#json.Description;
    }
    set description(value) {
        this.#json.Description = value;
    }

    /**
    @returns {string}
    */
    get email() {
        return this.#json.Email;
    }
    set email(value) {
        this.#json.Email = value;
    }

    /**
    Devuelve true si la tiene de hija. account puede ser name o id.
    @returns {Promise<boolean>}
    */
    async hasChild(account, recursive) {
        var acc = await this['childAccounts' + (recursive ? 'Recursive' : '')](account, true);
        return acc ? true : false;
    }

    /**
    Devuelve true si la tiene de padre. account puede ser name o id.
    @returns {Promise<boolean>}
    */
    async hasParent(account, recursive) {
        var acc = await this['parentAccounts' + (recursive ? 'Recursive' : '')](account, true);
        return acc ? true : false;
    }

    /**
    @returns {number}
    */
    get id() {
        return this.#json.AccId;
    }

    /**
    @returns {boolean}
    */
    get isAdmin() {
        return this.#json.IsAdmin;
    }

    /**
    @returns {boolean}
    */
    get isNew() {
        return this.#json.IsNew;
    }

    /**
    @returns {string}
    */
    get name() {
        return this.#json.Name;
    }
    set name(value) {
        this.#json.Name = value;
    }

    /**
    @returns {number}
    */
    get objectType() {
        return Account.objectType;
    }

    /**
    @example
    parentAccounts() // Devuelve un map de cuentas padre.
    parentAccounts(account) // Devuelve una cuenta padre. Puedo pasar name o id. Si no esta devuelve undefined.
    @returns {(Promise<Account>|Promise<CIMap>)}
    */
    parentAccounts(account) {
        if (account === undefined) {
            return this._accountsList('ParentAccountsList', 'parentAccounts');
        } else {
            return this._accountsGet('parentAccounts', account);
        }
    }

    /**
    Agrega una o varias cuentas padre.
    @returns {Promise}
    */
    async parentAccountsAdd(accounts) {
        var accs = Array.isArray(accounts) ? accounts : [accounts];
        var url = 'accounts/' + this.id + '/parentAccounts';
        var res = await this.session.restClient.fetch(url, 'PUT', accs, 'arrayParentAccounts');    
        this.#json.ParentAccountsList = undefined;
        return res;
    }

    /**
    @example
    parentAccountsRecursive() // Devuelve un map de cuentas padre recursivo.
    parentAccountsRecursive(account) // Devuelve una cuenta padre. Puedo pasar name o id. Si no esta devuelve undefined.
    @returns {(Promise<Account>|Promise<CIMap>)}
    */
    parentAccountsRecursive(account) {
        if (account === undefined) {
            return this._accountsList('ParentAccountsRecursive', 'parentAccountsRecursive');
        } else {
            return this._accountsGet('parentAccountsRecursive', account);
        }
    }

    /**
    Quita una o varias cuentas hijas.
    @returns {Promise}
    */
    async parentAccountsRemove(accounts) {
        var accs = Array.isArray(accounts) ? accounts : [accounts];
        var url = 'accounts/' + this.id + '/parentAccounts';
        var res = await this.session.restClient.fetch(url, 'DELETE', accs, 'arrayParentAccounts');    
        this.#json.ParentAccountsList = undefined;
        return res;
    }

    /**
    @example
    properties() // Devuelve la coleccion.
    properties(property) // Devuelve el valor de la property.
    properties(property, value) // Setea el valor de la property.
    @returns {(Properties|Promise<string>)}
    */
    properties(property, value) {
        if (!this.#properties) this.#properties = new Properties(this);
        return this.#properties.set(property, value);
    }

    /**
    Guarda.
    @returns {Promise<Account>}
    */
    async save() {
        var me = this;
        var type = me instanceof User ? 'user' : 'account';
        var url, method;
        if (me.isNew || me.id === undefined) {
            url = type + 's';
            method = 'PUT';
        } else {
            url = type + 's/' + me.id;
            method = 'POST';
        }
        let res = await me.session.restClient.fetch(url, method, me.toJSON(), type);
        me.#json = res;
        return me;
    }

    /**
    @returns {Session}
    */
    get session() {
        return this.#session;
    }

    //todo: retorna bool o number?
    get system() {
        return this.#json.System;
    }

    /**
    @returns {Object}
    */
    get tags() {
        if (!this.#json.Tags) this.#json.Tags = {};
        return this.#json.Tags;
    }

    /**
    @returns {string}
    */
    toJSON() {
        return this.#json;
    }

    /**
    @returns {number}
    */
    get type() {
        return this.#json.Type;
    }

    /**
    @example
    userProperties() // Devuelve la coleccion.
    userProperties(property) // Devuelve el valor de la userProperty.
    userProperties(property, value) // Setea el valor de la userProperty.
    @returns {(Properties|Promise<string>)}
    */
    userProperties(property, value) {
        if (!this.#userProperties) this.#userProperties = new Properties(this, true);
        return this.#userProperties.set(property, value);
    }
}


export class Application {
    #parent;
    #rootFolder;

    constructor(parent) {
        this.#parent = parent
    }

    /**
    Retorna un folder por su path.
    @returns {Promise<Folder>}
    */
    folder(folderPath) {
        return this.session.folder(folderPath, this.rootFolderId);
    }

    /**
    Alias de folder.
    @returns {Promise<Folder>}
    */
    folders(folderPath) {
        return this.folder(folderPath);
    }

    /**
    @returns {Folder}
    */
    get parent() {
        return this.#parent;
    }

    /**
    Retorna el root folder del app.
    @returns {Promise<Folder>}
    */
    get rootFolder() {
        var me = this;
        return new Promise((resolve, reject) => {
            if (!me.#rootFolder) {
                me.session.folder(me.rootFolderId).then(
                    res => {
                        me.#rootFolder = res;
                        resolve(res);
                    },
                    reject
                );
            } else {
                resolve(me.#rootFolder);
            }
        })
    }

    /**
    Retorna el root folder id del app.
    @returns {number}
    */
    get rootFolderId() {
        return this.#parent.rootFolderId;
    }

    /**
    @returns {Session}
    */
    get session() {
        return this.parent.session;
    }
}


export class Attachment {
    static objectType = 7;
    #parent; // Document
    #json;
    #properties;
    #userProperties;
    #owner;
    #promises;

    constructor(attachment, document) {
        this.#json = attachment;
        this.#parent = document;
        this.#promises = [];
    }

    async _getFile(onProgress) {
        var me = this;

        if (!me.#json.File) {
            let url = 'documents/' + me.parent.id + '/attachments/' + me.id + '?raw=1';
            let res = await me.session.restClient.fetchRaw(url, 'GET', '');
            let buf = await res.arrayBuffer();
            me.#json.File = await me._checkBuffer(buf, onProgress);
            return me.#json.File;

        } else {
            let file = me.#json.File;

            if (typeof(file) == 'string') {
                // Es base64, se acaba de subir
                let buf = me.session.node.inNode ? Buffer.from(atob(file), 'binary')
                    : me.session.utils.base64ToBuffer(me.#json.File);
                return await me._checkBuffer(buf, onProgress);

            } else {
                return file;
            }
        }
    }

    /**
    Verifica si el buffer indica que el archivo esta en S3,
    y en ese caso lo descarga
    */
    async _checkBuffer(buffer, onProgress) {
        let me = this;
        if (buffer.byteLength == fileAtS3.length && new SimpleBuffer(buffer).toString() == fileAtS3) {
            if (await me.session.attProvider == 'r2') {
                return await me._r2Download(onProgress);
            }
            let s3 = await me.session.s3;
            return await s3.download({
                bucket: await me.session.s3Bucket,
                key: me.s3Key,
                onProgress,
            });
        } else {
            return buffer;
        }
    }

    /**
    Descarga un adjunto externo desde R2 pidiendo una presigned GET a Vercel (/api/v9/r2/presign-get).
    El fetch va directo a R2 (no pasa por Vercel). Devuelve un ArrayBuffer, igual que el path
    no-externo de _checkBuffer. Reporta progress en pasos de 10% (mismo esquema que s3.mjs).
    @returns {Promise<ArrayBuffer>}
    */
    async _r2Download(onProgress) {
        let me = this;
        let r = await me.session.fluyeClient.fetch('r2/presign-get', {
            method: 'POST',
            params: { attId: me.id },
        });
        let res = await fetch(r.url, { method: 'GET', cache: 'no-store' });
        if (!res.ok) throw new Error('R2 download ' + res.status + ' ' + (await res.text()));

        let total = Number(res.headers.get('Content-Length')) || 0;
        if (!onProgress || !total || !res.body || !res.body.getReader) {
            return await res.arrayBuffer();
        }
        let reader = res.body.getReader();
        let chunks = [], received = 0, lastStep = 0;
        while (true) {
            let { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
            received += value.length;
            let step = Math.floor((received / total) * 10) * 10;
            if (step > lastStep) { lastStep = step; onProgress(step); }
        }
        let out = new Uint8Array(received), off = 0;
        for (let c of chunks) { out.set(c, off); off += c.length; }
        return out.buffer;
    }

    /**
    Sube un adjunto a R2 con una presigned PUT que firma Vercel (/api/v9/r2/presign-put).
    El Content-Type del PUT matchea exacto el que se manda al firmar (evita SignatureDoesNotMatch).
    Browser: XHR para reportar upload progress. Node: fetch.
    @returns {Promise}
    */
    async _r2Upload(value, onProgress) {
        let me = this;
        let contentType = (value && value.type) ? value.type : 'application/octet-stream';
        let r = await me.session.fluyeClient.fetch('r2/presign-put', {
            method: 'POST',
            params: { attId: me.id, content_type: contentType },
        });

        if (me.session.node.inNode) {
            let body = await me.session.utils.arrBuffer(value);
            let res = await fetch(r.url, { method: 'PUT', headers: { 'Content-Type': contentType }, body });
            if (!res.ok) throw new Error('R2 upload ' + res.status + ' ' + (await res.text()));
            return;
        }

        return await new Promise((resolve, reject) => {
            let xhr = new XMLHttpRequest();
            xhr.open('PUT', r.url, true);
            xhr.setRequestHeader('Content-Type', contentType);
            if (onProgress && xhr.upload) {
                xhr.upload.onprogress = (e) => {
                    if (e.lengthComputable) onProgress(parseInt(100 * e.loaded / e.total));
                };
            }
            xhr.onload = () => {
                if (xhr.status >= 200 && xhr.status < 300) resolve();
                else reject(new Error('R2 upload ' + xhr.status + ' ' + xhr.responseText));
            };
            xhr.onerror = () => reject(new Error('R2 upload network error'));
            xhr.send(value);
        });
    }

    /**
    @returns {Date}
    */
    get created() {
        return this.session.utils.cDate(this.#json.Created);
    }

    /**
    Borra el adjunto inmediatamente.
    @returns {Promise}
    */
    delete() {
        var me = this;
        return new Promise(async (resolve, reject) => {
            try {
                if (await me.session.doorsVersion < '008.000.000.000') {
                    if (!me.isNew) {
                        let url = 'documents/' + me.parent.id + '/attachments';
                        await me.session.restClient.fetch(url, 'DELETE', [me.id], 'arrayAttId');
                    }
                }
                me.parent._attRemove(me);
                resolve(true);

            } catch(er) {
                reject(er);
            }
        });
    }

    /**
    @returns {string}
    */
    get description() {
        return this.#json.Description;
    }
    set description(value) {
        if (!this.isNew) throw new Error('Read-only property');
        this.#json.Description = value;
    }

    /**
    @returns {string}
    */
    get extension() {
        return this.#json.Extension;
    }
    set extension(value) {
        if (!this.isNew) throw new Error('Read-only property');
        this.#json.Extension = value;
    }

    get external() {
        return this.#json.External;
    }
    set external(value) {
        if (!this.isNew) throw new Error('Read-only property');
        this.#json.External = value;
    }

    /**
    @returns {Promise<ArrayBuffer>}
    */
    get fileStream() {
        return this._getFile();
    }
    set fileStream(value) {
        let me = this;
        if (!me.isNew) throw new Error('Readonly property');

        //todo: el retorno de los setters no se devuelve
        let prom = new Promise(async (resolve, reject) => {
            let buf = await me.session.utils.arrBuffer(value);
            me.#json.File = new SimpleBuffer(buf).toString('base64');
            me.#json.Size = buf.byteLength;
            resolve(true);
        });
        me.promises.push(prom);
        me.external = 0;
    }

    async fileStream2(value, onProgress) {
        let me = this;

        if (value === undefined) {
            // GET
            return await me._getFile(onProgress);

        } else {
            // SET
            if (!me.isNew) throw new Error('Readonly property');

            await Promise.all(me.promises);
            if (await me.session.attProvider == 'r2') {
                await me._r2Upload(value, onProgress);
            } else {
                let s3 = await me.session.s3;
                await s3.upload({
                    bucket: await me.session.s3Bucket,
                    key: me.s3Key,
                    file: value,
                    onProgress,
                });
            }

            me.#json.File = new SimpleBuffer(fileAtS3.split('').map(el => el.charCodeAt(0))).toString('base64');
            me.#json.Size = (await me.session.utils.arrBuffer(value)).byteLength;
            //me.external = 2; //todo: el backend lo guarda como 1, descomentar cdo este arreglado el issue #502
        }
    }

    /**
    @returns {string}
    */
    get group() {
        return this.#json.group;
    }
    set group(value) {
        if (!this.isNew) throw new Error('Readonly property');
        this.#json.group = value;
    }

    /**
    @returns {number}
    */
    get id() {
        return this.#json.AttId;
    }

    get isNew() {
        return this.#json.IsNew;
    }
    set isNew(value) {
        this.#json.IsNew = value;
    }

    /**
    @returns {string}
    */
    get name() {
        return this.#json.Name;
    }

    get objectType() {
        return Attachment.objectType;
    }

    /**
    Creador del adjunto.
    @returns {Promise<User>}
    */
    get owner() {
        var me = this;
        if (!me.#owner) {
            return (async () => {
                var acc = await me.session.directory.accounts(me.ownerId);
                me.#owner = acc.cast2User();
                return me.#owner;
            })();
        } else {
            return Promise.resolve(me.#owner);
        }
    }

    /**
    ACC_ID del creador del adjunto.
    @returns {number}
    */
    get ownerId() {
        return this.#json.AccId
    }

    /**
    NAME del creador del adjunto.
    @returns {string}
    */
    get ownerName() {
        return this.#json.AccName
    }

    /**
    @returns {Document}
    */
    get parent() {
        return this.#parent;
    }

    /**
    Hay un par de metodos que generan promesas y las pushean aca.
    Esperarlas de esta forma antes de guardar, salir del evento, etc:
    @example
    await Promise.all(att.promises);
    */
    get promises() {
        return this.#promises;
    }

    /**
    @example
    properties() // Devuelve la coleccion.
    properties(property) // Devuelve el valor de la property.
    properties(property, value) // Setea el valor de la property.
    @returns {(Properties|Promise<string>)}
    */
    properties(property, value) {
        if (!this.#properties) this.#properties = new Properties(this);
        return this.#properties.set(property, value);
    }

    /** Alias de delete */
    remove() {
        return this.delete();
    }

    get s3Key() {
        return 'att-' + this.session.utils.lZeros(this.id, 8) + '.dat';
    }

    /**
    Guarda el adjunto inmediatamente.
    @returns {Promise}
    */
    async save() {
        if (!this.isNew) throw new Error('I\'m not new');

        var me = this;
        if (await me.session.doorsVersion < '008.000.000.000') {
            await Promise.all(me.promises);
            var formData = new FormData();
            var fs = await me.fileStream;
            var blob = (fs instanceof Blob ? fs : new Blob([fs]));
            formData.append('attachment', blob, me.name);
            if (me.description || me.description == 0) formData.append('description', me.description);
            if (me.group || me.group == 0) formData.append('group', me.group);
            var url = 'documents/' + me.parent.id + '/attachments';
            let res = await me.session.restClient.fetchRaw(url, 'POST', formData);
            let resJson = await res.json();
            let newId = Math.max(...resJson.InternalObject.map(el => el.AttId));
            let newJson = resJson.InternalObject.find(el => el.AttId == newId);
            if (me.name != newJson.Name) throw new Error('Same name expected');
            Object.assign(me.#json, newJson);
            me.#json.AccName = (await me.session.currentUser).name;
            return me;
        } else {
            return undefined;
        }
    }

    /**
    @returns {Session}
    */
    get session() {
        return this.parent.session;
    }

    /**
    @returns {number}
    */
    get size() {
        return this.#json.Size;
    }

    /**
    @returns {Object}
    */
    get tags() {
        if (!this.#json.Tags) this.#json.Tags = {};
        return this.#json.Tags;
    }

    get toDelete() {
        return this.#json.toDelete;
    }
    set toDelete(value) {
        this.#json.toDelete = value;
        if (value) this.parent.attachmentsDelete(this.name);
    }

    /**
    @returns {string}
    */
    toJSON() {
        return this.#json;
    }

    /** Alias de toDelete */
    get toRemove() {
        return this.toDelete;
    }
    set toRemove(value) {
        this.toDelete = value;
    }

    /**
    @example
    userProperties() // Devuelve la coleccion.
    userProperties(property) // Devuelve el valor de la userProperty.
    userProperties(property, value) // Setea el valor de la userProperty.
    @returns {(Properties|Promise<string>)}
    */
    userProperties(property, value) {
        if (!this.#userProperties) this.#userProperties = new Properties(this, true);
        return this.#userProperties.set(property, value);
    }
}

export class Database {
    #session;
    
    constructor(session) {
        this.#session = session;
    }

    /**
    Ejecuta un sql y devuelve los registros afectados.
    @returns {Promise<number>}
    */
    async execute(sql) {
        if (await this.session.doorsVersion >= '009') {
            return this.openRecordset(sql);
        } else {
            var res = await this.session.utils.execVbs(`
                Dim aff
                dSession.Db.Execute ${ this.session.utils.vbsEncodeString(sql) }, aff
                Response.Write aff
            `);

            return parseInt(await res.text());
        }
    }

    /**
    Obtiene el siguiente valor de la secuencia.
    @returns {Promise<number>}
    */
    async nextVal(sequence) {
        if (await this.session.doorsVersion >= '008.000.000.017') {
            var res = await this.session.restClient.fetch('sequences/' + encodeURIComponent(sequence) + '/nextval', 'GET', '', '');
            return parseInt(res);
        } else {
            var res = await this.session.utils.execVbs(`
                Response.Write dSession.Db.NextVal(${ this.session.utils.vbsEncodeString(sequence) })
            `);

            return parseInt(await res.text());
        }
    }

    /**
    Ejecuta una consulta a la base de datos.
    @returns {Promise<Object[]>}
    */
    async openRecordset(sql) {
        if (await this.session.doorsVersion >= '009') {
            return this.session.restClient.fetch('db/query', 'POST', { sql }, '');
        } else {
            let me = this;
            await utilsPromise;

            var res = await this.session.utils.execVbs(`
                Set rcs = dSession.Db.OpenRecordset(${ this.session.utils.vbsEncodeString(sql) })
                rcs.Save Response, 1
                rcs.Close
            `);

            var txt = await res.text();
            return parseAdoRecordsetXml(txt, me.session);
        }
    }

    /** Alias de sqlEncode */
    sqlEnc(value, type) {
        return this.sqlEncode(value, type);
    }

    /**
    Encodea un valor para SQL. type: 1=char / 2=date / 3=number.
    @returns {string}
    */
    sqlEncode(value, type) {
        if (value == null) {
            return 'NULL';
        } else {
            if (type == 1) {
                return '\'' + value.replaceAll('\'', '\'\'') + '\'';
    
            } else if (type == 2) {
                var ret = this.session.utils.isoDate(value);
                if (ret == null) {
                    return 'NULL';
                } else {
                    return '\'' + ret + ' ' + this.session.utils.isoTime(value, true) + '\''; 
                }
    
            } else if (type == 3) {
                if (typeof value == 'number') {
                    return value.toString();
                } else {
                    var n = this.session.utils.cNumber(value);
                    if (n != null) {
                        return n.toString();
                    } else {
                        return 'NULL';
                    }
                };
    
            } else {
                throw new Error('sqlEncode error - Unknown type: ' + type);
            }
        };
    }
    
    /**
    @returns {Session}
    */
    get session() {
        return this.#session;
    }

    /** No implementado aun */
    /*
    setVal(sequence, value) {
        // todo
    }
    */
}

export class Directory {
    #session;
    
    constructor(session) {
        this.#session = session;
    }

    /**
    Devuelve el email de un account, por name o id.
    Formato: "name" <email>
    @returns {Promise<string>}
    */
    async accountEmail(account) {
        var me = this;
        if (account || account == 0) {
            let fil;
            if (isNaN(parseInt(account))) {
                fil = 'name = ' + me.session.db.sqlEnc(account, 1);
            } else {
                fil = 'acc_id = ' + account;
            }
            let res = await me.accountsSearch(fil);
            if (res.length == 0) {
                throw new Error('Account not found (' + account + ')');
            } else if (res.length > 1) {
                throw new Error('Vague expression (' + account + ')');
            } else {
                let email = res[0]['Email'];
                return email ? `"${ res[0]['Name'] }" <${ email }>` : null;
            }
        } else {
            throw new Error('Invalid account spec: ' + account);
        }
    }

    /**
    Alias de accountEmail.
    @returns {Promise<string>}
    */
    accEmail(account) {
        return this.accountEmail(account);
    }

    /**
    Devuelve un account por name o id. Si es una cuenta de usuario (type 1)
    devuelve un User, no un Account: si no, las propiedades de usuario (login,
    language, theme...) quedan invisibles y save() pega al endpoint equivocado.
    @returns {(Promise<User>|Promise<Account>)}
    */
    async accounts(account) {
        var me = this;
        var url;
        if (account || account == 0) {
            if (isNaN(parseInt(account))) {
                url = 'accounts/name=' + me.session.utils.encUriC(account);
                //url = 'accounts/name/' + me.session.utils.encUriC(account);
            } else {
                // todo: cambiar por /accounts/{accId}
                url = 'accounts?accIds=' + account;
            }
        } else {
            throw new Error('Invalid account spec: ' + account);
        }

        let res = await me.session.restClient.fetch(url, 'GET', '', '');
        if (Array.isArray(res)) {
            if (res.length == 0) {
                throw new Error('Account not found (' + account + ')');
            } else if (res.length > 1) {
                throw new Error('Vague expression (' + account + ')');
            } else {
                res = res[0];
            }
        }

        let acc = new Account(res, me.session);
        return acc.type == 1 ? acc.cast2User() : acc;
    }

    /**
    Crea un nuevo account. type: 1=User / 2=Group.
    @returns {(Promise<User>|Promise<Account>)}
    */
    async accountsNew(type) {
        var me = this;
        var url;
        if (type == 1) {
            url = 'users/new';
        } else if (type == 2) {
            url = 'groups/new';
        } else {
            throw new Error('Invalid account type');
        }

        let res = await me.session.restClient.fetch(url, 'GET', '', '');
        if (type == 1) {
            return new User(res, me.session);
        } else {
            return new Account(res, me.session);
        }
    }

    /**
    Busca accounts.
    @returns {Promise<Object[]>}
    */
    accountsSearch(filter, order) {
        let utils = this.session.utils;
        let key = 'accountsSearch|' + filter + '|' + order;
        let cache = utils.cache(key);
        if (cache === undefined) {
            let url = '/accounts/search?filter=' + utils.encUriC(filter) + 
                '&order=' + utils.encUriC(order);
            cache = this.session.restClient.fetch(url, 'GET', '', '');
            utils.cache(key, cache, 60); // Cachea por 60 segundos
        }
        return cache;
    }

    /**
    @returns {Session}
    */
    get session() {
        return this.#session;
    }
};


/**
{
    "AclInfo": null,
    "AclInherits": true,
    "Attachments": [
        {
            "AccId": 462,
            "AttId": 9271,
            "Created": "2024-09-05T14:22:05.183Z",
            "Description": "tag1",
            "DocId": 443188,
            "Extension": null,
            "External": false,
            "File": null,
            "Group": "tag1",
            "Name": "2024-08 - Vidacel - Propuesta Valvulas Cardiacas.pdf",
            "Size": 423845,
            "IsNew": false,
            "Tags": null
        },
    ],
    "CustomFields": [
        {
            "Value": "Daniel Aguilera;Daniel Paz",
            "ValueOld": "Daniel Aguilera;Daniel Paz",
            "ValueChanged": false,
            "Computed": false,
            "Custom": true,
            "Description": null,
            "DescriptionRaw": null,
            "HeaderTable": false,
            "Id": 509,
            "Length": 400,
            "Name": "ACTEXT",
            "Nullable": true,
            "Precision": 0,
            "Scale": 0,
            "Type": 1,
            "Updatable": true,
            "IsNew": false,
            "Tags": null
        },
    ],
    "DocId": 443188,
    "HeadFields": [
        // Igual que CustomFields pero con HeaderTable = true
    ],
    "IsNew": false,
    "Tags": { },
}
*/
export class Document {
    static objectType = 2;
    #parent;
    #session;
    #json;
    #fieldsMap;
    #attachmentsMap;
    #properties;
    #userProperties;
    #owner;
    #form;
    #log;
    #promises;

    constructor(document, session, folder) {
        this.#json = document;
        this.#session = session;
        if (folder) this.#parent = folder;
        this.#promises = [];
    }

    /**
    Devuelve la coleccion de adjuntos, o uno en particular si se especifica attachment (name).
    @returns {(Promise<CIMap>|Promise<Attachment>)}
    */
    _attachments(attachment) {
        var me = this;

        if (attachment == undefined) {
            // Devuelve la coleccion
            if (!me.#attachmentsMap) {
                let map = new CIMap();
                let atts = me.#json.Attachments;
                atts.sort((a, b) => {
                    if (a.AttId > b.AttId) return -1;
                    if (a.AttId < b.AttId) return 1;
                    return 0;
                });
                for (let att of atts) {
                    map.set(att.Name, new Attachment(att, me));
                }

                // Completa AccName
                var ids = atts.map(att => att.AccId);
                ids = ids.filter((el, ix) => el != undefined && ids.indexOf(el) == ix); // Saca los repetidos
                if (ids.length) {
                    // Levanta los accounts para completar el AccName
                    let prom = me.session.directory.accountsSearch('acc_id in (' + ids.join(',') + ')');
                    me.#promises.push(prom);
                    prom.then(
                        accs => {
                            me.#json.Attachments.forEach(el => {
                                el.AccName = accs.find(acc => acc['AccId'] == el.AccId)['Name'];
                            });
                        },
                        err => { debugger }
                    );
                }
                me.#attachmentsMap = map;
            }
            return me.#attachmentsMap;

        } else {
            // Devuelve un adjunto
            let map = me._attachments();
            let ret;
            if (typeof(attachment) == 'number') {
                // Busca por id
                for (let att of map.values()) {
                    if (att.id == attachment) {
                        ret = att;
                        break;
                    }
                }
            } else {
                // Busca por name
                ret = map.get(attachment);
            }
            if (ret) {
                return ret;
            } else {
                throw new Error('Attachment not found: ' + attachment);
            }
        }
    }

    /**
    Este metodo se usa desde att.delete para sacar el adjunto de los maps
    cdo se borra
    */
    _attRemove(att) {
        let attMap = this._attachments();
        if (attMap.find((value, key) => value == att))
            attMap.delete(att.name);

        let atts = this.#json.Attachments;
        let ix = atts.findIndex(el => el.AttId == att.id);
        if (ix >= 0) atts.splice(ix, 1);
    }

    _reset() {
        this.#parent = undefined;
        this.#fieldsMap = undefined;
        this.#attachmentsMap = undefined;
        this.#properties = undefined;
        this.#userProperties = undefined;
        this.#owner = undefined;
        this.#form = undefined;
        this.#log = undefined;
    }

    /**
    Este metodo no lo hago privado xq se llama desde Session.
    Dispara el evento si esta configurado en el folder.
    */
    async _dispatchEvent(event) {
        // A partir de la version 7.4.38.1 los dispara el server
        try { var ver = await this.session.doorsVersion } catch(err) {};
        if (ver === undefined || ver >= '007.004.038.001') return;

        var me = this;
        var fld = await me.parent;
        var code = {};
        var prop = await fld.properties('NODE_CONFIG');
        try {
            let jsn = JSON.parse(prop);
            //todo: ver nuevo esquema
            code.path = jsn[event];
        } catch(err) {}

        if (code.path) {
            prop = await fld.userProperties('NODE_CONFIG');
            try {
                let jsn = JSON.parse(prop);
                let assDef = me.session.utils.assignDefined;
                assDef(code, jsn[event], 'ref');
                assDef(code, jsn[event], 'fresh');
            } catch(err) {}

            await me.nodeEvent(code, event);
        }
    }

    /**
    Access Control List propio y heredado.
    @returns {Promise<Object[]>}
    */
    acl() {
        var url = 'documents/' + this.id + '/acl/';
        return this.session.restClient.fetch(url, 'GET', '', '');
    }

    /**
    Otorga el permiso access a la cuenta account (id).
    Access: read / modifiy / delete / admin.
    @returns {Promise}
    */
    async aclGrant(account, access) {
        var url = 'documents/' + this.id + '/acl/' + access + '/grant/' + account;
        var result = await this.session.restClient.fetch(url, 'POST', {}, '');
        if (result === false) throw new Error('aclGrant failed: ' + access + ' for account ' + account + ' on doc ' + this.id);
        return result;
    }

    /**
    Access Control List heredado.
    @returns {Promise<Object[]>}
    */
    aclInherited() {
        var url = 'documents/' + this.id + '/aclinherited/';
        return this.session.restClient.fetch(url, 'GET', '', '');
    }

    /**
    Devuelve o establece si se heredan permisos.
    @returns {Promise<boolean>}
    */
    async aclInherits(value) {
        if (value === undefined) {
            return (this.fields('inherits').value ? true : false);
        } else {
            var me = this;
            var url = 'documents/' + this.id + '/aclinherits/' + value;
            let res = await this.session.restClient.fetch(url, 'POST', {}, '');
            if (res) {
                me.#json.AclInherits = (value ? true : false);
                me.fields('inherits').toJSON().Value = (value ? 1 : 0);
            }
            return res;
        }
    }

    /**
    Access Control List propio.
    @returns {Promise<Object[]>}
    */
    aclOwn() {
        var url = 'documents/' + this.id + '/aclown/';
        return this.session.restClient.fetch(url, 'GET', '', '');
    }

    /**
    Revoca el permiso access a la cuenta account (id).
    Access: read / modifiy / delete / admin.
    @returns {Promise}
    */
    aclRevoke(account, access) {
        var url = 'documents/' + this.id + '/acl/' + access + '/revoke/' + account;
        return this.session.restClient.fetch(url, 'DELETE', {}, '');
    }

    /**
    Revoca todos los permisos de la cuenta account (id).
    Si account no se especifica revoca todos los permisos de todas las cuentas.
    @returns {Promise}
    */
    aclRevokeAll(account) {
        var url = 'documents/' + this.id + '/acl/revokeAll';
        if (account) {
            // Si viene account es un revokeAll para esa cuenta
            url += '/' + account;
        }
        return this.session.restClient.fetch(url, 'DELETE', {}, '');
    }

    /**
    Devuelve la coleccion de adjuntos, o uno en particular si se especifica attachment (name).
    @returns {(Promise<CIMap>|Promise<Attachment>)}
    */
    attachments(attachment) {
        let me = this;
        return new Promise(async (resolve, reject) => {
            try {
                let atts = me._attachments(attachment);
                await me.awaitPromises();
                resolve(atts);
            } catch(err) {
                reject(err);
            }
        });
    }

    /**
    Crea y devuelve un nuevo adjunto con nombre name.
    @returns {Attachment}
    */
    attachmentsAdd(name) {
        let me = this;

        if (!name) throw new Error('name is required');

        let attJson = {
            Name: name,
            IsNew: true,
            DocId: me.id,
        };

        // Obtiene el ID
        let prom1 = new Promise(async (resolve, reject) => {
            try {
                if ((await me.session.doorsVersion) >= '008') {
                    let url = 'documents/' + me.id + '/attachments/new';
                    let res = await me.session.restClient.fetch(url, 'GET', '');
                    if (!res) console.error('No attachment info returned', url, res, { consoleTag1: 'fluye-client.Document.attachmentsAdd' });
                    attJson.AttId = res.AttId;
                    attJson.Created = res.Created;
                }
                resolve(true);
            } catch(er) {
                reject(er);
            }
        });

        // Completa el creador
        let prom2 = me.session.currentUser
        prom2.then(
            res => {
                attJson.AccId = res.id;
                attJson.AccName = res.name;
            }
        )

        let ix = name.lastIndexOf('.');
        if (ix >= 0) attJson.Extension = name.substring(ix + 1);

        let atts = me.#json.Attachments || [];
        // Verifica que no exista un adjunto con el mismo nombre
        if (atts.find(att => att.Name.toUpperCase() == name.toUpperCase())) {
            throw new Error('Attachment with name "' + name + '" already exists');
        }
        atts.push(attJson);

        let att = new Attachment(attJson, me);
        att.promises.push(prom1, prom2);
        this._attachments().set(name, att);
        return att;
    }

    /**
    Marca un adjunto para borrar cdo se haga el save
    @returns {Attachment}
    */
    attachmentsDelete(attachment) {
        let me = this;
        let att;
        if (typeof(attachment) == 'number') {
            // Busca por id
            for (let el of me._attachments().values()) {
                if (el.id == attachment) {
                    att = el;
                    break;
                }
            }
        } else {
            // Busca por name
            att = me._attachments().get(attachment);
        }

        if (att) {
            me._attRemove(att);
            return att;
        } else {
            throw new Error('Not found');
        }
    }

    /**
    Alias de attachmentsAdd
    */
    attachmentsNew(attachment) {
        return this.attachmentsAdd(attachment);
    }

    async attachmentsReset() {
        this.#attachmentsMap = undefined;
        await this.session._attachments(this.#json);
    }

    /** No implementado aun */
    /*
    copy(folder) {
        //todo
    }
    */

    /**
    Espera Promesas
    */
    async awaitPromises() {
        let me = this;
        let proms = [];
        proms.push(...me.#promises);
        for (let att of me._attachments().values()) {
            proms.push(...att.promises);
        }
        await Promise.all(proms);
    }

    /**
    @returns {Date}
    */
    get created() {
        return this.fields('created').value;
    }

    /**
    Devuelve true si el currentUser tiene el acceso indicado en el documento
    @param {string} access - read / modify / delete / admin
    @returns {Promise<boolean>}
    */
    currentAccess(access) {
        let url = `/documents/${ this.id }/acl/${ access }`;
        return this.session.restClient.fetch(url, 'GET', '', '');
    }

    /**
    Borra el documento, si purge=true no se envia a la papelera
    @returns {Promise}
    */
    delete(purge) {
        var url = 'folders/' + this.parentId + '/documents/?tobin=' + 
            this.session.utils.encUriC(purge == true ? false : true);
        return this.session.restClient.fetch(url, 'DELETE', [this.id], 'docIds');
        //todo: en q estado queda el objeto?
    }

    /**
    @example
    fields() // Devuelve la coleccion.
    fields(name) // Devuelve el field (undefined si no lo encuentra).
    fields(name, value) // Setea el valor del field.
    @returns {(CIMap|Field)}
    */
    fields(name, value) {
        var me = this;

        if (name) {
            // Devuelve un field
            var field = me.fields().get(name);
            if (field) {
                if (value !== undefined) field.value = value;
                return field;
            } else {
                if (name.toUpperCase() != '[NULL]') console.log('Field not found: ' + name);
                return undefined;
            }

        } else {
            // Devuelve la coleccion
            if (!me.#fieldsMap) {
                var map = new CIMap();
                me.#json.HeadFields.forEach(el => {
                    map.set(el.Name, new Field(el, me));
                });
                me.#json.CustomFields.forEach(el => {
                    map.set(el.Name, new Field(el, me));
                });
                if (Array.isArray(me.#json.RelFields)) {
                    me.#json.RelFields.forEach(el => {
                        map.set(el.Name, new Field(el, me));
                    });
                }
                me.#fieldsMap = map;
            }
            return me.#fieldsMap;
        }
    }

    /** Alias de parent */
    get folder() {
        return this.parent
    }

    /** Alias de parentId */
    get folderId() {
        return this.parentId
    }

    /**
    @returns {Promise<Form>}
    */
    get form() {
        var me = this;
        if (!me.#form) {
            return (async () => {
                var url = 'forms/' + me.formId;
                let res = await me.session.restClient.fetch(url, 'GET', '', '');
                me.#form = new Form(res, me.session);
                return me.#form;
            })();
        } else {
            return Promise.resolve(me.#form);
        }
    }

    /**
    @returns {number}
    */
    get formId() {
        return this.fields('frm_id').value;
    }

    /**
    @returns {string}
    */
    get icon() {
        return this.fields('icon').value;
    }

    /**
    @returns {string}
    */
    /*
    get iconRaw() {
        //todo
    }
    set iconRaw(value) {
        //todo
    }
    */

    /**
    @returns {number}
    */
    get id() {
        return this.#json.DocId;
    }

    /**
    @returns {boolean}
    */
    get isNew() {
        return this.#json.IsNew;
    }

    /**
    Log de cambios.
    @returns {Promise<Object[]>}
    */
    async log() {
        var me = this;
        if (!me.#log) {
            var url = 'documents/' + me.id + '/fieldslog';
            me.#log = await me.session.restClient.fetch(url, 'GET', '', '');
        }
        return me.#log;
    }

    /**
    @returns {number}
    */
    get objectType() {
        return Document.objectType;
    }

    /**
    @returns {Date}
    */
    get modified() {
        return this.fields('modified').value;
    }

    /** No implementado aun */
    /*
    move(folder) {
        //todo
    }
    */

    /**
    Ejecuta un evento node de documento.
    Es la alternativa JavaScript a los eventos sincronos VbScript.
    @example
    await doc.nodeEvent({ owner, repo, path, ref, fresh });
    */
    async nodeEvent(code, eventName) {
        let me = this;
        me.#json = await me.session.node.exec({
            code: code,
            payload: { eventName },
            doc: me.toJSON(),
        });
        await me.session._docRelFields(me.#json);
        me._reset();
    }

    /**
    Creador del documento.
    @returns {Promise<User>}
    */
    get owner() {
        var me = this;
        if (!me.#owner) {
            return (async () => {
                var acc = await me.session.directory.accounts(me.ownerId);
                me.#owner = acc.cast2User();
                return me.#owner;
            })();
        } else {
            return Promise.resolve(me.#owner);
        }
    }

    /**
    ACC_ID del creador del documento.
    @returns {number}
    */
    get ownerId() {
        return this.fields('acc_id').value;
    }

    /**
    Retorna la carpeta contenedora.
    @returns {Promise<Folder>}
    */
    get parent() {
        var me = this;
        return new Promise((resolve, reject) => {
            if (!me.#parent) {
                me.session.folder(me.parentId).then(
                    res => {
                        me.#parent = res;
                        resolve(res);
                    },
                    reject
                );
            } else {
                resolve(me.#parent);
            }
        });
    }

    /**
    Retorna el FLD_ID de la carpeta contenedora.
    @returns {number}
    */
    get parentId() {
        return this.fields('fld_id').value;
    }

    /**
    @example
    properties() // Devuelve la coleccion.
    properties(property) // Devuelve el valor de la property.
    properties(property, value) // Setea el valor de la property.
    @returns {(Properties|Promise<string>)}
    */
    properties(property, value) {
        if (!this.#properties) this.#properties = new Properties(this);
        return this.#properties.set(property, value);
    }

    /**
    Ejecuta un codigo en un contexto elevado.

    options = {
        code, // Codigo a ejecutar
        lang, // Lenguaje del codigo (js, vbs) (def js)
        evnId, // Id del evento asincrono de la carpeta, con las credenciales que se usaran
    }
    */
    async runElevated(options) {
        let me = this;
        options.docId = me.id;
        return (await me.parent).runElevated(options);
    }

    /**
    Guarda el documento.
    @param {object} [options] - Opciones del save.
    @param {boolean} [options.syncEventsDisabled] - No correr sync events (per-request, no toca la sesion).
    @param {boolean} [options.asyncEventsDisabled] - No correr async events (per-request, no toca la sesion).
    @returns {Promise<Document>}
    */
    async save(options) {
        var me = this;
        await me._dispatchEvent('Document_BeforeSave');
        var tags = me.#json.Tags;

        // Saco el File de los adjuntos que no son nuevos
        for (let att of me.#json.Attachments) {
            if (!att.IsNew) delete att.File;
        };

        // Espera Promesas
        await me.awaitPromises();

        var url = 'documents';
        var qs = [];
        if (options?.syncEventsDisabled) qs.push('syncEventsDisabled=true');
        if (options?.asyncEventsDisabled) qs.push('asyncEventsDisabled=true');
        if (qs.length) url += '?' + qs.join('&');
        let res = await me.session.restClient.fetch(url, 'PUT', me.#json, 'document');
        let ver = await me.session.doorsVersion;
        if (ver < '008.000.000.002') {
            // issue #237, el res no viene actualizado
            let url = 'documents/' + me.id;
            res = await me.session.restClient.fetch(url, 'GET', '', '');
        }
        await me.session._docRelFields(res);
        if (ver < '008') await me.session._attachments(res);
        me.#json = res;
        me.#json.Tags = Object.assign(tags, me.#json.Tags); // Restauro los tags, creo que no hace falta

        await me._dispatchEvent('Document_AfterSave');

        me._reset();
        return me;
    }

    /**
    Guarda los adjuntos.
    */
    async saveAttachments() {
        let me = this;
        let utils = me.session.utils;
        let ret = [];

        if (await me.session.doorsVersion >= '008.000.000.000') {
            console.warn('document.saveAttachments no dispara los eventos sincronos de documento, no deberia usarse a partir de Doors 8');
        }

        /*
        // 1ro borrar
        let atts = this.#deletedAttsMap
        let keys = Array.from(atts.keys());
        await utils.asyncLoop(keys.length, async loop => {
            let att = atts.get(keys[loop.iteration()]);
            let res = {
                action: 'delete',
                attachment: attInfo(att),
            }
            try {
                await att.delete();
                res.result = 'OK';
            } catch (err) {
                res.result = err;
            } finally {
                ret.push(res);
            }
            loop.next();
        });
        */

        // 2do agregar
        let atts = await this._attachments();
        let keys = Array.from(atts.keys());
        await utils.asyncLoop(keys.length, async loop => {
            let att = atts.get(keys[loop.iteration()]);
            if (att.isNew) {
                let res = {
                    action: 'add',
                    attachment: attInfo(att),
                }
                try {
                    await att.save();
                    res.result = 'OK';
                } catch (err) {
                    res.result = err;
                } finally {
                    ret.push(res);
                }
            }
            loop.next();
        })

        function attInfo(att) {
            return {
                id: att.id,
                name: att.name,
                size: att.size,
                isNew: att.isNew,
            }
        }

        return ret;
    }

    /**
    @returns {Session}
    */
    get session() {
        return this.#session;
    }
    set session(value) {
        this.#session = value;
    }

    /**
    @returns {string}
    */
    get subject() {
        return this.fields('subject').value;
    }
    set subject(value) {
        this.fields('subject').value = value;
    }

    /**
    @returns {Object}
    */
    get tags() {
        if (!this.#json.Tags) this.#json.Tags = {};
        return this.#json.Tags;
    }

    /**
    Agrega msg como entrada de log, con los minutos y segundos,
    en un tag llamado log.
    */
    tagLog(msg) {
        var log = this.tags.log;
        if (!log) log = '';
        
        var dt = new Date();
        var dts = this.session.utils.lZeros(dt.getSeconds(), 2) + '.' + dt.getMilliseconds();
        log = log.substring(0, 1024*64) + (log ? '\n' : '') + dts + ' - ' + this.session.utils.errMsg(msg);
        this.tags.log = log;
    }

    /**
    Convierte a JSON
    @returns {string}
    */
    toJSON() {
        return this.#json;
    }

    /**
    @example
    userProperties() // Devuelve la coleccion.
    userProperties(property) // Devuelve el valor de la userProperty.
    userProperties(property, value) // Setea el valor de la userProperty.
    @returns {(Properties|Promise<string>)}
    */
    userProperties(property, value) {
        if (!this.#userProperties) this.#userProperties = new Properties(this, true);
        return this.#userProperties.set(property, value);
    }
};

/**
field = {
    Computed,
    Custom,
    Description,
    DescriptionRaw,
    HeaderTable,
    Id,
    IsNew,
    Length,
    Name,
    Nullable,
    Precision,
    Scale,
    Tags,
    Type,
    Updatable,
    Value,
    ValueChanged,
    ValueOld,
}
*/
export class Field {
    static objectType = 5;
    #parent; // Document / Form / Folder
    #json;
    #properties;
    #userProperties;

    constructor(field, parent) {
        this.#json = field;
        this.#parent = parent;
    }

    get computed() {
        return this.#json.Computed;
    }

    get custom() {
        return this.#json.Custom;
    }

    /**
    @returns {string}
    */
    get description() {
        return this.#json.Description;
    }

    /**
    @returns {string}
    */
    get descriptionRaw() {
        return this.#json.DescriptionRaw;
    }
    /*
    set descriptionRaw(value) {
        //todo
    }
    */

    get field() {
        return this.#json.Field;
    }

    get formId() {
        debugger; // chequear
        return this.#json.Id;
    }

    get headerTable() {
        return this.#json.HeaderTable;
    }

    /*
    get isNew() {
        //todo
    }
    */

    /**
    Retorna description si existe, sino el name con la 1ra letra en mayuscula.
    @returns {string}
    */
    get label() {
        var ret = this.description;
        if (!ret) ret = this.name.substring(0, 1).toUpperCase() + this.name.substring(1).toLowerCase();
        return ret;
    }

    get length() {
        return this.#json.Length;
    }
    /*
    set length(value) {
        //todo
    }
    */

    get name() {
        return this.#json.Name;
    }

    get nullable() {
        return this.#json.Nullable;
    }
    /*
    set nullable(value) {
        //todo
    }
    */

    get objectType() {
        return Field.objectType;
    }

    get parent() {
        return this.#parent;
    }

    get precision() {
        return this.#json.Precision;
    }
    /*
    set precision(value) {
        //todo
    }
    */

    // todo: solo para field de form, add o remove igual
    /**
    @example
    properties() // Devuelve la coleccion.
    properties(property) // Devuelve el valor de la property.
    properties(property, value) // Setea el valor de la property.
    @returns {(Properties|Promise<string>)}
    */
    properties(property, value) {
        if (!this.#properties) this.#properties = new Properties(this);
        return this.#properties.set(property, value);
    }

    get scale() {
        return this.#json.Scale;
    }
    /*
    set scale(value) {
        //todo
    }
    */

    /**
    @returns {Session}
    */
    get session() {
        return this.parent.session;
    }

    get table() {
        return this.#json.Table;
    }

    get tableAlias() {
        return this.#json.TableAlias;
    }

    /**
    @returns {string}
    */
    toJSON() {
        return this.#json;
    }
    
    get type() {
        return this.#json.Type;
    }
    /*
    set type(value) {
        //todo
    }
    */

    get updatable() {
        //return this.#json.Updatable; // Dejar esta cdo este el issue #287
        return this.#json.Updatable && !this.computed;
    }

    /**
    @example
    userProperties() // Devuelve la coleccion.
    userProperties(property) // Devuelve el valor de la userProperty.
    userProperties(property, value) // Setea el valor de la userProperty.
    @returns {(Properties|Promise<string>)}
    */
    userProperties(property, value) {
        if (!this.#userProperties) this.#userProperties = new Properties(this, true);
        return this.#userProperties.set(property, value);
    }

    get value() {
        if (this.type == 2) {
            var dt = this.session.utils.cDate(this.#json.Value);
            if (dt) {
                // 260724: el td se aplica ACA (por-valor, con el td de ESTA sesion) y NO via el default tz
                // global del _moment -> asi una sub-sesion no pisa el tz de otra. El #json.Value es el instante
                // naive-as-server; devolvemos el instante que, visto en serverTimeZone, es naive+td. El render/
                // picker formatean en serverTimeZone (fijo). Un date-only (naive a medianoche) NO recibe td.
                var _m = this.session.utils.moment;
                var serverOffMin = _m.tz(serverTimeZone).utcOffset();     // offset de serverTZ (constante)
                var naiveMin = dt.getTime() / 60000 + serverOffMin;       // naive-as-server (min)
                var isMidnight = (((naiveMin % 1440) + 1440) % 1440) === 0;
                var wallMin = naiveMin + (isMidnight ? 0 : (this.session.timeDiff * 60));  // naive+td (date-only sin td)
                dt = new Date((wallMin - serverOffMin) * 60000);          // instante que en serverTZ es wallMin
            }
            return dt;
        } else {
            return this.#json.Value;
        }
    }
    set value(value) {
        // RelFields (TableAlias) permiten asignacion de valor pasajero aunque no sean updatable
        if ((!this.updatable && !this.#json.TableAlias) || this.computed) throw new Error('Field not updatable: ' + this.name);
        if ((value === null || value === undefined) && !this.nullable) throw new Error('Field not nullable: ' + this.name);

        if (this.type == 1) { // String
            let strValue = (value === undefined || value == null || value == '') ? null : value.toString();

            // Validar length para VARCHAR/NVARCHAR
            if (strValue !== null && this.length && strValue.length > this.length) {
                throw new Error(
                    `String overflow in field '${this.name}': value length ${strValue.length} exceeds maximum length ${this.length}`
                );
            }

            this.#json.Value = strValue;

        } else if (this.type == 2) { // DateTime
            var dt = this.session.utils.cDate(value);
            if (dt) {
                // 260724: inverso del getter. El value viene del picker/render en serverTimeZone: visto ahi es
                // naive+td (o naive si date-only a medianoche). Le quitamos el td (con el td de ESTA sesion) y
                // guardamos el naive-as-server. Date-only (medianoche en serverTZ) no lleva td.
                var _mm = this.session.utils.moment;
                var serverOffMin = _mm.tz(serverTimeZone).utcOffset();
                var wallMin = dt.getTime() / 60000 + serverOffMin;         // value visto en serverTZ (= naive+td o naive)
                var isMid = (((wallMin % 1440) + 1440) % 1440) === 0;
                var naiveMin = wallMin - (isMid ? 0 : (this.session.timeDiff * 60));
                this.#json.Value = new Date((naiveMin - serverOffMin) * 60000).toJSON();
            } else {
                this.#json.Value = null;
            }

        } else if (this.type == 3) { // Numeric
            let numValue = this.session.utils.cNum(value);

            // Validar rango para DECIMAL/NUMERIC
            if (numValue !== null && this.precision) {
                let maxValue = Math.pow(10, this.precision - this.scale) - 1;
                if (Math.abs(numValue) > maxValue) {
                    throw new Error(
                        `Numeric overflow in field '${this.name}': value ${numValue} exceeds precision DECIMAL(${this.precision},${this.scale}). Maximum value: ${maxValue}`
                    );
                }
            }

            this.#json.Value = numValue;

        } else {
            this.#json.Value = value;
        }
        
        this.valueChanged; // Para actualizar valueChanged en el JSON
    }

    get valueChanged() {
        this.#json.ValueChanged = (this.#json.Value !== this.#json.ValueOld);
        return this.#json.ValueChanged;
    }

    /**
    Retorna true si value es null, undefined o ''.
    @returns {boolean}
    */
    get valueEmpty() {
        return (this.value === null || this.value === undefined || this.value === '');
    }

    get valueOld() {
        return this.#json.ValueOld;
    }
};


export class Folder {
    static objectType = 3;
    #json;
    #session;
    #app;
    #parent;
    #properties;
    #userProperties;
    #form;
    #foldersMap;
    #viewsMap;
    #owner;
    #fieldsMap;
    #asyncEventsArr;
    #syncEventsMap;

    constructor(folder, session, parent) {
        this.#json = folder;
        this.#session = session;
        if (parent) this.#parent = parent;
    }

    /**
    Access Control List propio y heredado.
    @returns {Promise<Object[]>}
    */
    acl() {
        var url = 'folders/' + this.id + '/acl';
        return this.session.restClient.fetch(url, 'GET', '', '');
    }

    /**
    Otorga el permiso access a la cuenta account (id).
    Access: fld_create / fld_read / fld_view / fld_admin / doc_create / doc_read / doc_modify /
    doc_delete / doc_admin / vie_create / vie_create_priv / vie_read / vie_modify / vie_admin.
    @returns {Promise}
    */
    async aclGrant(account, access) {
        var url = 'folders/' + this.id + '/acl/' + access + '/grant/' + account;
        var result = await this.session.restClient.fetch(url, 'POST', {}, '');
        if (result === false) throw new Error('aclGrant failed: ' + access + ' for account ' + account + ' on folder ' + this.id);
        return result;
    }

    /**
    Access Control List heredado.
    @returns {Promise<Object[]>}
    */
    aclInherited() {
        var url = 'folders/' + this.id + '/aclinherited';
        return this.session.restClient.fetch(url, 'GET', '', '');
    }

    /**
    Devuelve o establece si se heredan permisos.
    @returns {Promise<boolean>}
    */
    async aclInherits(value) {
        if (value === undefined) {
            return (this.#json.AclInherits ? true : false);
        } else {
            var me = this;
            var url = 'folders/' + this.id + '/aclinherits/' + value;
            let res = await this.session.restClient.fetch(url, 'POST', {}, '');
            if (res) {
                me.#json.AclInherits = (value ? true : false);
            }
            return res;
        }
    }

    /**
    Access Control List propio.
    @returns {Promise<Object[]>}
    */
    aclOwn() {
        var url = 'folders/' + this.id + '/aclown/';
        return this.session.restClient.fetch(url, 'GET', '', '');
    }

    /**
    Revoca el permiso access a la cuenta account (id).
    Access: fld_create / fld_read / fld_view / fld_admin / doc_create / doc_read / doc_modify /
    doc_delete / doc_admin / vie_create / vie_create_priv / vie_read / vie_modify / vie_admin.
    @returns {Promise}
    */
    aclRevoke(account, access) {
        var url = 'folders/' + this.id + '/acl/' + access + '/revoke/' + account;
        return this.session.restClient.fetch(url, 'DELETE', {}, '');
    }

    /**
    Revoca todos los permisos de la cuenta account (id).
    Si account no se especifica revoca todos los permisos de todas las cuentas.
    @returns {Promise}
    */
    aclRevokeAll(account) {
        var url = 'folders/' + this.id + '/acl/revokeall';
        if (account) {
            url += '/account/' + account;
        }
        return this.session.restClient.fetch(url, 'DELETE', {}, '');
    }

    /**
    Devuelve true si el currentUser tiene el acceso indicado en la carpeta.
    @param {string} access - fld_view / fld_create / fld_read / fld_admin / doc_create / doc_read / doc_modify / doc_delete / doc_admin
    @param {boolean} [explicit] - Si true, no considera herencia
    @returns {Promise<boolean>}
    */
    currentAccess(access, explicit) {
        var inherits = explicit ? false : true;
        var url = `acl/access?accId=&permission=${ access }&objId=${ this.id }&objType=${ Folder.objectType }&inherits=${ inherits }&objParentId=`;
        return this.session.restClient.fetch(url, 'GET', '', '');
    }

    /*
    ancestors() {
        //todo
    }
    */

    /**
    @returns {Application}
    */
    get app() {
        if (!this.#app) {
            this.#app = new Application(this);
        }
        return this.#app;
    }

    /**
    Retorna la lista de eventos asíncronos del folder (cacheada).
    @returns {(Promise<AsyncEvent[]>|Promise<AsyncEvent>)}
    */
    async asyncEvents(id) {
        let me = this;
        if (!me.#asyncEventsArr) {
            let url = 'folders/' + me.id + '/asyncevents';
            let res = await me.session.restClient.fetch(url, 'GET', '', '');
            me.#asyncEventsArr = res.map(el => new AsyncEvent(el, me.session, me));
        }
        if (id !== undefined) {
            return me.#asyncEventsArr.find(ev => ev.id === id);
        }
        return me.#asyncEventsArr;
    }

    /**
    Crea un nuevo async event y lo agrega a la colección.
    Se persiste con folder.save().
    @param {number} [eventType=0] - 0=Timer, 1=Trigger
    @returns {Promise<AsyncEvent>}
    */
    async asyncEventsNew(eventType) {
        let me = this;
        let type = eventType || 0;
        let url = 'folders/' + me.id + '/asyncevents/' + type + '/new';
        let res = await me.session.restClient.fetch(url, 'GET', '', '');
        let evn = new AsyncEvent(res, me.session, me);
        await me.asyncEvents();
        me.#asyncEventsArr.push(evn);
        return evn;
    }

    /*
    get charData() {
        //todo
    }
    set charData(value) {
        //todo
    }
    */

    /*
    get comments() {
        //todo
    }
    set comments(value) {
        //todo
    }
    */

    /*
    copy() {
        //todo
    }
    */

    /*
    get created() {
        //todo
    }
    */

    /*
    currentAccess(access, explicit) {
        //todo
    }
    */

    /*
    delete() {
        //todo
    }
    */

    /*
    descendants() {
        //todo
    }
    */

    get description() {
        return this.#json.Description;
    }

    get descriptionRaw() {
        return this.#json.DescriptionRaw;
    }
    set descriptionRaw(value) {
        this.#json.DescriptionRaw = value;
    }

    /**
    Alias de documents.
    @returns {Promise<Document>}
    */
    doc(document) {
        return this.documents(document);
    }
    
    /**
    Obtiene un documento. document puede ser el id o una formula que devuelva un solo elemento.
    @returns {Promise<Document>}
    */
    documents(document) {
        var me = this;
        return new Promise(async (resolve, reject) => {
            try {
                //todo: lo ideal seria un endpoint folder-scoped por id (folders/{fldId}/documents/{docId})
                //      que valide pertenencia en el server. Falta ese ep.
                // Mientras tanto: si es un doc_id, 1 round-trip (session.doc) + validacion de pertenencia
                // client-side via doc.parentId. Si es una formula, search + fetch (como antes).
                if (!isNaN(parseInt(document))) {
                    let doc;
                    try {
                        doc = await me.session.doc(document);
                    } catch (e) {
                        // Solo es "no encontrado" si el server respondio algo parseable:
                        // RestClient le cuelga doorsException al error cuando pudo leer el
                        // JSON de Doors. Un 504/520 o un fallo de red NO lo traen, y antes
                        // caian en doc=null y se reportaban como "Document not found" --
                        // mensaje falso que manda a buscar permisos o docs borrados cuando
                        // el problema es de infraestructura. Ver fluye-core/tickets/
                        // "261029 - Caida por datacenter Cloudflare US".
                        if (!e || !e.doorsException) { reject(e); return; }
                        doc = null;
                    }

                    if (!doc || (doc.parentId != null && doc.parentId != me.id)) {
                        reject(new Error('Document not found (doc_id = ' + document + ')'));
                    } else {
                        resolve(doc);
                    }
                    return;
                }

                var res = await me.search({ fields: 'doc_id', formula: document });

                if (res.length == 0) {
                    reject(new Error('Document not found (' + document + ')'));
                } else if (res.length > 1) {
                    reject(new Error('Vague expression (' + document + ')'));
                } else {
                    let docId = res[0]['DOC_ID'];
                    resolve(await me.session.doc(docId));
                }

            } catch(err) {
                reject(err);
            }
        });
    }

    documentsCount() {
        //todo
    }

    /**
    Borra multiples documentos. documents puede ser un array de ids o una formula.
    @returns {Promise}
    */
    documentsDelete(documents, purge) {
        if (!isNaN(parseInt(documents)) || Array.isArray(documents)) {
            // id o array de ids
            var url = 'folders/' + this.id + '/documents/?tobin=' + 
                this.session.utils.encUriC(purge == true ? false : true);
            return this.session.restClient.fetch(url, 'DELETE', 
                Array.isArray(documents) ? documents : [documents], 'docIds');

        } else {
            // formula
            // todo: tobin??
            var url = 'folders/' + this.id + '/documents/' + this.session.utils.encUriC(documents);
            return this.session.restClient.fetch(url, 'DELETE', {}, '');
        }
    }

    /**
    Crea un nuevo documento.
    @returns {Promise<Document>}
    */
    async documentsNew() {
        var me = this;
        var url = 'folders/' + me.id + '/documents/new';
        let res = await me.session.restClient.fetch(url, 'GET', '', '');
        await me.session._docRelFields(res);
        res.Attachments = [];
        let doc = new Document(res, me.session, me);
        await doc._dispatchEvent('Document_Open');
        return doc;
    }

    /**
    Retorna los sync events del folder (cacheados).
    Sin argumento retorna un CIMap con los 12 eventos.
    Con argumento (nombre o id) retorna un SyncEvent específico.
    @param {string|number} [event] - Nombre (ej: 'Document_BeforeSave') o ID (1-12)
    @returns {Promise<CIMap<SyncEvent>>|Promise<SyncEvent>}
    */
    async events(event) {
        var me = this;
        if (!me.#syncEventsMap) {
            var url = 'folders/' + me.id + '/syncevents';
            var res = await me.session.restClient.fetch(url, 'GET', '', '');
            me.#syncEventsMap = new CIMap();
            for (var el of res) {
                me.#syncEventsMap.set(el.Name, new SyncEvent(el, me.session, me, 'folder'));
            }
        }
        if (event !== undefined) {
            if (typeof event === 'number') {
                for (var [, ev] of me.#syncEventsMap) {
                    if (ev.id === event) return ev;
                }
                throw new Error('SyncEvent not found: ID ' + event);
            }
            if (me.#syncEventsMap.has(event)) return me.#syncEventsMap.get(event);
            throw new Error('SyncEvent not found: ' + event);
        }
        return me.#syncEventsMap;
    }

    /*
    get externalAttachments() {
        //todo
    }
    set externalAttachments(value) {
        //todo
    }
    */

    async fields(field) {
        var me = this;

        if (field) {
            return (await me.fields()).get(field);

        } else {
            // Devuelve la coleccion
            if (!me.#fieldsMap) {
                let url = 'folders/' + me.id + '/fields';
                let res = await me.session.v8Client.fetch(url, { method: 'GET' });
                var map = new CIMap();
                res.forEach(el => {
                    map.set(el.Name, new Field(el, me));
                });
                me.#fieldsMap = map;
            }
            return me.#fieldsMap;
        }
    }

    /**
    @example
    folder() // Devuelve la lista de carpetas hijas.
    folder(name) // Devuelve la carpeta hija con nombre name.
    @returns {Promise<Folder>}
    */
    async folder(name) {
        let me = this;
        if (name !== undefined) {
            /*
            No la devuelvo de la coleccion xq a veces no vienen todas
            calculo debe ser por el permiso read/view
            */
            let url = 'folders/' + me.id + '/children?foldername=' + me.session.utils.encUriC(name);
            let res = await me.session.restClient.fetch(url, 'GET', '', '');
            return new Folder(res, me.session, me);
        } else {
            // Devuelve la coleccion
            if (!me.#foldersMap) {
                let url = 'folders/' + me.id + '/childrens';
                let res = await me.session.restClient.fetch(url, 'GET', '', '');
                me.#foldersMap = new CIMap();
                for (let el of res) {
                    me.#foldersMap.set(el.Name, new Folder(el, me.session, me));
                }
            }
            return me.#foldersMap;
        }
    }

    /** Alias de folder */
    folders(name) {
        return this.folder(name);
    }
    
    /**
    Crea una nueva subcarpeta.
    @param {number} [folderType=1] - 1=Document, 2=Link
    @param {number} [formId] - FRM_ID del formulario a asignar (solo folderType=1)
    @returns {Promise<Folder>}
    */
    async foldersNew(folderType, formId) {
        var me = this;
        var type = folderType || 1;
        var frm = formId || 0;
        var url = 'folders/new/parentFolderId=' + me.id + '&folderType=' + type + '&formId=' + frm;
        var res = await me.session.restClient.fetch(url, 'GET', '', '');
        me.#foldersMap = undefined;
        return new Folder(res, me.session, me);
    }

    /** Alias de type */
    get folderType() {
        return this.type;
    }

    /**
    Retorna el form relacionado
    @returns {Promise<Form>}
    */
    get form() {
        var me = this;
        if (!me.#form) {
            return (async () => {
                var url = 'forms/' + me.formId;
                let res = await me.session.restClient.fetch(url, 'GET', '', '');
                me.#json.Form = res;
                me.#form = new Form(res, me.session);
                return me.#form;
            })();
        } else {
            return Promise.resolve(me.#form);
        }
    }

    /**
    Retorna el id del form relacionado
    @returns {number}
    */
    get formId() {
        return this.#json.FrmId;
    }

    /*
    get haveDocuments() {
        //todo
    }
    */

    get haveFolders() {
        return this.#json.HaveFolders ? true : false;
    }

    /*
    get haveViews() {
        //todo
    }
    */

    get href() {
        return this.#json.Href;
    }

    get hrefRaw() {
        return this.#json.HrefRaw;
    }
    set hrefRaw(value) {
        this.#json.HrefRaw = value;
    }

    get icon() {
        return this.#json.Icon;
    }

    get iconRaw() {
        return this.#json.IconRaw;
    }
    set iconRaw(value) {
        this.#json.IconRaw = value;
    }

    get iconVector() {
        return this.#json.IconVector;
    }
    set iconVector(value) {
        this.#json.IconVector = value;
    }

    /**
    @returns {number}
    */
    get id() {
        return this.#json.FldId;
    }

    /*
    get isEmpty() {
        //todo
    }
    */

    get isNew() {
        return this.#json.IsNew;
    }

    /**
    @returns {Object[]}
    */
    get logConf() {
        return this.#json.LogConf;
    }
    set logConf(value) {
        this.#json.LogConf = value;
    }

    get modified() {
        return this.session.utils.cDate(this.#json.Modified);
    }

    /**
    Mueve el folder debajo de otra carpeta padre.
    Requiere permisos de administracion (admin o fld_admin) sobre la carpeta.
    @param {number|Folder} dest FLD_ID (o Folder) de la carpeta padre destino
    @returns {Promise<Folder>} el propio folder, actualizado
    */
    async move(dest) {
        var me = this;
        var destId = dest?.id ?? dest;
        var url = 'folders/' + me.id + '/move/' + destId;
        var result = await me.session.restClient.fetch(url, 'POST', '', '');
        if (result) me.#json = result;
        return me;
    }

    /**
    @returns {string}
    */
    get name() {
        return this.#json.Name;
    }
    set name(value) {
        this.#json.Name = value;
    }

    /** Alias de documentsNew */
    newDoc() {
        return this.documentsNew();
    }

    /**
    @returns {number}
    */
    get objectType() {
        return Folder.objectType;
    }

    /**
    Creador del Folder.
    @returns {Promise<User>}
    */
    get owner() {
        var me = this;
        if (!me.#owner) {
            return (async () => {
                var acc = await me.session.directory.accounts(me.ownerId);
                me.#owner = acc.cast2User();
                return me.#owner;
            })();
        } else {
            return Promise.resolve(me.#owner);
        }
    }

    /**
    ACC_ID del creador del Folder.
    @returns {number}
    */
    get ownerId() {
        return this.#json.AccId
    }

    /**
    Retorna la carpeta padre.
    @returns {Promise<Folder>}
    */
    get parent() {
        var me = this;
        return new Promise((resolve, reject) => {
            if (me.#parent) {
                resolve(me.#parent);
            } else {
                if (me.#json.ParentFolder) {
                    me.session.folder(me.#json.ParentFolder).then(
                        res => {
                            me.#parent = res;
                            resolve(res);
                        },
                        reject
                    )
                } else {
                    resolve(null);
                }
            }
        });
    }

    /**
    Retorna el id de la carpeta padre.
    @returns {number}
    */
    get parentId() {
        return this.#json.ParentFolder;
    }

    /*
    path(onlyNames) {
        //todo
    }
    */

    /**
    @example
    properties() // Devuelve la coleccion.
    properties(property) // Devuelve el valor de la property.
    properties(property, value) // Setea el valor de la property.
    @returns {(Properties|Promise<string>)}
    */
    properties(property, value) {
        if (!this.#properties) this.#properties = new Properties(this);
        return this.#properties.set(property, value);
    }

    /**
    Retorna el id de la carpeta raiz de la aplicacion.
    @returns {number}
    */
    get rootFolderId() {
        return this.#json.RootFolderId;
    }

    /**
    Ejecuta un codigo en un contexto elevado.

    options = {
        docId, // Opcional, documento sobre el cual se ejecuta el codigo
        code, // Codigo a ejecutar
        lang, // Lenguaje del codigo (js, vbs) (def js)
        evnId, // Id del evento asincrono de la carpeta, con las credenciales que se usaran
    }
    //todo: permitir q se pase el json del doc, y la sesion elevada
    */
    async runElevated(options) {
        let me = this;

        let opt = Object.assign({
            lang: 'js',
        }, options);
        opt.lang = opt.lang.toLowerCase();

        let evnList = await me.asyncEvents();
        let evn = evnList.find(el => el.id == opt.evnId);
        if (!evn) throw new Error('Async event not found: ' + opt.evnId);

        let elvSession = new Session(me.session.serverUrl);
        await elvSession.logon(evn.login, evn.password, (await me.session.instance).Name);

        try {
            let ret;

            if (opt.lang == 'js') {
                let folder = await elvSession.folder(me.id);
                let doc = opt.docId ? await folder.doc(opt.docId) : undefined;
                
                let pipe = {};
                eval(`pipe.fn = async (dSession, folder, doc) => { ${ opt.code }\n};`);
                ret = await pipe.fn(elvSession, folder, doc);

            } else if (opt.lang == 'vbs') {
                let code = 'Set Folder = dSession.FoldersGetFromId(' + me.id + ')\n';
                if (opt.docId) code += 'Set Document = Folder.Documents(' + opt.docId + ')\nSet Doc = Document\n';
                code += opt.code;
                ret = await elvSession.utils.execVbs(code);
            }

            return ret;

        } catch(err) {
            throw err;
        } finally {
            await elvSession.logoff();
        }
    }

    /**
    Guarda el folder (crear o actualizar).
    Si hay async events nuevos o modificados, los persiste via execVbs.
    @returns {Promise<Folder>}
    */
    async save() {
        var me = this;
        var url, method;
        if (me.#json.IsNew) {
            url = 'folders';
            method = 'PUT';
        } else {
            url = 'folders/' + me.id;
            method = 'POST';
        }
        var result = await me.session.restClient.fetch(url, method, me.#json, 'folder');
        if (result) me.#json = result;

        // Persistir sync events pendientes (via REST)
        if (me.#syncEventsMap) {
            for (var [, ev] of me.#syncEventsMap) {
                if (ev._isDirty) await ev.save();
            }
        }

        // Persistir async events
        if (me.#asyncEventsArr) {
            if (await me.session.doorsVersion >= '008.000.000.025') {
                // REST bulk: manda coleccion sin los deleted, server compara y borra faltantes
                var url = 'folders/' + me.id + '/asyncevents';
                var evArr = me.#asyncEventsArr.filter(ev => !ev._isDeleted).map(ev => ev.toJSON());
                await me.session.restClient.fetch(url, 'POST', evArr, 'asyncEvents');
            } else {
                // execVbs individual (servers viejos)
                var pending = me.#asyncEventsArr.filter(ev => ev._isDeleted ? !ev.isNew : ev._isDirty);
                for (var evn of pending) await evn._persistVbs();
            }
            me.#asyncEventsArr = undefined;
        }

        return me;
    }


    /**
    Busca documentos.
    @example
    search({
        fields, // Lista de campos separados por coma (vacio devuelve todos).
        formula, // Filtro SQL.
        order, // Campos de orden.
        maxDocs, // Cant max de documentos. Def 1000. 0 = sin limite.
        recursive, // Busca tb en carpetas hijas con el mismo form.
        maxTextLen, // Largo max de los campos de texto. Def 100. 0 = sin limite.
        v8, // Utiliza el motor v8 para hacer el search.
    }
    @description
    Filtro RAW (sin parsear). Lo que va entre {{raw}} y {{/raw}} dentro de 'formula' se concatena
    al WHERE tal cual, sin que el parser reemplace los tokens por los campos del form. Sirve para
    subconsultas, que el filtro normal rompe: si escribis `doc_id in (select doc_id from ...)`, el
    parser reescribe el doc_id de adentro a SYS_DOCUMENTS.[DOC_ID] y la subconsulta se vuelve
    correlacionada (filtra mal, sin error). Con el marcador pasa intacto.
      formula: "estado=1 and {{raw}}SYS_DOCUMENTS.DOC_ID in (select x.doc_id from SYS_FIELDS_542 x where x.id_curso in (1,2,3)){{/raw}}"
    Adentro del raw NO se califica nada: los campos van escritos a mano (SYS_FIELDS.CAMPO) y las
    subconsultas con su propio alias. Fuera del marcador, 'formula' se parsea como siempre.
    Soportado por el motor .NET; con v8:true todavia no (ver ticket 261103).
    @returns {Promise<Object[]>}
    */
    search(options) {
        var opt = {
            fields: '',
            formula: '',
            order: '',
            maxDocs: 1000,
            recursive: false,
            maxTextLen: 100,
        };
        Object.assign(opt, options);

        var encUriC = this.session.utils.encUriC;
        var url = 'folders/' + this.id + '/documents';
        var params = 'fields=' + encUriC(opt.fields) + '&formula=' + encUriC(opt.formula) + 
            '&order=' + encUriC(opt.order) + '&maxDocs=' + encUriC(opt.maxDocs) + 
            '&recursive=' + encUriC(opt.recursive) + '&maxDescrLength=' + encUriC(opt.maxTextLen);

        //todo: consultar Session.v8Disabled
        return opt.v8 ? this.session.v8Client.fetch(url, { method: 'GET', params }) :
            this.session.restClient.fetch(url, 'GET', params, '')
    }

    /**
    Busqueda agrupada de documentos.
    @example
    searchGroups({
        groups, // Campos de grupo separados por coma.
        totals: 'count(*) as totals',
        formula, // Filtro SQL.
        order: 'totals desc', // Por defecto se ordena con los mismos campos de group.
        maxDocs, // Cant max de documentos. Def 1000. 0 = sin limite.
        recursive, //
        groupsOrder, //
        totalsOrder, //
        v8, // Utiliza el motor v8 para hacer el search.
    }
    @description
    'formula' admite filtro RAW entre {{raw}} y {{/raw}}: ese tramo va al WHERE sin parsear, para
    subconsultas que el filtro normal rompe. Ver el detalle en search(). Soportado por el motor
    .NET; con v8:true todavia no (ticket 261103).
    @returns {Promise<Object[]>}
    */
    searchGroups(options) {
        var opt = {
            groups: undefined,
            totals: '',
            formula: '',
            order: '',
            maxDocs: 1000,
            recursive: false,
            groupsOrder: '',
            totalsOrder: '',
        }
        Object.assign(opt, options);

        var encUriC = this.session.utils.encUriC;
        var url = 'folders/' + this.id + '/documents/grouped';
        var params = 'groups=' + encUriC(opt.groups) + '&totals=' + encUriC(opt.totals) +
            '&formula=' + encUriC(opt.formula) + '&order=' + encUriC(opt.order) + 
            '&maxDocs=' + encUriC(opt.maxDocs) + '&recursive=' + encUriC(opt.recursive) + 
            '&groupsOrder=' + encUriC(opt.groupsOrder) + '&totalsOrder=' + encUriC(opt.totalsOrder);

        //todo: consultar Session.v8Disabled
        return opt.v8 ? this.session.v8Client.fetch(url, { method: 'GET', params }) :
            this.session.restClient.fetch(url, 'GET', params, '')
    }

    /**
    @returns {Session}
    */
    get session() {
        return this.#session;
    }
    set session(value) {
        this.#session = value;
    }

    /*
    get sourceFolder() {
        //todo
    }
    */

    /*
    get styleScriptActiveCode() {
        //todo
    }
    */

    /*
    get styleScriptDefinition() {
        //todo
    }
    set styleScriptDefinition(value) {
        //todo
    }
    */

    /*
    get system() {
        //todo
    }
    */

    /**
    @returns {Object}
    */
    get tags() {
        if (!this.#json.Tags) this.#json.Tags = {};
        return this.#json.Tags;
    }

    /*
    get target() {
        //todo
    }
    */

    /**
    @returns {string}
    */
    toJSON() {
        return this.#json;
    }

    /**
    @returns {number}
    */
    get type() {
        return this.#json.Type;
    }

    /**
    @example
    userProperties() // Devuelve la coleccion.
    userProperties(property) // Devuelve el valor de la userProperty.
    userProperties(property, value) // Setea el valor de la userProperty.
    @returns {Properties|Promise<string>)}
    */
    userProperties(property, value) {
        if (!this.#userProperties) this.#userProperties = new Properties(this, true);
        return this.#userProperties.set(property, value);
    }

    /**
    @example
    views() // Devuelve la coleccion.
    views(name) // Devuelve la vista name.
    @returns {(Promise<CIMap>|Promise<View>)}
    */
    async views(name) {
        var me = this;
        if (name !== undefined) {
            let res = await me.views();
            if (res.has(name)) {
                return res.get(name);
            } else {
                throw new Error('View not found: ' + name);
            }
        } else {
            if (!me.#viewsMap) {
                var url = 'folders/' + me.id + '/views';
                let res = await me.session.restClient.fetch(url, 'GET', '', '');
                // Ordena
                res.sort(function (a, b) {
                    // Privadas al ult
                    if (!a['Private'] && b['Private']) {
                        return -1;
                    } else if (a['Private'] && !b['Private']) {
                        return 1;
                    } else {
                        var aTitle = a['Description'] ? a['Description'] : a['Name'];
                        var bTitle = b['Description'] ? b['Description'] : b['Name'];
                        if (aTitle.toLowerCase() < bTitle.toLowerCase()) {
                            return -1;
                        } else {
                            return 1;
                        };
                    };
                });

                me.#viewsMap = new CIMap();
                for (var el of res) {
                    me.#viewsMap.set(el.Name, new View(el, me.session, me));
                }
            }
            return me.#viewsMap;
        }
    }

    /** Alias de viewsNew. */
    viewsAdd() {
        return new this.viewsNew();
    }

    /**
    Crea una nueva vista.
    @returns {Promise<View>}
    */
    async viewsNew() {
        var url = 'folders/' + this.id + '/views/new';
        var res = await this.session.restClient.fetch(url, 'GET', '', '');
        this.#viewsMap = undefined;
        return new View(res, this.session, this);
    }
};

/*
todo: terminar
JSON del folder:

AccId: 462
AclInfo: null
AclInherits: false
Actions: [] (0)
Application: ""
AssemblyMetaData: {IsEnabled: false, IsNet: false, Items: []}
Created: "2024-04-25T15:29:45.02Z"
Description: ""
DescriptionRaw: ""
EntityId: 0
Events: [Object, Object, Object, Object, Object, Object, Object, Object, Object] (9)
Fields: [Object, Object, Object, Object, Object, Object, Object, Object, Object, Object, …] (33)
FrmId: 504
Guid: "0a69e91e-3f94-4fa8-8a43-db3d2ffb4db1"
Icon: ""
IconRaw: ""
IsNew: false
Modified: "2024-06-06T15:49:51.29Z"
Name: "gen6"
Owner: null
Properties: [] (0)
ReadOnly: false
StyleScriptDefinition: {Override: false, Inherits: false, Code: "", InheritedCode: null, Fields: [], …}
Tags: null
Url: "/c/form.htm?_id=generic6"
UrlRaw: "[APPVIRTUALROOT]/form.htm?_id=generic6"
UserProperties: [] (0)
*/

export class Form {
    static objectType = 1;
    #json;
    #session;
    #fieldsMap;
    #properties;
    #userProperties;
    #owner;
    #syncEventsMap;

    constructor(form, session) {
        this.#json = form;
        this.#session = session;
    }
    
    acl() {
        var url = 'forms/' + this.guid + '/acl/';
        return this.session.restClient.fetch(url, 'GET', '', '');
    }

    async aclGrant(account, access) {
        var url = 'forms/' + this.guid + '/acl/' + access + '/grant/' + account;
        var result = await this.session.restClient.fetch(url, 'POST', {}, '');
        if (result === false) throw new Error('aclGrant failed: ' + access + ' for account ' + account + ' on form ' + this.id);
        return result;
    }

    async aclRevoke(account, access) {
        var url;
        if (access) {
            url = 'forms/' + this.guid + '/acl/' + access + '/revoke/' + account;
        } else {
            url = 'forms/' + this.guid + '/acl/revokeall/' + account;
        }
        return this.session.restClient.fetch(url, 'DELETE', {}, '');
    }

    async aclRevokeAll() {
        var url = 'forms/' + this.guid + '/acl/revokeall/';
        return this.session.restClient.fetch(url, 'DELETE', {}, '');
    }

    get application() {
        return this.#json.Application;
    }
    set application(value) {
        this.#json.Application = value;
    }

    get created() {
        return this.session.utils.cDate(this.#json.Created);
    }

    async currentAccess(access) {
        var url = 'acl/access?permission=' + encodeURIComponent(access)
            + '&objType=' + Form.objectType
            + '&inherits=false&objId=' + this.id;
        return this.session.restClient.fetch(url, 'GET', '', '');
    }

    get description() {
        return this.#json.Description;
    }
    set description(value) {
        this.#json.Description = value;
    }

    get descriptionRaw() {
        return this.#json.DescriptionRaw;
    }
    set descriptionRaw(value) {
        this.#json.DescriptionRaw = value;
    }

    /**
    Retorna los sync events del form (cacheados).
    Sin argumento retorna un CIMap con los 12 eventos.
    Con argumento (nombre o id) retorna un SyncEvent específico.
    @param {string|number} [event] - Nombre (ej: 'Document_BeforeSave') o ID (1-12)
    @returns {Promise<CIMap<SyncEvent>>|Promise<SyncEvent>}
    */
    async events(event) {
        var me = this;
        if (!me.#syncEventsMap) {
            var url = 'forms/' + me.id + '/syncevents';
            var res = await me.session.restClient.fetch(url, 'GET', '', '');
            me.#syncEventsMap = new CIMap();
            for (var el of res) {
                me.#syncEventsMap.set(el.Name, new SyncEvent(el, me.session, me, 'form'));
            }
        }
        if (event !== undefined) {
            if (typeof event === 'number') {
                for (var [, ev] of me.#syncEventsMap) {
                    if (ev.id === event) return ev;
                }
                throw new Error('SyncEvent not found: ID ' + event);
            }
            if (me.#syncEventsMap.has(event)) return me.#syncEventsMap.get(event);
            throw new Error('SyncEvent not found: ' + event);
        }
        return me.#syncEventsMap;
    }

    fields(field) {
        var me = this;

        if (field) {
            return me.fields().get(field);

        } else {
            // Devuelve la coleccion
            if (!me.#fieldsMap) {
                var map = new CIMap();
                me.#json.Fields.forEach(el => {
                    map.set(el.Name, new Field(el, me));
                });
                me.#fieldsMap = map;
            }
            return me.#fieldsMap;
        }
    }

    get guid() {
        return this.#json.Guid.replaceAll('-', '');
    }
    set guid(value) {
        this.#json.Guid = value;
    }

    get icon() {
        return this.#json.Icon;
    }

    get iconRaw() {
        return this.#json.IconRaw;
    }
    set iconRaw(value) {
        this.#json.IconRaw = value;
    }

    get id() {
        return this.#json.FrmId;
    }

    get isNew() {
        return this.#json.IsNew;
    }

    get modified() {
        return this.session.utils.cDate(this.#json.Modified);
    }

    get name() {
        return this.#json.Name;
    }
    set name(value) {
        this.#json.Name = value;
    }

    get objectType() {
        return Form.objectType;
    }

    get owner() {
        var me = this;
        if (!me.#owner) {
            return (async () => {
                var acc = await me.session.directory.accounts(me.ownerId);
                me.#owner = acc.cast2User();
                return me.#owner;
            })();
        } else {
            return Promise.resolve(me.#owner);
        }
    }

    get ownerId() {
        return this.#json.AccId;
    }

    /**
    @example
    properties() // Devuelve la coleccion.
    properties(property) // Devuelve el valor de la property.
    properties(property, value) // Setea el valor de la property.
    @returns {(Properties|Promise<string>)}
    */
    properties(property, value) {
        if (!this.#properties) this.#properties = new Properties(this);
        return this.#properties.set(property, value);
    }

    get readOnly() {
        return this.#json.ReadOnly;
    }

    async save() {
        var me = this;
        var url, method;
        if (me.isNew) {
            url = 'forms';
            method = 'PUT';
        } else {
            url = 'forms/' + me.id;
            method = 'POST';
        }
        var result = await me.session.restClient.fetch(url, method, me.#json, 'form');
        if (result) me.#json = result;

        // Persistir sync events pendientes
        if (me.#syncEventsMap) {
            for (var [, ev] of me.#syncEventsMap) {
                if (ev._isDirty) await ev.save();
            }
        }

        return me;
    }

    get session() {
        return this.#session;
    }

    get tags() {
        if (!this.#json.Tags) this.#json.Tags = {};
        return this.#json.Tags;
    }

    toJSON() {
        return this.#json;
    }

    get url() {
        return this.#json.Url;
    }
    set url(value) {
        this.#json.Url = value;
    }

    get urlRaw() {
        return this.#json.UrlRaw;
    }
    set urlRaw(value) {
        this.#json.UrlRaw = value;
    }

    /**
    @example
    userProperties() // Devuelve la coleccion.
    userProperties(property) // Devuelve el valor de la userProperty.
    userProperties(property, value) // Setea el valor de la userProperty.
    @returns {(Properties|Promise<string>)}
    */
    userProperties(property, value) {
        if (!this.#userProperties) this.#userProperties = new Properties(this, true);
        return this.#userProperties.set(property, value);
    }
};

export class MasterDatabase {
    #session;
    
    constructor(session) {
        this.#session = session;
    }

    /**
    Ejecuta una consulta a la base de datos.
    @returns {Promise<Object[]>}
    */
    async openRecordset(sql) {
        if (await this.session.doorsVersion >= '009') {
            return this.session.restClient.fetch('masterdb/query', 'POST', { sql }, '');
        } else {
            let me = this;
            await utilsPromise;

            var res = await this.session.utils.execVbs(`
                Set rcs = dSession.MasterDb.OpenRecordset(${ this.session.utils.vbsEncodeString(sql) })
                rcs.Save Response, 1
                rcs.Close
            `);

            var txt = await res.text();
            return parseAdoRecordsetXml(txt, me.session);
        }
    }
    
    /**
    @returns {Session}
    */
    get session() {
        return this.#session;
    }
}

export class Node {
    #session;
    #debug;
    #config;
    
    constructor(session) {
        this.#session = session;
        this.#debug = false;
    }

    /**
    Completa las opciones de code con config (owner, repo, ref y fresh).
    Las opciones no se pisan, solo se completan las que no estan.
    */
    async codeOptions(code) {
        var cfg = await this.config;
        var assDef = this.session.utils.assignDefined;
        assDef(code, cfg, 'owner');
        assDef(code, cfg, 'repo');
        // ref y fresh solo se asigna si es el mismo owner y repo de la config
        let codeOwner = code.owner ? code.owner.toLowerCase() : code.owner;
        let cfgOwner = cfg.owner ? cfg.owner.toLowerCase() : cfg.owner;
        let codeRepo = code.repo ? code.repo.toLowerCase() : code.repo;
        let cfgRepo = cfg.repo ? cfg.repo.toLowerCase() : cfg.repo;
        if (codeOwner == cfgOwner && codeRepo == cfgRepo) {
            assDef(code, cfg, 'ref');
            assDef(code, cfg, 'fresh');
        }
        return code;
    }

    /**
    Levanta la configuracion de node del setting NODE_CONFIG
    Si no esta devuelve con los valores por defecto
    */
    get config() {
        var me = this;

        if (me.#config) {
            return me.#config;

        } else {
            return new Promise(async (resolve, reject) => {
                let cfg = {
                    server: 'https://fluye.ar',
                    debugServer: 'https://nodedev.fluye.ar',
                };

                if (me.session.serverUrl && await me.session.isLogged) {
                    // setting y userSetting: son independientes -> en paralelo (Promise.all preserva
                    // el orden, asi user sigue pisando a global en el merge). Ticket 260628.
                    let [s, us] = await Promise.all([
                        me.session.settings('NODE_CONFIG'),
                        me.session.userSettings('NODE_CONFIG'),
                    ]);
                    parseSetting(cfg, s)
                    parseSetting(cfg, us)
                }

                me.#config = cfg;
                resolve(me.#config);
            });
        }

        function parseSetting(target, setting) {
            try {
                let jsn = JSON.parse(setting);
                target.endpoint = jsn.server;
                try { target.server = origin(jsn.server) } catch(err) {};
                target.debugEndpoint = jsn.debugServer;
                try { target.debugServer = origin(jsn.debugServer) } catch(err) {};
                if (jsn.repo !== undefined) target.repo = jsn.repo;
                if (jsn.ref !== undefined) target.ref = jsn.ref;

            } catch(err) {};
        }

        function origin(value) {
            var url = new me.session.utils.URL(value);
            return url.origin;
        }
    }

    set config(value) {
        this.#config = value;
    }

    get debug() {
        return this.#debug;
    }
    set debug(value) {
        this.#debug = value ? true : false;
    }

    /**
    Ejecuta un codigo node en el servidor de eventos.
    Si se pasa doc, se simulara la ejecucion de un evento sincrono js,
    devolviendo el json del doc con los cambios que haya realizado el codigo.

    @example
    exec({ code: `console.log('Hello world')` });
    o
    exec({
        code: {
            owner, // Opcional, def fluye-ar
            repo, // Opcional, def cdn
            ref, // Opcional, branch o tag. def el main del repo.
            path, // Requerido
            fresh, // Opcional, def false
        },
        payload, // Informacion para el codigo que se va a ejecutar
        apiKey, // Opcional, para hacer la llamada con este apiKey (sino se utiliza authToken o apiKey de la sesion)
        url, // Pasar true para obtener la url, que ejecuta el job con GET
        doc, // Opcional, el id o json de un documento
        folder, // Opcional, el id o json de un folder
        returnFetch, // Opcional, def false. Devuelve el fetch en vez de la respuesta
        server, // Opcional, sobreescribe el server definido en la config
    });
    */
    exec(options) {
        let me = this;
        let utils = me.session.utils;

        return new Promise(async (resolve, reject) => {
            if (typeof(options.code) == 'string') {
                // Vino el codigo
                let execOpts = {
                    code: {
                        repo: 'fluye-lib',
                        path: 'server/evalapi.js',
                    },
                    payload: options,
                };
                resolve(me.exec(execOpts));

            } else {
                let data = {
                    serverUrl: me.session.serverUrl,
                    //events: await me.codeOptions(options.code),
                    doc: options.doc,
                    folder: options.folder,
                    payload: options.payload,
                }

                if (me.session.apiKey || options.apiKey) {
                    data.apiKey = options.apiKey ? options.apiKey : me.session.apiKey;
                } else if (me.session.authToken) {
                    data.authToken = me.session.authToken;
                }

                let code = await me.codeOptions(structuredClone(options.code));
                code.exec = true;
                let srv = options.server ? options.server : await me.server;
                if (srv) code.server = srv;

                let url = me.session.utils.ghCodeUrl(code);

                if (options.url) {
                    url += (url.indexOf('?') >= 0 ? '&' : '?') + 'msg=' + encodeURIComponent(utils.jsonStringify(data));
                    resolve(url);

                } else {
                    let args = {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: utils.jsonStringify(data),
                    };

                    if (options.returnFetch) {
                        resolve(fetch(url, args));
                        
                    } else {
                        let res = await fetch(url, args);

                        if (res.ok) {
                            let buf = new SimpleBuffer(await res.arrayBuffer());
                            try {
                                let json = utils.jsonParse(buf.toString());
                                if (json.__type__) {
                                    resolve(json.__type__ == 'Date' ? new Date(json.__value__) : json.__value__);
                                } else {
                                    resolve(json);
                                }

                            } catch(err) {
                                resolve(buf);
                            }

                        } else {
                            let err;
                            try {
                                let txt = await res.text();
                                let json = JSON.parse(txt);
                                err = utils.deserializeError(json);
                        
                            } catch(e) {
                                err = new Error(res.status + ' (' + res.statusText + ')');
                            }
                            reject(err);
                        }
                    }
                }
            }
        });
    }

    get inNode() {
        return inNode();
    }

    /**
    Devuelve true si la instancia es Fluye (server contiene fluye.ar)
    */
    get isFluye() {
        var me = this;
        return new Promise(async (resolve) => {
            var server = await me.server;
            resolve(server && server.indexOf('fluye.ar') >= 0);
        })
    }

    /**
    Permite llamar un metodo de un modulo mjs del servidor

    @example
    modCall({
        module: {
            owner // Opcional, def fluye-ar
            repo // Opcional, def cdn
            path // Requerido
            fresh // Opcional, def false
        },
        method, // Nombre del metodo
        args, // Argumentos para el metodo. Si el metodo tiene multiples argumentos enviarlos como un array.
        doc, // Opcional, id o json del documento para el seteo de contexto en el server
        folder, // Opcional, id o json del folder para el seteo de contexto en el server
        server, // Opcional, sobreescribe el server definido en la config
    });
    */
    async modCall(options) {
        //todo: soporte para apiKey y url
        let execOpt = {
            code: { repo: 'fluye-lib', path: 'server/modproxy.js' },
            payload: options,
        };
        for (const key of ['doc', 'folder', 'server']) {
            if (options[key]) {
                execOpt[key] = options[key];
                delete options[key];
            }
        }
        return await this.exec(execOpt);
    }

    get server() {
        var me = this;
        return new Promise(async (resolve, reject) => {
            var cfg = await me.config;
            resolve(me.debug ? cfg.debugServer : cfg.server);
        })
    }

    /**
    Devuelve un EventSource suscripto a los eventos del servidor
    https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events

    @example
    const serverEvents = await dSession.node.serverEvents();

    // Recibe eventos de un tipo especifico
    serverEvents.addEventListener('event_type', (ev) => {
        let data = ev.data;
        // procesar ...
    })

    // Recibe eventos sin tipo
    serverEvents.onmessage = (ev) => {
        let data = ev.data;
        // procesar ...
    })
    */
    async serverEvents() {
        let me = this;
        if (typeof(EventSource) == 'function' && typeof(window) == 'object') {
            let ins = (await me.session.instance).Name;
            if (!window.drsServerEvents) {
                let es;
                if (await me.isFluye) {
                    let token = encodeURIComponent(me.session.utils.encrypt(me.session.authToken));
                    let serverUrl = encodeURIComponent(me.session.serverUrl);
                    es = new EventSource(
                        `https://sse.fluye.ar/watch/${encodeURIComponent(ins)}?token=${token}&serverUrl=${serverUrl}`
                    );
                } else {
                    es = new EventSource(await me.server +
                        '/ssevents?ins=' + encodeURIComponent(ins));
                }
                window.drsServerEvents = es;
            }
            return window.drsServerEvents;

        } else {
            throw new Error('serverEvents runs only on client side');
        }
    }

    /**
    Dispara un evento del servidor
    https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events
    
    @example
    dSession.node.serverEventsDispatch({
        type: 'myEvnType',
        data: 'string or object with event info',
    });
    */
    async serverEventsDispatch(options) {
        let me = this;
        let ins = (await me.session.instance).Name;
        if (options.instance == undefined) options.instance = ins;
        if (await me.isFluye) {
            let body = Object.assign({}, options, {
                serverUrl: me.session.serverUrl,
            });
            // Sesiones por apiKey (ej: webhooks server-side) no tienen authToken
            if (me.session.authToken) {
                body.token = me.session.utils.encrypt(me.session.authToken);
            } else if (me.session.apiKey) {
                body.apiKey = me.session.utils.encrypt(me.session.apiKey);
            }
            return await fetch(`https://sse.fluye.ar/push/${encodeURIComponent(options.instance)}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });
        } else {
            return await fetch(await me.server + '/ssevents', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(options),
            });
        }
    }

    /**
    @returns {Session}
    */
    get session() {
        return this.#session;
    }    
}


export class Properties extends CIMap {
    #parent;
    #user;
    #restUrl;
    #loadProm;

    constructor(parent, user) {
        super();
        var me = this;
        this.#parent = parent;
        this.#user = user ? true : false;

        var restArgs = { objType: parent.objectType };

        if (parent instanceof Field) {
            restArgs.objId = parent.parent.id;
            restArgs.objName = parent.name;
        } else {
            restArgs.objId = parent.id;
            restArgs.objName = '';
        }

        if (parent instanceof View) {
            restArgs.objParentId = parent.parent.id;
        } else {
            restArgs.objParentId = '';
        }

        this.#restUrl = (this.user ? 'user' : '') + 'properties?objectId=' + restArgs.objId + 
            '&objectType=' + restArgs.objType + '&objectParentId=' + restArgs.objParentId + 
            '&objectName=' + this.session.utils.encUriC(restArgs.objName);

        this.#loadProm = this.session.restClient.fetch(this.#restUrl, 'GET', '', '');
        this.#loadProm.then(
            res => {
                if (Array.isArray(res)) {
                    res.forEach(el => {
                        var prop = new Property(el, me);
                        super.set(prop.name, prop);
                    })
                }
            },
            err => {
                // No hago nada, queda la coleccion vacia
            }
        )
    }

    delete(key) {
        var me = this;
        return new Promise((resolve, reject) => {
            me.#loadProm.then(
                () => {
                    if (me.has(key)) {
                        var prop = super.get(key);
                        super.delete(key);
                        me.session.restClient.fetch(me.restUrl, 'DELETE', [prop.toJSON()], 'arrProperties')
                            .then(resolve, reject);
                    } else {
                        resolve(false);
                    }
                },
                reject
            )
        });
    }

    get(key) {
        var me = this;
        return new Promise((resolve, reject) => {
            me.#loadProm.then(
                () => { resolve(super.get(key)) },
                reject
            )
        });
    }

    has(key) {
        var me = this;
        return new Promise((resolve, reject) => {
            me.#loadProm.then(
                () => { resolve(super.has(key)) },
                reject
            )
        });
    }

    get parent() {
        return this.#parent;
    }

    get restUrl() {
        return this.#restUrl;
    }

    get session() {
        return this.parent.session;
    }

    set(key, value) {
        var me = this;

        if (key === undefined) {
            return this; // La coleccion

        } else if (value === undefined) {
            // El value
            return new Promise((resolve, reject) => {
                me.get(key).then(
                    prop => {
                        resolve(prop ? prop.value() : undefined);
                    },
                    reject
                );
            });

        } else {
            // Setea
            return new Promise((resolve, reject) => {
                me.#loadProm.then(
                    () => {
                        var prop;
                        if (super.has(key)) {
                            prop = super.get(key);
                        } else {
                            var prop = new Property({ name: key }, me);
                            super.set(key, prop);
                        }
                        prop.value(value).then(resolve, reject);
                    },
                    reject
                )
            });
        }
    }

    get size() {
        var me = this;
        return new Promise((resolve, reject) => {
            me.#loadProm.then(
                () => { resolve(super.size) },
                reject
            )
        });
    }

    get user() {
        return this.#user;
    }
}


export class Property {
    #parent;
    #json;

    constructor(property, parent) {
        this.#json = property;
        this.#parent = parent;
    }

    get created() {
        return this.session.utils.cDate(this.#json.Created);
    }

    get modified() {
        return this.session.utils.cDate(this.#json.Modified);
    }

    get name() {
        return this.#json.Name;
    }

    get parent() {
        return this.#parent;
    }

    get session() {
        return this.parent.session;
    }

    toJSON() {
        return this.#json;
    }

    value(value) {
        if (value === undefined) {
            return this.#json.Value;
        } else {
            var me = this;
            return new Promise((resolve, reject) => {
                if (this.value != value) {
                    this.#json.Value = value;
                    this.session.restClient.fetch(this.parent.restUrl, 'PUT', [this.#json], 'arrProperties')
                        .then(resolve, reject);
                } else {
                    resolve(true);
                }
            })
        }
    }
}


export class Push {
    #session;
    
    constructor(session) {
        this.#session = session;
    }

    register(settings) {
        var url = 'notifications/devices';
        return this.session.restClient.fetch(url, 'POST', settings, 'notificationReceiver');
    }

    // todo dejar esta cdo se cierre el issue 251
    /*
    send(msg) {
        msg.to = Array.isArray(msg.to) ? msg.to : [msg.to];

        var nots = [];

        var notW = {};
        notW.Title = msg.title;
        notW.Body = msg.body;
        if (msg.data) {
            if (!msg.data.guid) msg.data.guid = this.session.utils.getGuid();
            notW.JsonExtraParameters = this.stringifyData(msg.data);
        }

        for (var el of msg.to) {
            var n = {};
            Object.assign(n, notW);
            n.AccId = el;
            //notW.LoginName = 'jorge@cloudy.ar'; // todo: en q casos se usa?
            nots.push(n);
        }

        var url = '/notification';
        return this.session.restClient.fetch(url, 'PUT', nots, 'notificationsW');
    }
    */

    /**
    Envia una notificacion push
    @example
    send({
        to // accId (pueden ser grupos), puede ser un array
        title // Titulo.
        body // Cuerpo.
        data: { // Los datos que quiera agregar, ej:
            doc_id: 555,
            fld_id: 111,
            // (el guid se genera solo)
        }
    }
    @returns {Promise}
    */
    async send(msg) {
        msg.to = Array.isArray(msg.to) ? msg.to : [msg.to];
        // Devuelve el resultado del server (un item por dispositivo de cada destinatario),
        // con Status y Response. Antes no devolvia nada: un envio que fallaba se veia
        // exactamente igual que uno exitoso, y para saberlo habia que ir a mirar
        // SYS_PUSH_NOTIF a mano. Quien quiera chequear, mire que Status sea 2xx.
        var resultados = [];
        for (var el of msg.to) {
            var notW = {};
            notW.to = el;
            notW.title = msg.title;
            notW.body = msg.body;
            if (msg.data) {
                if (!msg.data.guid) msg.data.guid = this.session.utils.getGuid();
                notW.JsonExtraParameters = this.stringifyData(msg.data);
            }

            var url = '/notification';
            var r = await this.session.restClient.fetch(url, 'PUT', notW, 'notificationW');
            if (Array.isArray(r)) resultados.push(...r); else if (r) resultados.push(r);
        }
        return resultados;
    }

    get session() {
        return this.#session;
    }
    
    stringifyData(data) {
        if (typeof(data) == 'string') {
            return data;
        } else {
            return JSON.stringify(data, (key, value) => {
                if (key == '' || typeof(value) == 'string') return value;
                if (typeof(value) == 'number' || typeof(value) == 'boolean') return value.toString();
            });
        }
    }

    /**
    Devuelve el mensaje preseteado del proveedor de notificaciones, para modificarlo
    y despues mandarlo con sendRaw. Equivalente al pushGetMessage de VBS.
    @example
    var tpl = await dSession.push.getMessageTemplate('FCM', {
        title: 'Te asignaron una oportunidad!',
        body: 'Tenes 15 minutos para contactar a Juan Perez',
        data: { doc_id: 555, fld_id: 4196 },
    });
    @param {string} provider Nombre del proveedor configurado. Ej: 'FCM'.
    @param {object} [msg] { title, body, data }
    @returns {Promise<string>} El mensaje en el formato del proveedor.
    */
    getMessageTemplate(provider, msg) {
        msg = msg || {};
        var params = [];
        if (msg.title != null) params.push('title=' + this.session.utils.encUriC(msg.title));
        if (msg.body != null) params.push('body=' + this.session.utils.encUriC(msg.body));
        if (msg.data != null) params.push('extraParams=' + this.session.utils.encUriC(this.stringifyData(msg.data)));

        var url = 'notifications/' + this.session.utils.encUriC(provider) + '/messagetemplate';
        return this.session.restClient.fetch(url, 'GET', params.join('&'), '');
    }

    /**
    Envia una notificacion con el mensaje ya armado en el formato del proveedor.
    Equivalente al pushSendRaw de VBS. Usar cuando hace falta tocar el mensaje
    (ej: el notId de android, que decide si la push nueva pisa a la anterior);
    para un envio comun alcanza con send().
    @example
    var tpl = JSON.parse(await dSession.push.getMessageTemplate('FCM', { title, body, data }));
    tpl.message.android.data.notId = String(docId);
    var res = await dSession.push.sendRaw(accId, tpl);   // res[i].Status por dispositivo
    @param {number|string} to accId del destinatario (puede ser un grupo), o varios separados por coma.
    @param {string|object} message El mensaje raw. Si es objeto se serializa.
    @returns {Promise} Un item por dispositivo, con Status y Response. Chequear que Status sea 2xx.
    */
    sendRaw(to, message) {
        // NotificationRawBaseW tiene un RegistrationId, pero el server lo ignora en este endpoint:
        // sendNotificationRaw() hace GetByLogin(user.Login) y le manda a TODOS los dispositivos del
        // destinatario (NotificationManager.cs). No se expone para no aparentar que filtra.
        var notW = {};
        notW.to = String(to);
        notW.message = typeof(message) == 'string' ? message : JSON.stringify(message);

        var url = 'notification/raw';
        return this.session.restClient.fetch(url, 'PUT', notW, 'notificationRawW');
    }

    /** Alias de unregister. */
    unreg(regType, regId) {
        return this.unregister(regType, regId);
    }

    unregister(regType, regId) {
        var url = 'notifications/devices';
        var params = 'providerType=' + this.session.utils.encUriC(regType) + 
            '&registrationId=' + this.session.utils.encUriC(regId);
        return this.session.restClient.fetch(url, 'DELETE', params, '');
    }
}


export class User extends Account {
    get adfsLogon() {
        return this.toJSON().AdfsLogon;
    }
    set adfsLogon(value) {
        this.toJSON().AdfsLogon = value;
    }

    /**
    Devuelve el avatar del usuario
    @returns {Promise<SimpleBuffer|Blob>} En node SimpleBuffer, en browser Blob
    */
    get avatar() {
        let me = this;
        return new Promise(async (resolve, reject) => {
            try {
                let url = `accounts/${ me.id }/picture`;
                let res = await me.session.v8Client.fetch(url, { raw: true });
                let buf = await res.arrayBuffer();
                if (me.session.node.inNode) {
                    resolve(new SimpleBuffer(buf));
                } else {
                    let type = res.headers.get('Content-type');
                    resolve(new Blob([buf], { type }));
                }

            } catch(err) {
                reject(err);
            }
        });
    }

    get business() {
        return this.toJSON().Business;
    }
    set business(value) {
        this.toJSON().Business = value;
    }

    get canNotChangePwd() {
        return this.toJSON().CanNotChangePwd;
    }
    set canNotChangePwd(value) {
        this.toJSON().CanNotChangePwd = value;
    }

    get changePwdNextLogon() {
        return this.toJSON().ChangePwdNextLogon;
    }
    set changePwdNextLogon(value) {
        this.toJSON().ChangePwdNextLogon = value;
    }

    get disabled() {
        return this.toJSON().Disabled;
    }
    set disabled(value) {
        this.toJSON().Disabled = value;
    }

    get fullName() {
        return this.toJSON().FullName;
    }
    set fullName(value) {
        this.toJSON().FullName = value;
    }

    get doorsLogon() {
        return this.toJSON().DoorsLogon ?? this.toJSON().GestarLogon;
    }
    set doorsLogon(value) {
        // v9 usa DoorsLogon, v8.5 GestarLogon. Escribo las dos: cada server toma
        // la suya e ignora la desconocida (deserializacion ignora miembros ajenos).
        this.toJSON().DoorsLogon = value;
        this.toJSON().GestarLogon = value;
    }

    // Alias historico: el server renombro GestarLogon -> DoorsLogon en v9.
    get gestarLogon() {
        return this.doorsLogon;
    }
    set gestarLogon(value) {
        this.doorsLogon = value;
    }

    get hasApiKey() {
        return this.toJSON().HasApiKey;
    }
    set hasApiKey(value) {
        this.toJSON().HasApiKey = value;
    }

    get language() {
        return this.toJSON().LngId;
    }
    set language(value) {
        this.toJSON().LngId = value;
    }

    get ldapLogon() {
        return this.toJSON().LDAPLogon;
    }
    set ldapLogon(value) {
        this.toJSON().LDAPLogon = value;
    }

    get ldapServer() {
        return this.toJSON().LDAPServer;
    }
    set ldapServer(value) {
        this.toJSON().LDAPServer = value;
    }

    get login() {
        return this.toJSON().Login;
    }
    set login(value) {
        this.toJSON().Login = value;
    }

    get password() {
        return this.toJSON().Password;
    }
    set password(value) {
        this.toJSON().Password = value;
    }

    get phone() {
        return this.toJSON().Phone;
    }
    set phone(value) {
        this.toJSON().Phone = value;
    }

    get pictureProfile() {
        return this.toJSON().PictureProfile;
    }
    set pictureProfile(value) {
        this.toJSON().PictureProfile = value;
    }

    get pwdChanged() {
        return this.toJSON().PwdChanged;
    }
    set pwdChanged(value) {
        this.toJSON().PwdChanged = value;
    }

    get pwdNeverExpires() {
        return this.toJSON().PwdNeverExpires;
    }
    set pwdNeverExpires(value) {
        this.toJSON().PwdNeverExpires = value;
    }

    get theme() {
        return this.toJSON().Theme;
    }
    set theme(value) {
        this.toJSON().Theme = value;
    }

    get timeDiff() {
        return this.toJSON().TimeDiff;
    }
    set timeDiff(value) {
        this.toJSON().TimeDiff = value;
    }

    get winLogon() {
        return this.toJSON().WinLogon;
    }
    set winLogon(value) {
        this.toJSON().WinLogon = value;
    }
}


export class Utilities {
    #session;
    #cache;
    #execapiAcao;
    #execapiAcaoPromise;

    constructor(session) {
        this.#session = session;
        this.#cache = new CIMap();
    }

    /**
    Devuelve el ArrayBuffer de un Blob, Buffer o Uint8Array
    */
    async arrBuffer(value) {
        let ret;
        if (value instanceof Blob) {
            ret = await value.arrayBuffer();
        } else if (typeof(Buffer) != 'undefined' && value instanceof Buffer) {
            //todo: chequear
            ret = value.buffer;
        } else if (value instanceof ArrayBuffer) {
            ret = value;
        } else if (value instanceof Uint8Array) {
            ret = value.buffer;
        } else if (typeof(value) == 'string') {
            let prefix = '__base64__=>';
            if (value.substring(0, prefix.length) == prefix) {
                // decodeBuffer devuelve Buffer (Node) o SimpleBuffer (browser).
                // En Node, Buffer.from usa un pool interno de 8KB → .buffer suele ser mayor
                // que los bytes decodificados. Slice con byteOffset para acotar al contenido real.
                let b = this.decodeBuffer(value);
                ret = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
            } else {
                let txtEnc = typeof(TextEncoder) == 'undefined' ? (await import('util')).TextEncoder : TextEncoder;
                ret = new txtEnc().encode(value).buffer;
            }
        }
        return ret;
    }

    /**
    Asigna la property del objeto source al objeto target, solo si tiene valor.
    Override indica si se sobreescribe la prop en target, o si se asigna
    solo si no esta definida.
    */
    assignDefined(target, source, property, override) {
        if (source && source[property] !== undefined && (target[property] === undefined || override)) {
            target[property] = source[property];
        }
    }

    /**
    Loop asincrono, utilizar cuando dentro del loop tengo llamadas asincronas
    que debo esperar antes de realizar la prox iteracion.
    Si en iterations paso undefined, se repite el loop hasta loop.break()
    La funcion de callback es opcional, puedo hacer await del loop.

    @example
    await asyncLoop(10,
        function (loop) {
            console.log(loop.iteration()); // Nro de iteracion
            setTimeout(function () {
                loop.next(); // Ejecuta la prox iteracion
            }, 0);
            
            //loop.break(); // Finaliza el loop
        },
        function() {
            // Opcional
            console.log('Loop terminado')
        }
    );
    */
    asyncLoop(iterations, loopFunc, callback) {
        return new Promise((resolve, reject) => {
            var index = 0;
            var done = false;
            var loop = {
                next: function() {
                    if (done) return;
            
                    if (iterations === undefined || index < iterations) {
                        index++;
                        loopFunc(loop);
                    } else {
                        done = true;
                        if (callback) callback();
                        resolve(true);
                    }
                },
            
                iteration: function() {
                    return index - 1;
                },
            
                break: function() {
                    done = true;
                    if (callback) callback();
                    resolve(false);
                }
            };
            loop.next();
        });
    }

    base64ToBuffer(value) {
        return this.newSimpleBuffer(Array.from(atob(value), el => { return el.charCodeAt(0) }));
    }

    /**
    Cache de uso gral. El cache se almacena en la instancia del objeto Session,
    y solo trabaja en el ambito de la misma.
    @example
    cache('myKey'); // Obtiene el valor almacenado en el cache, devuelve undefined si no esta o expiró
    cache('myKey', myValue, 60); // Almacena myValue con la clave myKey por 60 segundos.
    cache('myKey', myValue); // Almacena por 300 segs (5 mins), valor por defecto de seconds.
    */
    cache(key, value, seconds) {
        if (value === undefined) {
            // get
            if (this.#cache.has(key) && this.#cache.get(key).expires > Date.now()) {
                //console.log('Cache hit: ' + key);
                return this.#cache.get(key).value;
            }

        } else {
            // set
            this.#cache.set(key, {
                value: value,
                expires: Date.now() + (seconds ? seconds * 1000 : 300000),
            });
        }
    }

    /** Alias de cBoolean */
    cBool(number) {
        return this.cBoolean(number);
    }

    /**
    Convierte a Boolean
    @returns {Boolean}
    */
    cBoolean(value) {
        let v = value;
        if (v === undefined || v === null) return false;
        if (typeof(v) == 'boolean') return v;
        if (typeof(v) == 'string') {
            v = v.trim().toLowerCase();
            return v == 'false' || value == '0' || v == '' ? false : true;
        }
        return Boolean(value);
    }

    /**
    Convierte a Date
    @returns {Date}
    */
    cDate(date, format) {
        let me = this;
        var dt;
        if (date == null || date === undefined) return null;

        if (Object.prototype.toString.call(date) === '[object Date]') {
            dt = date;
        } else if (me.moment.isMoment(date)) {
            dt = date.toDate();
        } else {
            if (this.isIsoDate(date)) {
                dt = new Date(date);
            } else {
                let f = format ? format : 'L LTS';
                dt = me.moment(date, f).toDate(); // moment con locale
                if (isNaN(dt.getTime())) dt = me.moment(date).toDate(); // moment sin format
                if (isNaN(dt.getTime())) dt = new Date(date); // nativo
            }
        }
        if(!isNaN(dt.getTime())) {
            return dt;
        } else {
            return null;
        }
    }

    /** Alias de cNumber */
    cNum(number) {
        return this.cNumber(number);
    }

    /**
    Convierte a number
    @returns {number}
    */
    cNumber(number) {
        var num;
        if (Object.prototype.toString.call(number) === '[object Number]') {
            num = number;
        } else {
            num = this.numeral(number).value();
        }
        return num;
    }

    /** https://github.com/jshttp/content-disposition */
    get contentDisposition() {
        if (!_contentDisposition) throw new Error(utilsNotLoadedErr);
        return _contentDisposition;
    }
    
    /**
    Devuelve el valor de una cookie, solo para la web.
    */
    cookie(name) {
        var cookies = decodeURIComponent(document.cookie).split('; ');
        var key = name + '=';
        var ret;
        cookies.forEach(val => {
            if (val.indexOf(key) === 0) {
                ret = val.substring(key.length);
            }
        })
        return ret;
    }

    /** https://code.google.com/archive/p/crypto-js/ */
    get cryptoJS() {
        if (!_CryptoJS) throw new Error(utilsNotLoadedErr);
        return _CryptoJS;
    }

    /**
    Convierte a buffer un binario en base64 con prefijo
    */
    decodeBuffer(str) {
        let me = this;
        let prefix = '__base64__=>';

        if (typeof str == 'string' && str.substring(0, prefix.length) == prefix) {
            if (me.session.node.inNode) {
                return Buffer.from(atob(str.substring(prefix.length)), 'binary');
            } else {
                // Devuelve un SimpleBuffer
                return me.base64ToBuffer(str.substring(prefix.length));
            }
        } else {
            return str;
        }
    }

    decrypt(pString, pPass) {
        let pwd = pPass === undefined ? '' : pPass;
        return this.cryptoJS.AES.decrypt(pString, pwd).toString(this.cryptoJS.enc.Utf8)
	}

    /**
    Object.assign recursivo
    https://stackoverflow.com/questions/27936772/how-to-deep-merge-instead-of-shallow-merge
    */
    deepAssign(target, ...sources) {
        let me = this;
        if (!sources.length) return target;
        const source = sources.shift();
      
        if (me.isObject(target) && me.isObject(source)) {
            for (const key in source) {
                if (me.isObject(source[key])) {
                    if (!target[key]) Object.assign(target, { [key]: {} });
                    me.deepAssign(target[key], source[key]);
                } else {
                    Object.assign(target, { [key]: source[key] });
                }
            }
        }
        return me.deepAssign(target, ...sources);
    }

    deserializeError(err) {
        if (!_serializeError) throw new Error(utilsNotLoadedErr);
        return _serializeError.deserializeError(err);
    }

    /**
    Convierte un buffer binario a base64 con prefijo
    */
    encodeBuffer(value) {
        let me = this;
        let prefix = '__base64__=>';
        let cls = value && value.constructor ? value.constructor.name : undefined;

        if (cls == 'SimpleBuffer') {
            return prefix + value.toString('base64');

        } else if (cls == 'Uint8Array') {
            return prefix + me.newSimpleBuffer(value.buffer).toString('base64');

        } else if (cls == 'ArrayBuffer') {
            return prefix + me.newSimpleBuffer(value).toString('base64');

        } else {
            //todo: Falta Buffer de node
            return value;
        }
    }

    encrypt(pString, pPass) {
        let pwd = pPass === undefined ? '' : pPass;
        return this.cryptoJS.AES.encrypt(pString, pwd).toString();
    }

    /**
    Hace un encodeURIComponent, devolviendo '' si value es null o undefined.
    @returns {string}
    */
    encUriC(value) {
        return (value == null || value === undefined) ? '' : encodeURIComponent(value);
    }

    /** Devuelve el mensaje de un objeto err */
    errMsg(err) {
        if (typeof(err) == 'string') {
            return err;
        } else if (typeof(err) == 'object') {
            if (err instanceof Error) {
                return err.constructor.name + (err.message ? ': ' + err.message : '');
            } else if (err.constructor.name == 'SQLError') {
                return 'SQLError {code: ' + err.code + ', message: \'' + err.message + '\'}';
            } else if (err.ExceptionMessage) {
                // error de Doors
                return err.ExceptionMessage;            
            } else if (err.xhr) {
                return 'XHRError (readyState: ' + err.xhr.readyState 
                    + ', status: ' + err.xhr.status + ' - ' + err.xhr.statusText + ')';
            }
        }
        return JSON.stringify(err);
    }

    /**
    Hace una peticion de prueba a execapi.asp para determinar si hay agregar
    el header Access-Control-Allow-Origin. Esto es porque si el server lo esta
    haciendo y la execapi lo agrega de nuevo da el error
    Access-Control-Allow-Origin cannot contain more than one origin.
    */
    get execapiAcao() {
        if (this.#execapiAcao !== undefined) {
            return Promise.resolve(this.#execapiAcao);
        }
        if (this.#execapiAcaoPromise) {
            // Test ya en curso: todos los callers concurrentes comparten la misma promesa
            return this.#execapiAcaoPromise;
        }
        var me = this;
        this.#execapiAcaoPromise = (async () => {
            // Peticion de prueba sin ACAO
            var data = 'AuthToken=' + encodeURIComponent(me.session.authToken) +
                '&code=' + encodeURIComponent('Response.Write "OK"');
            try {
                await fetch(me.session.serverUrl.replace('/restful', '/c/execapi.asp'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
                    body: data,
                });
                me.#execapiAcao = 0;
            } catch(err) {
                me.#execapiAcao = 1;
            }
            return me.#execapiAcao;
        })();
        return this.#execapiAcaoPromise;
    }

    async execNode(options) {
        console.log('Metodo deprecado, usar dSession.node.exec');
        return this.session.node.exec(options);
    }

    /**
    Ejecuta un codigo vbs via execapi.asp.
    payload es un objeto con pares clave-valor que se agregan al body
    */
    async execVbs(code, payload) {
        if (!this.session.authToken) throw new Error('authToken is required');

        var data = 'AuthToken=' + encodeURIComponent(this.session.authToken) +
            '&code=' + encodeURIComponent(code) +
            '&addACAO=' + encodeURIComponent(await this.execapiAcao);
        
        if (payload) {
            for (let key of Object.keys(payload)) {
                data += '&' + key + '=' + encodeURIComponent(payload[key]);
            }
        }
    
        var res = await fetch(this.session.serverUrl.replace('/restful', '/c/execapi.asp'), {
            method: 'POST',
            cache: 'no-cache',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
            },
            body: data,
        })
    
        if (!res.ok) {
            var txt = await res.text();
            var err;
            try {
                var js = JSON.parse(txt);
                err = new Error();
                err.name = js.source;
                err.message = js.description + ' at line ' + js.line + '\n' + js.code;
                err.lineNumber = js.line;
            } catch (e) {
                console.error(e);
                err = new Error(txt);
            }
            throw err;
    
        } else {
            return res;
        }
    }

    /** https://github.com/NaturalIntelligence/fast-xml-parser */
    get fastXmlParser() {
        if (!_fastXmlParser) throw new Error(utilsNotLoadedErr);
        return _fastXmlParser;
    }

    /*
    Convierte un nro de bytes en un texto con la unidad conveniente
    */
    fileSize(size) {
        var cutoff, i, selectedSize, selectedUnit;
        var units = ['Tb', 'Gb', 'Mb', 'Kb', 'b'];

        for (i = 0; i < units.length; i++) {
            cutoff = Math.pow(1024, 4 - i);
            if (size + 1 >= cutoff) {
                selectedSize = size / cutoff;
                selectedUnit = units[i];
                break;
            }
        }
        selectedSize = Math.round(10 * selectedSize) / 10;
        return selectedSize + ' ' + selectedUnit;
    };

    // Devuelve una property de un objeto (Case Insensitive)
    findProp(obj, prop) {
        var keys = Object.keys(obj);
        for (var i = 0; i < keys.length; i++) {
            if (keys[i].toLowerCase() == prop.toLowerCase()) {
                return obj[keys[i]];
            }
        }
    }

    getGuid() {
        var uuid = '', i, random;
        for (i = 0; i < 32; i++) {
            random = Math.random() * 16 | 0;
    
            if (i == 8 || i == 12 || i == 16 || i == 20) {
                uuid += '-';
            }
            uuid += (i == 12 ? 4 : (i == 16 ? (random & 3 | 8) : random)).toString(16);
        }
        return uuid;
    }

    /**
    Devuelve la url de un codigo Github

    @example
    ghCodeUrl({
        owner, // def fluye-ar
        repo, // nombre del repo
        path, // Ruta al archivo, no poner el slash inicial
        ref, // Branch / tag
        fresh, // Actualiza el cache
        exec, // Boolean, indica si es para ejecutar (ghx)
        server // Opcional, def https://cdn.fluye.ar, https://node.cloudycrm.net para exec
    }
    */
    ghCodeUrl(options) {
        let opt = { ...options };
        opt.owner = opt.owner || 'fluye-ar';

        /*
        Puedo especificar el ref y fresh de los scripts en el localStorage, en un item asi:
            scripts = [{ "repo": "myRepo", "path": "myScript.js", "ref": "myBranchOrTag", "fresh": "true" }, { "repo": ... }]
        */
        if (typeof(window) == 'object' && window.localStorage && opt.repo && opt.path) {
            try {
                var lsScripts = JSON.parse(window.localStorage.getItem('scripts'));
                if (Array.isArray(lsScripts)) {
                    var scr = lsScripts.find(el => (el.owner || '') == (opt.owner || '') && (el.repo || '').toLowerCase() == (opt.repo || '').toLowerCase() && el.path == opt.path);
                    if (scr) {
                        opt.ref = scr.ref;
                        opt.fresh = scr.fresh;
                        console.log('ghCodeUrl localStorage hit', scr)
                    }
                };
            } catch (e) {
                // Nothing to do
            };
        }

        let url;

        if (opt.exec) {
            url = (opt.server || 'https://fluye.ar');
            url += url.indexOf('fluye.ar') >= 0 ? '/api/ghx' : '/ghx';
        } else {
            url = (opt.server || 'https://cdn.fluye.ar') + '/gh';
        }
        url += `/${ opt.owner }/${ opt.repo }`;
        url += opt.ref ? `@${ opt.ref }` : '';
        while(opt.path.substring(0, 1) == '/') opt.path = opt.path.slice(1);
        url += '/' + opt.path;
        if (opt.fresh == true || opt.fresh == 1) url += '?_fresh=1';

        return url;
    }

    /** Alias de htmlEncode */
    htmlEnc(text, options) {
        return this.htmlEncode(text, options);
    }

    /**
    options se usa solo en node. Ver detalle: https://github.com/mdevils/html-entities
    */
    htmlEncode(text, options) {
        if (this.session.node.inNode) {
            return this.htmlEntities.encode(text, options);

        } else {
            // todo: conviene hacerlo con htmlEntities?
            var sp = document.createElement('span');
            sp.textContent = text;
            return sp.innerHTML;
        }
    }

    /** https://github.com/mdevils/html-entities */
    get htmlEntities() {
        if (!_htmlEntities) throw new Error(utilsNotLoadedErr);
        return _htmlEntities;
    }

    /**
    Importa un modulo.
    Se puede usar desde el cliente o el servidor.
    module puede ser un string, o un objeto para códigos del repo.
    @example
    // server
    let mod = await dSession.utils.import('fast-xml-parser');
    // client
    let mod = await dSession.utils.import('https://cdn.jsdelivr.net/npm/fast-xml-parser/+esm');
    // repo
    let mod = await dSession.utils.import({ repo: 'Global', path: 'workflow.mjs' });
    */
    async import(module) {
        let me = this;

        await utilsPromise;

        let ret;
        if (typeof(module) == 'object') {
            if (platform == 'Ev8') {
                if (!module.owner) module.owner = 'fluye-ar';
                ret = await _mainlib.gitImport(module);
            } else if (platform == 'fluyeV8') {
                ret = await globalThis.fluye.gitImport(module);
            } else {
                ret = await import(me.ghCodeUrl(module));
            }
        } else {
            ret = await import(module);
        }

        if (ret.default) ret = ret.default;
        return ret;
    }

    inNode() {
        console.log('Metodo deprecado, usar dSession.node.inNode');
        return this.session.node.inNode();
    }

    /** Devuelve true si es un string con formato fecha ISO8601 valido */
    isIsoDate(str) {
        if (!/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z/.test(str) 
            && !/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z/.test(str)) return false;
        const d = new Date(str); 
        return d instanceof Date && !isNaN(d.getTime())
            && d.toISOString().substring(0, 19) === str.substring(0, 19); // Corto los ms xq el search no los trae
    }

    /** Retorna true si value es un objeto puro {} */
    isObject(value) {
        return (value && value.constructor && value.constructor.name == 'Object');
    }

    /** Devuelve la fecha en formato YYYY-MM-DD */
    isoDate(date) {
        var dt = this.cDate(date);
        if (dt) {
            return dt.getFullYear() + '-' + this.lZeros(dt.getMonth() + 1, 2) + '-' +
                this.lZeros(dt.getDate(), 2);
        } else {
            return null;
        }
    }

    /** Devuelve la hora en formato HH:MM:SS */
    isoTime(date, seconds) {
        var dt = this.cDate(date);
        if (dt) {
            return this.lZeros(dt.getHours(), 2) + ':' + this.lZeros(dt.getMinutes(), 2) +
                (seconds ? ':' + this.lZeros(dt.getSeconds(), 2) : '');
        } else {
            return null;
        }
    }    

    /**
    Recorre el json y convierte a buffer los binarios en base64
    */
    jsonBuffers(json) {
        var me = this;

        for (var key in json) {
            if (typeof json[key] == 'object' && json[key] !== null)
                me.jsonBuffers(json[key]);
            else if (typeof json[key] == 'string') {
                json[key] = me.decodeBuffer(json[key]);
            }
        }
    }

    /**
    Parse con soporte para buffers binarios en base64 y funciones
    */
    jsonParse(value) {
        var me = this;
        let fnPrefix = '__function__=>';

        return JSON.parse(value, (key, val) => {
            if (typeof val == 'string') {
                if (val.substring(0, fnPrefix.length) == fnPrefix) {
                    let fn;
                    eval('fn = ' + val.substring(fnPrefix.length));
                    return fn;
                } else {
                    return me.decodeBuffer(val);
                }
            } else {
                return val;
            }
        });
    }

    /**
    Replacer para JSON.stringify que incluye el path.
    @example
    // Incluye solo algunas propiedades raiz completas
    JSON.stringify(myObject, dSession.utils.jsonReplacerWithPath(function (key, value, path) {
        let rootProps = ['prop1', 'prop2', ...];
        let root = path.split('.')[0];
        if (path == '' || rootProps.indexOf(root) >= 0) return value;
    }))
    */
    jsonReplacerWithPath(replacer) {
        let m = new Map();
      
        return function(key, value) {
            let path = m.get(this) + (Array.isArray(this) ? `[${key}]` : '.' + key); 
            if (value === Object(value)) m.set(value, path);  
            return replacer.call(this, key, value, path.replace(/undefined\.\.?/,''));
        }
    }
    
    /**
    Stringify con soporte para buffers binarios (los pasa a base64) y funciones
    */
    jsonStringify(value) {
        let me = this;
        let fnPrefix = '__function__=>';

        return JSON.stringify(value, (key, val) => {
            if (typeof(val) == 'function') {
                return fnPrefix + val.toString();
            } else {
                return me.encodeBuffer(val);
            }
        });
    }

    async load() {
        await utilsPromise;
    }

    /** Completa con ceros a la izquierda */
    lZeros(string, length) {
        return ('0'.repeat(length) + string).slice(-length);
    }

    /**
    Devuelve el MIME type de un archivo según su extensión.
    @param {string} filename
    @returns {string}
    */
    mimeType(filename) {
        const ext = (filename || '').split('.').pop()?.toLowerCase();
        if (!ext || ext === filename?.toLowerCase()) return 'application/octet-stream';

        const types = {
            'jpg': 'image/jpeg', 'jpeg': 'image/jpeg', 'png': 'image/png',
            'gif': 'image/gif', 'webp': 'image/webp', 'svg': 'image/svg+xml',
            'bmp': 'image/bmp', 'ico': 'image/x-icon',

            'mp3': 'audio/mpeg', 'wav': 'audio/wav', 'ogg': 'audio/ogg',
            'm4a': 'audio/mp4', 'flac': 'audio/flac', 'webm': 'audio/webm',

            'mp4': 'video/mp4', 'avi': 'video/x-msvideo',
            'mov': 'video/quicktime', 'wmv': 'video/x-ms-wmv',

            'pdf': 'application/pdf', 'csv': 'text/csv',
            'txt': 'text/plain', 'html': 'text/html', 'css': 'text/css',
            'js': 'text/javascript', 'json': 'application/json',
            'xml': 'application/xml',

            'zip': 'application/zip', 'rar': 'application/vnd.rar',
            '7z': 'application/x-7z-compressed',

            'doc': 'application/msword',
            'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'xls': 'application/vnd.ms-excel',
            'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'ppt': 'application/vnd.ms-powerpoint',
            'pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        };

        return types[ext] || 'application/octet-stream';
    }

    /** https://momentjs.com/docs/ */
    get moment() {
        if (!_moment) throw new Error(utilsNotLoadedErr);
        return _moment;
    }

    /**
    @returns {CIMap}
    */
    newCIMap() {
        return new CIMap();
    }

    /**
    BW compat
    @returns {CIMap}
    */
    newDoorsMap() {
        return new CIMap();
    }

    newErr(err) {
        console.warn('Metodo deprecado');

        var e;
        if (err instanceof Error) {
            e = err;
        } else {
            e = new Error(this.errMsg(err));
        }
        return e;
    }

    /**
    @returns {Session}
    */
    newSession() {
        let constructor = this.session.constructor.name == 'AppSession'
            ? Object.getPrototypeOf(this.session.constructor)
            : this.session.constructor;
        return new constructor(...arguments);
    }

    /**
    @returns {SimpleBuffer}
    */
    newSimpleBuffer() {
        return new SimpleBuffer(...arguments);
    }

    /** http://numeraljs.com/ */
    get numeral() {
        if (!_numeral) throw new Error(utilsNotLoadedErr);
        return _numeral;
    }

    /** Devuelve una property de un objeto (Case Insensitive) */
    objPropCI(obj, prop) {
        var keys = Object.keys(obj);
        for (var i = 0; i < keys.length; i++) {
            if (keys[i].toLowerCase() == prop.toLowerCase()) {
                return obj[keys[i]];
            }
        }
    }

    /**
    Parsea un header Content-Disposition 
    https://github.com/jshttp/content-disposition
    */
    parseContentDisposition(contentDisposition) {
        let me = this;
        let cd = contentDisposition;
        // Si tiene ; al ult lo saco
        if (cd.substring(cd.length - 1) == ';') cd = cd.slice(0, -1);
        return me.contentDisposition.parse(cd);
    }

    /** https://github.com/sindresorhus/serialize-error */
    serializeError(err) {
        if (!_serializeError) throw new Error(utilsNotLoadedErr);
        return _serializeError.serializeError(err);
    }

    /**
    Devuelve la fecha del server
    options:
        'app': La fecha del servidor de aplicaciones
        'db': La fecha del servidor de base de datos
        'earliest' (def): La menor de las 2
        'latest': La mayor de las 2
    */
    async serverDate(options) {
        let me = this;
        let appDate, dbDate;
        let opt = options === undefined ? 'earliest' : options.toLowerCase();

        if (opt != 'db') {
            let appRes = await me.execVbs('Response.Write dSession.Xml.XmlEncode(Now, 2)');
            appDate = me.xmlDec(await appRes.text(), 2);
        }
        if (opt != 'app') {
            let dbRes = await me.session.db.openRecordset('select getdate() dt')
            dbDate = me.cDate(dbRes[0]['dt']);
        }

        if (opt == 'app') {
            return appDate;
        } else if (opt == 'db') {
            return dbDate;
        } else if (opt == 'earliest') {
            return appDate < dbDate ? appDate : dbDate;
        } else if (opt == 'latest') {
            return appDate > dbDate ? appDate : dbDate;
        } else {
            throw new Error('Unknown option: ' + opt);
        }
    }

    /**
    @returns {Session}
    */
    get session() {
        return this.#session;
    }

    get timeZone() {
        var ret = '';
        // 260724: offset del server (serverTimeZone), NO del browser, para interpretar
        // el naive-as-server con su tz real en xmlDecode.
        var dif = -this.moment.tz(serverTimeZone).utcOffset();
        if (dif == 0) {
            return 'Z';
        } else if (dif > 0) {
            ret += '-';
        } else {
            ret += '+';
        }
        
        dif = Math.abs(dif);
        var h = parseInt(dif / 60);
        ret += this.lZeros(h, 2) + ':' + this.lZeros(dif - (h * 60), 2);
    
        return ret;	
    }

    get URL() {
        return _URL;
    }

    /**
    Retorna la fecha actual sin hora, para asignar a un campo.
    Es equivalente al Date de vbs.
    @example
    doc.fields('DIA').value = dSession.utils.today();
    */
    today() {
        //todo: el timeDiff no deberia estar hardcode
        //todo: lo dejo en 0 pero no tengo claro tema timediff
        return new Date(new Date().setHours(0, 0, 0, 0));
        //return new Date((new Date()).setHours(-3, 0, 0, 0));
    }

    /**
    Encodea un string de vbs agregando las comillas dobles al comienzo y final
    y escapando comillas dobles, \r y \n
    @returns {string}
    */
    vbsEncodeString(text) {
        let ret = text;
        ret = ret.replaceAll('"', '""');
        ret = ret.replaceAll('\r\n', '" & vbCrLf & "');
        ret = ret.replaceAll('\r', '" & vbCr & "');
        ret = ret.replaceAll('\n', '" & vbLf & "');
        ret = '"' + ret + '"';
        if (ret.substring(0, 5) == '"" & ') ret = ret.substring(5);
        if (ret.substring(ret.length - 5) == ' & ""') ret = ret.substring(0, ret.length - 5);
        return ret;
    }

    /** Alias de xmlDecode */
    xmlDec(value, type) {
        return this.xmlDecode(value, type);
    }

    xmlDecode(value, type) {
        var val;

        if (type == 1) {
            return value;

        } else if (type == 2) {
            return this.cDate(new Date(value.replace(' ', 'T') + this.timeZone));

        } else if (type == 3) {
            val = parseFloat(value);
            return isNaN(val) ? null : value;

        } else {
            throw new Error('Unknown type: ' + type);
        }
    }

    /** Alias de xmlEncode */
    xmlEnc(value, type) {
        return this.xmlEncode(value, type);
    }

    xmlEncode(value, type) {
        var val;

        if (type == 1) {
            return value ? value : '';

        } else if (type == 2) {
            val = this.isoDate(value);
            return val ? val + ' ' + this.isoTime(value, true) : '';

        } else if (type == 3) {
            val = this.cNum(value);
            return val ? val.toString() : '';

        } else {
             new Error('Unknown type: ' + type);
        }
    }

    /**
    options: https://github.com/NaturalIntelligence/fast-xml-parser/blob/HEAD/docs/v4/2.XMLparseOptions.md
    */
    xmlParser(options) {
        return new this.fastXmlParser.XMLParser(options);
    }
}


/**
Representa un async event de un folder (timer o trigger).
@example
const events = await folder.asyncEvents();
const evn = events[0];
console.log(evn.code, evn.type, evn.disabled);

// Crear nuevo
const newEvn = await folder.asyncEventsNew(0); // 0=Timer, 1=Trigger
newEvn.code = 'código';
newEvn.login = 'admin';
await folder.save(); // Bulk POST: manda toda la coleccion, server compara y borra faltantes
*/
export class AsyncEvent {
    #json;
    #session;
    #parent;
    #dirty;
    #deleted;

    constructor(asyncEvent, session, parent) {
        this.#json = asyncEvent;
        this.#session = session;
        this.#parent = parent;
        this.#dirty = false;
        this.#deleted = false;
    }

    /**
    Si el evento tiene cambios pendientes de guardar.
    @returns {boolean}
    */
    get _isDirty() {
        return this.#dirty || this.isNew;
    }

    /**
    Si el evento está marcado para borrar.
    @returns {boolean}
    */
    get _isDeleted() {
        return this.#deleted;
    }

    /**
    Marca el evento para eliminación. Se persiste con folder.save().
    */
    remove() { this.#deleted = true; }

    /**
    Alias de remove().
    */
    delete() { this.#deleted = true; }

    /**
    Clase COM (solo si isCom=true).
    @returns {string}
    */
    get class_() {
        return this.#json.Class;
    }
    set class_(value) {
        this.#json.Class = value;
        this.#dirty = true;
    }

    /**
    Código del evento.
    @returns {string}
    */
    get code() {
        return this.#json.Code;
    }
    set code(value) {
        this.#json.Code = value;
        this.#dirty = true;
    }

    /**
    Timeout del código en segundos.
    @returns {number}
    */
    get codeTimeOut() {
        return this.#json.CodeTimeOut;
    }
    set codeTimeOut(value) {
        this.#json.CodeTimeOut = value;
        this.#dirty = true;
    }

    /**
    Tipo de código (ej: 'vbscript').
    @returns {string}
    */
    get codeType() {
        return this.#json.CodeType;
    }
    set codeType(value) {
        this.#json.CodeType = value;
        this.#dirty = true;
    }

    /**
    Fecha de creación.
    @returns {string}
    */
    get created() {
        return this.#json.Created;
    }

    /**
    Si el evento está deshabilitado.
    @returns {boolean}
    */
    get disabled() {
        return this.#json.Disabled;
    }
    set disabled(value) {
        this.#json.Disabled = value;
        this.#dirty = true;
    }

    /**
    ID del folder al que pertenece.
    @returns {number}
    */
    get fldId() {
        return this.#json.FldId;
    }

    /**
    Si el evento tiene código.
    @returns {boolean}
    */
    get hasCode() {
        return this.#json.HasCode ?? (this.#json.Code?.length > 0);
    }

    /**
    ID del async event (EvnId).
    @returns {number}
    */
    get id() {
        return this.#json.EvnId;
    }

    /**
    Si usa componente COM.
    @returns {boolean}
    */
    get isCom() {
        return this.#json.IsCom;
    }
    set isCom(value) {
        this.#json.IsCom = value;
        this.#dirty = true;
    }

    /**
    Si es nuevo (no guardado).
    @returns {boolean}
    */
    get isNew() {
        return this.#json.IsNew;
    }

    /**
    Login de ejecución.
    @returns {string}
    */
    get login() {
        return this.#json.Login;
    }
    set login(value) {
        this.#json.Login = value;
        this.#dirty = true;
    }

    /**
    Método COM (solo si isCom=true).
    @returns {string}
    */
    get method() {
        return this.#json.Method;
    }
    set method(value) {
        this.#json.Method = value;
        this.#dirty = true;
    }

    /**
    Fecha de última modificación.
    @returns {string}
    */
    get modified() {
        return this.#json.Modified;
    }

    /**
    Referencia al folder padre.
    @returns {Folder}
    */
    get parent() {
        return this.#parent;
    }

    /**
    Password de ejecución.
    @returns {string}
    */
    get password() {
        return this.#json.Password;
    }
    set password(value) {
        this.#json.Password = value;
        this.#dirty = true;
    }

    /**
    Si aplica a subcarpetas (solo triggers).
    @returns {boolean}
    */
    get recursive() {
        return this.#json.Recursive;
    }
    set recursive(value) {
        this.#json.Recursive = value;
        this.#dirty = true;
    }

    /**
    Persiste o elimina el async event via execVbs (COM). Para servers < 8.0.0.24.
    @private
    */
    async _persistVbs() {
        var me = this;
        var vbs = me.#session.utils.vbsEncodeString;
        var lines = [];
        lines.push('Set fld = dSession.FoldersGetFromId(' + me.#parent.id + ')');

        if (me.#deleted) {
            lines.push('fld.AsyncEvents.Remove "ID=' + me.id + '"');
        } else if (me.isNew) {
            lines.push('Set evn = fld.AsyncEvents.Add');
            lines.push('evn.EventType = ' + me.type);
            me._pushVbsProps(lines, vbs);
        } else {
            lines.push('Set evn = fld.AsyncEvents("ID=' + me.id + '")');
            me._pushVbsProps(lines, vbs);
        }

        lines.push('fld.Save');
        await me.#session.utils.execVbs(lines.join('\n'));
        me.#dirty = false;
    }

    /** @private */
    _pushVbsProps(lines, vbs) {
        var me = this;
        if (me.login) lines.push('evn.Login = ' + vbs(me.login));
        if (me.password) lines.push('evn.Password = ' + vbs(me.password));
        lines.push('evn.Disabled = ' + (me.disabled ? 'True' : 'False'));

        if (me.isCom) {
            lines.push('evn.IsCom = True');
            if (me.class_) lines.push('evn.Class = ' + vbs(me.class_));
            if (me.method) lines.push('evn.Method = ' + vbs(me.method));
        } else {
            lines.push('evn.IsCom = False');
            if (me.code) {
                lines.push('Set sb = dSession.ConstructNewStringBuilder');
                var codeLines = me.code.split('\n');
                for (var i = 0; i < codeLines.length; i++) {
                    var clean = codeLines[i].replace(/\r$/, '');
                    lines.push('sb.Append ' + vbs(clean) + (i < codeLines.length - 1 ? ' & vbCrLf' : ''));
                }
                lines.push('evn.Code = sb.ToString');
            }
            if (me.codeTimeOut) lines.push('evn.CodeTimeout = ' + me.codeTimeOut);
        }

        if (me.type === 0) {
            if (me.timerMode !== undefined) lines.push('evn.TimerMode = ' + me.timerMode);
            if (me.timerFrequence !== undefined) lines.push('evn.TimerFrequence = ' + vbs(me.timerFrequence || ''));
            if (me.timerTime) lines.push('evn.TimerTime = ' + vbs(me.timerTime));
        } else {
            if (me.triggerEvent !== undefined && me.triggerEvent !== null) lines.push('evn.TriggerEvent = ' + me.triggerEvent);
            if (me.triggerPropertyName) lines.push('evn.TriggerPropertyName = ' + vbs(me.triggerPropertyName));
            lines.push('evn.Recursive = ' + (me.recursive ? 'True' : 'False'));
        }
    }

    /**
    @returns {Session}
    */
    get session() {
        return this.#session;
    }

    /**
    Tags del evento.
    @returns {Object}
    */
    get tags() {
        return this.#json.Tags;
    }

    /**
    Frecuencia del timer (solo type=0).
    @returns {string}
    */
    get timerFrequence() {
        return this.#json.TimerFrecuence;
    }
    set timerFrequence(value) {
        this.#json.TimerFrecuence = value;
        this.#dirty = true;
    }

    /**
    Modo del timer (solo type=0).
    @returns {number}
    */
    get timerMode() {
        return this.#json.TimerMode;
    }
    set timerMode(value) {
        this.#json.TimerMode = value;
        this.#dirty = true;
    }

    /**
    Próxima ejecución del timer (solo type=0).
    @returns {string}
    */
    get timerNextRun() {
        return this.#json.TimerNextRun;
    }
    set timerNextRun(value) {
        this.#json.TimerNextRun = value;
        this.#dirty = true;
    }

    /**
    Hora del timer (solo type=0). Formato "HH:MM:SS".
    @returns {string}
    */
    get timerTime() {
        return this.#json.TimerTime;
    }
    set timerTime(value) {
        this.#json.TimerTime = value;
        this.#dirty = true;
    }

    /**
    @returns {Object}
    */
    toJSON() {
        return this.#json;
    }

    /**
    Evento trigger (solo type=1).
    @returns {number}
    */
    get triggerEvent() {
        return this.#json.TriggerEvent;
    }
    set triggerEvent(value) {
        this.#json.TriggerEvent = value;
        this.#dirty = true;
    }

    /**
    Property name del trigger (solo type=1).
    @returns {string}
    */
    get triggerPropertyName() {
        return this.#json.TriggerPropertyName;
    }
    set triggerPropertyName(value) {
        this.#json.TriggerPropertyName = value;
        this.#dirty = true;
    }

    /**
    Tipo de evento: 0=Timer, 1=Trigger.
    @returns {number}
    */
    get type() {
        return this.#json.Type;
    }
}


/**
Representa un sync event de un folder o form.
@example
const events = await folder.events();
const evn = events.get('Document_BeforeSave');
evn.code = 'nuevo código';
await evn.save();
*/
export class SyncEvent {
    #json;
    #parent;
    #session;
    #parentType; // 'folder' o 'form'
    #dirty;

    constructor(syncEvent, session, parent, parentType) {
        this.#json = syncEvent;
        this.#session = session;
        this.#parent = parent;
        this.#parentType = parentType;
        this.#dirty = false;
    }

    /**
    Si el evento tiene cambios pendientes de guardar.
    @returns {boolean}
    */
    get _isDirty() {
        return this.#dirty;
    }

    /**
    Código del evento.
    @returns {string}
    */
    get code() {
        return this.#json.Code;
    }
    set code(value) {
        this.#json.Code = value;
        this.#dirty = true;
    }

    /**
    Si el form permite que sea extensible (solo form events).
    @returns {boolean}
    */
    get extensible() {
        return this.#json.Extensible;
    }
    set extensible(value) {
        this.#json.Extensible = value;
        this.#dirty = true;
    }

    /**
    ID del folder al que pertenece (solo folder events).
    @returns {number}
    */
    get fldId() {
        return this.#json.FldId;
    }

    /**
    ID del form al que pertenece.
    @returns {number}
    */
    get frmId() {
        return this.#json.FrmId;
    }

    /**
    Si el evento tiene código.
    @returns {boolean}
    */
    get hasCode() {
        return this.#json.HasCode ?? (this.#json.Code?.length > 0);
    }

    /**
    ID del sync event (SevId).
    @returns {number}
    */
    get id() {
        return this.#json.SevId;
    }

    /**
    Fecha de última modificación.
    @returns {string}
    */
    get modified() {
        return this.#json.Modified;
    }

    /**
    Nombre del evento (ej: Document_BeforeSave).
    @returns {string}
    */
    get name() {
        return this.#json.Name;
    }

    /**
    Si el form permite que folders lo overrideen (solo form events).
    @returns {boolean}
    */
    get overridable() {
        return this.#json.Overridable;
    }
    set overridable(value) {
        this.#json.Overridable = value;
        this.#dirty = true;
    }

    /**
    Si este folder overridea el evento del form (solo folder events).
    @returns {boolean}
    */
    get overrides() {
        return this.#json.Overrides;
    }
    set overrides(value) {
        this.#json.Overrides = value;
        this.#dirty = true;
    }

    /**
    Referencia al folder o form padre.
    @returns {Folder|Form}
    */
    get parent() {
        return this.#parent;
    }

    /**
    Guarda el sync event individualmente.
    @returns {Promise<SyncEvent>}
    */
    async save() {
        var me = this;
        var url;
        if (me.#parentType === 'folder') {
            url = 'folders/' + me.#parent.id + '/syncevent';
        } else {
            url = 'form/' + me.#parent.id + '/syncevent';
        }
        var result = await me.#session.restClient.fetch(url, 'POST', me.#json, 'syncEvent');
        if (result) me.#json = result;
        me.#dirty = false;
        return me;
    }

    /**
    @returns {Session}
    */
    get session() {
        return this.#session;
    }

    /**
    @returns {Object}
    */
    toJSON() {
        return this.#json;
    }
}


export class View {
    static objectType = 4;
    #json;
    #parent;
    #session;
    #properties;
    #userProperties;
    #hasFilter;
    #owner;
    #loaded;

    //var url = 'folders/' + me.id + '/views/' + 4795;
    //no estan {"Inherits":true,"FldIdOld":0, "AclInfo":null,"AclInherits":false,"IsNew":false}


    constructor(view, session, folder) {
        this.#json = view;
        this.#hasFilter = view.HasFilter;
        this.#session = session;
        if (folder) this.#parent = folder;
        this.#loaded = view.Definition ? true : false;
    }

    async _asyncGet(property) {
        await this._load();
        return this.#json[property];
    }

    async _load() {
        if (!this.#loaded) {
            var url = 'folders/' + this.parentId + '/views/' + this.id;
            var res = await this.session.restClient.fetch(url, 'GET', '', '');
            // Para no pisar las que puedan haber cambiado
            Object.assign(res, this.#json);
            this.#json = res;
            if (!this.#json.Tags) this.#json.Tags = {};
            this.#loaded = true;
        }
        return this.#json;
    }

    /*
    acl() {
        //todo
    }
    */

    /*
    aclGrant(account, access) {
        //todo
        var url = 'documents/' + this.id + '/acl/' + access + '/grant/' + account;
        return this.session.restClient.fetch(url, 'POST', {}, '');
    }
    */

    /*
    aclInherited() {
        //todo
    }
    */

    /*
    get aclInherits() {
        //todo
    }
    */

    /*
    aclOwn() {
        //todo
    }
    */

    /*
    aclRevoke(account, access) {
        //todo
        var url = 'documents/' + this.id + '/acl/' + access + '/revoke/' + account;
        return this.session.restClient.fetch(url, 'DELETE', {}, '');
    }
    */

    /*
    aclRevokeAll(account) {
        //todo
        var url = 'documents/' + this.id + '/acl/revokeAll';
        if (account) {
            // Si viene account es un revokeAll para esa cuenta
            url += '/' + account;
        }
        return this.session.restClient.fetch(url, 'DELETE', {}, '');
    }
    */
    
    get created() {
        return this.session.utils.cDate(this.#json.Created);
    }

    get comments() {
        return this.#json.Comments;
    }
    set comments(value) {
        this.#json.Comments = value;
    }

    /**
    Copia la vista a otra carpeta.
    @param {Folder|number} targetFolder - Carpeta destino (objeto o id).
    @param {object} [options]
    @param {boolean} [options.private] - La copia queda privada del usuario actual.
    @param {string} [options.newName] - Nombre de la copia. Sin esto conserva el original.
    @returns {Promise<object>} La vista creada, como la devuelve el server.
    @example
    await view.copy(otraCarpeta, { private: true, newName: 'Copia de Ventas' });
    */
    copy(targetFolder, options) {
        var opt = options || {};
        var targetId = (targetFolder && targetFolder.id !== undefined) ? targetFolder.id : targetFolder;
        var url = 'folders/' + this.folderId + '/views/' + this.id + '/copy/' + targetId +
                  '?private=' + (opt.private ? 'true' : 'false') +
                  '&newName=' + this.session.utils.encUriC(opt.newName || '');
        return this.session.restClient.fetch(url, 'POST', {}, '');
    }

    /**
    Borra la vista.
    @param {object} [options]
    @param {boolean} [options.toBin=true] - Mandarla a la papelera en vez de borrarla del todo.
    @returns {Promise}
    @example
    await view.delete();                  // a la papelera
    await view.delete({ toBin: false });  // definitivo
    */
    delete(options) {
        var opt = options || {};
        var toBin = opt.toBin === undefined ? true : !!opt.toBin;
        var url = 'folders/' + this.folderId + '/views/' + this.id + '?tobin=' + toBin;
        return this.session.restClient.fetch(url, 'DELETE', '', '');
    }

    get definition() {
        return this._asyncGet('Definition');
    }
    set definition(value) {
        this.#json.Definition = value;
        delete this.#json.DefinitionXml; // v9 prioriza XML sobre JSON, limpiar para que use el JSON
    }

    get description() {
        return this.#json.Description;
    }
    set description(value) {
        this.#json.Description = value;
    }

    get descriptionRaw() {
        return this._asyncGet('DescriptionRaw');
    }
    set descriptionRaw(value) {
        this.#json.DescriptionRaw = value;
    }

    get folder() {
        return this.parent
    }

    get folderId() {
        return this.parentId
    }

    get hasFilter() {
        return this.#hasFilter;
    }

    get id() {
        return this.#json.VieId;
    }

    /**
    Si la vista la heredan las subcarpetas. Una vista nueva arranca en false,
    asi que al copiar vistas entre instancias hay que setearlo explicitamente o
    quedan sin heredarse.
    OJO: el json se carga perezoso — leer .definition antes de leer esto, si no
    devuelve undefined.
    */
    get inherits() {
        return this.#json.Inherits;
    }
    set inherits(value) {
        this.#json.Inherits = value;
    }

    get modified() {
        return this.session.utils.cDate(this.#json.Modified);
    }

    get name() {
        return this.#json.Name;
    }
    set name(value) {
        this.#json.Name = value;
    }

    get objectType() {
        return View.objectType;
    }

    get owner() {
        var me = this;
        if (!me.#owner) {
            return (async () => {
                var acc = await me.session.directory.accounts(me.ownerId);
                me.#owner = acc.cast2User();
                return me.#owner;
            })();
        } else {
            return Promise.resolve(me.#owner);
        }
    }

    get ownerId() {
        return this.#json.AccId;
    }

    get parent() {
        var me = this;
        return new Promise((resolve, reject) => {
            if (!me.#parent) {
                me.session.folder(me.parentId).then(
                    res => {
                        me.#parent = res;
                        resolve(res);
                    },
                    reject
                );
            } else {
                resolve(me.#parent);
            }
        });
    }

    get parentId() {
        return this.#json.FldId;
    }

    get private() {
        return this.#json.Private;
    }
    set private(value) {
        this.#json.Private = value;
    }

    /** Tipo de vista. 4 = vista grafica (chart). */
    get type() {
        return this.#json.Type;
    }

    /**
    @example
    properties() // Devuelve la coleccion.
    properties(property) // Devuelve el valor de la property.
    properties(property, value) // Setea el valor de la property.
    @returns {(Properties|Promise<string>)}
    */
    properties(property, value) {
        if (!this.#properties) this.#properties = new Properties(this);
        return this.#properties.set(property, value);
    }

    async save() {
        var url = 'folders/' + this.parentId + '/views';
        // El server le da prioridad al XML sobre el JSON (FillFromWrapper en Views/View.cs) y el
        // GET devuelve siempre los dos. Como desde aca se edita el JSON y no hay forma de tocar el
        // XML, reenviar el que vino solo puede pisar lo que se acaba de escribir: se seteaba
        // Definition.RawFormula, el save no daba error y la vista quedaba igual que antes.
        // Se borra solo si hay JSON que lo reemplace -- una vista traida del listado puede venir
        // sin Definition, y ahi el XML es lo unico que la define.
        if (this.#json.Definition) delete this.#json.DefinitionXml;
        var res = await this.session.restClient.fetch(url, 'POST', this.#json, 'view');
        var id = res.VieId;
        // Actualiza el json
        url = 'folders/' + this.parentId + '/views/' + id;
        res = await this.session.restClient.fetch(url, 'GET', '', '');
        this.#json = res;
        this.#hasFilter = res.HasFilter;
        this.#loaded = res.Definition ? true : false;
    }

    get session() {
        return this.#session;
    }

    get styleScript() {
        return this._asyncGet('StyleScriptDefinition');
    }
    set styleScript(value) {
        this.#json.StyleScriptDefinition = value;
        delete this.#json.StyleScriptDefinitionXml; // v9 prioriza XML sobre JSON
    }

    get tags() {
        return this._asyncGet('Tags');
    }

    get type() {
        return this.#json.Type;
    }
    set type(value) {
        this.#json.Type = value;
    }

    /**
    @example
    userProperties() // Devuelve la coleccion.
    userProperties(property) // Devuelve el valor de la userProperty.
    userProperties(property, value) // Setea el valor de la userProperty.
    @returns {(Properties|Promise<string>)}
    */
    userProperties(property, value) {
        if (!this.#userProperties) this.#userProperties = new Properties(this, true);
        return this.#userProperties.set(property, value);
    }
}


class RestClient {
    #session;
    #cookies;   // jar por Session (solo Node): name -> "name=value". Sticky ALB (AWSALB) y demas.

    constructor(session) {
        this.#session = session;
        this.#cookies = new Map();
    }

    /** Vacia el jar. Lo llama Session._reset() al cambiar serverUrl/authToken/apiKey. */
    clearCookies() {
        this.#cookies.clear();
    }

    /* pFullResponse devuelve el cuerpo parseado entero en vez de solo
       InternalObject. Lo usa logon(), que necesita ver ResponseResult y
       ExceptionMessage porque session/logon contesta HTTP 200 aunque falle. */
    async fetch(url, method, parameters, parameterName, pFullResponse) {
        var me = this;
        if (me.session._needsAuth) {
            me.session._needsAuth = false;
            await me.session.isLogged;
        }
        let data = null;
        //TODO Check if ends with /
        let completeUrl = me.session.serverUrl + '/' + url;

        var headers = me.credentials();
        headers['Content-Type'] = 'application/json';
        if (me.headers) Object.assign(headers, me.headers);

        // Cookie jar (solo Node): reenviar las cookies del host para mantener sticky del ALB.
        // El fetch nativo de Node no persiste cookies; en browser el cookie store ya lo hace.
        if (inNode() && me.#cookies.size) {
            headers['Cookie'] = [...me.#cookies.values()].join('; ');
        }

        if (parameters !== undefined && parameters !== null) {
            //URL parameters
            if (Object.prototype.toString.call(parameters) === "[object String]") {
                var others = "";
                var nexus = "";
                if (parameters !== "") {
                    nexus = "?";
                    others = parameters;
                }
                completeUrl = completeUrl + nexus + others;
            } else {
                //Javascript parameters
                var restParam = this.constructJSONParameter(parameters, parameterName);
                data = restParam;
            }
        }

        // https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch
        let response = await fetch(completeUrl, {
            method: method,
            cache: 'no-cache',
            headers: headers,
            body: data != null ? data : null,
        });

        // Guardar las cookies recibidas (solo Node). getSetCookie() = Node >=18.14 (undici).
        if (inNode()) {
            let setCookies = response.headers.getSetCookie?.() || [];
            for (let sc of setCookies) {
                let pair = sc.split(';')[0].trim();   // "name=value" (sin atributos)
                let eq = pair.indexOf('=');
                if (eq > 0) me.#cookies.set(pair.slice(0, eq), pair);
            }
        }

        let textBody = await response.text();
        let firstCharCode = textBody.charCodeAt(0);
        if (firstCharCode === 65279) {
            textBody = textBody.substring(1);
        }
        let parsedJson;
        try {
            parsedJson = JSON.parse(textBody);
        } catch(err) {
            debugger;
            console.warn('Cannot parse server response', completeUrl, textBody);
        }
        if (response.ok) {
            return pFullResponse ? parsedJson : parsedJson.InternalObject;
        } else {
            let err;
            if (parsedJson) {
                err = new Error(me.session.utils.errMsg(parsedJson));
                err.doorsException = parsedJson;
            } else {
                err = new Error(response.status + ' (' + response.statusText + ')');
            }
            err.requestUrl = completeUrl;
            err.requestMethod = method;
            throw err;
        }
    }

    async fetchRaw(url, method, data) {
        var me = this;
        var completeUrl = me.session.serverUrl + '/' + url;
        var headers = me.credentials();
        if (me.headers) Object.assign(headers, me.headers);

        // https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch
        let response = await fetch(completeUrl, {
            method: method,
            cache: 'no-cache',
            headers: headers,
            body: data ? data : null,
        });

        if (response.ok) {
            return response;
        } else {
            let res = await response.text();
            let json = JSON.parse(res);
            let err = new Error(me.session.utils.errMsg(json));
            err.requestUrl = completeUrl;
            err.requestMethod = method;
            throw err;
        }
    }

    /**
    @returns {Session}
    */
    get session() {
        return this.#session;
    }

    constructJSONParameter(param, parameterName) {
        var clone = param; 
        var paramName = param.ParameterName;
        if (param.ParameterName === undefined || param.ParameterName === undefined || param.ParameterName === null || param.ParameterName === "") {
            paramName = parameterName;
        }
        var stringParam = "{ \"" + paramName + "\": " + JSON.stringify(clone) + " }";
        if (paramName === "") {
            stringParam = JSON.stringify(clone);
        }
        return stringParam;
    }

    credentials() {
        var ret = {};
        if (this.session.authToken) {
            ret.AuthToken = this.session.authToken;
        } else if (this.session.apiKey) {
            ret.ApiKey = this.session.apiKey;
        }
        return ret;
    }
};


class FluyeClient {
    #session;

    constructor(session) {
        this.#session = session;
    }

    /*
    options = {
        method: 'GET',
        params: {},     // Query params (GET) o body (POST/PUT)
        raw: false,     // Si es true devuelve el response sin parsear
    }
    Retorna: data del response v9 ({ data, error, meta } → data)
    */
    async fetch(url, options) {
        let me = this;
        await utilsPromise;

        let opt = Object.assign({ method: 'GET' }, options);

        try {
            // La API v9 vive en fluye.ar (Vercel), no en el dominio de la instancia. Hardcodear el host
            // (como el console, más arriba) hace que funcione también desde instancias Cloudy
            // (*.cloudycrm.net), cuyo server legacy no tiene /api/v9. resolveSession valida por AuthToken,
            // así que el host no importa para la auth.
            let fullUrl = 'https://fluye.ar/api/v9/' + url;
            let body;
            let params = typeof(opt.params) != 'string' ? JSON.stringify(opt.params) : opt.params;
            let method = opt.method.toUpperCase();
            if (method == 'GET' || method == 'DELETE') {
                if (params) fullUrl += '?' + params;
            } else {
                body = params;
            }

            let headers = { 'Content-Type': 'application/json' };
            if (me.session.authToken) headers['AuthToken'] = me.session.authToken;
            else if (me.session.apiKey) headers['ApiKey'] = me.session.apiKey;

            let res = await fetch(fullUrl, { method, headers, body, cache: 'no-store' });

            if (res.ok) {
                if (opt.raw) return res;
                let resJson = await res.json();
                if (resJson.error) throw new Error(resJson.error.message || JSON.stringify(resJson.error));
                return resJson.data;
            } else {
                let resTxt = await res.text();
                let resJson;
                try { resJson = JSON.parse(resTxt) } catch (e) {};
                throw new Error(resJson?.error?.message || resTxt);
            }
        } catch(er) {
            console.error(er, { consoleTag1: 'fluyeClient', consoleTag2: url });
            throw er;
        }
    }

    get session() {
        return this.#session;
    }
};


class V8Client {
    #session;

    constructor(session) {
        this.#session = session;
    }

    async credentials() {
        let me = this;

        var ret = {};
        if (this.session.authToken) {
            ret.AuthToken = this.session.authToken;
        } else if (this.session.apiKey) {
            ret.ApiKey = this.session.apiKey;
        }
        ret.ServerUrl = this.session.serverUrl;
        ret.InstanceName = (await me.session.instance).Name;
        ret.UserId = (await me.session.currentUser).id;
        return ret;
    }

    /*
    options = {
        method: 'GET',
        params: {}, // Parametros
        raw: false, // Si es true devuelve el response sin parsear
    }
    */
    async fetch(url, options) {
        let me = this;
        await utilsPromise;

        let opt = Object.assign({
            method: 'GET',
        }, options);

        try {
            // let fullUrl = (await me.session.node.server) + '/restful/' + url;

            let ep = (await me.session.node.config).endpoint;
            // Reemplazar el /exec final por /restful
            let fullUrl = ep.replace(/\/exec$/, '/restful/') + url;

            let body;
            let params = typeof(opt.params) != 'string' ? JSON.stringify(opt.params) : opt.params;
            let method = opt.method.toUpperCase();
            if (method == 'GET' || method == 'DELETE') {
                if (params) fullUrl += '?' + params;
            } else {
                body = params;
            }
            let headers = await me.credentials();
            headers['Content-Type'] = 'application/json';

            let res = await fetch(fullUrl, {
                method, headers, body,
                cache: 'no-store',
            });
            if (res.ok) {
                if (opt.raw) {
                    return res;
                } else {
                    let resJson = await res.json();
                    return resJson.InternalObject;
                }
            } else {
                let resTxt = await res.text();
                let resJson;
                try { resJson = JSON.parse(resTxt) } catch (e) {};
                let err;
                if (resJson) {
                    err = me.session.utils.deserializeError(resJson);
                    // serialize-error-cjs (browser) descarta ExceptionMessage -> el err queda sin
                    // message ("Error"). Preservar el texto real de Doors para que el caller lo muestre.
                    if (resJson.ExceptionMessage && (!err.message || err.message === 'Error')) {
                        err.message = resJson.ExceptionMessage;
                    }
                } else {
                    err = new Error(resTxt);
                }
                err.requestUrl = fullUrl;
                err.requestMethod = method;
                throw err;
            }

        } catch(er) {
            console.error(er, { url, options });
            throw er;
        }
    }

    /**
    @returns {Session}
    */
    get session() {
        return this.#session;
    }
};