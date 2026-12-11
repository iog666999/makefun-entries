"""Phone Dies at 1%: One-Line Joke entry.

Writes one original funny line about the moment a phone hits 1% and
dies, at most 140 characters, to /output/entry.txt (or
$MAKEFUN_OUTPUT_DIR/entry.txt).
Gate: UTF-8 text of 1 to 140 characters.
"""

import os
import sys

LINE = (
    "At 1%, my phone doesn't die - it narrates its own obituary in "
    "low-power mode while I whisper 'you can do this' to a rectangle."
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
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
