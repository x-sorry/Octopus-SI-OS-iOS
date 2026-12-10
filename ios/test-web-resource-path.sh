#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")" && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
swiftc "$root/OctopusMobile/Sources/OctopusMobile/WebResourcePath.swift" "$root/test-web-resource-path.swift" -o "$tmp/test-web-resource-path"
"$tmp/test-web-resource-path"
