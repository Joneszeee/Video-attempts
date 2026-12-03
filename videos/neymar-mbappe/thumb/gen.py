"""Thumbnail: Neymar and Mbappé face the camera in PSG's kit, Messi crowned between them, the picture cracked through the middle; shout text + the question."""
import json
import sys
sys.path.insert(0, 'engine')
from lib import kit, stadium, P, TEAL, GOLD

PSG = kit('#0b1f4b', '#0b1f4b', '#0b1f4b', band=['#d6283b', '#ffffff'])
NEY = dict(skin='#c48b64', hair='#2a1a10')
MBA = dict(skin='#8a5a3c', hair='#141010')
MES = dict(skin='#e9bd9a', hair='#5a3a22')
beat = {"kicker": "", "headline": "", "vo": "Thumbnail.", "scene": stadium(['#0b1f4b', '#d6283b', '#ffffff'], seed=21), "accent": TEAL, "lights": 0.85, "flashes": 16, "focus": 0.1,
        "camFrom": {"pos": [0, 1.4, -2.9], "tgt": [0, 1.3, 4]}, "camera": {"pos": [0, 1.4, -2.9], "tgt": [0, 1.3, 4]}, "move": 0.1, "moveEase": "linear",
        "shatterPoint": [540, 1150], "crackT": 0.2,
        "players": [P(kit=PSG, name="NEYMAR JR", num=10, x=-0.62, z=0, front=True, chest=True, **NEY),
                    P(kit=PSG, name="MBAPPÉ", num=7, x=0.62, z=0, front=True, chest=True, **MBA),
                    P(kit=PSG, name="MESSI", num=30, x=0, z=2.2, front=True, pose="arms_up", **MES)],
        "card": [{"type": "crown", "on": 2, "delay": -3},
                 {"type": "shout", "text": "BEST FRIENDS…\nTHEN MESSI", "y": 470, "size": 150, "delay": -3, "rot": -0.04, "clear": False},
                 {"type": "stamp", "text": "WHO WAS WRONG?", "sub": "Neymar tells his side", "delay": -3, "color": GOLD, "rot": -0.06, "size": 96, "y": 1560, "clear": False}]}
json.dump({"brand": "theo6k", "accent": TEAL, "outro": False, "tail": 0, "hookZoom": False, "timings": [3], "beats": [beat]},
          open('videos/neymar-mbappe/thumb/spec.json', 'w'), indent=1, ensure_ascii=False)
print("ok")
