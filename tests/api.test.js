const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-tests';
const app = require('../index');

let server;
let baseUrl;

before(async () => {
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
    });
});

test('health endpoint responds without a database connection', async () => {
    const response = await fetch(`${baseUrl}/api/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok' });
});

test('protected routes reject requests without a bearer token', async () => {
    const response = await fetch(`${baseUrl}/api/orders`);
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error: 'Se requiere un token Bearer' });
});

test('meseros cannot access inventory', async () => {
    const token = jwt.sign(
        { id: 12, username: 'waiter', role: 'mesero' },
        process.env.JWT_SECRET,
        { algorithm: 'HS256' }
    );
    const response = await fetch(`${baseUrl}/api/ingredients`, {
        headers: { authorization: `Bearer ${token}` }
    });
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), {
        error: 'No tienes permisos para realizar esta acción'
    });
});

test('unknown routes return a JSON 404', async () => {
    const response = await fetch(`${baseUrl}/api/not-a-route`);
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { error: 'Ruta no encontrada' });
});

test('registration validates input before accessing the database', async () => {
    const response = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username: 'x', password: 'short' })
    });
    assert.equal(response.status, 400);
    const result = await response.json();
    assert.ok(Array.isArray(result.errors));
    assert.ok(result.errors.length >= 2);
});
