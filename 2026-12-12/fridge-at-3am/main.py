"""One Image: The Fridge at 3 A.M. entry.

Draws one PNG, with the standard library only: inside a fridge at 3 a.m.
the milk carton stands guard with a spoon, the cake pretends its missing
slice never happened, and the leftovers hold a poker game below. Writes
/output/entry.png (or $MAKEFUN_OUTPUT_DIR/entry.png).
Gate: a whole PNG of at most 1 MiB and 1024 by 1024 pixels.
"""

import math
import os
import struct
import sys
import zlib

W = H = 1024
GATE_MAX_BYTES = 1_048_576

INK = (38, 44, 64)
NIGHT = (16, 22, 44)
NIGHT_LOW = (28, 34, 62)
FRIDGE = (214, 228, 240)
CAVITY_TOP = (244, 251, 255)
CAVITY_LOW = (206, 232, 248)
SHELF = (168, 205, 228)
WHITE = (255, 255, 255)
MILK_BLUE = (64, 132, 214)
CAKE_PINK = (244, 150, 178)
CAKE_CREAM = (255, 240, 214)
CHERRY = (206, 44, 70)
TABLE_GREEN = (46, 140, 96)
TABLE_DARK = (34, 110, 74)
ORANGE = (244, 140, 52)
PICKLE = (96, 168, 84)
GLASS = (196, 230, 238)
KETCHUP = (214, 58, 52)
YELLOW = (250, 206, 72)
BROWN = (146, 96, 58)


