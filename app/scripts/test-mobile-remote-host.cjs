const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const WebSocket = require('ws');
const { createMobileRemoteHost, reviveMobileValues, serializeMobileValue } = require('../electron/mobileRemoteHost.cjs');

test('mobile host accepts a deterministic pairing token only in unpackaged test mode', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'octopus-mobile-test-token-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "test";
  t.after(() => {
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
  });
  const ipcMain = new EventEmitter();
  ipcMain._invokeHandlers = new Map();
  const webContents = new EventEmitter();
  webContents.id = 7;
  webContents.mainFrame = {};
  webContents.isDestroyed = () => false;
  webContents.send = function (channel, payload) { this.emit(`sent:${channel}`, payload); };
  const primaryWindow = { isDestroyed: () => false, webContents };
  const app = { getPath: () => root, isPackaged: false };
  ipcMain._invokeHandlers.set('octopus:app-info', async () => ({ name: 'Octopus', version: 'test' }));
  const token = Buffer.alloc(32, 7).toString('base64url');
  const host = createMobileRemoteHost({ app, ipcMain, primaryWindow, port: 0, pairingTokenOverride: token });
  const started = await host.start();
  t.after(() => host.close());
  assert.equal(fs.readFileSync(started.pairingTokenPath, 'utf8').trim(), token);
  const response = await fetch(`http://127.0.0.1:${started.port}/api/mobile/rpc`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'x-octopus-client-id': '12345678-1234-4234-8234-123456789abc' },
    body: JSON.stringify({ method: 'appInfo', args: [] }),
  });
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).value, { name: 'Octopus', version: 'test' });
  assert.throws(() => createMobileRemoteHost({
    app: { getPath: () => root, isPackaged: true }, ipcMain, primaryWindow, port: 0, pairingTokenOverride: token,
  }), /only available to unpackaged test hosts/);
});

test('mobile remote host reuses the upstream preload transport, authenticates, and streams its events', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'octopus-mobile-host-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const ipcMain = new EventEmitter();
  ipcMain._invokeHandlers = new Map();
  const mainFrame = {};
  const webContents = new EventEmitter();
  webContents.id = 42;
  webContents.mainFrame = mainFrame;
  webContents.isDestroyed = () => false;
  webContents.getZoomFactor = () => 1;
  webContents.send = function (channel, payload) { this.emit(`sent:${channel}`, payload); };
  const primaryWindow = { isDestroyed: () => false, webContents };
  const app = { getPath: () => root };

  ipcMain._invokeHandlers.set('octopus:app-info', async () => ({ name: 'Octopus', version: 'test' }));
  ipcMain._invokeHandlers.set('octopus:runtime-events-unsubscribe', async () => ({ ok: true }));
  ipcMain._invokeHandlers.set('octopus:runtime-events-subscribe', async (event) => {
    event.sender.send('octopus:runtime-host-state', { state: 'ready' });
    return { ok: true };
  });

  const host = createMobileRemoteHost({ app, ipcMain, primaryWindow, port: 0 });
  const started = await host.start();
  t.after(() => host.close());
  const token = fs.readFileSync(started.pairingTokenPath, 'utf8').trim();
  const base = `http://127.0.0.1:${started.port}`;
  const clientId = '12345678-1234-4234-8234-123456789abc';

  const denied = await fetch(`${base}/api/mobile/rpc`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-octopus-client-id': clientId },
    body: JSON.stringify({ method: 'appInfo', args: [] }),
  });
  assert.equal(denied.status, 401);

  const wrongMethod = await fetch(`${base}/api/mobile/rpc`, { headers: { authorization: `Bearer ${token}` } });
  assert.equal(wrongMethod.status, 405);
  const wrongContentType = await fetch(`${base}/api/mobile/rpc`, {
    method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'text/plain' }, body: '{}',
  });
  assert.equal(wrongContentType.status, 415);
  const jsonpContentType = await fetch(base + '/api/mobile/rpc', {
    method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/jsonp' }, body: '{}',
  });
  assert.equal(jsonpContentType.status, 415);
  const malformedJson = await fetch(`${base}/api/mobile/rpc`, {
    method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'x-octopus-client-id': clientId }, body: '{',
  });
  assert.equal(malformedJson.status, 400);
  const arrayBody = await fetch(`${base}/api/mobile/rpc`, {
    method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'x-octopus-client-id': clientId }, body: '[]',
  });
  assert.equal(arrayBody.status, 400);
  const oversizedBody = await fetch(`${base}/api/mobile/rpc`, {
    method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'x-octopus-client-id': clientId },
    body: JSON.stringify({ method: 'appInfo', args: [], padding: 'x'.repeat(16 * 1024 * 1024) }),
  });
  assert.equal(oversizedBody.status, 413);

  const response = await fetch(`${base}/api/mobile/rpc`, {
    method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'x-octopus-client-id': clientId },
    body: JSON.stringify({ method: 'appInfo', args: [] }),
  });
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).value, { name: 'Octopus', version: 'test' });

  const mismatchedClient = await fetch(`${base}/api/mobile/rpc`, {
    method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'x-octopus-client-id': clientId },
    body: JSON.stringify({ method: 'appInfo', args: [], clientId: 'abcdefab-cdef-4abc-8def-abcdefabcdef' }),
  });
  assert.equal(mismatchedClient.status, 400);
  assert.equal((await mismatchedClient.json()).error.code, 'client_id_mismatch');

  const deniedSocket = new WebSocket(`${base.replace('http:', 'ws:')}/api/mobile/events`, {
    headers: { 'x-octopus-client-id': clientId },
  });
  await new Promise((resolve) => {
    deniedSocket.once('unexpected-response', (_request, response) => {
      assert.equal(response.statusCode, 401);
      response.resume();
      resolve();
    });
    deniedSocket.once('error', () => resolve());
  });

  const unknownSubscription = await fetch(`${base}/api/mobile/subscribe`, {
    method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'x-octopus-client-id': clientId },
    body: JSON.stringify({ event: 'onDefinitelyNotAnOctopusEvent', enabled: true }),
  });
  assert.equal(unknownSubscription.status, 400);

  const socket = new WebSocket(`${base.replace('http:', 'ws:')}/api/mobile/events`, {
    headers: { authorization: `Bearer ${token}`, 'x-octopus-client-id': clientId },
  });
  await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject); });
  t.after(() => socket.close());

  const subscribed = await fetch(`${base}/api/mobile/subscribe`, {
    method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'x-octopus-client-id': clientId },
    body: JSON.stringify({ event: 'onRuntimeHostState', enabled: true }),
  });
  assert.equal(subscribed.status, 200);
  const event = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Timed out waiting for runtime event')), 2_000);
    socket.once('message', (data) => { clearTimeout(timeout); resolve(JSON.parse(data.toString())); });
  });
  assert.equal(event.event, 'onRuntimeHostState');
  assert.deepEqual(event.payload, { state: 'ready' });

  await new Promise((resolve) => { socket.once('close', resolve); socket.close(); });
  const reconnectedSocket = new WebSocket(base.replace('http:', 'ws:') + '/api/mobile/events', {
    headers: { authorization: 'Bearer ' + token, 'x-octopus-client-id': clientId },
  });
  await new Promise((resolve, reject) => { reconnectedSocket.once('open', resolve); reconnectedSocket.once('error', reject); });
  const reconnectedEventPromise = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Timed out waiting for reconnected runtime event')), 2_000);
    reconnectedSocket.once('message', (data) => { clearTimeout(timeout); resolve(JSON.parse(data.toString())); });
  });
  const unsubscribe = await fetch(base + '/api/mobile/subscribe', {
    method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json', 'x-octopus-client-id': clientId },
    body: JSON.stringify({ event: 'onRuntimeHostState', enabled: false }),
  });
  assert.equal(unsubscribe.status, 200);
  const resubscribe = await fetch(base + '/api/mobile/subscribe', {
    method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json', 'x-octopus-client-id': clientId },
    body: JSON.stringify({ event: 'onRuntimeHostState', enabled: true }),
  });
  assert.equal(resubscribe.status, 200);
  const reconnectedEvent = await reconnectedEventPromise;
  assert.equal(reconnectedEvent.event, 'onRuntimeHostState');
  assert.deepEqual(reconnectedEvent.payload, { state: 'ready' });
  reconnectedSocket.close();
});


