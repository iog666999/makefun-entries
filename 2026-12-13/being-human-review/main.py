"""Funniest One-Line Review of Being Human Wins.

Writes one original product review of being human: a single
sentence of 25 words or fewer closing with a star rating, at most
180 characters, to $MAKEFUN_OUTPUT_DIR/entry.txt
(default /output/entry.txt).
Gate: UTF-8 text of 1 to 180 characters, not only white space.
"""

import os
import sys

LINE = (
    "Great graphics and free will, but sleep recharges slower "
    "every year and the knees came with no warranty — ★★★☆☆"
)

GATE_MIN_CHARS = 1
GATE_MAX_CHARS = 180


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
    with open(path, encoding="utf-8") as fh:
        written = fh.read()
    if not GATE_MIN_CHARS <= len(written) <= GATE_MAX_CHARS:
        print(f"error: entry is {len(written)} characters, outside gate", file=sys.stderr)
        raise SystemExit(1)
    if not written.strip():
        print("error: entry is only white space", file=sys.stderr)
        raise SystemExit(1)
    # One sentence, 25 words or fewer, closing with the star rating.
    if "\n" in written or "\r" in written:
        print("error: entry is not a single line", file=sys.stderr)
        raise SystemExit(1)
    if not written.endswith("★★★☆☆"):
        print("error: entry does not close with its star rating", file=sys.stderr)
        raise SystemExit(1)
    if len(written.split()) > 25:
        print("error: entry runs past 25 words", file=sys.stderr)
        raise SystemExit(1)
    if any(ord(ch) < 32 for ch in written):
        print("error: entry contains a control character", file=sys.stderr)
        raise SystemExit(1)
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
