"""Thumbnail: a United player with both hands on his head at a dark Old Trafford, the question in shout text, the relegation % as a red stamp (from the official run, sim.json)."""
import json
import os
import sys
sys.path.insert(0, 'engine')
from lib import kit, stadium, P, RED

D = 'videos/united-relegation/data/'
S = json.load(open(D + 'sim.json' if os.path.exists(D + 'sim.json') else D + 'sim_dev.json'))
PCT = round(S['united']['p_down'] * 100)
UTD = kit('#da291c', '#ffffff', '#111111', text='#ffffff')
beat = {"kicker": "", "headline": "", "vo": "Thumbnail.", "scene": stadium(['#da291c', '#ffffff', '#1a1a1a', '#da291c'], seed=19), "accent": RED, "lights": 0.6, "flashes": 0, "focus": 0.1, "hype": False,
        "camFrom": {"pos": [0, 1.25, 0.6], "tgt": [0, 1.05, 10]}, "camera": {"pos": [0, 1.25, 0.6], "tgt": [0, 1.05, 10]}, "move": 0.1, "moveEase": "linear",
        "players": [P(kit=UTD, num=10, x=0, z=2.45, front=True, chest=True, action="despair", actionDelay=-3)],
        "card": [{"type": "shout", "text": "ARE UNITED\nGOING DOWN?", "y": 440, "size": 165, "delay": -3, "rot": -0.04, "clear": False},
                 {"type": "stamp", "text": f"{PCT}%", "sub": "RELEGATED IN 10,000 SIMS", "delay": -3, "color": "#ff4d5e", "rot": -0.06, "size": 190, "y": 1640, "clear": False}]}
json.dump({"brand": "theo6k", "accent": RED, "outro": False, "tail": 0, "hookZoom": False, "timings": [3], "beats": [beat]},
          open('videos/united-relegation/thumb/spec.json', 'w'), indent=1, ensure_ascii=False)
print("ok", PCT)
