"""Thumbnail for Part 9: City's lift car (Haaland inside) arriving at 4th in the Premier League shaft, glowing in the top-four floors, under "PART 9" and
"BOTTOM TO TOP 4" (20th after matchday 3, 4th after matchday 11; simulated, ep9.json)."""
import json
import sys
sys.path.insert(0, 'engine')
from lib import kit, stadium, P, SKY, GOLD, RED, thumbs

E9 = json.load(open('videos/city-league-two/data/ep9.json'))
pos = lambda md: next(r[0] for r in E9['snaps'][str(md)] if r[1] == 'Manchester City')
assert (pos(3), pos(11)) == (20, 4)
CITY = kit(SKY, "#ffffff", SKY, text="#1c2c5b")
S_ETI = stadium([SKY, "#ffffff", SKY, "#1c2c5b"], 6)
BADGE = {"colors": [SKY, "#1c2c5b", "#ffffff"], "text": "MCI"}


def beat(part_y=270, shout_y=520, lift_y=1290, lift_h=1000, stamp_y=1640):
    cam = {"pos": [-6, 9, -20], "tgt": [0, 0, 6]}
    return {"kicker": "", "headline": "", "vo": "Thumbnail.", "scene": S_ETI, "accent": GOLD, "lights": 0.7, "flashes": 14, "focus": 0.35, "hype": False,
            "camFrom": cam, "camera": cam, "move": 0.1, "moveEase": "linear", "players": [],
            "card": [{"type": "lift", "y": lift_y, "h": lift_h, "w": 780, "floorH": 330, "carW": 500, "carH": 300, "delay": -0.2, "floors": 20, "from": pos(3), "title": "Premier League · position", "clear": False,
                      "steps": [{"to": pos(11), "t": 0.0, "dur": 1.4, **({} if stamp_y else {"label": "matchday 11"})}],
                      "zone": {"from": 1, "to": 4, "label": "top four"}, "danger": {"from": 18, "to": 20, "label": "relegation"},
                      "badge": BADGE, "color": SKY, "player": dict(kit=CITY, skin="#f1d3bd", hair="#d9b46a", name="HAALAND", num=9)},
                     {"type": "shout", "text": "PART 9", "y": part_y, "size": 110, "delay": -3, "rot": -0.04, "clear": False, "color": GOLD, "color2": "#c99a2e"},
                     {"type": "shout", "text": "BOTTOM TO\nTOP FOUR", "y": shout_y, "size": 150, "delay": -3, "rot": -0.03, "clear": False}]
            + ([{"type": "stamp", "text": f"WAS {pos(3)}TH", "sub": "after 3 games · simulated", "delay": -3, "color": RED, "rot": -0.06, "size": 92, "y": stamp_y, "clear": False, "plate": 0.85}]
               if stamp_y else [])}


# the 9:16 thumbnail (YouTube) and the TikTok cover (the profile grid shows a centred 3:4 crop: everything between y ~330 and ~1580)
thumbs('videos/city-part-9', beat, tiktok=dict(part_y=380, shout_y=590, lift_y=1160, lift_h=760, stamp_y=None), accent=GOLD, at=2.0)
print("ok")
