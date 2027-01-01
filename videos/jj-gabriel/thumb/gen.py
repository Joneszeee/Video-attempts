"""Thumbnail: JJ Gabriel in white between two giant cloth shirts, United's sinking and Madrid's up. A real 3D frame (scene world3d). 77 is his first-team number at United; no report gives a Madrid number."""
import json
import sys
sys.path.insert(0, 'engine')
from lib import thumbs

F = json.load(open('videos/jj-gabriel/data/facts.json'))['gabriel']
assert len(F['minutes']) == 3 and F['never_played_again'] and F['confirmed'] == '2026-12-31' and F['squad_number_first_team'] == 77
RED, GOLD = '#d6283b', '#ffd34d'
MU = dict(shirt=RED, shorts='#ffffff', socks='#15161c', text='#ffffff', trim='#15161c')
RM = dict(shirt='#f6f7fa', shorts='#f6f7fa', socks='#f6f7fa', text='#1b2340', trim='#d8a93a')
JJ = dict(name='Gabriel', num='', skin='#e3b692', hair='#3a2618', hairStyle='long', kit=RM, boots='#f4f4f4')


def beat(shout_y=330, stamp_y=1650, aim=1.75, fov=46, z=25.6, sy=3.0):
    return {"kicker": "", "headline": "", "vo": "Thumbnail.", "scene": {"type": "world3d"}, "accent": RED,
            "world": {"set": "stadium", "mood": "night", "shadow": 12, "bloom": 0.85, "fill": 1.6, "noTags": True, "ads": {"text": ["THEO6K"], "colors": [GOLD, '#ffffff'], "bg": '#1a0508'},
                      "crowd": {"left": [RED, '#ffffff', RED, '#15161c'], "right": ['#ffffff', '#f2f3f6', '#e6c25a', '#dfe3ee']},
                      "shirts": [{"id": "a", "kit": MU, "name": "Gabriel", "num": 77, "x": -1.08, "y": sy, "z": 18.4, "s": 1.8, "hanger": False, "sway": 0.8, "keys": [{"t": 0, "x": -1.08, "y": sy, "z": 18.4, "s": 1.8, "rz": 7}]},
                                 {"id": "b", "kit": RM, "name": "Gabriel", "num": "", "x": 1.08, "y": sy, "z": 18.4, "s": 1.8, "hanger": False, "sway": 0.8, "ph": 2, "keys": [{"t": 0, "x": 1.08, "y": sy, "z": 18.4, "s": 1.8, "rz": -7}]}],
                      "actors": [{"who": "jj", "id": "jj", "look": JJ, "pos": [{"t": 0, "x": 0, "y": 0, "z": 21.0}], "yaw": 6, "idle": "hips"}],
                      "cam": [{"t": 0, "pos": [0.25, 1.25, z], "tgt": [0.03, aim, 20], "fov": fov}]},
            "card": [{"type": "shout", "text": "HAT-TRICK. GONE.", "y": shout_y, "size": 150, "delay": -3, "rot": -0.03, "clear": False},
                     {"type": "stamp", "text": "MAN UNITED TO MADRID", "sub": "JJ Gabriel, 16", "delay": -3, "color": GOLD, "rot": -0.04, "size": 64, "y": stamp_y, "clear": False, "plate": 0.85}]}


thumbs('videos/jj-gabriel', beat, yt={}, tiktok=dict(shout_y=450, stamp_y=1470, fov=50, aim=1.55), accent=RED, at=2.0)
