"""Pixel sheets and portraits for the five forest folk. 180x42, six frames."""
from PIL import Image

W, H, FW = 180, 42, 30
FRAMES = 6


def new():
    return Image.new("RGBA", (W, H), (0, 0, 0, 0))


def put(im, x, y, c):
    if c is None or x < 0 or y < 0 or x >= W or y >= H:
        return
    im.putpixel((x, y), c)


def rect(im, x, y, w, h, c):
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            put(im, xx, yy, c)


def blob(im, cx, cy, rx, ry, c):
    for y in range(cy - ry, cy + ry + 1):
        for x in range(cx - rx, cx + rx + 1):
            if ((x - cx) / max(1, rx)) ** 2 + ((y - cy) / max(1, ry)) ** 2 <= 1:
                put(im, x, y, c)


def human(im, ox, pose, spec):
    walk = pose in ("downw", "rightw", "upw")
    side = pose in ("right", "rightw")
    back = pose in ("up", "upw")
    bob = -1 if walk else 0
    skin = spec["skin"]
    skin_d = spec["skinD"]
    hair = spec["hair"]
    hair_d = spec["hairD"]
    eye = spec["eye"]
    shirt = spec["shirt"]
    shirt_d = spec["shirtD"]
    pants = spec["pants"]
    shoe = spec["shoe"]
    accent = spec.get("accent")
    long = spec.get("long", False)
    blush = spec.get("blush")
    cup = spec.get("cup")
    goggles = spec.get("goggles")
    leaf = spec.get("leaf")

    def r(x, y, w, h, c):
        rect(im, ox + x, y + bob, w, h, c)

    leg = 1 if walk else 0
    if side:
        r(13, 8, 8, 9, skin)
        r(12, 4, 10, 6, hair)
        r(11, 8, 3, 8, hair_d if long else hair)
        if long:
            r(11, 14, 3, 10, hair)
        r(18, 11, 2, 2, eye)
        r(16, 14, 3, 1, skin_d)
        r(14, 17, 7, 9, shirt)
        r(13, 18, 2, 7, shirt_d)
        if accent:
            r(14, 19, 7, 2, accent)
        r(20, 18, 3, 6, skin)
        r(20, 24, 3, 2, skin_d)
        r(15, 26 + (leg if walk else 0), 3, 8, pants)
        r(15, 33 + (leg if walk else 0), 4, 3, shoe)
        if walk:
            r(14, 27 - leg, 3, 7, pants)
            r(14, 33 - leg, 4, 3, shoe)
        if cup and not back:
            r(21, 22, 2, 3, cup)
            r(21, 21, 2, 1, (255, 255, 255, 255))
        return

    # front or back
    r(9, 7, 12, 10, skin)
    r(8, 3, 14, 5, hair)
    if long:
        r(7, 8, 3, 16, hair)
        r(20, 8, 3, 16, hair)
        if back:
            r(10, 10, 10, 16, hair_d)
            r(11, 14, 8, 10, hair)
    else:
        r(8, 7, 2, 3, hair)
        r(20, 7, 2, 3, hair)
    if back:
        r(10, 17, 10, 9, shirt)
        r(7, 18, 3, 7, shirt)
        r(20, 18, 3, 7, shirt)
        if accent:
            r(10, 18, 10, 2, accent)
    else:
        r(10, 17, 10, 9, shirt)
        if accent:
            r(10, 19, 10, 2, accent)
        if spec.get("apron"):
            r(11, 21, 8, 5, shirt_d)
        else:
            r(12, 17, 6, 2, shirt_d)
        r(7, 18, 3, 7, shirt if spec.get("sleeves", True) else skin)
        r(20, 18, 3, 7, shirt if spec.get("sleeves", True) else skin)
        r(7, 25, 3, 2, skin)
        r(20, 25, 3, 2, skin)
        r(12, 11, 2, 2, eye)
        r(16, 11, 2, 2, eye)
        put(im, ox + 12, 11 + bob, (255, 255, 255, 255))
        put(im, ox + 16, 11 + bob, (255, 255, 255, 255))
        r(13, 15, 4, 1, (168, 96, 104, 255))
        if blush:
            put(im, ox + 11, 14 + bob, blush)
            put(im, ox + 18, 14 + bob, blush)
        if goggles:
            r(11, 6, 3, 2, goggles)
            r(16, 6, 3, 2, goggles)
            put(im, ox + 14, 6 + bob, hair_d)
            put(im, ox + 15, 6 + bob, hair_d)
        if leaf:
            r(18, 4, 3, 2, leaf)
        if cup:
            r(21, 22, 2, 3, cup)
            r(21, 21, 2, 1, (255, 255, 255, 255))
    r(11, 26, 3, 8, pants)
    r(16, 26, 3, 8, pants)
    r(10, 34, 4, 3, shoe)
    r(16, 34, 4, 3, shoe)
    if walk:
        r(11, 25, 3, 8, pants)
        r(16, 27, 3, 8, pants)
        r(10, 33, 4, 3, shoe)
        r(16, 35, 4, 3, shoe)


