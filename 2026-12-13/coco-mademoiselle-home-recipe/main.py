"""The Coco Mademoiselle Copycat Perfume Recipe Contest.

Writes one original inspired-by home recipe (not the commercial
formula), at most 800 characters, built from the fragrance's
public notes, to $MAKEFUN_OUTPUT_DIR/entry.txt
(default /output/entry.txt).
Gate: UTF-8 text of 1 to 800 characters, not only white space.
"""

import os
import sys

LINE = (
    "Coco-inspired home blend (10 ml, not the commercial formula)\n"
    "You need: 10 ml spray bottle, perfumer's alcohol (or 190-proof "
    "vodka), droppers, fragrance oils: bergamot, sweet orange, rose, "
    "jasmine, lychee, patchouli, vetiver, vanilla, white musk.\n"
    "1. Add to the bottle: 6 drops bergamot, 5 sweet orange, 5 rose, "
    "4 jasmine, 3 lychee — the bright citrus top over a rosy heart.\n"
    "2. Add the base: 4 drops patchouli, 2 vetiver, 3 vanilla, "
    "4 white musk. This warm, clean dry-down is the signature.\n"
    "3. Fill with 8.5 ml alcohol, cap and shake 10 seconds.\n"
    "4. Rest 48 hours in a dark drawer, shaking once a day; spray "
    "once on a wrist to test.\n"
    "Wear 2 sprays. Too sharp? Add 1 drop vanilla. Too sweet? "
    "Add 1 drop bergamot."
)

GATE_MIN_CHARS = 1
GATE_MAX_CHARS = 800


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
    # Every public note must appear, top, heart and base alike.
    for needle in ("bergamot", "sweet orange", "rose", "jasmine",
                   "lychee", "patchouli", "vetiver", "vanilla",
                   "white musk"):
        if needle not in written:
            print(f"error: recipe lost the {needle} note", file=sys.stderr)
            raise SystemExit(1)
    # It is an inspired-by home blend, never the commercial formula.
    if "not the commercial formula" not in written:
        print("error: recipe lost its inspired-by disclaimer", file=sys.stderr)
        raise SystemExit(1)
    if any(ord(ch) < 32 and ch != "\n" for ch in written):
        print("error: entry contains a control character", file=sys.stderr)
        raise SystemExit(1)
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
