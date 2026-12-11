"""Astral Age pilot video generator.

Generates a 60-second vertical (1080x1920) 80s New Age space magic fantasy
video, all original: procedural nebula skies, a chrome icosahedron, glowing
sigils, and a hooded traveller who appears in the first shot and returns
in the last. Audio is an original synth-pad progression, also generated
here with numpy. Frames are rendered at 540x960 and upscaled by ffmpeg.

Usage:
  python3 make_video.py [--seconds 60] [--test-frame T] [--out DIR]
  --test-frame T renders a single still at second T to out/test-T.png
  (no ffmpeg needed) for a visual check before the full render.
"""

import argparse
import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 540, 960
FPS = 24
DUR = 60
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

# ---------------------------------------------------------------- helpers

def smooth_noise(seed, gw, gh, blur):
    rng = np.random.default_rng(seed)
    small = rng.random((gh, gw)).astype(np.float32)
    img = Image.fromarray((small * 255).astype(np.uint8)).resize(
        (W, H), Image.BILINEAR
    )
    if blur:
        img = img.filter(ImageFilter.GaussianBlur(blur))
    return np.asarray(img).astype(np.float32) / 255.0


def colorize(noise, c_dark, c_light):
    d = np.array(c_dark, dtype=np.float32)
    l = np.array(c_light, dtype=np.float32)
    return d[None, None, :] + noise[:, :, None] * (l - d)[None, None, :]


def radial_glow(size, color, power=2.0):
    y, x = np.mgrid[0:size, 0:size].astype(np.float32)
    cx = cy = size / 2.0
    r = np.sqrt((x - cx) ** 2 + (y - cy) ** 2) / (size / 2.0)
    a = np.clip(1.0 - r, 0, 1) ** power
    img = np.zeros((size, size, 4), dtype=np.uint8)
    img[:, :, 0] = color[0]
    img[:, :, 1] = color[1]
    img[:, :, 2] = color[2]
    img[:, :, 3] = (a * 255).astype(np.uint8)
    return Image.fromarray(img, "RGBA")


def text_layer(text, font_path, size, grad_top, grad_bot, glow_color):
    font = ImageFont.truetype(font_path, size)
    tmp = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(tmp)
    bbox = d.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    # gradient fill, cropped to the text bounds (caller positions it)
    grad = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grad)
    for i in range(th):
        f = i / max(th - 1, 1)
        c = tuple(int(grad_top[j] + (grad_bot[j] - grad_top[j]) * f) for j in range(3))
        gd.line([(0, i), (tw, i)], fill=c + (255,))
    mask = Image.new("L", (tw, th), 0)
    md = ImageDraw.Draw(mask)
    md.text((-bbox[0], -bbox[1]), text, font=font, fill=255)
    layer = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
    layer.paste(grad, (0, 0), mask)
    glow = Image.new("RGBA", (tw, th), glow_color + (255,))
    glow.putalpha(mask.filter(ImageFilter.GaussianBlur(4)))
    out = Image.alpha_composite(glow, layer)
    return out, (tw, th)


# ---------------------------------------------------------------- assets

def periodic_noise(seed, freq_max, components=26):
    """Seamless-tiling cloudy noise: a sum of integer-frequency sinusoids,
    so np.roll never shows a seam."""
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    xx = xx / W
    yy = yy / H
    out = np.zeros((H, W), dtype=np.float32)
    for _ in range(components):
        kx = int(rng.integers(1, freq_max + 1))
        ky = int(rng.integers(1, freq_max + 1))
        ph = float(rng.uniform(0, 2 * math.pi))
        amp = float(rng.uniform(0.5, 1.0)) / (kx + ky)
        out += amp * np.sin(2 * np.pi * (kx * xx + ky * yy) + ph)
    out -= out.min()
    out /= out.max() + 1e-9
    return out


def build_nebula():
    """Three nebula variants (numpy float RGB arrays, 0..255)."""
    variants = []
    palettes = [
        ((16, 6, 38), (122, 44, 160)),   # deep violet
        ((6, 14, 42), (16, 110, 130)),   # teal night
        ((34, 8, 44), (190, 60, 120)),   # magenta dusk
    ]
    for i, (dark, light) in enumerate(palettes):
        n1 = periodic_noise(100 + i, 4)
        n2 = periodic_noise(200 + i, 10)
        n = np.clip(0.6 * n1 + 0.55 * n2, 0, 1)
        variants.append(colorize(n, dark, light))
    return variants


