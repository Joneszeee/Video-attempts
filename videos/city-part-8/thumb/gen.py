"""Thumbnail for Part 8: Haaland lifting the trophy at the Etihad, a United player with his hands on his head beside him, the shout "CITY WON IT" and the 84% the model gave United (simulated)."""
import json
import os
import sys
sys.path.insert(0, 'engine')
from lib import kit, stadium, P, SKY, GOLD, RED

O = json.load(open('videos/city-league-two/data/odds8.json'))['odds']; U23 = round(100 * O['md23_both']['clubs']['Manchester United']['title']); assert U23 == 84
CITY = kit(SKY, "#ffffff", SKY, text="#1c2c5b")
MUN = kit("#d6283b", "#ffffff", "#111111", text="#ffffff")
S_ETI = stadium([SKY, "#ffffff", SKY, "#1c2c5b"], 6)


def beat(part_y=300, shout_y=560, stamp_y=1740, tgt_y=1.7, plate=None):
    cam = {"pos": [0, 1.45, -1.9], "tgt": [0, tgt_y, 10]}
    return {"kicker": "", "headline": "", "vo": "Thumbnail.", "scene": S_ETI, "accent": GOLD, "lights": 0.9, "flashes": 18, "focus": 0.1, "confetti": True, "hype": False,
            "camFrom": cam, "camera": cam, "move": 0.1, "moveEase": "linear",
            "players": [P(kit=CITY, skin="#f1d3bd", hair="#d9b46a", name="HAALAND", num=9, x=-0.55, z=1.1, front=True, chest=True, trophy=True, pose="arms_up"),
                        P(kit=MUN, skin="#8a5a3c", hair="#141010", name="", num=7, x=0.62, z=1.4, front=True, chest=True, action="despair", actionDelay=-3)],
            "card": [{"type": "shout", "text": "PART 8", "y": part_y, "size": 120, "delay": -3, "rot": -0.04, "clear": False, "color": GOLD, "color2": "#c99a2e"},
                     {"type": "shout", "text": "CITY WON\nTHE LEAGUE", "y": shout_y, "size": 170, "delay": -3, "rot": -0.03, "clear": False},
                     {"type": "stamp", "text": f"UNITED {U23}%", "sub": "the model's title favourites · simulated", "delay": -3, "color": RED, "rot": -0.06, "size": 96, "y": stamp_y, "clear": False,
                      **({"plate": plate} if plate else {})}]}


def spec(b):
    return {"brand": "theo6k", "accent": GOLD, "outro": False, "tail": 0, "hookZoom": False, "timings": [3], "beats": [b]}


# the full 9:16 thumbnail (YouTube)
json.dump(spec(beat()), open('videos/city-part-8/thumb/spec.json', 'w'), indent=1, ensure_ascii=False)
# TikTok cover: the profile grid shows only a centred 3:4 crop (y 240-1680) with a view count bottom-left, so everything sits between y ~330 and ~1580
os.makedirs('videos/city-part-8/thumb/tiktok', exist_ok=True)
json.dump(spec(beat(part_y=370, shout_y=612, stamp_y=1480, tgt_y=2.2, plate=0.85)), open('videos/city-part-8/thumb/tiktok/spec.json', 'w'), indent=1, ensure_ascii=False)
print("ok", U23)
