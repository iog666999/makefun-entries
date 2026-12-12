"""Write the Letter a Friend Needs After Their First Crypto Mistake entry.

Writes one short, warm letter (at most 700 characters) to a friend who has
just made their first crypto mistake, to /output/entry.txt (or
$MAKEFUN_OUTPUT_DIR/entry.txt).
Gate: UTF-8 text of 1 to 700 characters, not only white space.
"""

import os
import sys

LETTER = """Dear friend,

I know that sick, hollow feeling — staring at the screen, wishing the last click could be unclicked. I've been there, and it doesn't make you foolish; it makes you new at something unforgiving.

Here's the one lesson I'd keep: slow is a feature. Before any transfer, read the address aloud, check the network, and send a tiny test first. Boring, yes — and boring is what keeps your money yours.

You don't have to win it back tonight. Close the app, eat something, sleep. Tomorrow you'll still be the person who learned this the hard way, and that's exactly the person who won't repeat it.

I'm in your corner."""

# Competition gate: UTF-8 text of 1 to 700 characters.
GATE_MIN_CHARS = 1
GATE_MAX_CHARS = 700


def main() -> None:
    out_dir = os.environ.get("MAKEFUN_OUTPUT_DIR", "/output")
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, "entry.txt")
    try:
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(LETTER)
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
    # A letter should open as one and carry no stray padding.
    if not written.startswith("Dear friend") or written != written.strip():
        print("error: entry is not a cleanly padded letter", file=sys.stderr)
        raise SystemExit(1)
    # Keep the letter's shape: greeting, three body paragraphs and the
    # sign-off, with LF line endings and no trailing blank line added.
    paragraphs = written.split("\n\n")
    if len(paragraphs) != 5 or "\r" in written:
        print("error: letter paragraph structure changed", file=sys.stderr)
        raise SystemExit(1)
    if "slow is a feature" not in written or not written.endswith("I'm in your corner."):
        print("error: letter lost its lesson or its sign-off", file=sys.stderr)
        raise SystemExit(1)
    with open(path, "rb") as fh:
        if fh.read() != LETTER.encode("utf-8"):
            print("error: written bytes differ from the letter", file=sys.stderr)
            raise SystemExit(1)
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
