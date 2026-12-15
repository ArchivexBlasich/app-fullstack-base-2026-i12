const test = require("node:test");
const assert = require("node:assert/strict");

const baseUrl = process.env.BASE_URL;

if (!baseUrl) {
    throw new Error("Set BASE_URL to a disposable test stack before running the HTTP tests");
}

test("GET /devices/:id treats the id as data and reports a missing device", async () => {
    const id = "0 OR 1=1";
    const response = await fetch(`${baseUrl}/devices/${encodeURIComponent(id)}`);

    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), {
        mensaje: `No existe el dispositivo ${id}`
    });
});

test("GET /devices/:id returns 404 for an unknown numeric id", async () => {
    const response = await fetch(`${baseUrl}/devices/999999999`);

    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), {
        mensaje: "No existe el dispositivo 999999999"
    });
});

test("GET /devices/:id keeps returning an existing device", async () => {
    const response = await fetch(`${baseUrl}/devices/1`);
    const devices = await response.json();

    assert.equal(response.status, 200);
    assert.equal(devices.length, 1);
    assert.equal(devices[0].id, 1);
});

test("POST /devices starts a thermostat at its minimum temperature", async () => {
    let id;

    try {
        const response = await fetch(`${baseUrl}/devices`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                name: "Termostato de prueba",
                description: "Estado inicial aislado",
                type: 2
            })
        });
        const created = await response.json();
        id = created.id;

        assert.equal(response.status, 200);
        assert.equal(created.mensaje, "Dispositivo agregado");
        assert.equal(typeof id, "number");

        const getResponse = await fetch(`${baseUrl}/devices/${id}`);
        const devices = await getResponse.json();

        assert.equal(getResponse.status, 200);
        assert.equal(devices[0].state, 15);
    } finally {
        if (id !== undefined) {
            await fetch(`${baseUrl}/devices/${id}`, { method: "DELETE" });
        }
    }
});

test("POST /devices keeps a binary device initially off", async () => {
    let id;

    try {
        const response = await fetch(`${baseUrl}/devices`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                name: "Lampara de prueba",
                description: "Estado inicial aislado",
                type: 0
            })
        });
        const created = await response.json();
        id = created.id;

        assert.equal(response.status, 200);
        assert.equal(typeof id, "number");

        const getResponse = await fetch(`${baseUrl}/devices/${id}`);
        const devices = await getResponse.json();

        assert.equal(getResponse.status, 200);
        assert.equal(devices[0].state, 0);
    } finally {
        if (id !== undefined) {
            await fetch(`${baseUrl}/devices/${id}`, { method: "DELETE" });
        }
    }
});
