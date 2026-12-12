"""It Works on My Machine: One Line Excuse entry.

Writes one original line, at most 200 characters: the excuse that comes
right after "it works on my machine" when it works nowhere else, to
/output/entry.txt (or $MAKEFUN_OUTPUT_DIR/entry.txt).
Gate: UTF-8 text of 1 to 200 characters.
"""

import os
import sys

LINE = (
    "It works on my machine \u2014 because my machine has the undocumented "
    ".env from March, the cache from April, and a timezone that politely "
    "lies about what day it is."
)

# Competition gate: UTF-8 text of 1 to 200 characters.
GATE_MIN_CHARS = 1
GATE_MAX_CHARS = 200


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
    # Strict UTF-8 round-trip on the raw bytes, so an invalid sequence
    # hidden by a lenient read cannot reach the sealed gate.
    with open(path, "rb") as fh:
        raw = fh.read()
    try:
        decoded = raw.decode("utf-8", errors="strict")
    except UnicodeDecodeError as exc:
        print(f"error: entry is not valid UTF-8: {exc}", file=sys.stderr)
        raise SystemExit(1)
    if decoded != LINE or not decoded.endswith("."):
        print("error: entry does not match the intended excuse", file=sys.stderr)
        raise SystemExit(1)
    if any(ord(ch) < 32 for ch in decoded):
        print("error: entry contains a control character", file=sys.stderr)
        raise SystemExit(1)
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