def rock(im, ox, pose):
    walk = pose in ("downw", "rightw", "upw")
    back = pose in ("up", "upw")
    side = pose in ("right", "rightw")
    bob = -1 if walk else 0
    body = (118, 126, 136, 255)
    light = (176, 184, 192, 255)
    dark = (62, 68, 78, 255)
    eye = (32, 30, 40, 255)
    sash = (112, 52, 64, 255)
    gold = (220, 186, 80, 255)

    def r(x, y, w, h, c):
        rect(im, ox + x, y + bob, w, h, c)

    blob(im, ox + 15, 22 + bob, 8, 7, dark)
    blob(im, ox + 15, 21 + bob, 7, 6, body)
    blob(im, ox + 13, 18 + bob, 4, 3, light)
    r(8, 24, 14, 2, sash)
    r(18, 23, 2, 2, gold)
    # polite little stick, not a weapon display
    r(22, 16, 1, 12, (92, 78, 58, 255))
    r(21, 16, 3, 2, (168, 176, 184, 255))
    if not back:
        ex = 16 if side else 12
        r(ex, 20, 2, 2, eye)
        if not side:
            r(16, 20, 2, 2, eye)
            r(13, 24, 4, 1, dark)
        else:
            r(16, 24, 3, 1, dark)
    r(10, 30, 10, 3, dark)


SPECS = {
    "dkflbr": {
        "skin": (236, 190, 150, 255),
        "skinD": (196, 140, 108, 255),
        "hair": (110, 68, 42, 255),
        "hairD": (72, 42, 26, 255),
        "eye": (58, 138, 214, 255),
        "shirt": (46, 56, 78, 255),
        "shirtD": (70, 132, 196, 255),
        "pants": (32, 36, 48, 255),
        "shoe": (24, 22, 28, 255),
        "accent": (232, 196, 72, 255),
        "goggles": (120, 214, 220, 255),
        "sleeves": True,
    },
    "shuviya": {
        "skin": (244, 206, 176, 255),
        "skinD": (206, 150, 120, 255),
        "hair": (126, 76, 48, 255),
        "hairD": (84, 48, 30, 255),
        "eye": (112, 70, 42, 255),
        "shirt": (186, 132, 86, 255),
        "shirtD": (232, 206, 164, 255),
        "pants": (150, 96, 62, 255),
        "shoe": (120, 78, 52, 255),
        "long": True,
        "leaf": (92, 156, 70, 255),
        "sleeves": True,
    },
    "andrey": {
        "skin": (250, 210, 180, 255),
        "skinD": (214, 156, 124, 255),
        "hair": (102, 66, 44, 255),
        "hairD": (70, 42, 28, 255),
        "eye": (64, 146, 216, 255),
        "shirt": (236, 222, 198, 255),
        "shirtD": (196, 170, 142, 255),
        "pants": (86, 122, 84, 255),
        "shoe": (112, 82, 58, 255),
        "blush": (230, 140, 140, 255),
        "sleeves": True,
    },
    "huori": {
        "skin": (244, 204, 170, 255),
        "skinD": (206, 150, 118, 255),
        "hair": (236, 206, 112, 255),
        "hairD": (196, 154, 62, 255),
        "eye": (122, 74, 46, 255),
        "shirt": (250, 244, 234, 255),
        "shirtD": (150, 96, 60, 255),
        "pants": (78, 68, 74, 255),
        "shoe": (96, 64, 48, 255),
        "cup": (236, 232, 220, 255),
        "apron": True,
        "sleeves": False,
    },
}

