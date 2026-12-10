const crypto = require("node:crypto");
const { EventEmitter } = require("node:events");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const vm = require("node:vm");
const { WebSocketServer } = require("ws");

const MAX_BODY_BYTES = 16 * 1024 * 1024;
const DEFAULT_PORT = 18765;
const MOBILE_REQUEST_BURST = 120;
const MOBILE_REQUESTS_PER_SECOND = 10;

function createMobileRemoteHost({ app, ipcMain, primaryWindow, port = DEFAULT_PORT, host = "127.0.0.1", rateLimitBurst = MOBILE_REQUEST_BURST, rateLimitPerSecond = MOBILE_REQUESTS_PER_SECOND, pairingTokenOverride }) {
  if (!primaryWindow || primaryWindow.isDestroyed()) throw new Error("The Octopus primary client window must exist before starting the mobile host.");
  if (!(ipcMain?._invokeHandlers instanceof Map)) throw new Error("This Electron version does not expose the IPC handler registry required by the mobile adapter.");

  const pairingTokenPath = path.join(app.getPath("userData"), "mobile", "pairing-token");
  const pairingToken = pairingTokenOverride === undefined
    ? loadOrCreatePairingToken(pairingTokenPath)
    : loadTestPairingToken(app, pairingTokenPath, pairingTokenOverride);
  const preloadSource = fs.readFileSync(path.join(__dirname, "preload.cjs"), "utf8");
  const sessions = new Map();
  const requestBuckets = new Map();
  const requestBurst = Number.isFinite(rateLimitBurst) ? Math.max(1, rateLimitBurst) : MOBILE_REQUEST_BURST;
  const requestsPerSecond = Number.isFinite(rateLimitPerSecond) && rateLimitPerSecond > 0 ? rateLimitPerSecond : MOBILE_REQUESTS_PER_SECOND;
  const webContents = primaryWindow.webContents;
  const originalSend = webContents.send.bind(webContents);
  let started = false;

  function createSession(clientId) {
    const events = new EventEmitter();
    const subscriptions = new Map();
    const senderEvent = () => ({
      sender: webContents,
      senderFrame: webContents.mainFrame,
      frameId: 0,
      processId: 0,
      returnValue: undefined,
    });
    const ipcRenderer = {
      invoke: async (channel, ...args) => {
        const handler = ipcMain._invokeHandlers.get(channel);
        if (typeof handler !== "function") throw new Error(`No Octopus IPC handler is registered for '${channel}'.`);
        return handler(senderEvent(), ...args);
      },
      send: (channel, ...args) => { ipcMain.emit(channel, senderEvent(), ...args); },
      sendSync: (channel, ...args) => {
        const event = senderEvent();
        ipcMain.emit(channel, event, ...args);
        return event.returnValue;
      },
      on: (channel, listener) => { events.on(channel, listener); return ipcRenderer; },
      once: (channel, listener) => { events.once(channel, listener); return ipcRenderer; },
      removeListener: (channel, listener) => { events.removeListener(channel, listener); return ipcRenderer; },
      removeAllListeners: (channel) => { events.removeAllListeners(channel); return ipcRenderer; },
      listenerCount: (channel) => events.listenerCount(channel),
    };

    let transport = null;
    const sandbox = {
      require(id) {
        if (id !== "electron") throw new Error(`Unsupported preload dependency: ${id}`);
        return {
          contextBridge: { exposeInMainWorld(name, value) { if (name === "octopusTransport") transport = value; } },
          ipcRenderer,
          webFrame: { getZoomFactor: () => 1 },
          webUtils: { getPathForFile: (file) => typeof file?.path === "string" ? file.path : "" },
        };
      },
      process: { argv: [] },
      console,
      setTimeout,
      clearTimeout,
      setInterval,
      clearInterval,
      Buffer,
    };
    vm.runInNewContext(preloadSource, sandbox, { filename: "octopus-mobile-preload.cjs", timeout: 2_000 });
    if (!transport || typeof transport !== "object") throw new Error("The upstream Octopus preload did not expose its transport.");

    const session = {
      clientId,
      events,
      subscriptions,
      transport,
      sockets: new Set(),
      emit(channel, payload) {
        events.emit(channel, { sender: webContents }, payload);
      },
      subscribe(method) {
        if (!/^on[A-Z]/.test(method) || typeof transport[method] !== "function") throw new Error("Unknown mobile event subscription.");
        const existing = subscriptions.get(method);
        if (existing) { existing.references += 1; return; }
        const unsubscribe = transport[method]((payload) => {
          const packet = serializeMobileValue({ event: method, payload });
          for (const socket of session.sockets) if (socket.readyState === 1) socket.send(packet);
        });
        subscriptions.set(method, { references: 1, unsubscribe: typeof unsubscribe === "function" ? unsubscribe : () => {} });
      },
      unsubscribe(method) {
        const existing = subscriptions.get(method);
        if (!existing) return;
        existing.references -= 1;
        if (existing.references <= 0) {
          existing.unsubscribe();
          subscriptions.delete(method);
        }
      },
      close() {
        for (const entry of subscriptions.values()) entry.unsubscribe();
        subscriptions.clear();
        for (const socket of session.sockets) socket.close(1001, "Octopus mobile session closed");
        session.sockets.clear();
        events.removeAllListeners();
      },
    };
    return session;
  }

  function getSession(clientId) {
    const normalized = typeof clientId === "string" ? clientId.trim() : "";
    if (!/^[0-9a-f-]{36}$/i.test(normalized)) throw new Error("A valid mobile client ID is required.");
    let session = sessions.get(normalized);
    if (!session) {
      if (sessions.size >= 4) throw new Error("The Octopus mobile host has reached its four-client limit.");
      session = createSession(normalized);
      sessions.set(normalized, session);
    }
    return session;
  }

  function consumeClientRequest(clientId) {
    const now = Date.now();
    const bucket = requestBuckets.get(clientId) ?? { tokens: requestBurst, updatedAt: now };
    const elapsedSeconds = Math.max(0, (now - bucket.updatedAt) / 1000);
    bucket.tokens = Math.min(requestBurst, bucket.tokens + elapsedSeconds * requestsPerSecond);
    bucket.updatedAt = now;
    if (bucket.tokens < 1) {
      requestBuckets.set(clientId, bucket);
      return { allowed: false, retryAfter: Math.max(1, Math.ceil((1 - bucket.tokens) / requestsPerSecond)) };
    }
    bucket.tokens -= 1;
    requestBuckets.set(clientId, bucket);
    return { allowed: true, retryAfter: 0 };
  }

  function authenticate(req) {
    const authorization = String(req.headers.authorization ?? "");
    const supplied = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    const left = Buffer.from(supplied);
    const right = Buffer.from(pairingToken);
    return left.length === right.length && crypto.timingSafeEqual(left, right);
  }

  async function readBody(req) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) throw Object.assign(new Error("Mobile request exceeds the 16 MB limit."), { statusCode: 413 });
      chunks.push(chunk);
    }
    if (size === 0) return {};
    const value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Mobile request body must be a JSON object.");
    return value;
  }

  function sendJson(res, statusCode, value) {
    const body = serializeMobileValue(value);
    res.writeHead(statusCode, {
      "content-type": "application/json; charset=utf-8",
      "content-length": Buffer.byteLength(body),
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    });
    res.end(body);
  }

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    if (req.method === "GET" && url.pathname.endsWith("/api/mobile/health")) {
      return sendJson(res, 200, { ok: true, service: "octopus-mobile-host", protocol: 1 });
    }
    if (!url.pathname.endsWith("/api/mobile/rpc") && !url.pathname.endsWith("/api/mobile/subscribe")) {
      return sendJson(res, 404, { ok: false, error: { code: "not_found", message: "Unknown mobile endpoint." } });
    }
    if (req.method !== "POST") {
      res.setHeader("allow", "POST");
      return sendJson(res, 405, { ok: false, error: { code: "method_not_allowed", message: "Mobile RPC endpoints require POST." } });
    }
    const mediaType = String(req.headers["content-type"] ?? "").split(";", 1)[0].trim().toLowerCase();
    if (mediaType !== "application/json") {
      return sendJson(res, 415, { ok: false, error: { code: "unsupported_media_type", message: "Mobile RPC requests must use application/json." } });
    }
    if (!authenticate(req)) return sendJson(res, 401, { ok: false, error: { code: "unauthorized", message: "Mobile pairing token was rejected." } });
    let session;
    try { session = getSession(req.headers["x-octopus-client-id"]); }
    catch (error) { return sendJson(res, 400, { ok: false, error: { code: "invalid_client", message: error.message } }); }
    const requestLimit = consumeClientRequest(session.clientId);
    if (!requestLimit.allowed) {
      res.setHeader("retry-after", String(requestLimit.retryAfter));
      return sendJson(res, 429, { ok: false, error: { code: "rate_limited", message: "Too many mobile requests. Retry shortly.", retryable: true, retryAfter: requestLimit.retryAfter } });
    }
    try {
      const body = await readBody(req);
      if (body.clientId !== undefined && body.clientId !== session.clientId) {
        return sendJson(res, 400, { ok: false, error: { code: "client_id_mismatch", message: "The request client ID does not match its authenticated session." } });
      }
      if (url.pathname.endsWith("/api/mobile/subscribe")) {
        const event = typeof body.event === "string" ? body.event : "";
        if (body.enabled === true) session.subscribe(event);
        else session.unsubscribe(event);
        return sendJson(res, 200, { ok: true, value: { subscribed: body.enabled === true, event } });
      }
      const method = typeof body.method === "string" ? body.method : "";
      if (!method || method.startsWith("on") || typeof session.transport[method] !== "function") {
        return sendJson(res, 400, { ok: false, error: { code: "unknown_method", message: "The requested Octopus client operation is not available." } });
      }
      const args = reviveMobileValues(Array.isArray(body.args) ? body.args : []);
      const value = await session.transport[method](...args);
      return sendJson(res, 200, { ok: true, value: value === undefined ? null : value });
    } catch (error) {
      const statusCode = Number.isInteger(error?.statusCode) ? error.statusCode : 400;
      return sendJson(res, statusCode, { ok: false, error: {
        code: typeof error?.code === "string" ? error.code : "mobile_operation_failed",
        message: error instanceof Error ? error.message : String(error),
        retryable: error?.retryable === true,
      } });
    }
  });

  const webSockets = new WebSocketServer({ noServer: true, maxPayload: 1024 * 1024 });
  server.on("upgrade", (req, socket, head) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    if (!url.pathname.endsWith("/api/mobile/events") || !authenticate(req)) {
      socket.write("HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n");
      socket.destroy();
      return;
    }
    let session;
    try { session = getSession(req.headers["x-octopus-client-id"] ?? url.searchParams.get("clientId")); }
    catch {
      socket.write("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n");
      socket.destroy();
      return;
    }
    const requestLimit = consumeClientRequest(session.clientId);
    if (!requestLimit.allowed) {
      socket.write(`HTTP/1.1 429 Too Many Requests\r\nRetry-After: ${requestLimit.retryAfter}\r\nConnection: close\r\n\r\n`);
      socket.destroy();
      return;
    }
    webSockets.handleUpgrade(req, socket, head, (webSocket) => {
      session.sockets.add(webSocket);
      webSocket.once("close", () => session.sockets.delete(webSocket));
      webSocket.send(JSON.stringify({ event: "connected", payload: { clientId: session.clientId } }));
    });
  });

  function broadcast(channel, ...args) {
    for (const session of sessions.values()) session.emit(channel, args[0]);
  }

  async function start() {
    if (started) return { host, port, pairingTokenPath };
    const original = webContents.send;
    webContents.send = function mobileAwareSend(channel, ...args) {
      const result = original.call(this, channel, ...args);
      broadcast(channel, ...args);
      return result;
    };
    server.on("close", () => { webContents.send = original; });
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(port, host, () => { server.removeListener("error", reject); resolve(); });
    });
    started = true;
    const actualPort = server.address()?.port ?? port;
    console.info(`[Octopus mobile] authenticated host listening on http://${host}:${actualPort}; pairing token file: ${pairingTokenPath}`);
    return { host, port: actualPort, pairingTokenPath };
  }

  async function close() {
    for (const session of sessions.values()) session.close();
    sessions.clear();
    requestBuckets.clear();
    for (const socket of webSockets.clients) socket.close(1001, "Octopus mobile host shutting down");
    if (server.listening) await new Promise((resolve) => server.close(resolve));
    await new Promise((resolve) => webSockets.close(() => resolve()));
    started = false;
  }

  return { start, close, pairingTokenPath, port, host };
}