def build_stars():
    rng = np.random.default_rng(7)
    n = 260
    xs = rng.uniform(0, W, n)
    ys = rng.uniform(0, H, n)
    sizes = rng.choice([1, 1, 2, 2, 3], n, p=[0.45, 0.25, 0.18, 0.08, 0.04])
    phase = rng.uniform(0, 2 * math.pi, n)
    speed = rng.uniform(0.15, 0.9, n)
    warm = rng.random(n) < 0.25
    return list(zip(xs, ys, sizes, phase, speed, warm))


def icosahedron():
    t = (1 + math.sqrt(5)) / 2
    verts = [
        (-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0),
        (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t),
        (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1),
    ]
    edges = set()
    for i, a in enumerate(verts):
        dists = sorted(
            ((sum((a[j] - b[j]) ** 2 for j in range(3)), j)
             for j, b in enumerate(verts) if j != i)
        )
        for _, j in dists[:5]:
            edges.add((min(i, j), max(i, j)))
    return verts, sorted(edges)


def build_sigil(radius, color, ticks, glyph_every):
    size = radius * 2 + 40
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size // 2
    d.ellipse([c - radius, c - radius, c + radius, c + radius],
              outline=color + (200,), width=3)
    d.ellipse([c - radius + 14, c - radius + 14, c + radius - 14, c + radius - 14],
              outline=color + (120,), width=1)
    for i in range(ticks):
        a = 2 * math.pi * i / ticks
        x1 = c + (radius - 8) * math.cos(a)
        y1 = c + (radius - 8) * math.sin(a)
        x2 = c + (radius + 8) * math.cos(a)
        y2 = c + (radius + 8) * math.sin(a)
        d.line([x1, y1, x2, y2], fill=color + (220,), width=2)
        if i % glyph_every == 0:
            gx = c + (radius - 26) * math.cos(a)
            gy = c + (radius - 26) * math.sin(a)
            d.ellipse([gx - 4, gy - 4, gx + 4, gy + 4],
                      outline=color + (230,), width=2)
    glow = layer.filter(ImageFilter.GaussianBlur(5))
    return Image.alpha_composite(glow, layer)


def build_traveller(scale=1.0):
    """Hooded traveller: dark silhouette, thin violet rim light on the
    upper-left edge, staff with a glowing orb. Pointed hood, cloak."""
    w, h = int(200 * scale), int(330 * scale)
    s = scale
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    cx = w * 0.5
    # cloak: narrow shoulders, wide wavy hem
    cloak = [(cx - 30 * s, 130 * s), (cx + 30 * s, 130 * s),
             (cx + 56 * s, h - 10 * s), (cx + 28 * s, h - 22 * s),
             (cx, h - 8 * s), (cx - 28 * s, h - 22 * s),
             (cx - 56 * s, h - 10 * s)]
    # pointed hood: apex at top, curved sides
    hood = [(cx, 18 * s), (cx + 26 * s, 52 * s), (cx + 30 * s, 96 * s),
            (cx + 20 * s, 128 * s), (cx - 20 * s, 128 * s),
            (cx - 30 * s, 96 * s), (cx - 26 * s, 52 * s)]
    body = (8, 5, 20, 255)
    d.polygon(cloak, fill=body)
    d.polygon(hood, fill=body)
    # face shadow under the hood point
    d.polygon([(cx - 14 * s, 78 * s), (cx + 14 * s, 78 * s),
               (cx, 108 * s)], fill=(2, 1, 8, 255))
    # thin rim light: upper-left edge of hood and left cloak edge
    rim = (150, 110, 255, 235)
    d.line([cx - 26 * s, 52 * s, cx, 18 * s], fill=rim, width=max(2, int(2 * s)))
    d.line([cx - 26 * s, 52 * s, cx - 30 * s, 96 * s], fill=rim, width=max(2, int(2 * s)))
    d.line([cx - 30 * s, 130 * s, cx - 56 * s, h - 10 * s], fill=rim,
           width=max(2, int(2 * s)))
    # staff on the right, orb glowing above the shoulder
    sx = cx + 48 * s
    d.line([sx, 52 * s, sx, h - 10 * s], fill=body, width=max(3, int(4 * s)))
    orb = radial_glow(56, (150, 240, 255), 1.6)
    layer.paste(orb, (int(sx - 28), int(52 * s - 28)), orb)
    d.ellipse([sx - 8 * s, 44 * s, sx + 8 * s, 60 * s], fill=(230, 250, 255, 255))
    return layer


