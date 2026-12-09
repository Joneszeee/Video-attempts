"""Thumbnail for Part 8: Haaland lifting the trophy at the Etihad, a United player with his hands on his head beside him, the shout "CITY WON IT" and the 84% the model gave United (simulated)."""
import json
import sys
sys.path.insert(0, 'engine')
from lib import kit, stadium, P, SKY, GOLD, RED, thumbs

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


# the 9:16 thumbnail (YouTube) and the TikTok cover (the profile grid shows a centred 3:4 crop: everything between y ~330 and ~1580)
thumbs('videos/city-part-8', beat, tiktok=dict(part_y=370, shout_y=612, stamp_y=1462, tgt_y=2.2, plate=0.85), accent=GOLD, at=2.0)
print("ok", U23)
