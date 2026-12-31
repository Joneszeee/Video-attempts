"""Thumbnail for Part 10: the trophy between Haaland and a Man United player under "CITY NEED MAN UNITED" (the final day, simulated: ep10.json). A real 3D frame (scene world3d)."""
import json
import sys
sys.path.insert(0, 'engine')
from lib import thumbs

E = json.load(open('videos/city-league-two/data/ep10.json'))
row = lambda c: next(r for r in E['snaps']['37'] if r[1] == c)
assert (row('Arsenal')[2], row('Manchester City')[2]) == (70, 68) and ['Arsenal', 'Manchester United'] == E['results']['38'][[r[0] for r in E['results']['38']].index('Arsenal')][:2]
SKY, RED = '#6cabdd', '#d6283b'
CITY = dict(shirt=SKY, shorts='#ffffff', socks=SKY, text='#1c2c5b', trim='#ffffff'); MU = dict(shirt=RED, shorts='#ffffff', socks='#15161c', text='#ffffff', trim='#15161c')
HAA = dict(name='Haaland', num=9, skin='#f1cdb4', hair='#e0bd72', hairStyle='bun', boots='#f4f4f4', kit=CITY); UTD = dict(name='', num=8, skin='#e6b793', hair='#2c1e15', kit=MU)


def beat(part_y=250, shout_y=500, stamp_y=1690, aim=1.95, dist=27.4, size=150):
    return {"kicker": "", "headline": "", "vo": "Thumbnail.", "scene": {"type": "world3d"}, "accent": "#E9B949",
            "world": {"set": "stadium", "mood": "night", "shadow": 9, "noTags": True, "jump": 1.6, "bloom": 0.9, "ads": {"text": ["THEO6K", "PART 10"], "colors": ['#ffd34d', '#8fd0ff'], "bg": '#04102c'},
                      "crowd": {"left": [SKY, '#ffffff', SKY, '#1c2c5b'], "right": [RED, '#ffffff', RED, '#15161c']}, "confettiT": -2.5, "confettiZ": 6, "confettiC": [[0.35, 1.1, 2.0], [2, 2, 2], [2.1, 0.1, 0.12]],
                      "trophies": [{"glow": True, "keys": [{"t": 0, "x": 0, "y": 0, "z": 19, "s": 2.7, "spin": 14}]}],
                      "actors": [{"who": "Haaland", "id": "Haaland", "look": HAA, "pos": [{"t": 0, "x": -1.22, "y": 0, "z": 21.2}], "yaw": 24, "acts": [{"t": -1, "a": "despair", "in": 0.1}]},
                                 {"who": "utd", "id": "utd", "look": UTD, "pos": [{"t": 0, "x": 1.22, "y": 0, "z": 21.2}], "yaw": -20, "acts": [{"t": -1, "a": "shrug", "in": 0.1}]}],
                      "cam": [{"t": 0, "pos": [0.0, 1.15, dist], "tgt": [0, aim, 19], "fov": 48}]},
            "card": [{"type": "shout", "text": "PART 10", "y": part_y, "size": 110, "delay": -3, "rot": -0.04, "clear": False, "color": "#ffd34d", "color2": "#c99a2e"},
                     {"type": "shout", "text": "CITY NEED\nMAN UNITED", "y": shout_y, "size": size, "delay": -3, "rot": -0.03, "clear": False},
                     {"type": "stamp", "text": "FINAL DAY", "sub": "Premier League · simulated", "delay": -3, "color": "#ff5a5a", "rot": -0.05, "size": 100, "y": stamp_y, "clear": False, "plate": 0.85}]}


# the 9:16 thumbnail (YouTube) and the TikTok cover (the profile grid shows a centred 3:4 crop: everything between y ~330 and ~1580)
thumbs('videos/city-part-10', beat, tiktok=dict(part_y=390, shout_y=610, stamp_y=1462, aim=2.1, dist=28.4, size=140), accent="#E9B949", at=2.0)
print("ok")
