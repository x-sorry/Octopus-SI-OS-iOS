const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const WebSocket = require('ws');

async function main() {
  if (process.env.OCTOPUS_MOBILE_TEST_MODE !== '1') throw new Error('Refusing to run against a normal Octopus Home. Set OCTOPUS_MOBILE_TEST_MODE=1 and use a fresh disposable /tmp Home.');
  const home = (process.env.OCTOPUS_HOME ?? '').trim();
  const accessPath = (process.env.OCTOPUS_CLIENT_ACCESS_PATH ?? '').trim();
  const labAccessPath = (process.env.OCTOPUS_CLIENT_LAB_ACCESS_PATH ?? '').trim();
  if (!home.startsWith(path.join(os.tmpdir(), '')) || !accessPath.startsWith(home + path.sep) || !labAccessPath.startsWith(home + path.sep)) {
    throw new Error('The mobile smoke test requires OCTOPUS_HOME and both access credential paths to be inside a disposable /tmp directory.');
  }
  const tokenFile = path.join(home, 'client', 'mobile', 'pairing-token');
  const token = fs.readFileSync(tokenFile, 'utf8').trim();
  const clientId = '12345678-1234-4234-8234-123456789abc';
  const base = process.env.OCTOPUS_MOBILE_URL || 'http://127.0.0.1:18765';
  const health = await fetch(`${base}/api/mobile/health`);
  console.log('health', health.status, (await health.json()).service);
  for (const method of ['appInfo', 'accessStatus', 'bootStatus']) {
    const response = await fetch(`${base}/api/mobile/rpc`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'x-octopus-client-id': clientId },
      body: JSON.stringify({ method, args: [], clientId }),
    });
    const result = await response.json();
    const summary = result.ok
      ? { keys: Object.keys(result.value ?? {}).slice(0, 12) }
      : { error: result.error?.code, message: result.error?.message };
    console.log(method, response.status, result.ok, JSON.stringify(summary));
  }
  const testPassword = process.env.OCTOPUS_MOBILE_TEST_PASSWORD || ('mobile-smoke-' + crypto.randomBytes(18).toString('hex'));
  if (process.env.OCTOPUS_MOBILE_SKIP_CONFIGURE !== '1') {
    const configured = await fetch(base + '/api/mobile/rpc', { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json', 'x-octopus-client-id': clientId }, body: JSON.stringify({ method: 'configureAccess', args: [testPassword], clientId }) });
    const configuredResult = await configured.json();
    console.log('configureAccess', configured.status, configuredResult.ok, configuredResult.error?.message || '');
  }
  const socketBase = base.replace(/^https:/, 'wss:').replace(/^http:/, 'ws:');
  const socket = new WebSocket(`${socketBase}/api/mobile/events`, { headers: { authorization: `Bearer ${token}`, 'x-octopus-client-id': clientId } });
  await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject); });
  await fetch(`${base}/api/mobile/subscribe`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'x-octopus-client-id': clientId }, body: JSON.stringify({ event: 'onRuntimeHostState', enabled: false, clientId }) });
  const eventPromise = new Promise((resolve, reject) => { const timer = setTimeout(() => reject(new Error('Runtime event timed out')), 3000); socket.on('message', data => { const packet = JSON.parse(data.toString()); if (packet.event === 'onRuntimeHostState') { clearTimeout(timer); socket.removeAllListeners('message'); resolve(packet); } }); });
  const subscription = await fetch(`${base}/api/mobile/subscribe`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'x-octopus-client-id': clientId }, body: JSON.stringify({ event: 'onRuntimeHostState', enabled: true, clientId }) });
  console.log('subscribe', subscription.status);
  const event = await eventPromise;
  console.log('event', event.event, Object.keys(event.payload ?? {}).slice(0, 8));
  await new Promise((resolve) => { socket.once('close', resolve); socket.close(); });
  const reconnectedSocket = new WebSocket(socketBase + '/api/mobile/events', { headers: { authorization: 'Bearer ' + token, 'x-octopus-client-id': clientId } });
  await new Promise((resolve, reject) => { reconnectedSocket.once('open', resolve); reconnectedSocket.once('error', reject); });
  const reconnectedEventPromise = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Reconnected runtime event timed out')), 3000);
    reconnectedSocket.on('message', data => {
      const packet = JSON.parse(data.toString());
      if (packet.event === 'onRuntimeHostState') {
        clearTimeout(timer);
        reconnectedSocket.removeAllListeners('message');
        resolve(packet);
      }
    });
  });
  const subscribeAgain = async (enabled) => fetch(base + '/api/mobile/subscribe', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json', 'x-octopus-client-id': clientId },
    body: JSON.stringify({ event: 'onRuntimeHostState', enabled, clientId }),
  });
  await subscribeAgain(false);
  await subscribeAgain(true);
  const reconnectedEvent = await reconnectedEventPromise;
  reconnectedSocket.close();
  console.log('wssReconnect', reconnectedEvent.event, 'same-client-session');
  for (const method of ['accessStatus', 'defaults', 'providerInterfaces']) {
    const response = await fetch(`${base}/api/mobile/rpc`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'x-octopus-client-id': clientId }, body: JSON.stringify({ method, args: [], clientId }) });
    const result = await response.json();
    const summary = result.ok ? { keys: Object.keys(result.value ?? {}).slice(0, 12) } : { error: result.error?.code, message: result.error?.message };
    console.log(method, response.status, result.ok, JSON.stringify(summary));
  }
  const bytes = Buffer.from('Octopus iOS mobile bridge binary smoke test');
  const call = async (method, args) => {
    const response = await fetch(`${base}/api/mobile/rpc`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'x-octopus-client-id': clientId }, body: JSON.stringify({ method, args, clientId }) });
    const result = await response.json();
    if (!result.ok) throw new Error(`${method}: ${result.error?.message || 'failed'}`);
    return result.value;
  };
  const stage = await call('beginClientAttachmentStage', [{ name: 'mobile-bridge-smoke.txt', label: 'operator.file.text', type: 'text/plain', size: bytes.length, lastModified: Date.now() }]);
  await call('appendClientAttachmentStage', [{ id: stage.id, bytes: { __octopusMobileBinary: bytes.toString('base64') } }]);
  const handle = await call('finalizeClientAttachmentStage', [{ id: stage.id }]);
  const preview = await call('readClientAttachmentPreview', [{ id: handle.id, contentHash: handle.contentHash }]);
  const recovered = Buffer.from(preview.base64, 'base64');
  console.log('attachmentBinaryRoundTrip', recovered.equals(bytes), handle.contentHash ? 'content-hash-present' : 'missing-hash');
  await call('discardClientAttachmentStages', [[handle]]);
  const support = await call('collectSupportReportMobile', [{ includeDetails: false, source: 'current' }]);
  if (support.report?.schema !== 'octopus.client_support_report') throw new Error('Support report collection failed.');
  const supportText = await call('supportReportTextMobile', [{ reportId: support.report.report_id, description: 'Disposable mobile bridge smoke test.' }]);
  if (!supportText.text.includes('Octopus problem report')) throw new Error('Support report text generation failed.');
  const issue = await call('supportIssueUrlMobile', [{ reportId: support.report.report_id, description: 'Disposable mobile bridge smoke test.' }]);
  if (new URL(issue.url).hostname !== 'github.com') throw new Error('Support issue URL generation failed.');
  console.log('mobileSupportReport', support.report.schema, 'text-bytes', Buffer.byteLength(supportText.text), 'issue-host', new URL(issue.url).hostname);
  const logs = await call('exportClientLogs', []);
  const logBytes = Buffer.from(logs.base64, 'base64');
  if (logBytes.length !== logs.bytes || !logBytes.includes(Buffer.from('diagnostics.logs_exported'))) throw new Error('Client log export failed.');
  console.log('clientLogExport', logs.filename, 'bytes', logs.bytes, 'truncated', logs.truncated);
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; });
