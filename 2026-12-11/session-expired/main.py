"""Your Session Has Expired: The One-Line Version entry.

Writes one original line, at most 199 characters: the 'your session has
expired, please log in again' notice, made as funny and as painful as
possible, to /output/entry.txt (or $MAKEFUN_OUTPUT_DIR/entry.txt).
Gate: UTF-8 text of 1 to 199 characters.
"""

import os
import sys

LINE = (
    "Your session has expired. Please log in again - the password you just "
    "typed correctly is now wrong, and the reset link we sent has also "
    "expired, out of solidarity."
)

# Competition gate: UTF-8 text of 1 to 199 characters.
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