function reviveMobileValues(value) {
  if (Array.isArray(value)) return value.map(reviveMobileValues);
  if (!value || typeof value !== "object") return value;
  if (Object.keys(value).length === 1 && typeof value.__octopusMobileBinary === "string") {
    const encoded = value.__octopusMobileBinary;
    if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded)) {
      throw new Error("Mobile binary payload is not valid base64.");
    }
    return Buffer.from(encoded, "base64");
  }
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, reviveMobileValues(item)]));
}

function serializeMobileValue(value) {
  return JSON.stringify(value, (_key, item) => {
    if (Buffer.isBuffer(item)) return { __octopusMobileBinary: item.toString("base64") };
    if (item && item.type === "Buffer" && Array.isArray(item.data)) {
      return { __octopusMobileBinary: Buffer.from(item.data).toString("base64") };
    }
    if (ArrayBuffer.isView(item)) {
      return { __octopusMobileBinary: Buffer.from(item.buffer, item.byteOffset, item.byteLength).toString("base64") };
    }
    return item;
  });
}

function loadTestPairingToken(app, filePath, token) {
  if (process.env.NODE_ENV !== "test" || app.isPackaged === true) {
    throw new Error("A pairing-token override is only available to unpackaged test hosts.");
  }
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{40,}$/.test(token)) {
    throw new Error("The test pairing token must be at least 40 URL-safe characters.");
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 });
  fs.writeFileSync(filePath, `${token}\n`, { mode: 0o600 });
  try { fs.chmodSync(filePath, 0o600); } catch {}
  return token;
}

function loadOrCreatePairingToken(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 });
  try {
    const existing = fs.readFileSync(filePath, "utf8").trim();
    if (/^[A-Za-z0-9_-]{40,}$/.test(existing)) return existing;
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  const token = crypto.randomBytes(32).toString("base64url");
  const temporary = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, `${token}\n`, { mode: 0o600, flag: "wx" });
  fs.renameSync(temporary, filePath);
  try { fs.chmodSync(filePath, 0o600); } catch {}
  return token;
}

module.exports = { DEFAULT_PORT, createMobileRemoteHost, loadOrCreatePairingToken, reviveMobileValues, serializeMobileValue };