def build_ridge():
    layer = Image.new("RGBA", (W, 190), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    pts = [(0, 190), (0, 120), (70, 96), (150, 118), (230, 82),
           (320, 112), (400, 88), (470, 116), (540, 96), (540, 190)]
    d.polygon(pts, fill=(10, 6, 24, 255))
    return layer


# ---------------------------------------------------------------- frame

class Scene:
    def __init__(self):
        self.nebulae = build_nebula()
        self.stars = build_stars()
        self.verts, self.edges = icosahedron()
        self.sigil_outer = build_sigil(190, (255, 90, 200), 36, 3)
        self.sigil_inner = build_sigil(140, (255, 200, 90), 24, 4)
        self.traveller = build_traveller(1.0)
        self.traveller_open = build_traveller(0.7)
        self.traveller_small = build_traveller(0.32)
        self.traveller_big = build_traveller(1.35)
        self.ridge = build_ridge()
        self.glow_cyan = radial_glow(420, (60, 200, 255), 1.8)
        self.glow_mag = radial_glow(420, (220, 60, 180), 1.8)
        self.title, self.title_size = text_layer("ASTRAL AGE", FONT_BOLD, 58,
                                   (255, 255, 255), (120, 220, 255), (180, 80, 255))
        self.subtitle, self.subtitle_size = text_layer("A NEW AGE SPACE FANTASY", FONT_REG, 20,
                                      (230, 220, 255), (160, 140, 220), (120, 60, 200))
        # vignette mask (multiply)
        y, x = np.mgrid[0:H, 0:W].astype(np.float32)
        r = np.sqrt(((x - W / 2) / (W / 2)) ** 2 + ((y - H / 2) / (H / 2)) ** 2)
        self.vignette = np.clip(1.0 - 0.38 * np.clip(r - 0.55, 0, 1) ** 2,
                                0, 1)[:, :, None]

    def nebula_frame(self, t):
        # slow crossfade between the three palettes over the minute
        f = (t / DUR) * 2.0
        i0 = int(f) % 3
        i1 = (i0 + 1) % 3
        a = f - int(f)
        base = (1 - a) * self.nebulae[i0] + a * self.nebulae[i1]
        # slow drift: roll the array a little each second
        dx = int(t * 1.2) % W
        dy = int(t * 0.7) % H
        return np.roll(np.roll(base, dx, axis=1), dy, axis=0)

    def frame(self, t):
        img = Image.fromarray(
            np.clip(self.nebula_frame(t), 0, 255).astype(np.uint8), "RGB"
        ).convert("RGBA")
        # glow behind the icosahedron
        cx, cy = W // 2, 330
        img.alpha_composite(self.glow_cyan, (cx - 210, cy - 210))
        img.alpha_composite(self.glow_mag, (cx - 210, cy - 160))
        d = ImageDraw.Draw(img, "RGBA")
        # stars
        for (x, y, s, ph, sp, warm) in self.stars:
            b = 0.45 + 0.55 * (0.5 + 0.5 * math.sin(2 * math.pi * (t * sp + ph)))
            col = (255, 220, 180, int(235 * b)) if warm else (210, 235, 255, int(235 * b))
            d.ellipse([x - s, y - s, x + s, y + s], fill=col)
        # sigils (fade in 10-14s, out 56-60s)
        sig_a = 0.0
        if 10 <= t < 14:
            sig_a = (t - 10) / 4
        elif 14 <= t < 56:
            sig_a = 1.0
        elif 56 <= t:
            sig_a = max(0.0, 1 - (t - 56) / 4)
        if sig_a > 0:
            outer = self.sigil_outer.rotate(t * 6, resample=Image.BICUBIC,
                                            center=(self.sigil_outer.width // 2,
                                                    self.sigil_outer.height // 2))
            inner = self.sigil_inner.rotate(-t * 10, resample=Image.BICUBIC,
                                            center=(self.sigil_inner.width // 2,
                                                    self.sigil_inner.height // 2))
            outer.putalpha(outer.split()[3].point(lambda v: int(v * sig_a)))
            inner.putalpha(inner.split()[3].point(lambda v: int(v * sig_a)))
            img.alpha_composite(outer, (cx - outer.width // 2, cy - outer.height // 2))
            img.alpha_composite(inner, (cx - inner.width // 2, cy - inner.height // 2))
        # chrome icosahedron
        ang_y = t * 0.22
        ang_x = 0.45 + 0.12 * math.sin(t * 0.11)
        scale = 105 * (0.55 + 0.45 * min(1.0, t / 10.0))
        pts = []
        for (vx, vy, vz) in self.verts:
            x1 = vx * math.cos(ang_y) + vz * math.sin(ang_y)
            z1 = -vx * math.sin(ang_y) + vz * math.cos(ang_y)
            y2 = vy * math.cos(ang_x) - z1 * math.sin(ang_x)
            z2 = vy * math.sin(ang_x) + z1 * math.cos(ang_x)
            pts.append((cx + x1 * scale, cy - 20 + y2 * scale, z2))
        for (i, j) in self.edges:
            x1, y1, _ = pts[i]
            x2, y2, _ = pts[j]
            d.line([x1, y1, x2, y2], fill=(40, 190, 255, 90), width=4)
            d.line([x1, y1, x2, y2], fill=(225, 248, 255, 235), width=1)
        for (x, y, _) in pts:
            d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=(255, 255, 255, 230))
        # ridge + traveller (feet on the ridge line, ~y 870)
        img.alpha_composite(self.ridge, (0, H - 190))
        if t < 9:
            img.alpha_composite(self.traveller_open, (25, 639))
        elif 25 <= t < 45:
            # distant traveller walking slowly left to right
            fx = 120 + (t - 25) * 14
            img.alpha_composite(self.traveller_small, (int(fx), 771))
        elif t >= 48:
            img.alpha_composite(self.traveller_big, (300, 431))
        # title: fade in 1.5-3s, hold, fade out 7-9s
        if 1.5 <= t < 9:
            if t < 3:
                a = (t - 1.5) / 1.5
            elif t < 7:
                a = 1.0
            else:
                a = max(0.0, 1 - (t - 7) / 2)
            title = self.title.copy()
            title.putalpha(title.split()[3].point(lambda v: int(v * a)))
            sub = self.subtitle.copy()
            sub.putalpha(sub.split()[3].point(lambda v: int(v * a)))
            tx = (W - self.title_size[0]) // 2
            sx = (W - self.subtitle_size[0]) // 2
            img.alpha_composite(title, (tx, 560))
            img.alpha_composite(sub, (sx, 632))
        # final glow fade 58-60s
        if t >= 58:
            a = (t - 58) / 2
            overlay = Image.new("RGBA", (W, H), (255, 230, 180, int(90 * a)))
            img.alpha_composite(overlay)
        # vignette
        arr = np.asarray(img.convert("RGB")).astype(np.float32) * self.vignette
        return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")


# ---------------------------------------------------------------- audio

def make_audio(path, seconds=DUR, sr=44100):
    t = np.arange(int(seconds * sr)) / sr
    chords = [  # (root, [semitone offsets from root]) 15s each
        (261.63, [0, 4, 7, 11, 14]),   # Cmaj9
        (220.00, [0, 3, 7, 10, 14]),   # Am9
        (174.61, [0, 4, 7, 11, 14]),   # Fmaj9
        (196.00, [0, 5, 7, 10, 14]),   # Gsus9
    ]
    out = np.zeros_like(t)
    for ci, (root, semis) in enumerate(chords):
        start = ci * 15.0
        seg = (t >= start) & (t < start + 15.0)
        tt = t[seg] - start
        env = np.minimum(tt / 4.0, 1.0) * np.minimum((15.0 - tt) / 4.0, 1.0)
        env = np.clip(env, 0, 1) ** 1.5
        sig = np.zeros_like(tt)
        for s in semis:
            f = root * 2 ** (s / 12.0)
            sig += np.sin(2 * np.pi * f * tt) * 0.20
            sig += np.sin(2 * np.pi * f * 1.003 * tt) * 0.12  # detune shimmer
        sig += np.sin(2 * np.pi * root / 2 * tt) * 0.30  # sub drone
        out[seg] += sig * env
    # pentatonic arpeggio, one note every 2s, with echo
    pent = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50]
    arp = np.zeros_like(t)
    for i, f in enumerate([pent[i % len(pent)] for i in range(30)]):
        s0 = i * 2.0
        m = (t >= s0) & (t < s0 + 1.8)
        tt = t[m] - s0
        arp[m] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 2.2) * 0.16
        m2 = (t >= s0 + 0.35) & (t < s0 + 2.1)
        tt2 = t[m2] - s0 - 0.35
        arp[m2] += np.sin(2 * np.pi * f * tt2) * np.exp(-tt2 * 2.2) * 0.05
    out += arp
    out /= np.max(np.abs(out)) + 1e-9
    out *= 0.85
    stereo = np.stack([out, out * 0.97], axis=1)
    pcm = (stereo * 32767).astype(np.int16)
    import wave
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm.tobytes())
    return path


# ---------------------------------------------------------------- main

def render_video(out_dir):
    scene = Scene()
    audio_wav = os.path.join(out_dir, "audio.wav")
    make_audio(audio_wav)
    video_path = os.path.join(out_dir, "video.mp4")
    cmd = [
        "ffmpeg", "-v", "error", "-y",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
        "-r", str(FPS), "-i", "pipe:0",
        "-i", audio_wav,
        "-vf", "scale=1080:1920:flags=lanczos",
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "22",
        "-preset", "medium", "-movflags", "+faststart",
        "-c:a", "aac", "-b:a", "128k", "-shortest",
        video_path,
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    total = DUR * FPS
    for f in range(total):
        frame = scene.frame(f / FPS)
        proc.stdin.write(frame.tobytes())
        if (f + 1) % 240 == 0:
            print(f"rendered {f + 1}/{total} frames", flush=True)
    proc.stdin.close()
    proc.wait()
    if proc.returncode != 0:
        raise RuntimeError(f"ffmpeg failed with code {proc.returncode}")
    return video_path


def make_keyframes(video_path, out_dir):
    import subprocess as sp
    d = sp.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                "-of", "csv=p=0", video_path], capture_output=True, text=True)
    dur = float(d.stdout.strip())
    for i in range(8):
        t = (i + 0.5) * dur / 8
        sp.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.3f}", "-i", video_path,
                "-frames:v", "1", "-vf",
                "scale=248:441:force_original_aspect_ratio=decrease,"
                "pad=248:441:(ow-iw)/2:(oh-ih)/2:black",
                os.path.join(out_dir, f"still-{i}.png")], check=True)
    sp.run(["ffmpeg", "-v", "error", "-y", "-i",
            os.path.join(out_dir, "still-%d.png"),
            "-vf", "tile=4x2:padding=4:color=black", "-frames:v", "1",
            "-q:v", "3", os.path.join(out_dir, "keyframes.jpg")], check=True)
    return os.path.join(out_dir, "keyframes.jpg")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--seconds", type=int, default=DUR)
    ap.add_argument("--test-frame", type=float, default=None)
    ap.add_argument("--out", default=".")
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    if args.test_frame is not None:
        scene = Scene()
        frame = scene.frame(args.test_frame)
        p = os.path.join(args.out, f"test-{args.test_frame}.png")
        frame.save(p)
        print("saved", p)
        sys.exit(0)
    globals()["DUR"] = args.seconds
    vp = render_video(args.out)
    print("video:", vp)
    kf = make_keyframes(vp, args.out)
    print("keyframes:", kf)
