"""Thumbnail: Ronaldo in Al Nassr's yellow mid-SIU, the odometer on 988 with "12 TO GO", shout text with the question, a stamp that says it is a simulation."""
import json
import sys
sys.path.insert(0, 'engine')
from lib import kit, stadium, P, GOLD

NASSR = kit('#f7d117', '#13306b', '#f7d117', text='#13306b')
RON = dict(skin='#c99b7a', hair='#141010')
def beat(shout_y=450, odo_y=1530, stamp_y=1800, stamp_size=84, tgt_y=1.15, plate=None):
    cam = {"pos": [0, 1.3, 0.7], "tgt": [0, tgt_y, 10]}
    return {"kicker": "", "headline": "", "vo": "Thumbnail.", "scene": stadium(['#f7d117', '#13306b', '#f7d117', '#ffffff'], seed=27), "accent": GOLD, "lights": 0.9, "flashes": 18, "focus": 0.1, "hype": False,
            "camFrom": cam, "camera": cam, "move": 0.1, "moveEase": "linear",
            "players": [P(kit=NASSR, num=7, name="RONALDO", x=0, z=3.6, front=True, chest=True, action="siu", actionDelay=-3, **RON)],
            "card": [{"type": "shout", "text": "WHEN IS\nGOAL 1,000?", "y": shout_y, "size": 170, "delay": -3, "rot": -0.04, "clear": False},
                     {"type": "odometer", "y": odo_y, "from": 988, "to": 988, "digits": 4, "scale": 0.8, "togo": "{n} TO GO", "target": 1000, "label": "career goals", "delay": -3, "clear": False},
                     {"type": "stamp", "text": "WE SIMULATED IT", "sub": "10,000 runs", "delay": -3, "color": GOLD, "rot": -0.06, "size": stamp_size, "y": stamp_y, "clear": False, **({"plate": plate} if plate else {})}]}


def spec(b):
    return {"brand": "theo6k", "accent": GOLD, "outro": False, "tail": 0, "hookZoom": False, "timings": [3], "beats": [b]}


# the full 9:16 thumbnail (YouTube)
json.dump(spec(beat()), open('videos/ronaldo-1000/thumb/spec.json', 'w'), indent=1, ensure_ascii=False)
# TikTok cover: the profile grid shows only a centred 3:4 crop (y 240-1680 of 1920) with a view count bottom-left, so everything
# that matters sits between y ~380 and ~1560 (most of it inside the centred square too, in case the grid is ever square)
import os
os.makedirs('videos/ronaldo-1000/thumb/tiktok', exist_ok=True)
json.dump(spec(beat(shout_y=540, odo_y=1380, stamp_y=815, stamp_size=74, tgt_y=1.55, plate=0.85)), open('videos/ronaldo-1000/thumb/tiktok/spec.json', 'w'), indent=1, ensure_ascii=False)
print("ok")
