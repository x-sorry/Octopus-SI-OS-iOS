# iOS port: implementation plan and feature inventory

## Goal

Deliver a signed-installable iOS app that preserves the upstream Octopus SI OS client design and capabilities. The existing React client is the source of truth for visual design and interaction. The Rust runtime, Home format, ledger, permissions, interfaces, providers, and tool execution remain upstream-owned; this port must not invent a second task store or weaken runtime policy.

## Verified repository facts

- The desktop UI is a React 19/Vite renderer (`app/src`, 432 TS/TSX files at audit time).
- The desktop host is Electron (`app/electron/main.cjs`, `preload.cjs`). The preload exposes `window.octopusTransport`; 191 `ipcMain.handle` / `ipcMain.on` registrations exist in the host.
- The frontend references the transport in 331 source locations. `app/src/electron.d.ts` is the typed client contract.
- The CLI is a separate client of the same Home/runtime and supports headless Linux. It can read/write projects, agents, tasks, messages, history, attachments and runtime status, but it is not a drop-in replacement for the desktop bridge.
- `octopus watch-stream` is read-only. It is not sufficient for a full mobile client.
- The Linux runtime's interface transports use Unix sockets internally. A mobile device cannot access those sockets directly. Remote access must terminate on the Omarchy host and authenticate before crossing into existing runtime APIs.
- Host Xtool 1.23.0 and a Darwin/iOS 27.1 SDK are installed. `xtool-build:latest` contains a built Xtool binary and Swift 6.4.1. Xtool can scaffold an iOS SwiftPM project. No Apple signing identity is configured in Xtool's own auth store; IPA can be built unsigned and signed separately with the user's certificate.

## Architecture decision

