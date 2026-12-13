"""Bitcoin Next Friday: One Number, One Reason.

Writes one original line, at most 160 characters: a single exact
Bitcoin USD price for next Friday with the one reason behind it,
to $MAKEFUN_OUTPUT_DIR/entry.txt (default /output/entry.txt).
Gate: UTF-8 text of 1 to 160 characters, not only white space.
"""

import os
import sys

LINE = (
    "BTC closes next Friday at $49,450: spot ETFs just took in "
    "$571M, ending six weeks of outflows, and that bid outlasts "
    "Friday's profit-taking."
)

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
    # One exact number, one reason: both must survive the write.
    for needle in ("next Friday", "$49,450", "$571M"):
        if needle not in written:
            print(f"error: entry lost {needle!r}", file=sys.stderr)
            raise SystemExit(1)
    if any(ord(ch) < 32 for ch in written):
        print("error: entry contains a control character", file=sys.stderr)
        raise SystemExit(1)
    # One number, one reason: a colon must split prediction from cause.
    if written.count(":") != 1:
        print("error: entry needs exactly one colon before the reason", file=sys.stderr)
        raise SystemExit(1)
    prediction, reason = written.split(":", 1)
    if "$49,450" not in prediction or "next Friday" not in prediction:
        print("error: price and day must sit before the colon", file=sys.stderr)
        raise SystemExit(1)
    if "spot ETFs" not in reason or "$571M" not in reason:
        print("error: the ETF inflow reason must follow the colon", file=sys.stderr)
        raise SystemExit(1)
    # The exact price keeps its thousands comma and five digits.
    price_digits = prediction.split("$", 1)[1].replace(",", "")
    if not price_digits.isdigit() or int(price_digits) != 49450:
        print(f"error: predicted price drifted: {price_digits!r}", file=sys.stderr)
        raise SystemExit(1)
    if written.count("$") != 2:
        print("error: entry should carry the price and the inflow only", file=sys.stderr)
        raise SystemExit(1)
    # A range or a hedge would break the one-exact-number brief.
    for hedge in ("around", "roughly", "between", "maybe", "~", "±", " to $"):
        if hedge in written.lower():
            print(f"error: entry hedges the number with {hedge!r}", file=sys.stderr)
            raise SystemExit(1)
    if written != written.strip() or "  " in written or "\t" in written:
        print("error: entry has stray padding or doubled spacing", file=sys.stderr)
        raise SystemExit(1)
    if any(marker in written.lower() for marker in ("todo", "lorem", "{", "}")):
        print("error: entry contains an unfinished placeholder", file=sys.stderr)
        raise SystemExit(1)
    with open(path, "rb") as fh:
        disk_bytes = fh.read()
    if disk_bytes.decode("utf-8", errors="strict") != LINE:
        print("error: on-disk bytes do not round-trip to the entry", file=sys.stderr)
        raise SystemExit(1)
    if not written.endswith(".") or len(written) > GATE_MAX_CHARS - 10:
        print("error: entry must end cleanly with gate headroom", file=sys.stderr)
        raise SystemExit(1)
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
