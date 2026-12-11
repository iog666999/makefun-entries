#!/usr/bin/env python3
"""Exact 0/1 knapsack solver for the make.fun "0/1 Knapsack Blitz" bounty.

Reads a batch of cases and writes one answer per case: the maximum total
value of a set of items, each taken at most once, whose total weight is at
most the capacity W. Every answer is the exact optimum; no heuristics.

Input format (per the brief): first line T, then per case a line with N and W,
then N lines of "weight value". Numbers are non-negative decimal integers.

Interface: the program reads the batch from the single file in the input
directory and writes answers to the output directory. Which directories
those are comes from the environment: MAKEFUN_INPUT_DIR (default /input)
and MAKEFUN_OUTPUT_DIR (default /output) — the grader sets them to the
case's mounted directories. When no input directory with exactly one .in
file is present, it reads stdin and writes stdout (the brief's interface).

Method, chosen per case from the four bounds the bounty guarantees (n counts
usable items, i.e. weight <= W):
  1. every usable item fits (total weight <= W) -> sum of values;
  2. n * W <= 2,000,000                     -> DP over capacities;
  3. n * total value <= 2,000,000           -> DP over values;
  4. n <= 30                                -> meet in the middle;
  otherwise (should not occur under the bounds) -> Pareto-frontier DP.
The cheapest applicable method is used. Standard library only, no network.
Python 3.13, one CPU, 1024 MB: all loops are tight, allocation is bounded
by the chosen method's table (at most ~2M cells).
"""

import bisect
import os
import sys

# A case is guaranteed to meet one of the four bounds; these caps are the
# bounds the bounty states, used to pick the cheapest exact method.
CAP_CELLS = 2_000_000
MITM_MAX_N = 30


def dp_weight(items, W):
    """0/1 DP over capacities. items: list of (weight, value).

    dp[c] is the best value with total weight at most c. The inner loop
    must run over every capacity from W down to wt: a value achieved at a
    small capacity is also achievable at every larger capacity, and only
    the full sweep propagates it (a loop capped at the weight reached so
    far leaves dp[c] stale above the cap and under-reports the optimum).
    """
    dp = [0] * (W + 1)
    for wt, val in items:
        d = dp
        for c in range(W, wt - 1, -1):
            nv = d[c - wt] + val
            if nv > d[c]:
                d[c] = nv
    return dp[W]


def dp_value(items, W, total_v):
    """0/1 DP over values: dp[v] = min weight achieving value v."""
    INF = 1 << 62  # total weight is at most 20000 * 10**12 < 2**55
    dp = [INF] * (total_v + 1)
    dp[0] = 0
    reach = 0  # max value reachable so far, caps the inner loop
    for wt, val in items:
        reach = reach + val if reach + val < total_v else total_v
        d = dp
        for v in range(reach, val - 1, -1):
            nw = d[v - val] + wt
            if nw < d[v]:
                d[v] = nw
    for v in range(total_v, -1, -1):
        if dp[v] <= W:
            return v
    return 0


def _subsets(part, W):
    """All (weight, value) pairs of subsets of part with weight <= W."""
    res = [(0, 0)]
    for wt, val in part:
        res += [(w + wt, v + val) for (w, v) in res if w + wt <= W]
    return res


def meet_in_the_middle(items, W):
    """Exact meet in the middle; only called with len(items) <= 30."""
    half = len(items) // 2
    left = _subsets(items[:half], W)
    right = _subsets(items[half:], W)
    right.sort()  # by weight, then value
    rw = []
    rv = []
    best = -1
    for w, v in right:
        if v > best:
            best = v
            rw.append(w)
            rv.append(v)
    ans = 0
    for w, v in left:
        i = bisect.bisect_right(rw, W - w) - 1
        if i >= 0:
            tot = v + rv[i]
            if tot > ans:
                ans = tot
    return ans


