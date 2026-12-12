"""The Funniest One-Line Thing Your Laptop Said Before Dying entry.

Writes one original line, 1 to 120 characters: the last words of a laptop
dying at 1% battery with a flickering screen, to /output/entry.txt (or
$MAKEFUN_OUTPUT_DIR/entry.txt).
Gate: UTF-8 text of 1 to 120 characters.
"""

import os
import sys

LINE = "Tell my charger I loved her. Clear my history. I die as I lived: overheating."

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
    # The brief wants short and sharp English: keep it plain ASCII, keep
    # the word count tight, and refuse doubled spaces from a bad edit.
    if not written.isascii():
        print("error: entry is not plain ASCII English", file=sys.stderr)
        raise SystemExit(1)
    words = written.split()
    if not 1 <= len(words) <= 20 or "  " in written:
        print("error: entry is not a tight one-liner", file=sys.stderr)
        raise SystemExit(1)
    if written != LINE or not written.endswith("overheating."):
        print("error: entry does not match the intended last words", file=sys.stderr)
        raise SystemExit(1)
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
