"""Builds the card artwork used by the app from the user's own designs.

Inputs (project root): UI_inspo_5.jpg (card back), UI_inspo_6/7/8.jpg (J/K/Q of hearts).
Outputs: Game502/assets/cards/{J,Q,K}{S,H,D,C}.png and back.png

Hearts are kept as designed. For the other suits every heart symbol in the artwork is
swapped for that suit's symbol, and for the black suits (spades, clubs) the palette is
converted from pink/crimson to charcoal/black so black suits are never red.
"""
import math
import os

import cv2
import numpy as np
from PIL import Image

ROOT = 'C:/Projects/SMD_Project/'
OUT = ROOT + 'Game502/assets/cards/'
os.makedirs(OUT, exist_ok=True)
W, H = 600, 840
SS = 8  # supersampling for glyphs


def load_card(i, bounds_fn):
    im = Image.open(f'{ROOT}UI_inspo_{i}.jpg').convert('RGB')
    w = 880
    h = round(im.height * w / im.width)
    a = np.array(im.resize((w, h), Image.LANCZOS))
    x0, y0, x1, y1 = bounds_fn(a)
    m = 9  # step inside the grey outline
    c = a[y0 + m:y1 - m, x0 + m:x1 - m]
    return cv2.resize(c, (W, H), interpolation=cv2.INTER_AREA)


def nonwhite_bounds(a):
    ys, xs = np.where(a.min(axis=2) < 235)
    return xs.min(), ys.min(), xs.max(), ys.max()


def near(c, col, t):
    return np.abs(c.astype(int) - np.array(col)).sum(axis=2) < t


def dilate(m, r):
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    return cv2.dilate(m.astype(np.uint8), k)


def comps(mask, lo, hi, ar=(0.5, 2.0), ymin=0):
    n, lab, st, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8), connectivity=8)
    out = []
    for k in range(1, n):
        x, y, w, h, a = st[k]
        if lo < a < hi and ar[0] < w / h < ar[1] and y >= ymin:
            out.append((lab == k, (x, y, w, h)))
    return out


# --------------------------------------------------------------------------- glyphs
def glyph_alpha(suit, w, h):
    """Anti-aliased alpha mask (float 0..1) of a suit symbol in a w x h box."""
    W8 = H8 = max(2, int(max(w, h) * SS))  # square canvas, squashed to w x h at the end
    m = np.zeros((H8, W8), np.uint8)

    def P(pts):
        return np.array([[int(x * W8), int(y * H8)] for x, y in pts], np.int32)

    if suit == 'D':
        cv2.fillPoly(m, [P([(.5, 0), (1, .5), (.5, 1), (0, .5)])], 255)
    elif suit == 'H':
        pts = []
        for t in np.linspace(0, 2 * math.pi, 200):
            x = 16 * math.sin(t) ** 3
            y = -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))
            pts.append(((x + 16) / 32, (y + 12) / 29))
        cv2.fillPoly(m, [P(pts)], 255)
    elif suit == 'S':
        pts = []
        for t in np.linspace(0, 2 * math.pi, 200):
            x = 16 * math.sin(t) ** 3
            y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
            pts.append((x, y))  # lobes at the bottom, point up
        ys = [p[1] for p in pts]
        lo, hi = min(ys), max(ys)
        pts = [((x + 16) / 32, 0.84 * (y - lo) / (hi - lo)) for x, y in pts]
        cv2.fillPoly(m, [P(pts)], 255)
        cv2.fillPoly(m, [P([(.43, .66), (.57, .66), (.70, 1), (.30, 1)])], 255)
    elif suit == 'C':
        r = 0.235
        for cx, cy in ((.5, .27), (.25, .62), (.75, .62)):
            cv2.circle(m, (int(cx * W8), int(cy * H8)), int(r * W8), 255, -1)
        # circles are drawn in W8 units; compensate for non-square boxes
        cv2.fillPoly(m, [P([(.46, .55), (.54, .55), (.66, 1), (.34, 1)])], 255)
        cv2.circle(m, (int(.5 * W8), int(.55 * H8)), int(.17 * W8), 255, -1)
    out = cv2.resize(m, (int(w), int(h)), interpolation=cv2.INTER_AREA)
    return out.astype(np.float32) / 255.0


SCALE = {'D': (0.82, 1.08), 'S': (1.0, 1.08), 'C': (1.06, 1.02), 'H': (1.0, 1.0)}