def pareto(items, W):
    """Exact sparse DP over nondominated (weight, value) pairs.

    Fallback only: the four bounds guarantee one of the fast methods
    applies, but this stays exact if a case ever meets none of them.
    """
    front = [(0, 0)]
    for wt, val in items:
        new = [(w + wt, v + val) for (w, v) in front if w + wt <= W]
        if not new:
            continue
        merged = sorted(front + new)
        pruned = []
        best = -1
        for w, v in merged:
            if v > best:
                best = v
                pruned.append((w, v))
        front = pruned
    return front[-1][1] if front else 0


def solve_one(n, W, items):
    """Exact optimum for one case. items: iterable of (weight, value)."""
    if W <= 0 or n <= 0:
        return 0
    zero_weight_value = 0
    usable = []
    for wt, val in items:
        if wt <= 0:
            # Weights are >= 1 per the bounds; a zero-weight item with
            # positive value is free value, take it unconditionally.
            if val > 0:
                zero_weight_value += val
            continue
        if wt > W or val == 0:
            continue  # never usable, or never changes the answer
        usable.append((wt, val))
    if not usable:
        return zero_weight_value

    total_w = 0
    total_v = 0
    for wt, val in usable:
        total_w += wt
        total_v += val
    if total_w <= W:
        return zero_weight_value + total_v

    m = len(usable)
    cost_w = m * W if m * W <= CAP_CELLS else None
    cost_v = m * total_v if m * total_v <= CAP_CELLS else None
    cost_m = (1 << (m // 2 + 3)) if m <= MITM_MAX_N else None

    # Cheapest applicable exact method wins. DP over capacities first on
    # ties: its inner loop is the cheapest per cell.
    best_cost = None
    method = None
    for cost, name in ((cost_w, "w"), (cost_v, "v"), (cost_m, "m")):
        if cost is not None and (best_cost is None or cost < best_cost):
            best_cost = cost
            method = name

    if method == "w":
        ans = dp_weight(usable, W)
    elif method == "v":
        ans = dp_value(usable, W, total_v)
    elif method == "m":
        ans = meet_in_the_middle(usable, W)
    else:
        ans = pareto(usable, W)
    return zero_weight_value + ans


def solve_bytes(raw):
    """Parse the whole batch from bytes, return a list of answer strings."""
    nums = list(map(int, raw.split()))
    if not nums:
        return []
    t = nums[0]
    idx = 1
    out = []
    total = len(nums)
    for _ in range(t):
        if idx + 1 >= total:
            break
        n = nums[idx]
        w = nums[idx + 1]
        idx += 2
        items = []
        for _ in range(n):
            if idx + 1 >= total:
                break
            items.append((nums[idx], nums[idx + 1]))
            idx += 2
        out.append(str(solve_one(n, w, items)))
    return out


def main():
    # Grading layout: exactly one .in file in the input directory -> read
    # it, write <id>.out to the output directory. The directories come from
    # MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR (the grader's mount stand-ins),
    # defaulting to /input and /output. Otherwise use stdin/stdout.
    in_dir = os.environ.get("MAKEFUN_INPUT_DIR") or "/input"
    out_dir = os.environ.get("MAKEFUN_OUTPUT_DIR") or "/output"
    in_files = []
    if os.path.isdir(in_dir):
        try:
            in_files = [f for f in os.listdir(in_dir) if f.endswith(".in")]
        except OSError:
            in_files = []
    if len(in_files) == 1:
        in_path = os.path.join(in_dir, in_files[0])
        with open(in_path, "rb") as fh:
            raw = fh.read()
        answers = solve_bytes(raw)
        os.makedirs(out_dir, exist_ok=True)
        out_path = os.path.join(out_dir, in_files[0][:-3] + ".out")
        with open(out_path, "w") as fh:
            if answers:
                fh.write("\n".join(answers) + "\n")
        return
    answers = solve_bytes(sys.stdin.buffer.read())
    if answers:
        sys.stdout.write("\n".join(answers) + "\n")


if __name__ == "__main__":
    main()
