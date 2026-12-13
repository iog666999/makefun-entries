"""Your Wallet's One-Line Yelp Review of Your Spending.

Writes one original line, at most 199 characters: a worn-out
wallet's Yelp-style review of the owner who keeps emptying it, to
$MAKEFUN_OUTPUT_DIR/entry.txt (default /output/entry.txt).
Gate: UTF-8 text of 1 to 199 characters, not only white space.
"""

import os
import sys

LINE = (
    "★★☆☆☆ He pays $14.99 a month for a meditation app he opens "
    "only to cancel, then feeds me to a vending machine at 2 a.m. "
    "— I hold receipts now, not money."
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
    # The wallet's grievance is priced: exactly one dollar amount.
    if written.count("$") != 1:
        print("error: review must name exactly one price", file=sys.stderr)
        raise SystemExit(1)
    price_text = written.split("$", 1)[1].split(" ", 1)[0]
    dollars, dot, cents = price_text.partition(".")
    if not (dollars.isdigit() and dot == "." and len(cents) == 2 and cents.isdigit()):
        print(f"error: price {price_text!r} is not dollars and cents", file=sys.stderr)
        raise SystemExit(1)
    if int(dollars) * 100 + int(cents) != 1499:
        print("error: subscription price drifted from $14.99", file=sys.stderr)
        raise SystemExit(1)
    # Punchline order matters: receipts first, money as the last word.
    if not written.endswith("not money."):
        print("error: review lost its receipts-not-money ending", file=sys.stderr)
        raise SystemExit(1)
    if written.index("receipts") > written.index("not money"):
        print("error: punchline clauses are out of order", file=sys.stderr)
        raise SystemExit(1)
    for detail in ("meditation app", "vending machine", "2 a.m.", "cancel"):
        if detail not in written:
            print(f"error: review lost detail {detail!r}", file=sys.stderr)
            raise SystemExit(1)
    rating = written[:5]
    if sorted(set(rating)) != ["\u2605", "\u2606"] or rating.count("\u2605") != 2:
        print("error: two-star rating glyphs changed", file=sys.stderr)
        raise SystemExit(1)
    if written != written.strip() or "  " in written or "\t" in written:
        print("error: review has stray padding or doubled spacing", file=sys.stderr)
        raise SystemExit(1)
    if any(marker in written.lower() for marker in ("todo", "lorem", "{", "}")):
        print("error: review contains an unfinished placeholder", file=sys.stderr)
        raise SystemExit(1)
    if raw.decode("utf-8", errors="strict") != LINE or os.path.getsize(path) != len(raw):
        print("error: on-disk review differs from the entry line", file=sys.stderr)
        raise SystemExit(1)
    print(f"{path} ({len(written.encode('utf-8'))} bytes, {len(written)} characters)")


if __name__ == "__main__":
    main()
