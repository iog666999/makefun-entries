#!/usr/bin/env python3
"""Shortest Path Blitz: fastest single-source shortest path solver.

Reads one case and writes one answer per query (exact minimum total
weight, or -1 when unreachable).

Grading I/O (RULES.txt + harness sandbox/types.ts MOUNT_POINTS): the
program reads the case from the input mount and writes its answers to
the output mount. The mounts' paths are given by the environment
variables MAKEFUN_INPUT_DIR and MAKEFUN_OUTPUT_DIR -- on the
container drivers those are /input and /output, on the process driver
they are the mounts' host directories -- so this program reads the
variables first and falls back to /input and /output. Standard input
is closed and standard output is not read by the grader, so this
program detects the file mode first. For local use it also accepts an
input/output path on the command line (main.py <in> [out]) and falls
back to stdin/stdout.

Algorithm: Dijkstra with a binary heap (heapq), once per distinct
query source, stopping as soon as every target asked from that source
is settled. Exact Python integers throughout (path totals can pass
2**53, up to ~1e16); weights are non-negative, so the first time a
node is popped from the heap its distance is final. Standard library
only, no network.

Bounds (RULES.txt): N <= 25,000, M <= 60,000, Q <= 50,000,
0 <= w <= 10**12, reach per test <= 160,000.
"""

import os
import sys
from heapq import heappop, heappush

INF = 1 << 62  # > any possible path total (<= 25000 * 10**12 < 2**55)


def solve(data):
    """data: raw input bytes -> answers string (one integer per line)."""
    nums = list(map(int, data.split()))
    n = nums[0]
    m = nums[1]
    q = nums[2]

    adj = [[] for _ in range(n)]
    idx = 3
    for _ in range(m):
        u = nums[idx]
        v = nums[idx + 1]
        w = nums[idx + 2]
        idx += 3
        adj[u].append((v, w))

    # Group queries by source; answer s == t at once (distance 0).
    by_source = {}
    for qi in range(q):
        s = nums[idx]
        t = nums[idx + 1]
        idx += 2
        lst = by_source.get(s)
        if lst is None:
            by_source[s] = [(t, qi)]
        else:
            lst.append((t, qi))

    ans = [-1] * q
    dist = [INF] * n
    touched = []  # nodes whose dist was set, to reset after each source

    for s, qlist in by_source.items():
        targets = {}  # target -> [query indices] (excluding s == t)
        for t, qi in qlist:
            if t == s:
                ans[qi] = 0
            else:
                lst = targets.get(t)
                if lst is None:
                    targets[t] = [qi]
                else:
                    lst.append(qi)
        if not targets:
            continue
        if not adj[s]:
            continue  # nothing reachable; answers stay -1

        dist[s] = 0
        touched.append(s)
        heap = [(0, s)]
        remaining = len(targets)
        push = heappush
        pop = heappop
        while heap and remaining:
            d, u = pop(heap)
            if d != dist[u]:
                continue
            lst = targets.get(u)
            if lst is not None:
                for qi in lst:
                    ans[qi] = d
                del targets[u]
                remaining -= 1
                if not remaining:
                    break
            for v, w in adj[u]:
                nd = d + w
                if nd < dist[v]:
                    if dist[v] == INF:
                        touched.append(v)
                    dist[v] = nd
                    push(heap, (nd, v))
        for u in touched:
            dist[u] = INF
        touched.clear()

    return "\n".join(str(a) for a in ans) + "\n"


def locate_io(argv):
    """Return (input_path or None, output_path or None).

    Priority: explicit argv paths, then the grader's input/output
    mounts named by MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR (which
    are /input and /output on container drivers and the mounts' host
    directories on the process driver), then /input and /output
    themselves, then stdin/stdout (None, None).
    """
    if len(argv) > 1:
        return argv[1], (argv[2] if len(argv) > 2 else None)
    in_dir = os.environ.get("MAKEFUN_INPUT_DIR") or "/input"
    out_dir = os.environ.get("MAKEFUN_OUTPUT_DIR") or "/output"
    if os.path.isdir(in_dir):
        names = [e for e in os.listdir(in_dir) if e.endswith(".in")]
        if names:
            case = names[0][:-3]
            os.makedirs(out_dir, exist_ok=True)
            return os.path.join(in_dir, names[0]), \
                os.path.join(out_dir, case + ".out")
    return None, None


def main(argv):
    in_path, out_path = locate_io(argv)
    if in_path is None:
        data = sys.stdin.buffer.read()
    else:
        with open(in_path, "rb") as f:
            data = f.read()
    out = solve(data)
    if out_path is None:
        sys.stdout.write(out)
    else:
        with open(out_path, "w") as f:
            f.write(out)


if __name__ == "__main__":
    main(sys.argv)
