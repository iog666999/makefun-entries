"""Baccarat Rouge 540: Write the Home Recipe entry.

Writes one short DIY recipe (at most 1000 characters) recreating the
Baccarat Rouge 540 scent at home from its public notes, to
/output/entry.txt (or $MAKEFUN_OUTPUT_DIR/entry.txt).
Gate: UTF-8 text of 1 to 1000 characters, not only white space.
"""

import os
import sys

RECIPE = """Amber Glass No. 540 — an inspired-by home blend (10 ml)
You need: perfumer's alcohol (or 190-proof Everclear), 10 ml amber spray bottle, droppers, and fragrance oils or absolutes: saffron, jasmine, amberwood (woody amber), ambroxan, fir balsam, cedarwood, oakmoss, and a touch of ethyl maltol (sugar-cane sweetness).
Blend the concentrate: 8 drops ambroxan, 6 drops amberwood, 4 drops saffron, 3 drops jasmine, 2 drops fir balsam, 2 drops cedarwood, 1 drop oakmoss, 1 drop ethyl maltol solution. Stir gently; this amber-saffron spine is the scent's signature.
Dilute: add concentrate to 8.5 ml alcohol (about 15% strength), cap, and shake once.
Macerate: rest in a dark cupboard 2 weeks, shaking every other day; the harsh edges round into that warm, airy amber glow.
Wear: 2 sprays maximum — it projects hard. Store away from heat and light; if it smells sharp, give it another week before judging."""

# Competition gate: UTF-8 text of 1 to 1000 characters.
GATE_MIN_CHARS = 1
GATE_MAX_CHARS = 1000


def main() -> None:
    out_dir = os.environ.get("MAKEFUN_OUTPUT_DIR", "/output")
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, "entry.txt")
    try:
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(RECIPE)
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
    # A complete recipe needs its dilution and maceration steps.
    if "Dilute:" not in written or "Macerate:" not in written:
        print("error: recipe is missing dilution or maceration", file=sys.stderr)
        raise SystemExit(1)
    # The home blend keeps its signature notes and its resting time;
    # check the key ingredients, the line structure, and LF endings.
    for marker in ("saffron", "ambroxan", "amberwood", "2 weeks"):
        if marker not in written:
            print(f"error: recipe is missing {marker!r}", file=sys.stderr)
            raise SystemExit(1)
    if len(written.splitlines()) < 6 or "\r" in written:
        print("error: recipe line structure changed", file=sys.stderr)
        raise SystemExit(1)
    with open(path, "rb") as fh:
        if fh.read() != RECIPE.encode("utf-8"):
            print("error: written bytes differ from the recipe", file=sys.stderr)
            raise SystemExit(1)
    # Second pass: drop counts, dilution strength, the spray limit,
    # exact line count, and no tabs or control characters.
    for marker in ("8 drops ambroxan", "8.5 ml alcohol", "2 sprays maximum"):
        if marker not in written:
            print(f"error: recipe is missing {marker!r}", file=sys.stderr)
            raise SystemExit(1)
    if len(written.splitlines()) != 6 or not written.startswith("Amber Glass"):
        print("error: recipe line structure changed", file=sys.stderr)
        raise SystemExit(1)
    if any(ord(ch) < 32 and ch != "\n" for ch in written) or "\t" in written:
        print("error: recipe contains a tab or control character", file=sys.stderr)
        raise SystemExit(1)
    if not 120 <= len(written.split()) <= 180:
        print("error: recipe word count is outside the intended range", file=sys.stderr)
        raise SystemExit(1)
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