test('mobile RPC binary values survive the JSON bridge', () => {
  const original = Buffer.from([0, 1, 2, 127, 128, 255]);
  const encoded = JSON.parse(serializeMobileValue({ bytes: original }));
  assert.deepEqual(encoded.bytes, { __octopusMobileBinary: original.toString('base64') });
  const decoded = reviveMobileValues(encoded);
  assert.ok(Buffer.isBuffer(decoded.bytes));
  assert.deepEqual(decoded.bytes, original);
  assert.throws(() => reviveMobileValues({ bytes: { __octopusMobileBinary: '%%%not-base64%%%' } }), /valid base64/);
});


test('mobile host rate-limits authenticated RPCs per client and returns retry guidance', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'octopus-mobile-rate-limit-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const ipcMain = new EventEmitter();
  ipcMain._invokeHandlers = new Map();
  ipcMain._invokeHandlers.set('octopus:app-info', async () => ({ name: 'Octopus' }));
  const webContents = new EventEmitter();
  webContents.mainFrame = {};
  webContents.isDestroyed = () => false;
  webContents.getZoomFactor = () => 1;
  webContents.send = function (channel, payload) { this.emit(`sent:${channel}`, payload); };
  const host = createMobileRemoteHost({
    app: { getPath: () => root },
    ipcMain,
    primaryWindow: { isDestroyed: () => false, webContents },
    port: 0,
    rateLimitBurst: 2,
    rateLimitPerSecond: 0.001,
  });
  const started = await host.start();
  t.after(() => host.close());
  const token = fs.readFileSync(started.pairingTokenPath, 'utf8').trim();
  const clientId = 'abcdefab-cdef-4abc-8def-abcdefabcdef';
  const request = () => fetch(`http://127.0.0.1:${started.port}/api/mobile/rpc`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'x-octopus-client-id': clientId },
    body: JSON.stringify({ method: 'appInfo', args: [], clientId }),
  });
  assert.equal((await request()).status, 200);
  assert.equal((await request()).status, 200);
  const limited = await request();
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get('retry-after'), '1000');
  const body = await limited.json();
  assert.equal(body.error.code, 'rate_limited');
  assert.equal(body.error.retryable, true);
});
