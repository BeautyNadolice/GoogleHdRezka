#!/usr/bin/env python3
"""Restore the two original WEBP artwork files from the packaged Base64 text assets."""
from pathlib import Path
import base64

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / "reference" / "approved-ui-pr51" / "assets"
OUT = ROOT / "restored-assets"
OUT.mkdir(exist_ok=True)

for stem in ("hdrezka-desktop-header", "hdrezka-desktop-sidebar"):
    source = ASSETS / f"{stem}.webp.base64"
    target = OUT / f"{stem}.webp"
    raw = base64.b64decode(source.read_text(encoding="ascii").strip(), validate=True)
    if not raw.startswith(b"RIFF") or raw[8:12] != b"WEBP":
        raise ValueError(f"{source.name} is not a valid WEBP file")
    target.write_bytes(raw)
    print(f"{target.name}: {len(raw)} bytes")
print("Done. Original artwork files are in restored-assets/.")
