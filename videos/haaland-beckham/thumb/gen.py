"""Thumbnail: Haaland thrilled, Beckham head in hands, and the sky-blue shirt between them out of a red-and-blue present. A real 3D frame (scene world3d)."""
import sys
sys.path.insert(0, 'engine')
from lib import thumbs

SKYB, RED, GOLD, NAVY = '#6cabdd', '#d6283b', '#ffd34d', '#1c2c5b'
CITY = dict(shirt=SKYB, shorts='#ffffff', socks=SKYB, text='#ffffff', trim=NAVY, edge='rgba(28,44,91,.55)')
MU = dict(shirt=RED, shorts='#ffffff', socks='#15161c', text='#ffffff', trim='#15161c')
HAA = dict(name='Haaland', num=9, skin='#f1cdb4', hair='#e0bd72', hairStyle='bun', kit=CITY, boots='#f4f4f4')
BEC = dict(name='Beckham', num=7, skin='#e6b996', hair='#7a5632', hairStyle='short', kit=MU, beard='#8a6a4a', boots='#f4f4f4')


def beat(shout_y=330, stamp_y=1690, aim=1.7, fov=46, z=25.7):
    tag = lambda text, c: {"text": text, "color": c, "t": -3}
    return {"kicker": "", "headline": "", "vo": "Thumbnail.", "scene": {"type": "world3d"}, "accent": SKYB,
            "world": {"set": "stadium", "mood": "night", "shadow": 9, "bloom": 0.85, "fill": 1.6, "ads": {"text": ["THEO6K"], "colors": [GOLD, '#8fd0ff'], "bg": '#04102c'},
                      "crowd": {"left": [SKYB, '#ffffff', SKYB, NAVY], "right": [RED, '#ffffff', RED, '#15161c']},
                      "gift": {"t": 1.35, "shake": 1, "x": 0, "z": 20.9, "s": 0.98, "yaw": 14, "colors": [SKYB, RED]},
                      "shirts": [{"id": "s", "kit": CITY, "name": "Man City", "num": "", "hanger": False, "sway": 1.1, "x": 0, "y": 2.8, "z": 20.4, "s": 1.85}],
                      "actors": [{"who": "haa", "id": "haa", "look": HAA, "pos": [{"t": 0, "x": -1.0, "y": 0, "z": 19.9}], "yaw": 22, "idle": "arms", "tag": tag("Haaland", SKYB)},
                                 {"who": "bec", "id": "bec", "look": BEC, "pos": [{"t": 0, "x": 1.0, "y": 0, "z": 19.9}], "yaw": -22, "acts": [{"t": -1, "a": "despair", "in": 0.1}], "tag": tag("Beckham", '#ff5a66')}],
                      "cam": [{"t": 0, "pos": [0.1, 1.45, z], "tgt": [0, aim, 20], "fov": fov}]},
            "card": [{"type": "shout", "text": "WORST GIFT EVER?", "y": shout_y, "size": 150, "delay": -3, "rot": -0.03, "clear": False},
                     {"type": "stamp", "text": "A MAN CITY SHIRT", "sub": "For David Beckham", "delay": -3, "color": GOLD, "rot": -0.04, "size": 88, "y": stamp_y, "clear": False, "plate": 0.85}]}


thumbs('videos/haaland-beckham', beat, yt={}, tiktok=dict(shout_y=450, stamp_y=1480, fov=50, aim=1.75), accent=SKYB, at=2.0)
