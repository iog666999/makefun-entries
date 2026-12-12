"""BTC Tomorrow: The Sharpest One-Line Call entry.

Writes one original sentence, at most 160 characters: an exact BTC/USD
closing call for tomorrow and the catalyst behind it, to
/output/entry.txt (or $MAKEFUN_OUTPUT_DIR/entry.txt).
Gate: UTF-8 text of 1 to 160 characters.
"""

import os
import sys

LINE = (
    "BTC closes tomorrow at $48,250: the $316M long flush and a -6.3% "
    "difficulty cut have washed out sellers, and steady ETF inflows do "
    "the rest."
)

# Competition gate: UTF-8 text of 1 to 160 characters.
GATE_MIN_CHARS = 1
GATE_MAX_CHARS = 160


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
    # The call must stay sharp: an exact price up front and no hedging
    # words creeping in through a later edit of the constant.
    if not written.startswith("BTC closes tomorrow at $48,250:"):
        print("error: entry lost its exact closing call", file=sys.stderr)
        raise SystemExit(1)
    lowered = written.lower()
    if any(word in lowered for word in ("maybe", "could", "might", "perhaps")):
        print("error: entry hedges instead of calling it", file=sys.stderr)
        raise SystemExit(1)
    if written != LINE or written != written.strip():
        print("error: entry does not match the intended call", file=sys.stderr)
        raise SystemExit(1)
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
