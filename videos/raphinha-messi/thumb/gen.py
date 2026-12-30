"""Thumbnail: Raphinha in front of Messi's golden 50, the ghost beside it, "+5" and the claim. A real 3D frame (scene world3d)."""
import json
import math
import sys
sys.path.insert(0, 'engine')
from lib import thumbs

D = 'videos/raphinha-messi/data/'
R = json.load(open(D + 'raphinha.json')); M = json.load(open(D + 'messi.json'))
r, m = sum(len(g['goals']) for g in R), [len(g['goals']) for g in M]
assert r == 24 and len(R) == 18 and sum(m[:18]) == 19 and sum(m) == 50 and r - sum(m[:18]) == 5
pY = lambda s: 0.7 * min(s, 51.2) + 0.006 * min(s, 51.2) ** 2
YT, MY, MZ = pY(52) - 0.1, pY(52) + 0.75, -2.1 * 54


def beat(aim=3.3, shout_y=430, stamp_y=1700, plate=None, fov=50):
    return {"kicker": "", "headline": "", "vo": "Thumbnail.", "scene": {"type": "world3d"}, "accent": "#E9B949",
            "world": {"mood": "gold", "sun": [0.75, 0.5, 0.6], "shadow": 15, "fans": False, "bloom": 0.8, "noTags": True,
                      "actors": [{"who": "raphinha", "pos": [{"t": 0, "x": -0.08, "y": YT, "z": MZ + 13.1}], "yaw": 12, "idle": "hips"},
                                 {"who": "messi", "ghost": True, "pos": [{"t": 0, "x": 1.45, "y": YT, "z": MZ + 9.6}], "yaw": -10, "idle": "arms", "eyes": 1, "brow": -10}],
                      "cam": [{"t": 0, "pos": [0.35, YT + 1.25, MZ + 17.0], "tgt": [0.1, YT + aim, MZ], "fov": fov}]},
            "card": [{"type": "shout", "text": "+5 GOALS", "y": shout_y, "size": 190, "delay": -3, "rot": -0.04, "clear": False},
                     {"type": "stamp", "text": "RAPHINHA V MESSI", "sub": "After 18 games: 24 v 19", "delay": -3, "color": "#ffd34d", "rot": -0.05, "size": 82, "y": stamp_y, "clear": False,
                      **({"plate": plate} if plate else {})}]}


# the 9:16 thumbnail (YouTube) and the TikTok cover (the profile grid shows a centred 3:4 crop: everything between y ~330 and ~1580)
thumbs('videos/raphinha-messi', beat, yt=dict(plate=0.85), tiktok=dict(shout_y=470, stamp_y=1470, aim=3.0, plate=0.85, fov=54), accent="#E9B949", at=2.0)
