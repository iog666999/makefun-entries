"""v2: single signed distance array + unrolled neighbours (candidate)."""
import os
import sys

WALL = 35
INF = 1 << 30


def shortest(grid, width, start, end):
    n = len(grid)
    dist = [0] * n
    dist[start] = 1
    dist[end] = -1
    fs = [start]
    fe = [end]
    d_s = 0
    d_e = 0
    best = INF
    g = grid
    w = width
    while fs and fe:
        if len(fs) <= len(fe):
            nd = d_s + 1
            ns = nd + 1
            nxt = []
            ap = nxt.append
            for u in fs:
                v = u - 1
                if g[v] != WALL:
                    d = dist[v]
                    if d == 0:
                        dist[v] = ns
                        ap(v)
                    elif d < 0 and nd - d - 1 < best:
                        best = nd - d - 1
                v = u + 1
                if g[v] != WALL:
                    d = dist[v]
                    if d == 0:
                        dist[v] = ns
                        ap(v)
                    elif d < 0 and nd - d - 1 < best:
                        best = nd - d - 1
                v = u - w
                if g[v] != WALL:
                    d = dist[v]
                    if d == 0:
                        dist[v] = ns
                        ap(v)
                    elif d < 0 and nd - d - 1 < best:
                        best = nd - d - 1
                v = u + w
                if g[v] != WALL:
                    d = dist[v]
                    if d == 0:
                        dist[v] = ns
                        ap(v)
                    elif d < 0 and nd - d - 1 < best:
                        best = nd - d - 1
            fs = nxt
            d_s = nd
        else:
            nd = d_e + 1
            ne = -(nd + 1)
            nxt = []
            ap = nxt.append
            for u in fe:
                v = u - 1
                if g[v] != WALL:
                    d = dist[v]
                    if d == 0:
                        dist[v] = ne
                        ap(v)
                    elif d > 0 and d - ne - 2 < best:
                        best = d - ne - 2
                v = u + 1
                if g[v] != WALL:
                    d = dist[v]
                    if d == 0:
                        dist[v] = ne
                        ap(v)
                    elif d > 0 and d - ne - 2 < best:
                        best = d - ne - 2
                v = u - w
                if g[v] != WALL:
                    d = dist[v]
                    if d == 0:
                        dist[v] = ne
                        ap(v)
                    elif d > 0 and d - ne - 2 < best:
                        best = d - ne - 2
                v = u + w
                if g[v] != WALL:
                    d = dist[v]
                    if d == 0:
                        dist[v] = ne
                        ap(v)
                    elif d > 0 and d - ne - 2 < best:
                        best = d - ne - 2
            fe = nxt
            d_e = nd
        if d_s + d_e + 1 >= best:
            break
    return best if best < INF else -1


def solve_batch(data):
    lines = data.split(b"\n")
    t = int(lines[0])
    idx = 1
    out = []
    for _ in range(t):
        r, c = lines[idx].split()
        idx += 1
        r = int(r)
        c = int(c)
        rows = lines[idx:idx + r]
        idx += r
        width = c + 2
        pad = b"#" * width
        grid = pad + b"".join(b"#" + row + b"#" for row in rows) + pad
        start = grid.find(83)
        end = grid.find(69)
        out.append(str(shortest(grid, width, start, end)).encode())
    return b"\n".join(out) + b"\n"


def main():
    in_dir = os.environ.get("MAKEFUN_INPUT_DIR")
    out_dir = os.environ.get("MAKEFUN_OUTPUT_DIR")
    if in_dir:
        names = sorted(f for f in os.listdir(in_dir) if f.endswith(".in"))
        if names:
            name = names[0]
            with open(os.path.join(in_dir, name), "rb") as fh:
                data = fh.read()
            result = solve_batch(data)
            if not out_dir:
                out_dir = "/output"
            os.makedirs(out_dir, exist_ok=True)
            with open(os.path.join(out_dir, name[:-3] + ".out"), "wb") as fh:
                fh.write(result)
            return
    sys.stdout.buffer.write(solve_batch(sys.stdin.buffer.read()))


if __name__ == "__main__":
    main()
