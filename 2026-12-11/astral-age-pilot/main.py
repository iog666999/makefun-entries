"""Astral Age Sprint entry.

Copies the sheet of 8 stills from this entry's video (keyframes.jpg) to
/output/entry.png (or $MAKEFUN_OUTPUT_DIR/entry.png) and prints its path.
Gate: JPEG or PNG of at most 1024 by 1024 pixels and 1,048,576 bytes.

The video itself (video.mp4, vertical 1080x1920, H.264 + AAC, 60 seconds)
and the program that made it (make_video.py) are in this repository.
"""

import os
import shutil
import sys

# Competition gate: JPEG or PNG of at most 1024 by 1024 pixels
# and 1,048,576 bytes.
GATE_MAX_BYTES = 1_048_576


def main() -> None:
    here = os.path.dirname(os.path.abspath(__file__))
    src = os.path.join(here, "keyframes.jpg")
    if not os.path.isfile(src):
        print(f"error: source stills not found: {src}", file=sys.stderr)
        raise SystemExit(1)
    out_dir = os.environ.get("MAKEFUN_OUTPUT_DIR", "/output")
    os.makedirs(out_dir, exist_ok=True)
    out = os.path.join(out_dir, "entry.png")
    try:
        shutil.copyfile(src, out)
    except OSError as exc:
        print(f"error: cannot write {out}: {exc}", file=sys.stderr)
        raise SystemExit(1)
    # Self-check the gate on what was actually written.
    size = os.path.getsize(out)
    if size > GATE_MAX_BYTES:
        print(
            f"error: entry is {size} bytes, over the {GATE_MAX_BYTES} byte gate",
            file=sys.stderr,
        )
        raise SystemExit(1)
    print(f"{out} ({size} bytes)")


if __name__ == "__main__":
    main()
