"""Detect a dead-black rectangle *inside the bright neutron star disc*.

A real artifact is not just black pixels: it is a black patch surrounded by a
clearly brighter surface.  Background space is also black, so the check only
accepts a rectangle whose outer ring averages much brighter than the rectangle.
"""
import sys
import glob
import numpy as np
from PIL import Image

BLACK = 6
MIN_W = 50
MIN_H = 24
RING = 3          # px of surrounding surface to average (tight: avoid background)
MIN_RING_LUMA = 100


def largest_black_rect(mask):
    best = (0, 0, 0, 0, 0)
    h, w = mask.shape
    heights = np.zeros(w, dtype=np.int32)
    for y in range(h):
        heights = np.where(mask[y], heights + 1, 0)
        stack = []
        for x in range(w + 1):
            cur = heights[x] if x < w else 0
            start = x
            while stack and stack[-1][1] >= cur:
                sx, sh = stack.pop()
                area = sh * (x - sx)
                if area > best[0]:
                    best = (area, sx, y - sh + 1, x - sx, sh)
                start = sx
            stack.append((start, cur))
    return best


def check(path):
    img = Image.open(path).convert('RGB')
    arr = np.asarray(img).astype(np.float32)
    h, w = arr.shape[:2]
    luma = arr @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)

    # only the 3D window: right of the copy column, left of the control panel
    x0 = int(w * 0.30)
    x1 = int(w * 0.74)
    y0 = 120
    win = luma[y0:h, x0:x1]
    mask = win <= BLACK

    area, rx, ry, rw, rh = largest_black_rect(mask)
    if rw < MIN_W or rh < MIN_H:
        return path, (w, h), (rw, rh), 0.0, False

    gy0, gy1 = ry, ry + rh
    gx0, gx1 = rx, rx + rw
    top = max(0, gy0 - RING)
    bot = min(win.shape[0], gy1 + RING)
    left = max(0, gx0 - RING)
    right = min(win.shape[1], gx1 + RING)
    ring = np.concatenate([
        win[top:gy0, left:right].ravel(),
        win[gy1:bot, left:right].ravel(),
        win[gy0:gy1, left:gx0].ravel(),
        win[gy0:gy1, gx1:right].ravel(),
    ]) if bot > gy0 else np.array([0.0])
    ring_luma = float(ring.mean()) if ring.size else 0.0
    bad = ring_luma >= MIN_RING_LUMA
    return path, (w, h), (rw, rh), ring_luma, bad


def main(patterns):
    files = []
    for p in patterns:
        files.extend(sorted(glob.glob(p)))
    if not files:
        print('no screenshots matched')
        return 1
    fails = 0
    worst = (0.0, '')
    for f in files:
        path, size, rect, ring, bad = check(f)
        name = path.split('\\')[-1].split('/')[-1]
        if ring > worst[0]:
            worst = (ring, name)
        if bad:
            fails += 1
            print('%-32s %-11s rect=%dx%d ring=%.0f  BLACK-BOX' % (name, '%dx%d' % size, rect[0], rect[1], ring))
    print('---')
    print('%d frames checked, %d confirmed black box, brightest surround=%.0f (%s)' % (
        len(files), fails, worst[0], worst[1]))
    return 0 if fails == 0 else 2


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:] or ['shots/*.png']))
