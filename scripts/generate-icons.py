#!/usr/bin/env python3
"""Generate simple PNG app icons without third-party image libraries."""
import struct
import zlib
from pathlib import Path

OUT = Path("/workspace/public")


def chunk(tag: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)


def write_png(path: Path, size: int, pixels: list[tuple[int, int, int, int]]) -> None:
    raw = bytearray()
    for y in range(size):
        raw.append(0)
        for x in range(size):
            raw.extend(pixels[y * size + x])
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")
    path.write_bytes(png)


def lerp(a: int, b: int, t: float) -> int:
    return int(a + (b - a) * t)


def make_icon(size: int) -> list[tuple[int, int, int, int]]:
    px = [(0, 0, 0, 0)] * (size * size)
    radius = size * 0.18

    def setp(x: int, y: int, color: tuple[int, int, int, int]) -> None:
        if 0 <= x < size and 0 <= y < size:
            px[y * size + x] = color

    for y in range(size):
        for x in range(size):
            # rounded-rect mask
            cx = min(x, size - 1 - x)
            cy = min(y, size - 1 - y)
            inside = True
            if cx < radius and cy < radius:
                dx = radius - cx
                dy = radius - cy
                inside = dx * dx + dy * dy <= radius * radius
            if not inside:
                continue
            t = y / max(1, size - 1)
            r = lerp(28, 18, t)
            g = lerp(18, 12, t)
            b = lerp(48, 32, t)
            setp(x, y, (r, g, b, 255))

    # pixel grid panel
    margin = int(size * 0.16)
    panel = size - margin * 2
    cell = max(1, panel // 8)
    colors = [
        (255, 107, 157, 255),
        (255, 209, 102, 255),
        (6, 214, 160, 255),
        (17, 138, 178, 255),
        (239, 71, 111, 255),
        (255, 255, 255, 255),
        (80, 70, 120, 255),
        (40, 36, 64, 255),
    ]
    sprite = [
        "00111100",
        "01222210",
        "12333321",
        "12355321",
        "12333321",
        "01222210",
        "00122100",
        "00100100",
    ]
    ox = (size - cell * 8) // 2
    oy = (size - cell * 8) // 2
    for gy, row in enumerate(sprite):
        for gx, ch in enumerate(row):
            color = colors[int(ch)]
            if ch == "0":
                color = (36, 30, 58, 255)
            for yy in range(cell - 1):
                for xx in range(cell - 1):
                    setp(ox + gx * cell + xx, oy + gy * cell + yy, color)
    return px


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for size, name in [(32, "favicon-32.png"), (180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")]:
        write_png(OUT / name, size, make_icon(size))
    # also a simple SVG favicon
    (OUT / "favicon.svg").write_text(
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="12" fill="#1c1230"/>
  <rect x="16" y="16" width="8" height="8" fill="#ff6b9d"/>
  <rect x="24" y="16" width="8" height="8" fill="#ffd166"/>
  <rect x="32" y="16" width="8" height="8" fill="#06d6a0"/>
  <rect x="40" y="16" width="8" height="8" fill="#118ab2"/>
  <rect x="16" y="24" width="8" height="8" fill="#ffd166"/>
  <rect x="24" y="24" width="8" height="8" fill="#fff"/>
  <rect x="32" y="24" width="8" height="8" fill="#fff"/>
  <rect x="40" y="24" width="8" height="8" fill="#06d6a0"/>
  <rect x="20" y="36" width="8" height="8" fill="#ef476f"/>
  <rect x="36" y="36" width="8" height="8" fill="#ef476f"/>
  <rect x="28" y="44" width="8" height="8" fill="#ff6b9d"/>
</svg>
""",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
