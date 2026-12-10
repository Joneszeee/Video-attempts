"""Thumbnail: Mbappé at the Emirates with his arms folded, Konsa on his knees behind him, the shout "83 SECONDS" and the result."""
import json
import re
import sys
sys.path.insert(0, 'engine')
from lib import kit, stadium, P, GOLD, RED, thumbs

SM = json.load(open('videos/real-arsenal/data/summary.json'))
ART = ' '.join(re.sub(r'<[^>]+>', ' ', SM['article'].get('story', '')).split())
assert 'after just 83 seconds' in ART and [(c['team']['displayName'], c['score']) for c in SM['header']['competitions'][0]['competitors']] == [('Arsenal', '2'), ('Real Madrid', '4')]
RMA = kit("#f4f4f4", "#f4f4f4", "#f4f4f4", text="#1f2a5c")
ARS = kit("#db0007", "#ffffff", "#ffffff", text="#ffffff", sleeves="#ffffff")
S_EM = stadium(["#db0007", "#ffffff", "#db0007", "#9c0006"], 11)


def beat(shout_y=520, sw_y=1240, stamp_y=1730, tgt_y=1.7, plate=None):
    cam = {"pos": [0, 1.45, -1.9], "tgt": [0, tgt_y, 10]}
    return {"kicker": "", "headline": "", "vo": "Thumbnail.", "scene": S_EM, "accent": GOLD, "lights": 0.9, "flashes": 18, "focus": 0.1, "hype": False,
            "camFrom": cam, "camera": cam, "move": 0.1, "moveEase": "linear",
            "players": [P(kit=RMA, skin="#7a4a30", hair="#141010", name="MBAPPÉ", num=10, x=-0.42, z=1.1, front=True, chest=True, action="fold"),
                        P(kit=ARS, skin="#4a2e1f", hair="#141010", name="", num=15, x=0.85, z=2.4, front=True, action="kneeslide", actionDelay=-3)],
            "card": [{"type": "shout", "text": "83\nSECONDS", "y": shout_y, "size": 190, "delay": -3, "rot": -0.04, "clear": False},
                     {"type": "stamp", "text": "ARSENAL 2–4 REAL", "sub": "Champions League · Emirates", "delay": -3, "color": RED, "rot": -0.05, "size": 86, "y": stamp_y, "clear": False,
                      **({"plate": plate} if plate else {})}]}


# the 9:16 thumbnail (YouTube) and the TikTok cover (the profile grid shows a centred 3:4 crop: everything between y ~330 and ~1580)
thumbs('videos/real-arsenal', beat, tiktok=dict(shout_y=600, sw_y=1180, stamp_y=1470, tgt_y=2.1, plate=0.85), accent=GOLD, at=2.0)
