"""Thumbnail: Ronaldo in Al Nassr's yellow mid-SIU, the odometer on 988 with "12 TO GO", shout text with the question, a stamp that says it is a simulation."""
import sys
sys.path.insert(0, 'engine')
from lib import kit, stadium, P, GOLD, thumbs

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


# the 9:16 thumbnail (YouTube) and the TikTok cover (the profile grid shows a centred 3:4 crop: everything between y ~330 and ~1580,
# most of it inside the centred square too, in case the grid is ever square)
thumbs('videos/ronaldo-1000', beat, tiktok=dict(shout_y=540, odo_y=1380, stamp_y=815, stamp_size=74, tgt_y=1.55, plate=0.85), accent=GOLD, at=2.0)
