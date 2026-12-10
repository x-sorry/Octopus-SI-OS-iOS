const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { TextEncoder } = require('node:util');

async function main() {
  const repoRoot = path.resolve(__dirname, '../..');
  const source = fs.readFileSync(path.join(repoRoot, 'ios/OctopusMobile/Sources/OctopusMobile/ContentView.swift'), 'utf8');
  const start = source.indexOf('private static func bridgeScript(serverURL: URL) -> String {');
  const stringStart = source.indexOf('return """', start) + 'return """'.length;
  const end = source.indexOf('\n        """', stringStart);
  assert.ok(start >= 0 && stringStart >= 0 && end > stringStart, 'Swift bridge script must exist');
  const script = source.slice(stringStart, end).replace('\\(server)', JSON.stringify('http://127.0.0.1:18765'));
  const posted = [];
  const dispatched = [];
  let filePickerClicked = false;
  const input = { click() { filePickerClicked = true; } };
  const location = {
    href: 'http://127.0.0.1:18765/index.html',
    get search() { return new URL(this.href).search; },
    assign(value) { this.href = value; },
  };
  class TestCustomEvent { constructor(type, options = {}) { this.type = type; this.detail = options.detail; } }
  const window = {
    webkit: { messageHandlers: { octopus: { postMessage(value) { posted.push(value); } } } },
    location,
    prompt: () => null,
    dispatchEvent(event) { dispatched.push(event); },
  };
  const document = { querySelector: () => input };
  const context = {
    window, document, console, URL, URLSearchParams, CustomEvent: TestCustomEvent, TextEncoder, btoa: (value) => Buffer.from(value, 'binary').toString('base64'),
    atob: (value) => Buffer.from(value, 'base64').toString('binary'),
  };
  const vmContext = vm.createContext(context);
  vm.runInContext(script, vmContext, { timeout: 2_000 });

  const appInfoPromise = window.octopusTransport.appInfo();
  const appInfoCall = posted.pop();
  assert.equal(appInfoCall.method, 'appInfo');
  window.__octopusMobileResolve(appInfoCall.id, true, { name: 'Octopus' });
  assert.equal((await appInfoPromise).name, 'Octopus');

  const bytes = vm.runInContext('new Uint8Array([0, 1, 2, 127, 128, 255])', vmContext);
  const binaryPromise = vm.runInContext("window.octopusTransport.appendClientAttachmentStage({ id: 'stage-1', bytes: new Uint8Array([0, 1, 2, 127, 128, 255]) })", vmContext);
  const binaryCall = posted.pop();
  assert.equal(binaryCall.method, 'appendClientAttachmentStage');
  assert.equal(binaryCall.args[0].bytes.__octopusMobileBinary, Buffer.from(bytes).toString('base64'));
  window.__octopusMobileResolve(binaryCall.id, true, null);
  await binaryPromise;

  let eventPayload = null;
  const unsubscribe = window.octopusTransport.onRuntimeHostState((payload) => { eventPayload = payload; });
  const subscribeCall = posted.pop();
  assert.deepEqual({ type: subscribeCall.type, event: subscribeCall.event, enabled: subscribeCall.enabled }, { type: 'subscribe', event: 'onRuntimeHostState', enabled: true });
  window.__octopusMobileEmit('onRuntimeHostState', { ready: true });
  assert.equal(eventPayload.ready, true);
  unsubscribe();
  assert.equal(posted.pop().enabled, false);

  const selection = await window.octopusTransport.selectClientAttachments();
  assert.equal(selection.canceled, true);
  assert.equal(filePickerClicked, true);

  window.prompt = () => '/workspace/Documents;/workspace/Projects';
  const directoryPromise = window.octopusTransport.selectClientDirectory({ mode: 'directory', allowMultiple: true, title: 'Choose folders' });
  const rootsCall = posted.pop();
  assert.equal(rootsCall.method, 'osFileRoots');
  window.__octopusMobileResolve(rootsCall.id, true, { roots: [{ id: 'workspace', label: 'Workspace', path: '/workspace' }] });
  await new Promise((resolve) => setImmediate(resolve));
  const firstDirectory = posted.pop();
  assert.equal(firstDirectory.method, 'listOsFiles');
  assert.equal(firstDirectory.args[0].path, 'Documents');
  window.__octopusMobileResolve(firstDirectory.id, true, { entries: [] });
  await new Promise((resolve) => setImmediate(resolve));
  const secondDirectory = posted.pop();
  assert.equal(secondDirectory.method, 'listOsFiles');
  assert.equal(secondDirectory.args[0].path, 'Projects');
  window.__octopusMobileResolve(secondDirectory.id, true, { entries: [] });
  const directoryResult = await directoryPromise;
  assert.equal(directoryResult.paths.length, 2);
  assert.equal(directoryResult.paths[0], '/workspace/Documents');
  window.prompt = () => null;

  const copyPromise = window.octopusTransport.copyText('copied');
  const copyCall = posted.pop();
  assert.equal(copyCall.type, 'clipboardWrite');
  assert.equal(copyCall.text, 'copied');
  window.__octopusMobileResolve(copyCall.id, true, true);
  assert.equal(await copyPromise, true);

  const savePromise = vm.runInContext("window.octopusTransport.saveClientFile({ bytes: new Uint8Array([0, 1, 2, 127, 128, 255]), filename: 'sample.txt' })", vmContext);
  const saveCall = posted.pop();
  assert.equal(saveCall.type, 'shareFile');
  assert.equal(saveCall.action, 'save');
  assert.equal(saveCall.bytes.__octopusMobileBinary, Buffer.from(bytes).toString('base64'));
  window.__octopusMobileResolve(saveCall.id, true, { saved: true, filename: 'sample.txt' });
  const saveResult = await savePromise;
  assert.equal(saveResult.saved, true);
  assert.equal(saveResult.filename, 'sample.txt');
  const openPromise = vm.runInContext("window.octopusTransport.openClientFile({ bytes: new Uint8Array([0, 1, 2, 127, 128, 255]), filename: 'sample.txt', action: 'open' })", vmContext);
  const openCall = posted.pop();
  assert.equal(openCall.type, 'shareFile');
  assert.equal(openCall.action, 'open');
  window.__octopusMobileResolve(openCall.id, true, { opened: true, path: '/tmp/sample.txt' });
  const openResult = await openPromise;
  assert.equal(openResult.opened, true);
  assert.equal(openResult.path, '/tmp/sample.txt');
  const openTargets = await window.octopusTransport.listClientFileOpenTargets({ filename: 'sample.txt' });
  assert.equal(openTargets.applications.length, 0);
  assert.equal(openTargets.preferredApplicationId, null);

  const supportCollectPromise = window.octopusSupport.collect(false);
  const supportCollectCall = posted.pop();
  assert.equal(supportCollectCall.method, 'collectSupportReportMobile');
  window.__octopusMobileResolve(supportCollectCall.id, true, { report: { report_id: 'report-1' }, source: { kind: 'current', name: 'Current Home' } });
  const supportCollectResult = await supportCollectPromise;
  assert.equal(supportCollectResult.report.report_id, 'report-1');

  const supportCopyPromise = window.octopusSupport.copy({ reportId: 'report-1', description: 'Test issue' });
  const supportTextCall = posted.pop();
  assert.equal(supportTextCall.method, 'supportReportTextMobile');
  window.__octopusMobileResolve(supportTextCall.id, true, { text: 'safe diagnostic report', reportId: 'report-1' });
  await new Promise((resolve) => setImmediate(resolve));
  const supportCopyCall = posted.pop();
  assert.equal(supportCopyCall.type, 'clipboardWrite');
  assert.equal(supportCopyCall.text, 'safe diagnostic report');
  window.__octopusMobileResolve(supportCopyCall.id, true, true);
  assert.equal((await supportCopyPromise).copied, true);

  const supportSavePromise = window.octopusSupport.save({ reportId: 'report-1', description: 'Test issue' });
  const supportSaveTextCall = posted.pop();
  window.__octopusMobileResolve(supportSaveTextCall.id, true, { text: 'safe diagnostic report', reportId: 'report-1' });
  await new Promise((resolve) => setImmediate(resolve));
  const supportSaveCall = posted.pop();
  assert.equal(supportSaveCall.type, 'shareFile');
  assert.equal(supportSaveCall.action, 'save');
  window.__octopusMobileResolve(supportSaveCall.id, true, { saved: true, filename: 'Octopus-report-report-1.txt' });
  assert.equal((await supportSavePromise).saved, true);

  const supportIssuePromise = window.octopusSupport.openIssue({ reportId: 'report-1', description: 'Test issue' });
  const supportIssueCall = posted.pop();
  assert.equal(supportIssueCall.method, 'supportIssueUrlMobile');
  window.__octopusMobileResolve(supportIssueCall.id, true, { url: 'https://github.com/miuuyy/Octopus-SI-OS/issues/new' });
  await new Promise((resolve) => setImmediate(resolve));
  const supportOpenCall = posted.pop();
  assert.equal(supportOpenCall.type, 'openURL');
  window.__octopusMobileResolve(supportOpenCall.id, true, { opened: true });
  assert.equal((await supportIssuePromise).opened, true);

  const logsPromise = window.octopusTransport.openClientLogs();
  const logsExportCall = posted.pop();
  assert.equal(logsExportCall.method, 'exportClientLogs');
  window.__octopusMobileResolve(logsExportCall.id, true, { filename: 'octopus-client.jsonl', base64: Buffer.from('log-data').toString('base64'), bytes: 8, truncated: false });
  await new Promise((resolve) => setImmediate(resolve));
  const logsShareCall = posted.pop();
  assert.equal(logsShareCall.type, 'shareFile');
  assert.equal(logsShareCall.action, 'save');
  assert.equal(logsShareCall.bytes.__octopusMobileBinary, Buffer.from('log-data').toString('base64'));
  window.__octopusMobileResolve(logsShareCall.id, true, { saved: true, filename: 'octopus-client.jsonl' });
  assert.equal((await logsPromise).saved, true);

  const unlockPromise = window.octopusTransport.unlockAccess('test-password');
  const unlockCall = posted.pop();
  window.__octopusMobileResolve(unlockCall.id, true, { profile: 'live' });
  await unlockPromise;
  const faceIdPromise = window.octopusTransport.setTouchIdEnabled(true);
  const faceIdCall = posted.pop();
  assert.equal(faceIdCall.type, 'faceIdSetEnabled');
  assert.equal(faceIdCall.password, 'test-password');
  window.__octopusMobileResolve(faceIdCall.id, true, { available: true, enrolled: true, prompted: false });
  const faceIdResult = await faceIdPromise;
  assert.equal(faceIdResult.available, true);
  assert.equal(faceIdResult.enrolled, true);
  assert.equal(faceIdResult.prompted, false);

  const releasePromise = window.octopusTransport.openReleasePage('https://github.com/miuuyy/Octopus-SI-OS/releases');
  const releaseCall = posted.pop();
  assert.equal(releaseCall.type, 'openURL');
  window.__octopusMobileResolve(releaseCall.id, true, { opened: true });
  assert.equal((await releasePromise).opened, true);

  const reportRoute = await window.octopusTransport.openProblemReport();
  assert.equal(reportRoute.windowMode, 'support');
  assert.equal(new URL(location.href).searchParams.get('window'), 'support');
  window.octopusTransport.windowControl('close');

  const taskMonitor = await window.octopusTransport.openTaskMonitorWindow('run-42');
  assert.equal(taskMonitor.windowMode, 'task-monitor');
  assert.equal(new URL(location.href).searchParams.get('runId'), 'run-42');
  window.octopusTransport.windowControl('close');
  assert.equal(new URL(location.href).searchParams.has('window'), false);

  await vm.runInContext("window.octopusTransport.openWorkerEnvironmentWindow({ runId: 'run-42', workerEnvironmentId: 'worker-7', panelKind: 'files' })", vmContext);
  assert.equal(dispatched.at(-1).type, 'octopus:open-worker-environment-pane');
  assert.equal(dispatched.at(-1).detail.schemaVersion, 1);
  assert.equal(dispatched.at(-1).detail.workerEnvironmentId, 'worker-7');

  location.assign('http://127.0.0.1:18765/index.html?window=task-monitor&runId=run-42');
  await vm.runInContext("window.octopusTransport.openWorkerEnvironmentWindow({ runId: 'run-42', workerEnvironmentId: 'worker-7', panelKind: 'browser' })", vmContext);
  const workerURL = new URL(location.href);
  assert.equal(workerURL.searchParams.get('window'), 'worker-environment');
  assert.equal(workerURL.searchParams.get('environmentId'), 'worker-7');
  assert.equal(workerURL.searchParams.get('panel'), 'browser');
  window.octopusTransport.windowControl('close');
  assert.equal(new URL(location.href).searchParams.has('window'), false);

  assert.match(source, /private func isTrustedMainFrame\(_ frame: WKFrameInfo\)/, 'native bridge must have a trusted main-frame origin guard');
  assert.match(source, /requestMediaCapturePermissionFor[\s\S]*?guard isTrustedMainFrame\(frame\)/, 'media permission prompts must reject untrusted frames');
  assert.match(source, /runJavaScriptTextInputPanelWithPrompt[\s\S]*?guard isTrustedMainFrame\(frame\)/, 'native folder prompts must reject untrusted frames');
  assert.match(source, /scenePhase == \.active/, 'the WebView bridge must observe app foreground state');
  assert.match(source, /retryDelay = min\(retryDelay \* 2, 30_000_000_000\)/, 'WSS reconnect must use bounded exponential backoff');
  const localServer = fs.readFileSync(path.join(repoRoot, 'ios/OctopusMobile/Sources/OctopusMobile/LocalWebServer.swift'), 'utf8');
  assert.match(localServer, /WebResourcePath\.resolve/, 'local assets must use the symlink-safe resource path guard');
  assert.match(localServer, /ByteRangeParser\.parse/, 'local assets must support media byte ranges');
  assert.match(localServer, /Accept-Ranges: bytes/, 'local assets must advertise byte-range support');

  console.log('iOS WebView bridge: RPC, binary transfer, WSS reconnect, origin isolation, media permissions, byte ranges, traversal protection, file picker, clipboard, file sharing, support reports, log export, Face ID and single-window navigation passed.');
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
