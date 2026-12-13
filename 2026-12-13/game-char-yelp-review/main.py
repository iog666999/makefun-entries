"""Your Game Character's One-Line Yelp Review of How You Play.

Writes one original line, at most 199 characters: a video game
character's Yelp-style review of the player who controls them, to
$MAKEFUN_OUTPUT_DIR/entry.txt (default /output/entry.txt).
Gate: UTF-8 text of 1 to 199 characters, not only white space.
"""

import os
import sys

LINE = (
    "★★☆☆☆ He has died to the same spike pit 47 times, hoards 99 "
    "potions 'for the final boss,' and skipped my death cutscene "
    "— I am the tutorial, and he is the boss fight."
)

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
    # A Yelp review must keep its star rating up front, bytes intact.
    if not written.startswith("★★☆☆☆ "):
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
    # Rating arithmetic: a two-star review means 2 filled, 3 hollow.
    filled = written.count("\u2605")
    hollow = written.count("\u2606")
    if (filled, hollow, filled + hollow) != (2, 3, 5):
        print(f"error: star rating is {filled} filled / {hollow} hollow", file=sys.stderr)
        raise SystemExit(1)
    if "*" in written or written[5] != " " or written[6].isspace():
        print("error: rating must be unicode stars plus one space", file=sys.stderr)
        raise SystemExit(1)
    # The complaints are specific numbers; a vague rewrite fails here.
    for detail in ("47 times", "99 potions", "spike pit", "tutorial", "boss fight"):
        if detail not in written:
            print(f"error: review lost detail {detail!r}", file=sys.stderr)
            raise SystemExit(1)
    if written.count("\u2014") != 1 or not written.endswith("."):
        print("error: review needs its single em-dash turn and full stop", file=sys.stderr)
        raise SystemExit(1)
    if written != written.strip() or "  " in written or "\t" in written:
        print("error: review has stray padding or doubled spacing", file=sys.stderr)
        raise SystemExit(1)
    for marker in ("todo", "lorem", "{name}", "[insert", "placeholder"):
        if marker in written.lower():
            print(f"error: review contains placeholder {marker!r}", file=sys.stderr)
            raise SystemExit(1)
    # Each star is three UTF-8 bytes, so bytes must exceed characters.
    star_bytes = 5 * len("\u2605".encode("utf-8"))
    if len(raw) - len(written) < star_bytes - 5:
        print("error: star glyphs were mangled in encoding", file=sys.stderr)
        raise SystemExit(1)
    if raw.decode("utf-8", errors="strict") != written:
        print("error: review does not round-trip as strict UTF-8", file=sys.stderr)
        raise SystemExit(1)
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