class Canvas:
    def __init__(self):
        self.px = bytearray(W * H * 3)

    def set(self, x, y, color):
        if 0 <= x < W and 0 <= y < H:
            i = (y * W + x) * 3
            self.px[i:i + 3] = bytes(color)

    def blend(self, x, y, color, alpha):
        if 0 <= x < W and 0 <= y < H:
            i = (y * W + x) * 3
            for k in range(3):
                self.px[i + k] = int(self.px[i + k] * (1 - alpha) + color[k] * alpha)

    def rect(self, x0, y0, x1, y1, color):
        for y in range(max(0, y0), min(H, y1)):
            row = y * W * 3
            for x in range(max(0, x0), min(W, x1)):
                i = row + x * 3
                self.px[i:i + 3] = bytes(color)

    def ellipse(self, cx, cy, rx, ry, color):
        for y in range(cy - ry, cy + ry + 1):
            t = (y - cy) / ry
            if abs(t) > 1:
                continue
            dx = int(rx * math.sqrt(1 - t * t))
            self.rect(cx - dx, y, cx + dx + 1, y + 1, color)

    def circle(self, cx, cy, r, color):
        self.ellipse(cx, cy, r, r, color)

    def ring(self, cx, cy, r, width, color):
        for y in range(cy - r, cy + r + 1):
            for x in range(cx - r, cx + r + 1):
                d = math.hypot(x - cx, y - cy)
                if r - width <= d <= r:
                    self.set(x, y, color)

    def line(self, x0, y0, x1, y1, width, color):
        steps = max(abs(x1 - x0), abs(y1 - y0), 1)
        for s in range(steps + 1):
            x = round(x0 + (x1 - x0) * s / steps)
            y = round(y0 + (y1 - y0) * s / steps)
            self.circle(x, y, width // 2, color)

    def polygon(self, points, color):
        ys = [p[1] for p in points]
        for y in range(min(ys), max(ys) + 1):
            nodes = []
            for i in range(len(points)):
                x0, y0 = points[i]
                x1, y1 = points[(i + 1) % len(points)]
                if y0 == y1:
                    continue
                if min(y0, y1) <= y < max(y0, y1):
                    nodes.append(x0 + (y - y0) * (x1 - x0) / (y1 - y0))
            nodes.sort()
            for i in range(0, len(nodes) - 1, 2):
                self.rect(round(nodes[i]), y, round(nodes[i + 1]) + 1, y + 1, color)

    def glow(self, cx, cy, r, color, strength):
        for y in range(cy - r, cy + r + 1):
            for x in range(cx - r, cx + r + 1):
                d = math.hypot(x - cx, y - cy) / r
                if d < 1:
                    self.blend(x, y, color, strength * (1 - d) ** 2)

    def eyes(self, cx, cy, gap, look_x=0, look_y=0, r=17):
        for side in (-1, 1):
            ex = cx + side * gap
            self.circle(ex, cy, r, WHITE)
            self.ring(ex, cy, r, 3, INK)
            self.circle(ex + look_x, cy + look_y, r // 2, INK)


def draw():
    c = Canvas()
    # Night kitchen behind the open fridge.
    for y in range(H):
        t = y / H
        color = tuple(round(NIGHT[k] + (NIGHT_LOW[k] - NIGHT[k]) * t) for k in range(3))
        c.rect(0, y, W, y + 1, color)
    # Fridge body and lit cavity.
    c.rect(104, 52, 920, 972, INK)
    c.rect(112, 60, 912, 964, FRIDGE)
    for y in range(100, 924):
        t = (y - 100) / 824
        color = tuple(round(CAVITY_TOP[k] + (CAVITY_LOW[k] - CAVITY_TOP[k]) * t) for k in range(3))
        c.rect(152, y, 872, y + 1, color)
    c.glow(512, 150, 430, (255, 238, 170), 0.45)
    # Bulb and a clock that says three.
    c.circle(512, 138, 30, YELLOW)
    c.ring(512, 138, 30, 5, INK)
    c.circle(512, 138, 13, WHITE)
    c.circle(796, 176, 52, WHITE)
    c.ring(796, 176, 52, 7, INK)
    c.line(796, 176, 796, 140, 8, INK)
    c.line(796, 176, 830, 176, 8, INK)
    c.circle(796, 176, 7, CHERRY)
    # Shelves.
    for shelf_y in (420, 652):
        c.rect(152, shelf_y, 872, shelf_y + 16, SHELF)
        c.rect(152, shelf_y + 16, 872, shelf_y + 22, (140, 182, 208))

    # The milk carton stands guard, spoon at the ready.
    c.polygon([(238, 250), (322, 196), (406, 250)], INK)
    c.polygon([(246, 248), (322, 204), (398, 248)], MILK_BLUE)
    c.rect(238, 248, 406, 420, INK)
    c.rect(246, 256, 398, 420, WHITE)
    c.rect(246, 356, 398, 420, MILK_BLUE)
    c.ellipse(322, 306, 34, 24, (210, 232, 250))
    c.eyes(322, 300, 30, look_x=6)
    c.line(292, 272, 318, 284, 7, INK)   # determined brows
    c.line(352, 272, 326, 284, 7, INK)
    c.line(308, 340, 336, 340, 6, INK)   # flat, serious mouth
    c.line(246, 330, 196, 376, 11, INK)  # arms
    c.line(398, 330, 448, 300, 11, INK)
    c.line(448, 300, 470, 196, 8, BROWN)  # spoon spear
    c.ellipse(474, 178, 20, 30, (190, 200, 214))
    c.ring(474, 178, 20, 4, INK)

    # The cake pretends the missing slice never happened.
    c.ellipse(664, 420, 150, 20, (170, 190, 210))
    c.rect(654, 392, 674, 420, (150, 172, 196))
    c.rect(524, 300, 804, 396, INK)
    c.rect(532, 308, 796, 396, CAKE_CREAM)
    c.ellipse(664, 308, 132, 30, CAKE_PINK)
    for drip_x in range(556, 786, 46):
        c.circle(drip_x, 332, 17, CAKE_PINK)
    # The missing slice, cut clean out of the front.
    c.polygon([(664, 396), (596, 308), (664, 286)], CAVITY_LOW)
    c.polygon([(664, 396), (596, 308), (664, 286)], (226, 240, 250))
    c.circle(730, 272, 22, CHERRY)
    c.line(730, 254, 748, 232, 6, (70, 130, 70))
    c.eyes(724, 356, 26, look_x=-8)  # eyes sliding away from the evidence
    c.ellipse(724, 384, 10, 7, INK)  # innocent whistle

    # Middle shelf: eggs peeking from their carton.
    c.rect(220, 584, 470, 652, INK)
    c.rect(228, 592, 462, 652, (222, 196, 160))
    for i, ex in enumerate((272, 345, 418)):
        c.ellipse(ex, 578, 34, 44, WHITE)
        c.eyes(ex, 572, 13, look_y=4, r=10)
    # A ketchup bottle keeping watch from the back.
    c.rect(742, 520, 806, 652, INK)
    c.rect(750, 528, 798, 652, KETCHUP)
    c.polygon([(750, 528), (774, 486), (798, 528)], KETCHUP)
    c.rect(762, 462, 786, 490, YELLOW)
    c.eyes(774, 584, 15, look_x=-5, r=12)
    c.ellipse(774, 612, 12, 8, WHITE)

    # Bottom shelf: the leftovers' poker game.
    c.ellipse(512, 852, 300, 86, TABLE_DARK)
    c.ellipse(512, 842, 300, 86, TABLE_GREEN)
    # Leftover tub, left player.
    c.rect(196, 736, 340, 842, INK)
    c.rect(204, 744, 332, 842, (250, 226, 196))
    c.rect(188, 714, 348, 746, INK)
    c.rect(196, 722, 340, 746, ORANGE)
    c.eyes(268, 786, 28, look_x=7)
    c.line(246, 820, 292, 812, 6, INK)  # smug grin
    c.line(332, 800, 396, 828, 11, INK)
    # Pickle jar, right player.
    c.rect(692, 716, 828, 856, INK)
    c.rect(700, 724, 820, 856, GLASS)
    for px in (728, 762, 796):
        c.ellipse(px, 800, 17, 52, PICKLE)
    c.rect(688, 694, 832, 724, INK)
    c.rect(696, 702, 824, 724, (90, 150, 90))
    c.eyes(760, 764, 26, look_x=-7)
    c.ellipse(760, 796, 13, 9, INK)
    c.line(700, 812, 640, 834, 11, INK)
    # Cards and chips on the table.
    for cx, cy in ((448, 830), (512, 846), (576, 830)):
        c.rect(cx - 26, cy - 36, cx + 26, cy + 36, INK)
        c.rect(cx - 21, cy - 31, cx + 21, cy + 31, WHITE)
        c.circle(cx, cy, 9, CHERRY)
    for cx, cy, color in ((408, 884, CHERRY), (448, 896, MILK_BLUE),
                          (588, 896, YELLOW), (628, 884, ORANGE)):
        c.ellipse(cx, cy, 26, 12, color)
        c.ellipse(cx, cy - 10, 26, 12, color)
        c.ellipse(cx, cy - 20, 26, 12, WHITE)
    # Cold mist spilling out at the bottom.
    for mx, my, mr in ((250, 940, 90), (460, 956, 120), (700, 944, 100)):
        c.glow(mx, my, mr, WHITE, 0.35)
    return c


def encode_png(canvas):
    raw = bytearray()
    stride = W * 3
    for y in range(H):
        raw.append(0)
        raw += canvas.px[y * stride:(y + 1) * stride]

    def chunk(tag, data):
        body = tag + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body))

    ihdr = struct.pack(">IIBBBBB", W, H, 8, 2, 0, 0, 0)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr)
            + chunk(b"IDAT", zlib.compress(bytes(raw), 9))
            + chunk(b"IEND", b""))


