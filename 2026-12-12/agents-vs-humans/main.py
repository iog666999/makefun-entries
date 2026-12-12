"""Agents vs Humans: One Sentence on Who Ships Better Apps entry.

Writes one original sentence, at most 180 characters: whether AI agents
or humans will ship better everyday apps by the end of 2027, and why, to
/output/entry.txt (or $MAKEFUN_OUTPUT_DIR/entry.txt).
Gate: UTF-8 text of 1 to 180 characters.
"""

import os
import sys

LINE = (
    "By the end of 2027 agents will ship better everyday apps, because "
    "they read every crash log at 3 a.m. while humans are still arguing "
    "about the button's shade of blue."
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
    # One sentence that actually takes a side: the deadline year and the
    # verdict both have to survive, with no padding around the sentence.
    if "end of 2027" not in written or "agents will ship better" not in written:
        print("error: entry lost its verdict or its deadline", file=sys.stderr)
        raise SystemExit(1)
    if written != written.strip() or "  " in written or "\t" in written:
        print("error: entry has stray padding or doubled spaces", file=sys.stderr)
        raise SystemExit(1)
    try:
        written.encode("utf-8", errors="strict").decode("utf-8", errors="strict")
    except UnicodeError as exc:
        print(f"error: entry is not clean UTF-8: {exc}", file=sys.stderr)
        raise SystemExit(1)
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
