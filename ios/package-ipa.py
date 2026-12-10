#!/usr/bin/env python3
"""Package an xtool-built .app into an unsigned IPA using only Python's stdlib."""
from __future__ import annotations

import argparse
import os
import plistlib
import stat
import zipfile
from pathlib import Path


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--app", type=Path, default=Path("ios/OctopusMobile/xtool/OctopusMobile.app"))
    parser.add_argument("--output", type=Path, default=Path("ios/OctopusMobile/build/OctopusMobile-unsigned.ipa"))
    args = parser.parse_args()

    app = args.app.resolve()
    if not app.is_dir() or app.suffix != ".app":
        raise SystemExit(f"Built .app bundle not found: {app}")
    info_path = app / "Info.plist"
    if not info_path.is_file():
        raise SystemExit(f"Info.plist missing from app bundle: {info_path}")
    with info_path.open("rb") as handle:
        info = plistlib.load(handle)
    info["NSFaceIDUsageDescription"] = "Use Face ID to unlock your Octopus mobile session."
    info["NSCameraUsageDescription"] = "Octopus uses the camera for gesture and visual input features when you enable them."
    info["NSMicrophoneUsageDescription"] = "Octopus uses the microphone for voice conversations and dictation when you enable them."
    info["UIApplicationSupportsIndirectInputEvents"] = True
    with info_path.open("wb") as handle:
        plistlib.dump(info, handle, sort_keys=True)
    executable_name = info.get("CFBundleExecutable")
    bundle_id = info.get("CFBundleIdentifier")
    if not executable_name or not (app / executable_name).is_file():
        raise SystemExit("App executable is missing from the built bundle.")
    if not bundle_id:
        raise SystemExit("CFBundleIdentifier is missing from Info.plist.")

    output = args.output.resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    if output.exists():
        output.unlink()

    prefix = f"Payload/{app.name}"
    count = 0
    with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6, allowZip64=True) as archive:
        archive.writestr("Payload/", b"")
        for item in sorted(app.rglob("*")):
            relative = item.relative_to(app)
            archive_name = f"{prefix}/{relative.as_posix()}"
            if item.is_symlink():
                target = os.readlink(item).encode("utf-8")
                entry = zipfile.ZipInfo(archive_name)
                entry.create_system = 3
                entry.external_attr = (stat.S_IFLNK | 0o777) << 16
                archive.writestr(entry, target)
            elif item.is_dir():
                entry = zipfile.ZipInfo(archive_name.rstrip("/") + "/")
                entry.create_system = 3
                entry.external_attr = (stat.S_IFDIR | 0o755) << 16
                archive.writestr(entry, b"")
            elif item.is_file():
                entry = zipfile.ZipInfo(archive_name)
                entry.create_system = 3
                mode = stat.S_IMODE(item.stat().st_mode)
                entry.external_attr = (stat.S_IFREG | mode) << 16
                with item.open("rb") as source:
                    archive.writestr(entry, source.read())
                count += 1

    with zipfile.ZipFile(output, "r") as archive:
        names = set(archive.namelist())
        required = {f"{prefix}/Info.plist", f"{prefix}/{executable_name}"}
        missing = required - names
        if missing:
            output.unlink(missing_ok=True)
            raise SystemExit(f"IPA verification failed; missing entries: {sorted(missing)}")
        with archive.open(f"{prefix}/Info.plist") as handle:
            packaged_info = plistlib.load(handle)
        if packaged_info.get("CFBundleIdentifier") != bundle_id:
            output.unlink(missing_ok=True)
            raise SystemExit("IPA verification failed; bundle identifier changed during packaging.")

    print(f"IPA: {output}")
    print(f"Bundle ID: {bundle_id}")
    print(f"Files: {count}")
    print(f"Size: {output.stat().st_size / (1024 * 1024):.1f} MiB")
    print("Signing: unsigned; sign with the user's Apple certificate before installation.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
