"""Donut Duel: Recipes Go Head to Head entry.

Writes one complete donut recipe (at most 1000 characters) with exact
amounts, a timed method with temperatures, and a glaze, to
/output/entry.txt (or $MAKEFUN_OUTPUT_DIR/entry.txt).
Gate: UTF-8 text of 1 to 1000 characters, not only white space.
"""

import os
import sys

RECIPE = """Brown-butter glazed donuts (makes 12)
Dough: 500g bread flour, 60g sugar, 7g instant yeast, 5g fine salt, 240ml warm milk (38°C), 2 eggs, 60g soft butter, 1 tsp vanilla.
1. Whisk flour, sugar, yeast and salt. Add milk, eggs and vanilla; knead 5 minutes. Work in the butter and knead 6-8 minutes more, until smooth and elastic.
2. Cover and rise 60-75 minutes, until doubled. Roll 1.5cm thick; cut 8cm rounds with 3cm holes. Rest on floured parchment 30 minutes, until puffy.
3. Heat 1.5L neutral oil to 175°C. Fry 3-4 at a time, 60-75 seconds per side, until deep golden. Drain 2 minutes. Keep the oil at 170-180°C: colder makes greasy donuts, hotter leaves raw centres.
Glaze: brown 80g butter in a pan, then whisk with 200g icing sugar, 3 tbsp milk, 1 tsp vanilla and a pinch of salt. Dip the warm donuts, let the glaze set 10 minutes, and eat the same day."""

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
    # A complete recipe needs its frying temperature and its glaze.
    if "175°C" not in written or "Glaze:" not in written:
        print("error: recipe is missing temperature or glaze", file=sys.stderr)
        raise SystemExit(1)
    # A duel-ready recipe keeps its yield, its exact amounts and all
    # three numbered steps; check them plus LF-only line endings.
    for marker in ("(makes 12)", "500g bread flour", "1. ", "2. ", "3. "):
        if marker not in written:
            print(f"error: recipe is missing {marker!r}", file=sys.stderr)
            raise SystemExit(1)
    if "\r" in written or written != written.strip():
        print("error: recipe has stray carriage returns or padding", file=sys.stderr)
        raise SystemExit(1)
    with open(path, "rb") as fh:
        if fh.read() != RECIPE.encode("utf-8"):
            print("error: written bytes differ from the recipe", file=sys.stderr)
            raise SystemExit(1)
    # Second pass: proofing/frying timings, the oil-temperature band,
    # exact line count, and no control characters besides newlines.
    for marker in ("rise 60-75 minutes", "170-180°C", "60-75 seconds per side"):
        if marker not in written:
            print(f"error: recipe is missing {marker!r}", file=sys.stderr)
            raise SystemExit(1)
    if len(written.splitlines()) != 6 or not written.startswith("Brown-butter"):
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
