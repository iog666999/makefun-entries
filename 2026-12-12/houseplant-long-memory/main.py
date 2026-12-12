"""The Houseplant's Long Memory entry.

Writes one line (at most 200 characters): the passive-aggressive note a
neglected houseplant leaves for the person who forgot to water it, to
/output/entry.txt (or $MAKEFUN_OUTPUT_DIR/entry.txt).
Gate: UTF-8 text of 1 to 200 characters, not only white space.
"""

import os
import sys

LINE = (
    "Lovely of you to visit. It's been nine days, so I've kept the dry soil "
    "and drooping leaves exactly as you left them — a little museum of us."
)

# Competition gate: UTF-8 text of 1 to 200 characters.
GATE_MIN_CHARS = 1
GATE_MAX_CHARS = 200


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
    # The grudge is in the details: nine days, dry soil, and the museum
    # sign-off all have to survive, byte for byte, in one clean line.
    for marker in ("nine days", "dry soil", "drooping leaves"):
        if marker not in written:
            print(f"error: note is missing {marker!r}", file=sys.stderr)
            raise SystemExit(1)
    if not written.endswith("a little museum of us."):
        print("error: note lost its sign-off", file=sys.stderr)
        raise SystemExit(1)
    with open(path, "rb") as fh:
        raw = fh.read()
    if raw != LINE.encode("utf-8") or len(raw) != os.path.getsize(path):
        print("error: written bytes differ from the note", file=sys.stderr)
        raise SystemExit(1)
    # Second pass: the visit opening, one em dash, clean spacing, no
    # tabs or controls, and word-count bounds for the single line.
    if not written.startswith("Lovely of you to visit."):
        print("error: note lost its opening", file=sys.stderr)
        raise SystemExit(1)
    if written.count("\u2014") != 1 or "exactly as you left them" not in written:
        print("error: note lost its middle beat", file=sys.stderr)
        raise SystemExit(1)
    if "  " in written or "\t" in written or written != written.strip():
        print("error: note has stray spacing", file=sys.stderr)
        raise SystemExit(1)
    if any(ord(ch) < 32 for ch in written):
        print("error: note contains a control character", file=sys.stderr)
        raise SystemExit(1)
    if not 24 <= len(written.split()) <= 36:
        print("error: note word count is outside the intended range", file=sys.stderr)
        raise SystemExit(1)
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
