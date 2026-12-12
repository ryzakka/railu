"""Rebuild the Rail U depot atlases at native pixel-art resolution.

Run with Python and Pillow. The railroad pieces use the colors and repeat
pattern of each station theme's straight track.
"""
import json
from math import floor, hypot
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1] / "public/assets"
OUTPUT = ROOT / "Rail_U_Depot_Kit_V1"
THEMES = sorted((ROOT / "Station_Theme_Upgrade_Kit_V2").glob("[0-9][0-9]_*"))
PALETTES = (
    ("#88685a", "#9b7255", "#79523c", "#503f33", "#c0976e", "#c9b48a"),
    ("#9e7760", "#657e77", "#4c6561", "#344a47", "#93aaa1", "#c8bea1"),
    ("#a59477", "#a39770", "#807456", "#524c3e", "#c6b992", "#d6c395"),
    ("#9f947d", "#778e86", "#536e67", "#394e49", "#a9bdb0", "#d3c6a7"),
    ("#a1adb0", "#a4b5b7", "#7d9398", "#4e676c", "#d3dfe0", "#c3cfd0"),
    ("#83a1aa", "#8daeb6", "#527982", "#36565e", "#c0e1e3", "#9ad7dc"),
)


def sprite(size):
    image = Image.new("RGBA", size)
    return image, ImageDraw.Draw(image)


def rect(draw, x, y, width, height, color):
    draw.rectangle((x, y, x + width - 1, y + height - 1), fill=color)


def tint(hexcolor, amount):
    return tuple(max(0, min(255, int(hexcolor[i:i + 2], 16) + amount)) for i in (1, 3, 5))


def ground_texture(color, seed, size=32, seams=False):
    image, draw = sprite((size, size))
    rect(draw, 0, 0, size, size, color)
    rng = Random(seed)
    for index in range(size * 4):
        x, y = rng.randrange(size), rng.randrange(size)
        width = 2 if index % 9 == 0 and x < size - 1 else 1
        rect(draw, x, y, width, 1, tint(color, rng.choice((-16, -8, 7, 12))))
    if seams:
        draw.line((0, size - 1, size - 1, size - 1), fill=tint(color, -20))
        draw.line((size - 1, 0, size - 1, size - 1), fill=tint(color, -20))
        draw.line((0, 0, size - 2, 0), fill=tint(color, 12))
        draw.line((0, 0, 0, size - 2), fill=tint(color, 12))
    return image


def track_piece(size, paths, track, turnout=False):
    """Map a straight rail profile to each segment. Overlay rails over ballast."""
    image = Image.new("RGBA", size)
    pixels = image.load()
    source = track.load()
    segments = []
    for points in paths:
        distance = 0
        for (ax, ay), (bx, by) in zip(points, points[1:]):
            dx, dy = bx - ax, by - ay
            length = hypot(dx, dy)
            segments.append((ax, ay, dx / length, dy / length, length, distance))
            distance += length
    for y in range(size[1]):
        for x in range(size[0]):
            chosen = None
            priority = (-1, 0)
            for ax, ay, ux, uy, length, distance in segments:
                dx, dy = x - ax, y - ay
                along = dx * ux + dy * uy
                normal = -dx * uy + dy * ux
                if abs(normal) >= 16 or along < -11 or along > length + 11:
                    continue
                outside = max(0, -along, along - length)
                if outside and hypot(outside, normal) >= 16:
                    continue
                row = floor(16 + normal)
                is_rail = 7 <= row <= 11 or 22 <= row <= 26
                rank = (int(is_rail), -hypot(normal, outside))
                if rank > priority:
                    priority = rank
                    chosen = source[(floor(along + distance)) % 16, row]
            if chosen is not None:
                pixels[x, y] = chosen
    if turnout:
        draw = ImageDraw.Draw(image)
        # A short switch throw and yellow housing sit just beyond the branch.
        draw.line((154, 57, 179, 68), fill="#474744", width=2)
        rect(draw, 176, 65, 7, 5, "#484738")
        rect(draw, 177, 65, 5, 2, "#e9b666")
    return image


