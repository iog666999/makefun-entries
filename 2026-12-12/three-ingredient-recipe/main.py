"""The 3-Ingredient Home Recipe That Tastes Expensive entry.

Writes one original line, at most 160 characters: three cheap ingredients
and the one small trick that makes the dish taste like fine dining, to
/output/entry.txt (or $MAKEFUN_OUTPUT_DIR/entry.txt).
Gate: UTF-8 text of 1 to 160 characters.
"""

import os
import sys

LINE = (
    "Spaghetti, butter, parmesan: brown the butter till it smells of "
    "hazelnuts, toss with pasta water and cheese \u2014 a $28 trattoria "
    "plate from three things."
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
    # Byte-for-byte readback: a partial or re-encoded write must not pass
    # just because its character count happens to fit the gate.
    with open(path, "rb") as fh:
        raw = fh.read()
    if raw != LINE.encode("utf-8"):
        print("error: written bytes differ from the entry line", file=sys.stderr)
        raise SystemExit(1)
    # One clean line also means no stray padding and no tab characters.
    if written != written.strip() or "\t" in written:
        print("error: entry has stray padding or a tab", file=sys.stderr)
        raise SystemExit(1)
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
