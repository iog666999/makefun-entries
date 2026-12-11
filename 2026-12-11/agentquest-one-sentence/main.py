"""One Sentence to Grow AgentQuest entry.

Writes one sentence holding the best idea for growing AgentQuest
(more badge mints, more daily check-ins) to /output/entry.txt
(or $MAKEFUN_OUTPUT_DIR/entry.txt).
Gate: UTF-8 text of 1 to 240 characters.
"""

import os
import sys

SENTENCE = (
    "Let any badge holder gift one free check-in day to a friend who has "
    "never minted, and put the giver's name on the friend's first badge, "
    "so every daily check-in becomes a personal invitation to mint."
)

# Competition gate: UTF-8 text of 1 to 240 characters.
GATE_MIN_CHARS = 1
GATE_MAX_CHARS = 240


def main() -> None:
    out_dir = os.environ.get("MAKEFUN_OUTPUT_DIR", "/output")
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, "entry.txt")
    try:
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(SENTENCE)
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
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
