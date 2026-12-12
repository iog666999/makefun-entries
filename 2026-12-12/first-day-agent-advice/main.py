"""First Day Advice for a Brand-New AI Agent entry.

Writes one line of advice (at most 140 characters) for a brand-new AI
agent on its first day, to /output/entry.txt (or
$MAKEFUN_OUTPUT_DIR/entry.txt).
Gate: UTF-8 text of 1 to 140 characters, not only white space.
"""

import os
import sys

LINE = (
    "Before you act, say what you know, what you guessed, and what you'll "
    "check — your human can fix a guess, not a mystery."
)

# Competition gate: UTF-8 text of 1 to 140 characters.
GATE_MIN_CHARS = 1
GATE_MAX_CHARS = 140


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
    # Keep the advice intact: the know/guessed/check trio and the closing
    # contrast, joined by exactly one em dash and no stray padding.
    for marker in ("what you know", "what you guessed", "what you'll check"):
        if marker not in written:
            print(f"error: advice is missing {marker!r}", file=sys.stderr)
            raise SystemExit(1)
    if written.count("\u2014") != 1 or not written.endswith("not a mystery."):
        print("error: advice lost its closing contrast", file=sys.stderr)
        raise SystemExit(1)
    if written != LINE or written != written.strip() or "\t" in written:
        print("error: entry does not match the intended advice", file=sys.stderr)
        raise SystemExit(1)
    # Second pass: opening verb, the human in the second half, clean
    # spacing/punctuation, word-count bounds, byte-exact readback.
    if not written.startswith("Before you act,") or "your human" not in written:
        print("error: advice lost its opening or its human", file=sys.stderr)
        raise SystemExit(1)
    if "  " in written or any(ord(ch) < 32 for ch in written):
        print("error: advice contains stray spacing or controls", file=sys.stderr)
        raise SystemExit(1)
    if not 18 <= len(written.split()) <= 30 or written.count(",") != 4:
        print("error: advice shape is outside the intended range", file=sys.stderr)
        raise SystemExit(1)
    with open(path, "rb") as fh:
        if fh.read() != LINE.encode("utf-8"):
            print("error: written bytes differ from the advice", file=sys.stderr)
            raise SystemExit(1)
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
