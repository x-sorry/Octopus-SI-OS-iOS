const fs = require('node:fs');
const path = require('node:path');

const preloadPath = path.join(__dirname, '../electron/preload.cjs');
const source = fs.readFileSync(preloadPath, 'utf8');
const start = source.indexOf('contextBridge.exposeInMainWorld("octopusTransport", {');
if (start < 0) throw new Error('Could not locate the upstream octopusTransport declaration.');
const end = source.indexOf('\n});', start);
if (end < 0) throw new Error('Could not locate the end of the upstream octopusTransport declaration.');
const body = source.slice(start, end);
const methods = [...body.matchAll(/^\s{2}(?:async\s+)?([A-Za-z_$][\w$]*)\s*\(/gm)].map((match) => match[1]);
const unique = [...new Set(methods)];
const groups = [
  ['Events', (name) => name.startsWith('on')],
  ['Access and identity', (name) => /access|touchId|watcher|labAccess|administrator/i.test(name)],
  ['Chat and runtime', (name) => /chat|turn|runtime|boot|provider|model|usage|task|project|agent|history|search/i.test(name)],
  ['Files and artifacts', (name) => /file|attachment|artifact|pane|directory|download|save/i.test(name)],
  ['Voice and media', (name) => /dictation|microphone|camera|gesture|voice|audio/i.test(name)],
  ['Browser and computer', (name) => /browser|desktop|process|terminal|window|application|cdp/i.test(name)],
  ['Settings and extensions', (name) => /setting|appearance|theme|extension|surface|setup|update|support|clipboard|log/i.test(name)],
];
const assigned = new Set();
const lines = [
  '# iOS transport parity',
  '',
  `Generated from \`app/electron/preload.cjs\`. Exposed transport methods: **${unique.length}**.`,
  '',
  'The authenticated host routes the original preload transport for every exposed method. `Bridge` records whether the method uses RPC or WSS/local iOS adaptation. `iOS adaptation` remains `pending audit` until its interaction is tested on an iPhone; a bridge route alone is not feature parity.',
  '',
];
for (const [group, predicate] of groups) {
  const selected = unique.filter((name) => !assigned.has(name) && predicate(name));
  if (!selected.length) continue;
  for (const name of selected) assigned.add(name);
  lines.push(`## ${group}`, '', '| Method | Bridge | iOS adaptation | Notes |', '|---|---|---|---|');
  for (const name of selected) {
    const bridge = name.startsWith('on') ? 'WSS subscription' : 'Authenticated RPC';
    const adaptation = /^(windowZoomFactor|clientWindowBootstrap|windowState|onWindowStateChanged|onWindowPointerUpdate|onClientWindowCloseRequested|onClientWindowCloseCancelled|registerClientWindowCloseGuard|unregisterClientWindowCloseGuard|resolveClientWindowClose|setWindowChromeVisible|setWindowAppearance|setHistoryNavigationState|windowControl|updateState|onUpdateStateChanged|checkForUpdates|startAppUpdate|confirmAppUpdateConflict|cancelAppUpdate|openReleasePage|openProblemReport|openClientLogs|openClientWindow|closeQuickTaskWindow|openQuickTaskWindow|openTaskMonitorWindow|openWorkerEnvironmentWindow|openWorkerEnvironmentInMain|openRunInMain|setWorkerEnvironmentWindowPinned|setTaskMonitorWindowPinned|saveClientFile|downloadClientFileCopy|openClientFile|openClientFileWithApplication|listClientFileOpenTargets|startClientFileDrag|selectClientAttachments|stageDroppedAttachments|selectClientDirectory|touchIdStatus|setTouchIdEnabled|unlockWithTouchId|requestMicrophoneAccess|requestCameraAccess|cameraAccessStatus|copyText)$/.test(name) ? 'iOS adapter implemented' : 'pending audit';
    const note = name.startsWith('on') ? 'Upstream preload subscription is relayed over WSS.' : 'Verify handler behavior and UI workflow on iOS.';
    lines.push(`| \`${name}\` | ${bridge} | ${adaptation} | ${note} |`);
  }
  lines.push('');
}
const rest = unique.filter((name) => !assigned.has(name));
if (rest.length) {
  lines.push('## Other', '', '| Method | Bridge | iOS adaptation | Notes |', '|---|---|---|---|');
  for (const name of rest) lines.push(`| \`${name}\` | Authenticated RPC | pending audit | Audit and verify. |`);
}
const output = path.join(__dirname, '../../docs/ios-transport-parity.md');
fs.writeFileSync(output, `${lines.join('\n')}\n`);
console.log(`Generated ${output} with ${unique.length} transport methods.`);
