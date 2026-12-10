# Octopus Mobile iOS 0.1.0

This is the first installable iOS test build of the Octopus SI OS client port.

## Included

- SwiftUI application shell with the original production React client bundled locally.
- Authenticated HTTPS RPC and WSS event transport to the Octopus host.
- Tailscale Serve-compatible host endpoint, 256-bit pairing token and Keychain persistence.
- Native iOS file/photo selection, clipboard, share-sheet export, Face ID integration and media permission adapters.
- Single-window adaptations for desktop multi-window workflows.
- Native-browser projected surface path using host-side screencast transport.

## Install

1. Download `OctopusMobile-unsigned.ipa` from this release.
2. Sign it with your own certificate and matching provisioning profile in Feather.
3. Install it on an iPhone/iPad running iOS 26 or later.
4. Follow [the pairing guide](../../blob/port/ios-client/ios/README.md#pair-the-iphone-over-tailscale).

## Known limitations

This is an active port, not a claim of complete desktop feature parity. The transport exposes 245 upstream methods; 42 have explicit iOS adapters and the rest still need interaction audit/adaptation. Native browser/desktop surfaces, notification continuity, ChatGPT OAuth handoff, full voice/camera sessions and several desktop-only interactions still need implementation or device verification. See [the port plan](../../blob/port/ios-client/docs/ios-port-plan.md) and [transport parity matrix](../../blob/port/ios-client/docs/ios-transport-parity.md).

The IPA is intentionally unsigned. No signing certificate, private key, provisioning profile, device identifier, pairing token or host credential is included.