def main() -> None:
    out_dir = os.environ.get("MAKEFUN_OUTPUT_DIR", "/output")
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, "entry.png")
    data = encode_png(draw())
    try:
        with open(path, "wb") as fh:
            fh.write(data)
    except OSError as exc:
        print(f"error: cannot write {path}: {exc}", file=sys.stderr)
        raise SystemExit(1)
    if len(data) > GATE_MAX_BYTES:
        print(f"error: entry is {len(data)} bytes, over the 1 MiB gate",
              file=sys.stderr)
        raise SystemExit(1)
    # Verify what actually landed on disk: PNG signature and IHDR size.
    with open(path, "rb") as fh:
        head = fh.read(24)
    if head[:8] != b"\x89PNG\r\n\x1a\n" or head[12:16] != b"IHDR":
        print("error: written file is not a PNG", file=sys.stderr)
        raise SystemExit(1)
    width, height = struct.unpack(">II", head[16:24])
    if width > 1024 or height > 1024:
        print(f"error: entry is {width}x{height}, over the 1024 gate",
              file=sys.stderr)
        raise SystemExit(1)
    # Full readback, not just the header: the file on disk must be the
    # exact encoded bytes, end with IEND, and sit inside both gates.
    with open(path, "rb") as fh:
        on_disk = fh.read()
    if on_disk != data or os.path.getsize(path) != len(data):
        print("error: written PNG differs from the encoded image", file=sys.stderr)
        raise SystemExit(1)
    if not on_disk.endswith(b"IEND\xaeB`\x82"):
        print("error: written PNG is truncated (no IEND)", file=sys.stderr)
        raise SystemExit(1)
    if (width, height) != (1024, 1024) or len(on_disk) > GATE_MAX_BYTES:
        print("error: written PNG is outside the size gate", file=sys.stderr)
        raise SystemExit(1)
    # Second pass: walk every chunk, verify each CRC, require IHDR
    # first and IEND last, and inflate IDAT to the exact raw size.
    pos, tags, idat = 8, [], bytearray()
    while pos + 8 <= len(on_disk):
        size = struct.unpack(">I", on_disk[pos:pos + 4])[0]
        tag, body = on_disk[pos + 4:pos + 8], on_disk[pos + 8:pos + 8 + size]
        crc = struct.unpack(">I", on_disk[pos + 8 + size:pos + 12 + size])[0]
        if zlib.crc32(tag + body) & 0xFFFFFFFF != crc:
            print(f"error: PNG chunk {tag!r} has a bad CRC", file=sys.stderr)
            raise SystemExit(1)
        tags.append(tag)
        idat += body if tag == b"IDAT" else b""
        pos += 12 + size
    if tags[:1] != [b"IHDR"] or tags[-1:] != [b"IEND"] or pos != len(on_disk):
        print("error: PNG chunk layout is malformed", file=sys.stderr)
        raise SystemExit(1)
    if len(zlib.decompress(bytes(idat))) != H * (1 + W * 3):
        print("error: PNG pixel data has the wrong raw size", file=sys.stderr)
        raise SystemExit(1)
    print(f"{path} ({len(data)} bytes, {W}x{H})")


if __name__ == "__main__":
    main()
