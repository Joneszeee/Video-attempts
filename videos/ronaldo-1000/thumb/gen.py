"""Thumbnail: Ronaldo in Al Nassr's yellow mid-SIU, the odometer on 987 with "13 TO GO", shout text with the question, a stamp that says it is a simulation."""
import json
import sys
sys.path.insert(0, 'engine')
from lib import kit, stadium, P, GOLD

NASSR = kit('#f7d117', '#13306b', '#f7d117', text='#13306b')
RON = dict(skin='#c99b7a', hair='#141010')
beat = {"kicker": "", "headline": "", "vo": "Thumbnail.", "scene": stadium(['#f7d117', '#13306b', '#f7d117', '#ffffff'], seed=27), "accent": GOLD, "lights": 0.9, "flashes": 18, "focus": 0.1, "hype": False,
        "camFrom": {"pos": [0, 1.3, 0.7], "tgt": [0, 1.15, 10]}, "camera": {"pos": [0, 1.3, 0.7], "tgt": [0, 1.15, 10]}, "move": 0.1, "moveEase": "linear",
        "players": [P(kit=NASSR, num=7, name="RONALDO", x=0, z=3.6, front=True, chest=True, action="siu", actionDelay=-3, **RON)],
        "card": [{"type": "shout", "text": "WHEN IS\nGOAL 1,000?", "y": 450, "size": 170, "delay": -3, "rot": -0.04, "clear": False},
                 {"type": "odometer", "y": 1530, "from": 987, "to": 987, "digits": 4, "scale": 0.8, "togo": "{n} TO GO", "target": 1000, "label": "career goals", "delay": -3, "clear": False},
                 {"type": "stamp", "text": "WE SIMULATED IT", "sub": "10,000 runs", "delay": -3, "color": GOLD, "rot": -0.06, "size": 84, "y": 1800, "clear": False}]}
json.dump({"brand": "theo6k", "accent": GOLD, "outro": False, "tail": 0, "hookZoom": False, "timings": [3], "beats": [beat]},
          open('videos/ronaldo-1000/thumb/spec.json', 'w'), indent=1, ensure_ascii=False)
print("ok")