def paste_glyph(img, suit, bbox, colL, colR):
    x, y, w, h = bbox
    kw, kh = SCALE[suit]
    gw, gh = max(3, int(round(w * kw))), max(3, int(round(h * kh)))
    cx, cy = x + w / 2, y + h / 2
    gx, gy = int(round(cx - gw / 2)), int(round(cy - gh / 2))
    a = glyph_alpha(suit, gw, gh)
    col = np.zeros((gh, gw, 3), np.float32)
    col[:, :gw // 2] = colL
    col[:, gw // 2:] = colR
    H_, W_ = img.shape[:2]
    x0, y0 = max(gx, 0), max(gy, 0)
    x1, y1 = min(gx + gw, W_), min(gy + gh, H_)
    sub = img[y0:y1, x0:x1].astype(np.float32)
    aa = a[y0 - gy:y1 - gy, x0 - gx:x1 - gx, None]
    cc = col[y0 - gy:y1 - gy, x0 - gx:x1 - gx]
    img[y0:y1, x0:x1] = (sub * (1 - aa) + cc * aa).astype(np.uint8)


def sample_colors(img, mask, bbox, bg):
    """Median colours of the symbol's left and right half (symbol = mask pixels not bg)."""
    x, y, w, h = bbox
    cx = x + w // 2
    ys, xs = np.where(mask > 0)
    px = img[ys, xs].astype(int)
    keep = np.abs(px - np.array(bg)).sum(axis=1) > 60
    ys, xs, px = ys[keep], xs[keep], px[keep]
    if len(px) < 5:
        return (200, 40, 90), (200, 40, 90)
    L = px[xs < cx]
    R = px[xs >= cx]
    cl = np.median(L, axis=0) if len(L) > 5 else np.median(px, axis=0)
    cr = np.median(R, axis=0) if len(R) > 5 else np.median(px, axis=0)
    if np.abs(cl - cr).sum() < 40:
        m = np.median(px, axis=0)
        return m, m
    return cl, cr


def erase(img, mask, bg=None):
    m = dilate(mask, 2) * 255
    if bg is not None:
        img[m > 0] = bg
        return img
    return cv2.inpaint(img, m.astype(np.uint8), 4, cv2.INPAINT_TELEA)


# --------------------------------------------------------------------------- hearts
def heart_list_JK(img):
    """(mask, bbox, bg) for each heart of the J / K artwork. All sit on white."""
    nonwhite = img.min(axis=2) < 225
    out = []
    for mask, bb in comps(nonwhite, 300, 12000, ar=(0.6, 1.8)):
        x, y, w, h = bb
        # corner suit (top right), the 3 sash hearts and the hilt heart
        corner = y < 100 and x > 380
        lower = y > 500 and w < 80 and h < 80
        if corner or lower:
            out.append((mask, bb, (255, 255, 255)))
    return out


def heart_list_Q(img):
    out = []
    nonwhite = img.min(axis=2) < 225
    for mask, bb in comps(nonwhite, 5000, 12000, ar=(0.6, 1.8)):
        if bb[1] < 100 and bb[0] > 380:
            out.append((mask, bb, (255, 255, 255)))  # corner

    sal = comps(near(img, (240, 127, 104), 70), 120, 2600, ymin=150)
    keep_sal = []
    for m, bb in sal:
        x, y, w, h = bb
        if 20 <= w <= 30 and 20 <= h <= 30 and y > 360:
            keep_sal.append((m, bb))
    for m, bb in keep_sal:
        out.append((m, bb, None))

    nav = comps(near(img, (19, 29, 74), 70), 120, 2600, ymin=150)
    for m, bb in nav:
        x, y, w, h = bb
        if 19 <= w <= 23 and 19 <= h <= 23 and 340 < y < 400:
            out.append((m, bb, None))  # collar hearts (on pink)

    # tiny pink hearts in the dotted trim down the left side of the gown
    for m, bb in comps(near(img, (249, 120, 172), 90), 90, 400, ar=(0.8, 1.5), ymin=440):
        x, y, w, h = bb
        if 190 < x < 260 and y < 700 and h >= 10:
            out.append((m, bb, None))

    # heart of the crown
    def region_mask(box, bgcol, t=55, extra=None):
        x, y, w, h = box
        m = np.zeros(img.shape[:2], bool)
        sub = ~near(img[y:y + h, x:x + w], bgcol, t)
        m[y:y + h, x:x + w] = sub
        return m

    def add_region(box, bgcol, t=55):
        m = region_mask(box, bgcol, t)
        ys, xs = np.where(m)
        bb = (xs.min(), ys.min(), xs.max() - xs.min() + 1, ys.max() - ys.min() + 1)
        out.append((m, bb, 'bg:' + str(bgcol)))

    NAVY = (19, 29, 74)
    add_region((300, 100, 46, 44), NAVY)          # crown heart
    add_region((274, 414, 62, 68), NAVY)          # chest heart
    add_region((278, 752, 54, 50), NAVY)          # bottom-centre heart
    # the two big navy hearts on the pink panels
    for box in ((58, 606, 100, 106), (452, 600, 100, 106)):
        x, y, w, h = box
        m = np.zeros(img.shape[:2], bool)
        sub = near(img[y:y + h, x:x + w], NAVY, 90) | near(img[y:y + h, x:x + w], (50, 26, 73), 70)
        m[y:y + h, x:x + w] = sub
        n, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=8)
        k = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
        mm = lab == k
        ys, xs = np.where(mm)
        bb = (xs.min(), ys.min(), xs.max() - xs.min() + 1, ys.max() - ys.min() + 1)
        out.append((mm, bb, None))
    return out


def replace_hearts(img, hearts, suit):
    if suit == 'H':
        return img
    img = img.copy()
    jobs = []
    for mask, bb, bg in hearts:
        bgc = bg
        if isinstance(bg, str):
            bgc = eval(bg[3:])
        colL, colR = sample_colors(img, mask, bb, bgc if bgc else sample_surround(img, mask))
        jobs.append((mask, bb, bgc, colL, colR))
    for mask, bb, bgc, colL, colR in jobs:
        erase(img, mask, bgc) if bgc is not None else None
    # inpaint-based erasures in one pass
    inp = np.zeros(img.shape[:2], np.uint8)
    for mask, bb, bgc, _, _ in jobs:
        if bgc is None:
            inp |= (dilate(mask, 2) * 255).astype(np.uint8)
    if inp.any():
        img = cv2.inpaint(img, inp, 5, cv2.INPAINT_TELEA)
    for mask, bb, bgc, colL, colR in jobs:
        paste_glyph(img, suit, bb, colL, colR)
    return img


def sample_surround(img, mask):
    ring = dilate(mask, 6).astype(bool) & ~dilate(mask, 3).astype(bool)
    return tuple(np.median(img[ring], axis=0).astype(int))


# --------------------------------------------------------------------------- recolour
SRC_ANCHORS = [
    (255, 255, 255), (18, 25, 67), (175, 2, 56), (180, 10, 63), (183, 11, 63),
    (244, 49, 130), (244, 57, 131), (234, 51, 125), (250, 80, 154), (249, 120, 172),
    (27, 13, 47), (50, 26, 73), (140, 14, 60), (119, 38, 82), (128, 36, 76),
    (249, 129, 104), (247, 134, 111), (240, 127, 104), (214, 28, 44),
]
BLACK_TARGETS = [
    (255, 255, 255), (20, 21, 28), (68, 71, 80), (68, 71, 80), (68, 71, 80),
    (30, 31, 36), (30, 31, 36), (30, 31, 36), (150, 152, 162), (150, 152, 162),
    (10, 10, 14), (34, 33, 44), (48, 50, 58), (48, 50, 58), (48, 50, 58),
    (249, 129, 104), (247, 134, 111), (240, 127, 104), (214, 28, 44),
]


def recolor(img, src, dst, power=4.0):
    f = img.reshape(-1, 3).astype(np.float32)
    S = np.array(src, np.float32)
    T = np.array(dst, np.float32)
    d = np.linalg.norm(f[:, None, :] - S[None, :, :], axis=2) + 1.0
    w = 1.0 / d ** power
    out = (w[:, :, None] * T[None]).sum(1) / w.sum(1, keepdims=True)
    return np.clip(out, 0, 255).astype(np.uint8).reshape(img.shape)


def snap_white(img):
    m = img.min(axis=2) > 238
    img[m] = 255
    return img


# --------------------------------------------------------------------------- main
def main():
    faces = {
        'J': (load_card(6, nonwhite_bounds), heart_list_JK),
        'K': (load_card(7, nonwhite_bounds), heart_list_JK),
        'Q': (load_card(8, nonwhite_bounds), heart_list_Q),
    }
    for rank, (img, lister) in faces.items():
        hearts = lister(img)
        print(rank, 'hearts found:', len(hearts))
        for suit in 'HDSC':
            out = replace_hearts(img, hearts, suit)
            if suit in 'SC':
                out = recolor(out, SRC_ANCHORS, BLACK_TARGETS)
            out = snap_white(out)
            Image.fromarray(out).save(f'{OUT}{rank}{suit}.png', optimize=True)

    # card back: recolour the orange lattice to the app's coral
    im = np.array(Image.open(f'{ROOT}UI_inspo_5.jpg').convert('RGB'))
    back = im[34:1187, 29:837]
    back = cv2.resize(back, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)
    a = np.clip((255 - back[:, :, 2]) / (255 - 17), 0, 1)[:, :, None]
    coral = np.array((242, 80, 63), np.float32)
    out = 255 * (1 - a) + coral * a
    out = snap_white(np.clip(out, 0, 255).astype(np.uint8))
    Image.fromarray(out).save(OUT + 'back.png', optimize=True)


if __name__ == '__main__':
    main()