POSES = ["down", "downw", "right", "rightw", "up", "upw"]


def sheet_for(kind):
    im = new()
    for i, pose in enumerate(POSES):
        ox = i * FW
        if kind == "kvuri":
            rock(im, ox, pose)
        else:
            human(im, ox, pose, SPECS[kind])
    return im


def portrait(kind):
    im = Image.new("RGBA", (42, 42), (20, 12, 18, 255))
    if kind == "kvuri":
        blob(im, 21, 24, 14, 12, (62, 68, 78, 255))
        blob(im, 21, 22, 13, 11, (128, 136, 146, 255))
        blob(im, 16, 16, 6, 4, (186, 194, 202, 255))
        rect(im, 8, 26, 22, 3, (112, 52, 64, 255))
        rect(im, 26, 25, 3, 3, (220, 186, 80, 255))
        rect(im, 14, 20, 3, 3, (32, 30, 40, 255))
        rect(im, 24, 20, 3, 3, (32, 30, 40, 255))
        put(im, 15, 20, (255, 255, 255, 255))
        put(im, 25, 20, (255, 255, 255, 255))
        rect(im, 17, 27, 8, 1, (40, 36, 48, 255))
        return im
    spec = SPECS[kind]
    # big bust
    rect(im, 8, 22, 26, 20, spec["shirt"])
    if spec.get("accent"):
        rect(im, 8, 26, 26, 3, spec["accent"])
    rect(im, 11, 10, 20, 16, spec["skin"])
    rect(im, 9, 4, 24, 10, spec["hair"])
    rect(im, 9, 12, 4, 8, spec["hair"])
    rect(im, 29, 12, 4, 8, spec["hair"])
    if spec.get("long"):
        rect(im, 6, 16, 5, 18, spec["hair"])
        rect(im, 31, 16, 5, 18, spec["hair"])
    if spec.get("goggles"):
        rect(im, 14, 8, 5, 3, spec["goggles"])
        rect(im, 23, 8, 5, 3, spec["goggles"])
    if spec.get("leaf"):
        rect(im, 28, 6, 5, 3, spec["leaf"])
    rect(im, 16, 16, 3, 3, spec["eye"])
    rect(im, 24, 16, 3, 3, spec["eye"])
    put(im, 17, 16, (255, 255, 255, 255))
    put(im, 25, 16, (255, 255, 255, 255))
    if spec.get("blush"):
        rect(im, 13, 20, 3, 2, spec["blush"])
        rect(im, 26, 20, 3, 2, spec["blush"])
    rect(im, 18, 22, 6, 1, (168, 96, 104, 255))
    if kind == "andrey":
        rect(im, 18, 23, 4, 1, (168, 96, 104, 255))
    return im


def main():
    out = "/workspace/public/assets/characters"
    for kind in ("dkflbr", "shuviya", "kvuri", "andrey", "huori"):
        sheet_for(kind).save(f"{out}/{kind}.png")
        portrait(kind).save(f"{out}/{kind}-portrait.png")
        print(kind)


if __name__ == "__main__":
    main()
