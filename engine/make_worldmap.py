#!/usr/bin/env python3
"""Rebuilds engine/worldmap.js, the land mask used by the 'route' card's dot-matrix map.

Natural Earth 1:110m countries (public domain), taken from the geopandas 0.14 wheel, rasterised at 0.25 degrees.
usage: pip download geopandas==0.14.4 --no-deps -d /tmp/geo && pip install pyshp && python3 engine/make_worldmap.py /tmp/geo
"""
import base64
import glob
import sys
import zipfile

import numpy as np
import shapefile
from PIL import Image, ImageDraw

d = sys.argv[1]
z = zipfile.ZipFile(glob.glob(f'{d}/geopandas*.whl')[0])
for n in z.namelist():
    if 'naturalearth_lowres' in n:
        z.extract(n, d)
r = shapefile.Reader(f'{d}/geopandas/datasets/naturalearth_lowres/naturalearth_lowres.shp')
RES, S = 0.25, 4
Wd, Hd = int(360 / RES), int(180 / RES)
img = Image.new('L', (Wd * S, Hd * S), 0)
dr = ImageDraw.Draw(img)
for sh in r.shapes():
    pts, parts = sh.points, list(sh.parts) + [len(sh.points)]
    for a, b in zip(parts[:-1], parts[1:]):
        ring = [((x + 180) / RES * S, (90 - y) / RES * S) for x, y in pts[a:b]]
        if len(ring) > 2:
            dr.polygon(ring, fill=255)
m = (np.array(img.resize((Wd, Hd), Image.BOX)) > 60).astype(np.uint8)
b64 = base64.b64encode(np.packbits(m.flatten()).tobytes()).decode()
open('engine/worldmap.js', 'w').write(
    "'use strict';\n// Land mask of the world (Natural Earth 1:110m, public domain), 0.25 degree cells, equirectangular, row 0 = 90N, col 0 = 180W.\n"
    "// Packed bits, base64. Used by the 'route' card's dot-matrix map. Rebuild with engine/make_worldmap.py.\n"
    f"const WORLD_MASK = {{ w: {Wd}, h: {Hd}, res: {RES}, b64: '{b64}' }};\n")
