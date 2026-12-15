const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

class FakeElement {
    constructor(id = "", value = "") {
        this.id = id;
        this.value = value;
        this.checked = false;
        this.disabled = false;
        this.innerHTML = "";
        this.listeners = new Map();
    }

    addEventListener(type, listener) {
        const listeners = this.listeners.get(type) || [];
        listeners.push(listener);
        this.listeners.set(type, listeners);
    }

    dispatch(type) {
        if (this.disabled) {
            return;
        }

        const event = { target: this, type };
        for (const listener of this.listeners.get(type) || []) {
            if (typeof listener === "function") {
                listener(event);
            } else {
                listener.handleEvent(event);
            }
        }
    }

    click() {
        this.dispatch("click");
    }
}

function createApp(devices) {
    const elements = new Map();
    const modals = new Map();
    const requests = [];
    const loadListeners = [];
    const typeRadios = [0, 1, 2, 3].map((type) => {
        const radio = new FakeElement("", String(type));
        radio.checked = type === 0;
        return radio;
    });

    function element(id) {
        if (!elements.has(id)) {
            elements.set(id, new FakeElement(id));
        }
        return elements.get(id);
    }

    class FakeXMLHttpRequest {
        constructor() {
            this.readyState = 0;
            this.status = 0;
            this.responseText = "";
        }

        open(method, url) {
            this.method = method;
            this.url = url;
            requests.push(this);
        }

        setRequestHeader(name, value) {
            this.contentType = value;
        }

        send(body) {
            this.body = body;
        }

        respond(status, body) {
            this.status = status;
            this.responseText = typeof body === "string" ? body : JSON.stringify(body);
            this.readyState = 4;
            this.onreadystatechange();
        }
    }

    const document = {
        getElementById: element,
        getElementsByName(name) {
            assert.equal(name, "iTipo");
            return typeRadios;
        }
    };

    const M = {
        Modal: {
            init(target) {
                const modal = {
                    opened: 0,
                    closed: 0,
                    open() {
                        this.opened += 1;
                    },
                    close() {
                        this.closed += 1;
                    }
                };
                modals.set(target.id, modal);
                return modal;
            }
        },
        Range: { init() {} },
        toast() {},
        updateTextFields() {}
    };

    const context = vm.createContext({
        console,
        document,
        M,
        XMLHttpRequest: FakeXMLHttpRequest
    });
    context.window = context;
    context.addEventListener = (type, listener) => {
        if (type === "load") {
            loadListeners.push(listener);
        }
    };

    for (const file of ["persona.js", "device.js", "frameWork.js", "main.js"]) {
        const source = fs.readFileSync(path.join(__dirname, "..", "js", file), "utf8");
        vm.runInContext(source, context, { filename: file });
    }

    assert.equal(loadListeners.length, 1);
    loadListeners[0]();
    assert.equal(requests.length, 1);
    assert.equal(requests[0].method, "GET");
    requests[0].respond(200, devices);

    return { element, modals, requests, typeRadios };
}

function selectType(app, type) {
    for (const radio of app.typeRadios) {
        radio.checked = radio.value === String(type);
    }
}

test("changing a device to a thermostat saves a valid initial state", () => {
    const app = createApp([
        { id: 1, name: "Lampara", description: "Living", state: 1, type: 0 }
    ]);

    app.element("btnEditar_1").click();
    assert.equal(app.element("iId").value, "1");
    selectType(app, 2);
    app.element("btnGuardar").click();

    assert.equal(app.requests.length, 2);
    const request = app.requests[1];
    assert.equal(request.method, "PUT");
    assert.equal(request.url, "http://localhost:8000/devices/1");
    assert.deepEqual(JSON.parse(request.body), {
        id: 1,
        name: "Lampara",
        description: "Living",
        type: 2,
        state: 15
    });
});

test("a save response keeps its meaning when a state request overlaps", () => {
    const app = createApp([
        { id: 1, name: "Lampara", description: "Living", state: 1, type: 0 }
    ]);

    app.element("btnNuevo").click();
    app.element("iNombre").value = "Luz patio";
    app.element("iDescripcion").value = "Fondo";
    selectType(app, 0);
    app.element("btnGuardar").click();

    const saveRequest = app.requests[1];
    assert.equal(saveRequest.method, "POST");
    assert.equal(saveRequest.url, "http://localhost:8000/devices/");

    app.element("cb_1").click();
    assert.equal(app.requests[2].url, "http://localhost:8000/cambiarEstado");

    saveRequest.respond(200, { mensaje: "Dispositivo agregado" });

    assert.equal(app.modals.get("modalDispositivo").closed, 1);
    assert.equal(app.requests.length, 4);
    assert.equal(app.requests[3].method, "GET");
    assert.equal(app.requests[3].url, "http://localhost:8000/devices/");
});

test("double-clicking Save sends one request and allows retry after an error", () => {
    const app = createApp([]);

    app.element("btnNuevo").click();
    app.element("iNombre").value = "Luz patio";
    app.element("iDescripcion").value = "Fondo";
    selectType(app, 0);
    app.element("btnGuardar").click();
    app.element("btnGuardar").click();

    assert.equal(app.requests.length, 2);
    const request = app.requests[1];
    assert.equal(request.method, "POST");

    request.respond(400, { mensaje: "No se pudo agregar el dispositivo" });
    assert.equal(app.modals.get("modalDispositivo").closed, 0);
    assert.equal(app.requests.length, 2);

    app.element("btnGuardar").click();
    assert.equal(app.requests.length, 3);
    assert.equal(app.requests[2].method, "POST");
});

test("editing without changing the type preserves the current state", () => {
    const app = createApp([
        { id: 2, name: "Termostato", description: "Living", state: 21.5, type: 2 }
    ]);

    app.element("btnEditar_2").click();
    app.element("iNombre").value = "Termostato editado";
    app.element("btnGuardar").click();

    const request = app.requests[1];
    assert.equal(request.method, "PUT");
    assert.deepEqual(JSON.parse(request.body), {
        id: 2,
        name: "Termostato editado",
        description: "Living",
        type: 2
    });
});

test("deleting a device keeps its request and refreshes the list", () => {
    const app = createApp([
        { id: 1, name: "Lampara", description: "Living", state: 1, type: 0 }
    ]);

    app.element("btnBorrar_1").click();
    assert.equal(app.modals.get("modalBorrar").opened, 1);
    app.element("btnConfirmarBorrar").click();

    const request = app.requests[1];
    assert.equal(request.method, "DELETE");
    assert.equal(request.url, "http://localhost:8000/devices/1");
    assert.equal(request.body, undefined);

    request.respond(200, { mensaje: "Dispositivo borrado" });
    assert.equal(app.modals.get("modalBorrar").closed, 1);
    assert.equal(app.requests.length, 3);
    assert.equal(app.requests[2].method, "GET");
});
