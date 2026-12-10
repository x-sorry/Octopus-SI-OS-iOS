# Octopus Mobile

The iOS app is a SwiftUI shell around the original Octopus React client. The web renderer is built from `app/` and copied into the Swift package resources. The app serves its bundled web client from a loopback-only HTTP listener inside WKWebView so Vite's relative ES modules, workers, fonts and WASM assets work on iOS. The server enforces a symlink-resolved resource-root boundary, supports byte-range requests for media seeking/streaming, and supplies audio/video MIME types. Remote client calls are bridged natively to the authenticated Octopus host on Omarchy.

## Build an unsigned IPA

```sh
./ios/build-ipa.sh
```

The build uses the existing `xtool-build:latest` Docker image and the Darwin SDK bundle at `~/.swiftpm/swift-sdks`. Override `XTOOL_IMAGE` or `SWIFT_SDKS_PATH` if your installation uses different paths. Xtool's `--ipa` convenience flag requires the `zip` executable inside the container; the build script instead packages the unsigned `.app` with `ios/package-ipa.py` using Python's standard library.

The output is `ios/OctopusMobile/build/OctopusMobile-unsigned.ipa`. It targets iOS 26 or later, includes the microphone, camera and Face ID usage descriptions, and is intentionally unsigned. Sign it with your own Apple development/distribution certificate and matching provisioning profile before installing through Feather. The repository release intentionally contains the unsigned IPA; no certificate, private key, provisioning profile or device identifier is included.

## Tests

```sh
cd app
npm run test:mobile-bridge
cd ..
./ios/test-byte-ranges.sh
./ios/test-web-resource-path.sh
```

The live `smoke-mobile-host.cjs` test deliberately refuses to run unless `OCTOPUS_MOBILE_TEST_MODE=1` is set and both the Octopus Home and access credential paths are inside a disposable `/tmp` directory. Start a test host with a fresh temporary Home and `OCTOPUS_CLIENT_ACCESS_PATH` / `OCTOPUS_CLIENT_LAB_ACCESS_PATH` pointed inside that same directory before running it. Set OCTOPUS_MOBILE_TEST_PASSWORD to a disposable password when you need to unlock a second test client; otherwise the smoke test generates a random one. Do not point the smoke test at the user's normal Home.

## Pair the iPhone over Tailscale

The iPhone is a remote client; the Octopus runtime stays on the Linux host. Both devices must be signed in to the same tailnet and the host must be online.

1. On the Omarchy host, open the Octopus checkout and start the hidden mobile host from `app/`:

   ```sh
   npm run mobile:host
   ```

   This uses the Home selected by the Octopus desktop client. The host binds only to `127.0.0.1:18765` and writes a cryptographically random 256-bit pairing token to the selected Home's `client/mobile/pairing-token` with mode `0600`.
2. Expose the loopback listener through Tailscale Serve (tailnet only):

   ```sh
   tailscale serve --bg --set-path /octopus-mobile http://127.0.0.1:18765
   ```

   Do not bind the mobile RPC host to `0.0.0.0`, a LAN interface or the public internet. Keep the existing Serve path if it is already configured.
3. In the host checkout's `app/` directory, print the pairing token:

   ```sh
   npm run mobile:pairing-token
   ```

   Treat the output like a password. Do not paste it into GitHub, an issue, a screenshot or a public QR code. The token is not included in the IPA or repository.
4. On the iPhone, install the IPA you signed with Feather. In Octopus Mobile, enter the tailnet HTTPS address (for example `https://omarchy.<your-tailnet>.ts.net/octopus-mobile`) and the token from step 3, then connect.

The pairing token grants access to the Octopus client host. Keep it private. To revoke access, stop the host and remove the token file from the selected Home's `client/mobile/` directory; restart the host to generate a fresh token. Do not delete or rotate the separate Octopus runtime access credentials.

The hidden host loads a minimal Electron renderer rather than a second copy of the React desktop UI. The event socket is suspended when the app backgrounds and reconnects with exponential backoff (1–30 seconds) when the app returns or the network drops. Native bridge calls, camera/microphone grants and host-folder prompts are restricted to the bundled loopback origin in the main frame. The host executes the original `preload.cjs` transport functions against the existing Electron IPC handlers, preserving their access-token and validation behavior. File bytes cross the bridge in bounded base64 chunks and are restored to Buffers before reaching the original handlers.

## Current status

The iOS shell, bundled React UI, authenticated host bridge, foreground-aware WSS event reconnect, binary file attachment staging, host-directory path selection, native clipboard, Face ID-backed credential storage, microphone/camera permissions, iOS share-sheet file export/open flows, support-report view and bounded client-log export are implemented. Desktop multi-window actions are adapted to a single iPhone window: Worker Environment opens in the existing secondary pane, while Quick Task, Task Monitor and Problem Report become full-screen views with a return-to-main action. Desktop updater controls are replaced with an iOS/Feather update notice. `app/scripts/test-mobile-remote-host.cjs` also checks rejected unauthenticated WebSockets, unsupported HTTP methods/content types, malformed JSON, unknown event subscriptions and invalid base64. The disposable-Home-only `app/scripts/smoke-mobile-host.cjs` and `app/scripts/test-ios-webview-bridge.cjs` cover the host transport, live IPC/event path, binary transfer, support-report generation, log export and native bridge flows.

This remains an active port, not a feature-complete release. The host-directory picker currently asks for one or more admitted host paths rather than showing a graphical remote folder browser. Host-installed-app selection and file drag-out are replaced by the iOS share sheet. Native browser and desktop surfaces, notifications, background task continuity, the ChatGPT OAuth handoff from iPhone, full voice/camera session verification, and the remaining transport parity audit still require implementation and physical-device verification. A generated unsigned IPA is not evidence of full feature parity.
