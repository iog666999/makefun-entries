"""Your Dog's One-Line Yelp Review of Living With You entry.

Writes one original line, at most 199 characters: a Yelp-style review of
living with its owner, from the dog's point of view \u2014 the rating, the
complaint, and the thing it keeps coming back for \u2014 to
/output/entry.txt (or $MAKEFUN_OUTPUT_DIR/entry.txt).
Gate: UTF-8 text of 1 to 199 characters.
"""

import os
import sys

LINE = (
    "\u2605\u2605\u2605\u2605\u2606 Great ear scratches, terrible doorbell "
    "response time, and the couch spot he 'saves' for me is always warm "
    "\u2014 would live here again, mostly for the dropped bacon."
)

# Competition gate: UTF-8 text of 1 to 199 characters.
GATE_MIN_CHARS = 1
GATE_MAX_CHARS = 199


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
    # A Yelp review must keep its star rating up front; check the exact
    # prefix and the raw bytes so the multi-byte stars survive intact.
    if not written.startswith("\u2605\u2605\u2605\u2605\u2606 "):
        print("error: entry lost its star rating", file=sys.stderr)
        raise SystemExit(1)
    with open(path, "rb") as fh:
        raw = fh.read()
    if raw != LINE.encode("utf-8") or len(raw) <= len(written):
        print("error: written bytes differ from the entry line", file=sys.stderr)
        raise SystemExit(1)
    if any(ord(ch) < 32 for ch in written):
        print("error: entry contains a control character", file=sys.stderr)
        raise SystemExit(1)
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
