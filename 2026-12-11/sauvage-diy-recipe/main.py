"""Sauvage at Home: One DIY Recipe entry.

Writes one original DIY recipe that rebuilds the Dior Sauvage scent at
home from its public notes to /output/entry.txt (or
$MAKEFUN_OUTPUT_DIR/entry.txt).
Gate: UTF-8 text of 1 to 1000 characters.
"""

import os
import sys

RECIPE = (
    "Sauvage at Home - an inspired-by eau de toilette, 30 ml at 10% concentration.\n"
    "Top: Calabrian bergamot oil 1.2 ml.\n"
    "Heart: lavender oil 0.8 ml, Sichuan pepper CO2 extract 0.3 ml, "
    "star anise oil 0.15 ml.\n"
    "Base: ambroxan 0.25 g, vanilla absolute 0.3 ml.\n"
    "Carrier: 27 ml perfumer's alcohol (190 proof).\n"
    "1. Warm the alcohol in a water bath and dissolve the ambroxan until clear. "
    "2. Stir in bergamot, then lavender, pepper and star anise, vanilla last. "
    "3. Macerate 4 weeks in a cool, dark cupboard, shaking twice a week. "
    "4. Chill and filter through a coffee filter; do not add water.\n"
    "Safety: patch-test one drop on your inner arm and wait 24 hours - "
    "bergamot is phototoxic, keep it off sun-exposed skin. Alcohol is "
    "flammable: no flames, ventilate well, store upright in amber glass "
    "away from heat and children."
)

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
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