def workshop_shell(palette):
    brick, _, _, edge, shine, trim = palette
    image, draw = sprite((352, 112))
    # Foundation, recessed window wall, and recessed working floor.
    rect(draw, 8, 20, 340, 88, "#3b3c38")
    rect(draw, 5, 18, 339, 87, tint(trim, -32))
    rect(draw, 6, 20, 337, 26, brick)
    for y in range(23, 43, 5):
        rect(draw, 6, y, 337, 1, tint(brick, -23))
        for x in range(10 + (y % 2) * 5, 342, 10):
            rect(draw, x, y - 3, 1, 3, tint(brick, -27))
    rect(draw, 6, 18, 337, 4, edge)
    rect(draw, 7, 17, 335, 2, shine)
    rect(draw, 7, 44, 335, 57, tint(trim, -26))
    rect(draw, 7, 46, 335, 2, tint(trim, 9))
    for x in range(8, 343, 16):
        rect(draw, x, 49, 1, 52, tint(trim, -46))
    for x in range(18, 338, 42):
        rect(draw, x, 26, 25, 15, edge)
        rect(draw, x + 2, 27, 21, 11, "#324952")
        rect(draw, x + 3, 28, 19, 2, "#8faeae")
        rect(draw, x + 4, 31, 16, 1, "#587c80")
        for i in (7, 15):
            rect(draw, x + i, 27, 1, 11, trim)
    for x in (7, 122, 236, 335):
        rect(draw, x, 42, 7, 19, edge)
        rect(draw, x + 1, 42, 3, 17, shine)
    rect(draw, 7, 101, 335, 4, tint(trim, -57))
    for x in range(14, 339, 8):
        rect(draw, x, 101, 4, 2, "#dcad67")
    for x in (7, 122, 236, 335):
        rect(draw, x, 93, 7, 11, edge)
        rect(draw, x + 1, 93, 3, 9, shine)
    return image


def workshop_roof(palette):
    _, roof, front, edge, shine, trim = palette
    image, draw = sprite((352, 112))
    rect(draw, 9, 14, 338, 88, (34, 41, 38, 112))
    rect(draw, 2, 7, 342, 90, edge)
    rect(draw, 5, 9, 336, 43, roof)
    rect(draw, 5, 52, 336, 41, front)
    for x in range(7, 341, 8):
        rect(draw, x, 10, 1, 40, shine)
        rect(draw, x, 53, 1, 39, edge)
    rect(draw, 3, 49, 340, 4, edge)
    rect(draw, 4, 49, 338, 1, shine)
    rect(draw, 6, 93, 334, 2, trim)
    for x in (23, 113, 203, 293):
        rect(draw, x, 18, 30, 10, edge)
        rect(draw, x + 3, 20, 24, 6, "#476976")
        rect(draw, x + 5, 20, 16, 2, "#9bc4be")
        rect(draw, x + 14, 20, 1, 6, trim)
    return image


def rack(palette):
    _, roof, _, edge, shine, trim = palette
    image, draw = sprite((48, 24))
    rect(draw, 4, 21, 42, 2, (38, 41, 33, 112))
    for x in (4, 22, 43):
        rect(draw, x, 5, 3, 18, edge)
    for y in (6, 12, 19):
        rect(draw, 4, y, 42, 3, roof)
        rect(draw, 4, y, 42, 1, shine)
    for x, y, color in [(8, 3, "#94734d"), (14, 3, "#bc9869"), (28, 9, "#c79658"), (36, 9, trim), (9, 16, trim), (16, 16, "#876a4d")]:
        rect(draw, x, y, 6, 4, color)
        rect(draw, x, y, 6, 1, "#d8bc8c")
    return image


def crates():
    image, draw = sprite((32, 24))
    rect(draw, 3, 20, 27, 3, (45, 39, 29, 95))
    for x, y, w in [(4, 11, 12), (17, 13, 12), (9, 5, 13)]:
        rect(draw, x, y, w, 9, "#674b39")
        rect(draw, x + 1, y, w - 2, 3, "#ca9d64")
        rect(draw, x + 1, y + 3, w - 2, 5, "#9f764d")
        rect(draw, x + 3, y + 3, 1, 5, "#d6af78")
        rect(draw, x + w - 4, y + 3, 1, 5, "#d6af78")
    return image


def tool_cart(palette):
    _, _, front, edge, shine, trim = palette
    image, draw = sprite((26, 22))
    rect(draw, 5, 18, 18, 3, (40, 40, 35, 112))
    rect(draw, 5, 8, 17, 10, edge)
    rect(draw, 6, 10, 15, 6, front)
    rect(draw, 5, 7, 17, 3, shine)
    rect(draw, 3, 8, 2, 6, edge)
    rect(draw, 9, 12, 9, 1, trim)
    rect(draw, 7, 17, 3, 3, edge)
    rect(draw, 18, 17, 3, 3, edge)
    rect(draw, 9, 5, 9, 2, "#a98049")
    rect(draw, 12, 4, 3, 2, "#555859")
    return image


