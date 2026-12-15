#!/usr/bin/env python3
"""Build an Apple Wallet .pkpass for the Off the Shelf portfolio.

Requires: Python 3.10+, OpenSSL on PATH, and an Apple Developer Program
Pass Type ID certificate (.p12) + Apple WWDR intermediate certificate.

Usage:
  python build_pass.py --pass-id pass.com.aryamanironman.offtheshelf \
      --team-id YOURTEAMID --p12 certs/pass.p12 --password 'YOUR_P12_PASSWORD' \
      --wwdr certs/AppleWWDRCAG4.pem --out off-the-shelf.pkpass

Unsigned preview (iOS will NOT accept this in Wallet):
  python build_pass.py --unsigned
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
PORTFOLIO_URL = "https://aryamanironman.github.io/"
SKIP = {"manifest.json", "signature", "build_pass.py", "README.md"}


def run(cmd: list[str]) -> None:
    printed = " ".join(cmd[:1] + [c if "pass" not in c.lower() or c.startswith("pass:") else c for c in cmd[1:]])
    print("+", printed.replace("pass:", "pass:***"))
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def collect_files() -> list[Path]:
    files = []
    for p in sorted(HERE.iterdir()):
        if not p.is_file():
            continue
        if p.name in SKIP or p.suffix.lower() in {".pkpass", ".p12", ".pem", ".py"}:
            continue
        files.append(p)
    return files


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--pass-id", default="pass.com.aryamanironman.offtheshelf")
    ap.add_argument("--team-id", default="")
    ap.add_argument("--serial", default="offtheshelf-2026")
    ap.add_argument("--p12", default="")
    ap.add_argument("--password", default="")
    ap.add_argument("--wwdr", default="")
    ap.add_argument("--out", default="off-the-shelf.pkpass")
    ap.add_argument("--unsigned", action="store_true", help="build without signature (preview only)")
    args = ap.parse_args()

    pass_file = HERE / "pass.json"
    data = json.loads(pass_file.read_text(encoding="utf-8"))
    data["passTypeIdentifier"] = args.pass_id
    data["serialNumber"] = args.serial
    if args.team_id:
        data["teamIdentifier"] = args.team_id
    data["barcode"]["message"] = PORTFOLIO_URL
    for b in data["barcodes"]:
        b["message"] = PORTFOLIO_URL
    pass_file.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")

    files = collect_files()
    manifest = {}
    for f in files:
        manifest[f.name] = hashlib.sha1(f.read_bytes()).hexdigest()
    manifest_file = HERE / "manifest.json"
    manifest_file.write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8")

    out_path = Path(args.out)
    if not out_path.is_absolute():
        out_path = HERE / out_path

    if args.unsigned or not args.p12:
        if not args.unsigned:
            print("No --p12 supplied: building UNSIGNED preview pass.")
        print("NOTE: iOS Wallet rejects unsigned passes. Sign it with an Apple Developer Pass Type ID cert.")
        with zipfile.ZipFile(out_path, "w", zipfile.ZIP_DEFLATED) as z:
            for f in files + [manifest_file]:
                z.write(f, arcname=f.name)
        print(f"Wrote {out_path} ({out_path.stat().st_size} bytes, unsigned)")
        return 0

    if not args.wwdr:
        print("--wwdr is required: download AppleWWDRCAG4.pem from https://www.apple.com/certificateauthority/", file=sys.stderr)
        return 2
    if not Path(args.p12).exists():
        print(f"Certificate not found: {args.p12}", file=sys.stderr)
        return 2

    with tempfile.TemporaryDirectory() as td:
        td_path = Path(td)
        cert = td_path / "cert.pem"
        key = td_path / "key.pem"
        sig = HERE / "signature"
        passin = f"pass:{args.password}" if args.password else "pass:"
        run(["openssl", "pkcs12", "-in", args.p12, "-clcerts", "-nokeys", "-out", str(cert), "-passin", passin])
        run(["openssl", "pkcs12", "-in", args.p12, "-nocerts", "-nodes", "-out", str(key), "-passin", passin])
        run([
            "openssl", "smime", "-binary", "-sign",
            "-certfile", args.wwdr,
            "-signer", str(cert),
            "-inkey", str(key),
            "-in", str(manifest_file),
            "-out", str(sig),
            "-outform", "DER",
        ])
        with zipfile.ZipFile(out_path, "w", zipfile.ZIP_DEFLATED) as z:
            for f in files:
                z.write(f, arcname=f.name)
            z.write(manifest_file, arcname="manifest.json")
            z.write(sig, arcname="signature")
        sig.unlink(missing_ok=True)
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes, signed)")
    print("Send it to your iPhone (AirDrop / Files / email) and tap to add to Apple Wallet.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
