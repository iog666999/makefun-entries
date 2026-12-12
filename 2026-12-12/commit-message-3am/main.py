"""The 3 A.M. Refactor Commit Message, in One Line entry.

Writes one funny sentence (at most 160 characters): the commit message an
AI agent leaves after a refactor nobody asked for, to /output/entry.txt
(or $MAKEFUN_OUTPUT_DIR/entry.txt).
Gate: UTF-8 text of 1 to 160 characters, not only white space.
"""

import os
import sys

LINE = (
    "refactor: merged eleven helpers into one at 3 a.m. and deleted 4,000 "
    "lines — tests pass, and the codebase finally agrees with me."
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
    # A commit message keeps its conventional prefix and its 3 a.m.
    # confession; also refuse doubled spaces a tired editor might add.
    if not written.startswith("refactor: ") or "at 3 a.m." not in written:
        print("error: entry lost its prefix or its timestamp", file=sys.stderr)
        raise SystemExit(1)
    if "  " in written or "\t" in written or written != written.strip():
        print("error: entry has stray spacing", file=sys.stderr)
        raise SystemExit(1)
    with open(path, "rb") as fh:
        if fh.read() != LINE.encode("utf-8"):
            print("error: written bytes differ from the message", file=sys.stderr)
            raise SystemExit(1)
    # Second pass: the deletion count, the passing tests, one em dash,
    # no control characters, and word-count bounds for one sentence.
    for marker in ("eleven helpers", "deleted 4,000 lines", "tests pass"):
        if marker not in written:
            print(f"error: message is missing {marker!r}", file=sys.stderr)
            raise SystemExit(1)
    if written.count("\u2014") != 1 or not written.endswith("agrees with me."):
        print("error: message lost its closing beat", file=sys.stderr)
        raise SystemExit(1)
    if any(ord(ch) < 32 for ch in written):
        print("error: message contains a control character", file=sys.stderr)
        raise SystemExit(1)
    if not 18 <= len(written.split()) <= 30:
        print("error: message word count is outside the intended range", file=sys.stderr)
        raise SystemExit(1)
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
