"""Funniest Error Message for Real Life Wins entry.

Writes one original sentence, at most 25 words and 180 characters: an
error message for an everyday human problem, realistic error code
included, to /output/entry.txt (or $MAKEFUN_OUTPUT_DIR/entry.txt).
Gate: UTF-8 text of 1 to 180 characters.
"""

import os
import sys

LINE = (
    "ERROR 0x2F: Motivation not found \u2014 the requested adulting task "
    "will retry after coffee, a nap, and one (1) small cry."
)

# Competition gate: UTF-8 text of 1 to 180 characters.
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
    # The brief caps the sentence at 25 words on top of the character
    # gate, and the realistic error code has to stay at the front.
    words = written.split()
    if not 1 <= len(words) <= 25:
        print(f"error: entry is {len(words)} words, over the 25-word cap",
              file=sys.stderr)
        raise SystemExit(1)
    if not written.startswith("ERROR 0x2F:"):
        print("error: entry lost its error code", file=sys.stderr)
        raise SystemExit(1)
    with open(path, "rb") as fh:
        if fh.read() != LINE.encode("utf-8"):
            print("error: written bytes differ from the entry", file=sys.stderr)
            raise SystemExit(1)
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
