#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
IMAGE="${XTOOL_IMAGE:-xtool-build:latest}"
SDK_PATH="${SWIFT_SDKS_PATH:-$HOME/.swiftpm/swift-sdks}"
HOST_UID="$(id -u)"
HOST_GID="$(id -g)"

command -v docker >/dev/null || { echo "Docker is required." >&2; exit 1; }
command -v python3 >/dev/null || { echo "Python 3 is required for IPA packaging." >&2; exit 1; }
test -d "$SDK_PATH" || { echo "Darwin Swift SDK bundle not found at $SDK_PATH." >&2; exit 1; }
docker image inspect "$IMAGE" >/dev/null 2>&1 || { echo "Docker image '$IMAGE' is not available." >&2; exit 1; }

(cd "$ROOT/app" && npm run build:ios)

docker run --rm \
  -v "$SDK_PATH:/root/.swiftpm/swift-sdks" \
  -v "$ROOT/ios/OctopusMobile:/work" \
  -w /work \
  "$IMAGE" \
  sh -lc '/xtool/.build/release/xtool dev build --configuration release'

docker run --rm \
  -e HOST_UID="$HOST_UID" -e HOST_GID="$HOST_GID" \
  -v "$ROOT/ios/OctopusMobile:/work" \
  "$IMAGE" \
  sh -lc 'chown -R "$HOST_UID:$HOST_GID" /work/xtool'

python3 "$ROOT/ios/package-ipa.py"
