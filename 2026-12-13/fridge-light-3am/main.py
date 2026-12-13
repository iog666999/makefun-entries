"""Your Fridge Light Saw Everything at 3 A.M.

Writes one original line, at most 160 characters, spoken by the
fridge light at 3 a.m.: the leftover, the excuse, and who gets
blamed at breakfast, to $MAKEFUN_OUTPUT_DIR/entry.txt
(default /output/entry.txt).
Gate: UTF-8 text of 1 to 160 characters, not only white space.
"""

import os
import sys

LINE = (
    "3 a.m.: he ate the cold lasagna 'so it wouldn't go to waste' "
    "and will blame the dog at breakfast — the dog has slept "
    "since nine, and I saw everything."
)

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
    with open(path, encoding="utf-8") as fh:
        written = fh.read()
    if not GATE_MIN_CHARS <= len(written) <= GATE_MAX_CHARS:
        print(f"error: entry is {len(written)} characters, outside gate", file=sys.stderr)
        raise SystemExit(1)
    if not written.strip():
        print("error: entry is only white space", file=sys.stderr)
        raise SystemExit(1)
    # The brief asks for one line: refuse a stray newline as well.
    if "\n" in written or "\r" in written:
        print("error: entry is not a single line", file=sys.stderr)
        raise SystemExit(1)
    # Leftover, excuse and breakfast blame must all survive.
    for needle in ("cold lasagna", "go to waste", "blame the dog"):
        if needle not in written:
            print(f"error: entry lost {needle!r}", file=sys.stderr)
            raise SystemExit(1)
    if any(ord(ch) < 32 for ch in written):
        print("error: entry contains a control character", file=sys.stderr)
        raise SystemExit(1)
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
