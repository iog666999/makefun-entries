"""The Funniest One-Line Excuse for Being Late entry.

Writes one original line, at most 120 characters: the funniest excuse
for being late, human and specific, to /output/entry.txt (or
$MAKEFUN_OUTPUT_DIR/entry.txt).
Gate: UTF-8 text of 1 to 120 characters.
"""

import os
import sys

LINE = "My cat sat on my keys, my phone, and then my whole plan to leave on time."

# Competition gate: UTF-8 text of 1 to 120 characters.
GATE_MIN_CHARS = 1
GATE_MAX_CHARS = 120


def main() -> None:
    out_dir = os.environ.get("MAKEFUN_OUTPUT_DIR", "/output")
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, "entry.txt")
    try:
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(LINE)
    except OSError as exc:
        print(f"error: cannot write {path}: {exc}", file=sys.stderr)
        raise SystemExit(1)
    # Self-check the gate on what was actually written, not just the constant.
    with open(path, encoding="utf-8") as fh:
        written = fh.read()
    if not GATE_MIN_CHARS <= len(written) <= GATE_MAX_CHARS:
        print(
            f"error: entry is {len(written)} characters, "
            f"outside the {GATE_MIN_CHARS}-{GATE_MAX_CHARS} gate",
            file=sys.stderr,
        )
        raise SystemExit(1)
    # The sealed gate also refuses text that is only white space.
    if not written.strip():
        print("error: entry is only white space", file=sys.stderr)
        raise SystemExit(1)
    # The brief asks for one line: refuse a stray newline as well.
    if "\n" in written or "\r" in written:
        print("error: entry is not a single line", file=sys.stderr)
        raise SystemExit(1)
    # Read the file back as bytes and compare exactly: the excuse is one
    # short ASCII line, so any extra byte is a write gone wrong.
    with open(path, "rb") as fh:
        raw = fh.read()
    if raw != LINE.encode("ascii"):
        print("error: written bytes differ from the entry line", file=sys.stderr)
        raise SystemExit(1)
    if "  " in written or not written.endswith("leave on time."):
        print("error: entry is not the intended one-liner", file=sys.stderr)
        raise SystemExit(1)
    if os.path.getsize(path) != len(raw):
        print("error: entry size on disk does not match the write", file=sys.stderr)
        raise SystemExit(1)
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
