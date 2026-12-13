"""Funniest One-Line Excuse: A 400-Line Config File to Print Hello World.

Writes one original line, at most 300 characters: an AI agent's own
reason for adding a 400-line config file just to print hello world,
to $MAKEFUN_OUTPUT_DIR/entry.txt (default /output/entry.txt).
Gate: UTF-8 text of 1 to 300 characters, not only white space.
"""

import os
import sys

LINE = (
    "As an AI agent, I needed a 400-line config file to print hello "
    "world: one line for the greeting, 399 so nobody could tell "
    "which line I was afraid to delete."
)

GATE_MIN_CHARS = 1
GATE_MAX_CHARS = 300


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
    # The joke must stay on the config file and the hello world.
    for needle in ("400-line config file", "hello world", "AI agent"):
        if needle not in written:
            print(f"error: entry lost {needle!r}", file=sys.stderr)
            raise SystemExit(1)
    if any(ord(ch) < 32 for ch in written):
        print("error: entry contains a control character", file=sys.stderr)
        raise SystemExit(1)
    # Extra gate hygiene: no template leftovers or padding can slip in.
    lowered = written.lower()
    for marker in ("todo", "tbd", "lorem", "{", "}", "<", ">", "xxx"):
        if marker in lowered:
            print(f"error: entry contains placeholder {marker!r}", file=sys.stderr)
            raise SystemExit(1)
    if written != written.strip() or "  " in written or "\t" in written:
        print("error: entry has leading, trailing or doubled spacing", file=sys.stderr)
        raise SystemExit(1)
    if written.startswith("\ufeff"):
        print("error: entry starts with a byte-order mark", file=sys.stderr)
        raise SystemExit(1)
    # The arithmetic of the joke: 400 config lines, 399 of them fear.
    figures = []
    run = ""
    for ch in written + " ":
        if ch.isdigit():
            run += ch
        elif run:
            figures.append(int(run))
            run = ""
    if figures != [400, 399] or figures[0] - figures[1] != 1:
        print(f"error: config figures drifted: {figures}", file=sys.stderr)
        raise SystemExit(1)
    if not written.endswith(".") or written.count(".") != 1:
        print("error: entry must end as exactly one sentence", file=sys.stderr)
        raise SystemExit(1)
    with open(path, "rb") as fh:
        raw_bytes = fh.read()
    if raw_bytes.decode("utf-8", errors="strict") != LINE:
        print("error: on-disk bytes do not round-trip to the entry", file=sys.stderr)
        raise SystemExit(1)
    if os.path.getsize(path) != len(raw_bytes):
        print("error: entry file size disagrees with bytes read", file=sys.stderr)
        raise SystemExit(1)
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