def cabin(palette):
    brick, roof, front, edge, shine, trim = palette
    image, draw = sprite((56, 40))
    rect(draw, 8, 10, 46, 28, (43, 47, 44, 112))
    rect(draw, 4, 9, 46, 27, edge)
    rect(draw, 5, 10, 44, 25, brick)
    rect(draw, 2, 5, 50, 14, edge)
    rect(draw, 3, 6, 48, 10, roof)
    for x in range(4, 51, 5):
        rect(draw, x, 7, 1, 8, shine)
    rect(draw, 3, 16, 48, 2, trim)
    rect(draw, 9, 21, 18, 10, edge)
    rect(draw, 10, 22, 16, 7, "#436571")
    rect(draw, 10, 22, 16, 1, "#aac6c5")
    rect(draw, 18, 22, 1, 7, trim)
    rect(draw, 35, 20, 11, 15, edge)
    rect(draw, 36, 21, 9, 13, front)
    rect(draw, 43, 28, 1, 1, trim)
    return image


def walkway(palette):
    trim = palette[-1]
    image = ground_texture(trim, 19, 16, seams=True)
    draw = ImageDraw.Draw(image)
    rect(draw, 0, 0, 16, 1, tint(trim, -59))
    rect(draw, 2, 1, 12, 1, "#d4a864")
    return image


def inspection_track(track):
    image = track.copy()
    draw = ImageDraw.Draw(image)
    # Preserve the rail heads and give the space between them a service pit.
    rect(draw, 0, 12, 16, 10, "#363c3a")
    rect(draw, 0, 12, 16, 2, "#796d58")
    rect(draw, 0, 20, 16, 2, "#5a5549")
    rect(draw, 3, 12, 5, 1, "#d5ab54")
    return image


def parking_marker():
    image, draw = sprite((24, 12))
    rect(draw, 0, 2, 3, 10, "#685e3f")
    rect(draw, 1, 1, 3, 10, "#d4a75b")
    rect(draw, 2, 2, 22, 3, "#d4a75b")
    for x in (7, 15):
        rect(draw, x, 2, 3, 3, "#6b644b")
    return image


def make_frames(level, theme):
    palette = PALETTES[level - 1]
    infra = theme / "infrastructure"
    track = Image.open(infra / "02_tracks/track_horizontal.png").convert("RGBA")
    path = ((16, 112), (96, 96), (176, 32))
    return dict(
        switch=track_piece((208, 128), (path, ((176, 0), (176, 66))), track, turnout=True),
        switch_end=track_piece((208, 128), (path, ((176, 0), (176, 32))), track, turnout=True),
        lead_turn=track_piece((64, 64), (((55, 16), (24, 16), (16, 24), (16, 60)),), track),
        buffer=Image.open(infra / "02_tracks/track_buffer_left.png").convert("RGBA"),
        service_ground=ground_texture(tint_to_hex(palette[5], -41), level + 222),
        service_walk=walkway(palette),
        fence=Image.open(infra / "04_access/railing_middle.png").convert("RGBA"),
        inspection_track=inspection_track(track),
        parking_marker=parking_marker(),
        workshop=workshop_shell(palette),
        workshop_roof=workshop_roof(palette),
        rack=rack(palette),
        crates=crates(),
        cart=tool_cart(palette),
        cabin=cabin(palette),
    )


def tint_to_hex(color, amount):
    return "#%02x%02x%02x" % tint(color, amount)


def pack(images):
    atlas = Image.new("RGBA", (768, 320))
    frames = {}
    x, y, shelf = 2, 2, 0
    for name, image in images.items():
        width, height = image.size
        if x + width + 2 > atlas.width:
            x, y, shelf = 2, y + shelf + 4, 0
        if y + height + 2 > atlas.height:
            raise ValueError(f"Atlas overflow on {name}")
        atlas.paste(image, (x, y))
        frames[name] = {"frame": {"x": x, "y": y, "w": width, "h": height},
                        "rotated": False, "trimmed": False}
        x += width + 4
        shelf = max(shelf, height)
    return atlas, frames


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    metadata = None
    if len(THEMES) != len(PALETTES):
        raise ValueError("Each station theme needs a depot palette.")
    for level, theme in enumerate(THEMES, 1):
        atlas, frames = pack(make_frames(level, theme))
        if metadata is None:
            metadata = frames
        elif frames != metadata:
            raise ValueError("Depot themes have inconsistent frame geometry.")
        atlas.save(OUTPUT / f"theme-{level}.png", optimize=True)
    atlas_data = {"frames": metadata, "meta": {"size": {"w": 768, "h": 320}, "scale": "1"}}
    (OUTPUT / "frames.json").write_text(json.dumps(atlas_data, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
