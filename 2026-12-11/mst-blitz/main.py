#!/usr/bin/env python3
"""Exact minimum spanning tree solver for the make.fun
"Minimum Spanning Tree Blitz: Fastest Solver Wins" bounty.

Reads one undirected weighted graph and writes the total weight of its
minimum spanning tree, or -1 when the graph is not connected.

Input format: first line n m; then m lines "u v w" (0-based endpoints,
0 <= w < 2^62). n >= 1; a one-vertex graph is connected, answer 0.
Loops and repeated edges may occur; equal weights are common.

Interface: the program reads the single .in file in the input directory
and writes the answer to the output directory. Which directories those
are comes from the environment: MAKEFUN_INPUT_DIR (default /input) and
MAKEFUN_OUTPUT_DIR (default /output) -- the grader sets them to the
case's mounted directories. When no input directory with exactly one
.in file is present, it reads stdin and writes stdout (the brief's
interface).

Method: Kruskal's algorithm on exact integers (Python ints, so weights
up to 2^62 - 1 and totals past 2^63 are exact; no floating point
anywhere), with an iterative union-find (path halving, union by size;
no recursion, so a 50,000-vertex chain is safe). Edges are sorted once
by weight with the built-in Timsort; the loop stops as soon as n - 1
edges are taken, so on dense graphs most of the sorted list is never
scanned. Standard library only, no network. Python 3.13, one CPU.
"""
import os
import sys


def solve_from_bytes(data):
    """Return the MST total weight, or -1 when disconnected."""
    it = iter(map(int, data.split()))
    n = next(it)
    m = next(it)
    if n == 1:
        return 0
    if m == 0:
        return -1
    # edges as (weight, u, v); the lazy iterator avoids building a
    # 300,000-int list first -- measurably faster at the 100,000-edge cap.
    edges = [(w, u, v) for u, v, w in zip(it, it, it)]
    edges.sort()
    parent = list(range(n))
    size = [1] * n
    total = 0
    taken = 0
    need = n - 1
    for w, u, v in edges:
        if u == v:
            # a loop can never join the tree; skip its two finds
            continue
        # find(u) with path halving, inlined
        while parent[u] != u:
            parent[u] = parent[parent[u]]
            u = parent[u]
        ru = u
        # find(v) with path halving, inlined
        while parent[v] != v:
            parent[v] = parent[parent[v]]
            v = parent[v]
        rv = v
        if ru != rv:
            if size[ru] < size[rv]:
                ru, rv = rv, ru
            parent[rv] = ru
            size[ru] += size[rv]
            total += w
            taken += 1
            if taken == need:
                break
    return total if taken == need else -1


def main():
    in_dir = os.environ.get("MAKEFUN_INPUT_DIR", "/input")
    out_dir = os.environ.get("MAKEFUN_OUTPUT_DIR", "/output")
    in_files = []
    try:
        in_files = [f for f in os.listdir(in_dir) if f.endswith(".in")]
    except OSError:
        in_files = []
    if len(in_files) == 1:
        in_path = os.path.join(in_dir, in_files[0])
        with open(in_path, "rb") as fh:
            data = fh.read()
        answer = solve_from_bytes(data)
        stem = in_files[0][:-3]
        os.makedirs(out_dir, exist_ok=True)
        with open(os.path.join(out_dir, stem + ".out"), "w") as fh:
            fh.write(str(answer) + "\n")
    else:
        data = sys.stdin.buffer.read()
        sys.stdout.write(str(solve_from_bytes(data)) + "\n")


if __name__ == "__main__":
    main()