1. Keep the full React renderer and upstream styles. Do not recreate 432 screens in SwiftUI.
2. Bundle the Vite production output inside a small SwiftUI/WKWebView iOS shell.
3. Add an explicit, authenticated remote-client transport from the iPhone to the Omarchy-hosted Octopus client host over HTTPS/WSS (prefer the user's Tailscale network). The iOS shell owns endpoint configuration, Keychain credentials, native file/photo/audio pickers, camera/microphone permissions, share sheet, notifications and lifecycle handling.
4. Reuse existing desktop host services wherever platform-neutral. Add a remote RPC/event adapter at the host boundary rather than exposing internal Unix sockets or the ledger directly.
5. Keep the existing runtime admission, grants, interface descriptors, artifact contracts, ledger and policy checks authoritative. The mobile bridge is a client transport, not a privileged bypass.
6. Feature parity is tracked per transport method and per UI surface. Unsupported desktop-only actions must receive a deliberate iOS adaptation or an explicit, tested explanation; never a fake success or silent omission.

## Feature groups to preserve/adapt

- Core Home chat: streaming, messages, steering, stop, run status, transcript, search, history and recovery.
- Workspace: Projects, Agents, tasks, archive/restore/delete, task scheduling/triggers and source folders.
- Runtime inspection: Inbox, Dashboard, movements, ledger projections, topology, runs and artifacts.
- Model/provider management: provider discovery, model catalogue, reasoning tiers, connection status, API providers and ChatGPT sign-in/session support where the upstream contract allows it.
- Tooling: MCP/interfaces, Applications, Drivers, Extensions, browser sessions, terminal, desktop/process viewers and worker environments.
- Files: attachment staging, upload/download, previews, edits, diffs, save/discard, output/source panes and content-addressed artifacts.
- Voice: dictation, recordings, calls, audio artifacts, microphone/speaker route and transcription.
- Personalisation: theme, appearance, user preferences, client surfaces, onboarding, access control and biometric unlock adapted to Face ID.
- Mobile-native adaptations: touch gestures, safe areas, keyboard/composer behavior, file/photo pickers, share sheet, background/foreground reconnect, push/local notifications and iOS permission prompts.
- Desktop-only concepts needing explicit adaptation: multiple native windows/pane detachment, global shortcuts, menu bar, native app launching, drag between windows, native desktop/browser capture, process controls and OS-level file reveal. Keep their underlying capability where the host can provide it; adapt presentation and controls for one-screen touch UI.

## Build and acceptance gates

- A0: repository and feature inventory; no upstream files deleted.
- A1: iOS shell compiles for `arm64-apple-ios` with Xtool.
- A2: production React bundle builds and is embedded in the IPA.
- A3: authenticated HTTPS/WSS mobile bridge passes contract tests and refuses unauthenticated, replayed or out-of-scope requests.
- A4: parity matrix covers every exposed transport method; every method is implemented, adapted, or explicitly documented with a reason and test.
- A5: runtime end-to-end test using a disposable Home verifies chat, tool calls, permission prompts, history, projects, attachments and event reconnect.
- A6: unsigned IPA is generated and inspected; user's Feather certificate signs it; physical iPhone install and smoke test.

## Verified implementation checkpoint — 2026-12-09

- A0 inventory: completed; source tree and 245-method preload contract inventoried. No upstream files deleted.
- A1 iOS shell: completed; Xtool release build compiled for iOS 26+ / arm64 and emitted an app bundle.
- A2 renderer bundle: completed; Vite production build passed and the original React renderer (920 web files, including 868 asset files) is embedded in the IPA.
- A3 authenticated bridge: core RPC/WSS and binary transport tests pass, including unauthenticated RPC/WebSocket rejection, strict POST + JSON content type, malformed JSON rejection, unknown-event rejection, bounded request bodies, timing-safe pairing-token comparison, binary validation, authenticated client-ID binding and per-client token-bucket rate limiting (120-request burst, 10 requests/second refill). Replay protection and the remaining negative/security matrix still need audit; do not mark complete yet.
- A4 feature parity: in progress; all 245 preload methods are routed, 42 have explicit iOS adapters, and 203 remain pending interaction audit/adaptation.
- A5 live runtime smoke: passed against a fresh disposable `/tmp` Home. Verified app info, access status/configuration, boot status, runtime event subscription, defaults, provider interface discovery, attachment binary round-trip, support report generation and log export. Test host stopped after verification.
- A6 packaging: unsigned IPA generated and inspected at `ios/OctopusMobile/build/OctopusMobile-unsigned.ipa` (bundle `com.zana.octopusmobile`, 62.3 MiB, minimum iOS 26.0, iPhone+iPad families, web renderer embedded). Signing and physical-device installation remain unverified.
- iOS connection lifecycle: app authenticates with the host using the pairing token before opening the UI and restores the saved HTTPS host/token from Keychain on subsequent launches. The WSS event stream now suspends in the background, resumes in the foreground and reconnects with exponential backoff after network/server drops. The WKWebView native bridge, camera/microphone permission handler and host-folder prompt accept requests only from the bundled loopback origin, exact ephemeral port and main frame; external top-level links open outside the bridged WebView. Release builds disable Web Inspector.
- Existing Tailscale Serve configuration already contains `/octopus-mobile` -> `http://127.0.0.1:18765`; it was inspected but not changed. The full disposable-Home smoke test also passed through the actual HTTPS Serve route at `https://omarchy.taile41cd0.ts.net/octopus-mobile`, including WSS event delivery. The temporary host on port 18765 was stopped; the actual user Home host was not started.

## Known constraints

- A macOS app cannot be converted to iOS by changing its package extension. Electron/native macOS host code must be replaced or hosted remotely; the React client and platform-neutral business logic can be reused.
- iOS cannot run the Linux/macOS Octopus runtime as a background daemon with desktop-level privileges. The Omarchy PC remains the execution host; the iPhone is a first-class client/controller.
- A full port is larger than an IPA packaging task. The first build is only a shell until the transport, bundled renderer and parity work are complete.


## Mobile-specific parity blockers

- The browser.native.v1 viewer still uses Electron WebContentsView / owned-guest embedding on desktop. iOS now routes those surfaces through the existing canvas/screencast viewer using the owning Electron WebContents debugger directly, with model-active read-only enforcement; desktop retains its native embedding path. The adapter contract test covers native debugger frames, acknowledgements, input and read-only state. A live native-browser session still needs end-to-end emulator verification, including downloads and file chooser behavior.
- Desktop surface streaming is implemented in the React client, but its native capture/input path still needs an iOS end-to-end session test.
- iOS background execution cannot keep the current WSS session alive indefinitely. Foreground reconnect is implemented; APNs/push delivery and background notification continuity remain separate work.
- Microphone/camera permission adapters are present. Screen capture, voice sessions, and camera/microphone streaming still require device-level verification; the Linux VM cannot prove physical-device media behavior.
- Global desktop shortcuts, system tray menus, macOS login items, and Electron window chrome require native iOS equivalents or explicit unsupported states. They must not silently report success.

## Current emulator validation

- Target: vphone-linux on a Linux/QEMU host, iPhone17,3 (iPhone 16), iOS 27.0.1 build 24A446, 2x display scale. This is a non-Apple emulator, not Apple Simulator, and it is not the exact iPhone 13 Pro Max developer-beta build.
- Normal iOS boot completed. The first-boot DataMigrator ran, the setup script applied its trimmed service profile and display-scale changes through its planned reboots, and the final guest is unlocked with setup marked complete. The vphoned guest control API is responding.
- The CFW guest profile is installed. The optional TextRecognition patch could not find `TextRecognition.framework/Resources` on this firmware, so the guest OCR method is unavailable; screenshots and the accessibility tree work. This does not prevent the app from launching.
- GPU bring-up: QEMU's AMD RADV/Vulkan path initially could not import the guest display buffers. `run-vphone.sh` now uses a shrink-sealed memfd with 2 MiB alignment on 4 KiB Linux hosts, allowing `/dev/udmabuf` to export the pages. The VM now boots and renders in the floating, pinned phone window on the Omarchy desktop.
- Graphics fidelity is not complete: the current Reims/Metal-to-Vulkan run is still in census mode and reports unresolved Metal feature categories (`CopiedHostPages`, `ExtendedRangeBlendSource`, and `ExtendedRangeBlendsStoredCodes`). The display is usable for current UI smoke tests, but this is not a claim of full Metal parity.
- The unsigned `com.zana.octopusmobile` IPA (62.4 MiB, 915 embedded files) was installed in the guest. `apps.launch` returned `frontmost_verified: true`; the app was observed in the foreground and relaunched successfully after the setup script's final reboot.
- Screen-level verification: `screen.screenshot` captured the onboarding UI at 323 × 700, and `ui.tree` returned the expected accessible controls. The host URL field accepts the Tailscale HTTPS URL. From inside the guest, `omarchy.taile41cd0.ts.net` resolves to the host's Tailscale address and TCP 443 connects. A deliberately invalid test token produced the expected “Mobile pairing token was rejected” response, confirming the HTTPS route and authentication rejection path. A valid authenticated session, WSS event stream, and connected React WebView have not yet been verified in the guest.
- The real pairing token was not entered into the emulator. The app is left on its onboarding screen with the host URL retained and no test token persisted. The user's physical iPhone has not been touched; the IPA remains unsigned for the user's Feather workflow.
- Existing Tailscale Serve configuration was not changed; `/octopus-mobile` still points to `http://127.0.0.1:18765`.

## Validation checkpoint (2026-12-09)

- `./ios/build-ipa.sh`: passed after the native-browser fallback changes; generated `com.zana.octopusmobile` unsigned IPA (65,402,646 bytes, 62.4 MiB). The IPA is intentionally unsigned for the user's Feather workflow; the Linux guest installer signs its own guest copy.
- `npx tsc --noEmit`, `npm run check:design-system`, and `git diff --check`: passed.
- `npm run test:mobile-bridge`: passed after adding authenticated per-client rate limiting and client-ID binding (3/3 remote-host tests). `node scripts/test-ios-webview-bridge.cjs` passed. Coverage includes RPC, binary bridge values, WSS reconnect, origin isolation, media permissions, byte ranges, traversal protection, file picker, clipboard, file sharing, support reports, log export, Face ID adapter and single-window navigation.
- `node scripts/test-cdp-viewer.cjs` and `node scripts/test-browser-surface.cjs`: passed. The CDP viewer test now exercises the Electron Debugger adapter used by iOS native-browser surfaces, including screencast frames/acks, mouse input and model-active read-only mode.
- UI/client regression scripts passed: chat composer, agent templates, chat trace, client navigation, client interface contracts, context menu, extensions, setup, files contracts, and provider metadata.
- `npm run test:local-packages`: passed with `umask 022` (the host's default `0077` masks the fixture's expected `0750` executable mode).
- Disposable-host smoke test passed: app info/access status, same-client WSS reconnect, runtime events, defaults, provider interfaces, binary attachment round-trip/hash, support report, and log export.
- The separate `test:local-package-closure` suite remains unverified because its pinned Codex 0.172.0 Linux release asset download timed out; this is not a mobile bridge failure.
- Guest IPA installation and onboarding-screen verification are now complete. Authenticated pairing, the connected WebView/WSS session, and full graphics-fidelity testing remain outstanding.
