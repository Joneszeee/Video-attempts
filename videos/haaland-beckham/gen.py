# Builds videos/haaland-beckham/spec.json (run from the repo root): Haaland gave Beckham a Man City shirt. A short, funny one in real 3D (scene "world3d", props in engine/world3d_story.js).
# The story is Haaland's own account (his YouTube video, 31 Dec 2026; sources in research.md). The derby goals come from ESPN's match feeds (data/fetch.py -> data/derbies.json).
import json
import sys
sys.path.insert(0, 'engine')
from lib import *

V_, VO = start('videos/haaland-beckham/')
D = json.load(open(V_ + 'data/derbies.json'))['matches']
PL_ = [m for m in D if m['played']]; GOALS = [m['date'] for m in sorted(D, key=lambda m: m['date']) for _ in m['goals']]
assert len(PL_) == 11 and len(GOALS) == 9 and 'In eleven Manchester derbies, Haaland has nine goals' in VO[4]
TITLES = [1996, 1997, 1999, 2000, 2001, 2003]; assert len(TITLES) == 6 and 'Six league titles' in VO[1]   # Premier League hall of fame page: 1995/96, 96/97, 98/99, 99/00, 2000/01, 2002/03
QUOTES = ("He wasn't too happy with it", "He doesn't like City"); assert "wasn't too happy with it" in VO[3] and "he doesn't like City" in VO[3]

SKYB, REDU, GOLD_, NAVY = '#6cabdd', '#d6283b', '#ffd34d', '#1c2c5b'
K_CITY = dict(shirt=SKYB, shorts='#ffffff', socks=SKYB, text='#ffffff', trim=NAVY, edge='rgba(28,44,91,.55)')
K_MU = dict(shirt=REDU, shorts='#ffffff', socks='#15161c', text='#ffffff', trim='#15161c')
look = lambda name, num, skin, hair, style='short', kit=K_CITY, **k: dict(name=name, num=num, skin=skin, hair=hair, hairStyle=style, kit=kit, **k)
HAA = look('Haaland', 9, '#f1cdb4', '#e0bd72', 'bun', boots='#f4f4f4')
BEC = look('Beckham', 7, '#e6b996', '#7a5632', kit=K_MU, beard='#8a6a4a', boots='#f4f4f4')
FAN = look('', '', '#e3b692', '#3a2618', 'crop', kit=K_MU)


def pl(id_, lk, x=0, z=0, yaw=0, y=0, **k):
    return {"who": id_, "id": id_, "look": lk, **({} if 'pos' in k else {"pos": [{"t": 0, "x": x, "y": y, "z": z}]}), **({"yaw": yaw} if yaw is not None else {}), **k}


def cm(pos, tgt, fov=46, t=None, at=None, lag=0, ease=None, **k):
    d = {"pos": pos, "tgt": tgt, "fov": fov, **k}
    if at: d.update(at=at, lag=lag)
    else: d["t"] = 0 if t is None else t
    if ease: d["ease"] = ease
    return d


W3 = {"type": "world3d"}
SK, RD = [SKYB, '#ffffff', SKYB, NAVY], [REDU, '#ffffff', REDU, '#15161c']
ADS = {"text": ["THEO6K"], "colors": ['#ffd34d', '#8fd0ff'], "bg": '#04102c'}
stad = lambda **k: {"set": "stadium", "ads": ADS, **k}
tg = lambda text, color=GOLD_, **k: {"text": text, "color": color, **k}
HY = 1.885
B = []

# 1 HOOK (rivalry): frame 0 the present is already rattling, light leaking out, Haaland grinning on one side, Beckham on the other. On "A Man City shirt" the lid blows off and the shirt shoots out.
B.append({"kicker": "Haaland tells it on his YouTube channel", "headline": "Haaland gave Beckham [THIS].", "hookWords": True, "scene": W3, "accent": SKY,
  "world": stad(mood="night", crowd={"left": SK, "right": RD}, shadow=8, bloom=0.9, jump=[{"t": 0, "v": 0.8}, {"at": "A Man City", "lag": 0, "v": 1.5}],
    gift={"at": "A Man City", "lag": -0.2, "shake": 9, "x": 0, "z": 20.9, "s": 0.98, "yaw": 14, "colors": [SKYB, REDU]},
    shirts=[{"id": "s", "fromAt": "A Man City", "fromLag": -0.15, "kit": K_CITY, "name": "Man City", "num": "", "hanger": False, "sway": 1.3, "keys": [{"at": "A Man City", "lag": -0.15, "x": 0, "y": 1.1, "z": 20.7, "s": 0.5, "spin": -200}, {"at": "A Man City", "lag": 0.5, "x": 0, "y": 2.72, "z": 20.4, "s": 1.75, "spin": 0, "ease": "out"}, {"t": 9, "x": 0, "y": 2.76, "z": 20.4, "s": 1.8, "spin": 6, "ease": "lin"}]}],
    shakes=[{"at": "A Man City", "lag": -0.2, "amp": 0.24, "dur": 0.6}],
    actors=[pl('haa', HAA, x=-1.0, z=19.9, yaw=22, acts=[{"t": 0, "a": "hips", "in": 0.1, "hold": 1.9, "out": 0.2}, {"at": "A Man City", "lag": -0.1, "a": "arms", "in": 0.25}], tag=tg("Haaland", SKYB, t=-1)),
            pl('bec', BEC, x=1.0, z=19.9, yaw=-22, acts=[{"at": "A Man City", "lag": 0.1, "a": "despair", "in": 0.25}], tag=tg("Beckham", '#ff5a66', t=-1))],
    cam=[cm([0.5, 1.45, 26.3], [0.02, 1.5, 20], 46), cm([0.2, 1.42, 25.5], [0, 1.45, 20], 46, at="A Man City", lag=-0.25, ease="lin"), cm([0, 1.5, 26.0], [0, 1.72, 20], 46, at="A Man City", lag=0.35, ease="out"), cm([-0.3, 1.5, 25.6], [0, 1.74, 20], 46, t=6, ease="lin")])})

# 2 who he gave it to: Beckham turns round (BECKHAM 7) and six league trophies slam down around him
CX = [(-1.75, 18.9), (1.75, 18.9), (-1.05, 18.2), (1.05, 18.2), (-0.36, 17.6), (0.36, 17.6)]
B.append({"kicker": "Man United, 1992 to 2003", "headline": "Yes, [that] Beckham.", "scene": W3, "transition": "polaroid", "polaroidLabel": "1992–2003", "accent": RED,
  "world": stad(mood="nightred", crowd=RD, shadow=8, jump=1.0, fill=1.7,
    trophies=[{"glow": i == 0, "slams": [], "keys": [{"at": "Six league", "lag": -0.35 + 0.17 * i, "x": x, "y": 7, "z": z, "s": 1.45, "spin": -120}, {"at": "Six league", "lag": 0.0 + 0.17 * i, "x": x, "y": 0, "z": z, "s": 1.45, "spin": 0, "ease": "in"}]} for i, (x, z) in enumerate(CX)],
    shakes=[{"at": "Six league", "lag": 0.17 * i, "amp": 0.07, "dur": 0.25} for i in range(6)],
    labels=[{"x": 0, "y": 0.35, "z": 21.2, "text": "6 league titles", "sub": "ALL WITH MAN UNITED", "at": "Six league", "lag": 0.95, "color": GOLD_}],
    actors=[pl('bec', BEC, z=20, yaw=[{"t": 0, "v": 205}, {"at": "that David", "lag": 0.15, "v": 180, "ease": "lin"}, {"at": "that David", "lag": 0.7, "v": 0}], idle="hips", acts=[{"at": "Manchester United", "lag": 0.0, "a": "arms", "in": 0.3}])],
    cam=[cm([0.5, 1.5, 24.3], [0, 1.25, 20], 46), cm([0.2, 1.7, 26.2], [0, 1.25, 19.4], 46, at="Six league", lag=0.1), cm([-0.5, 1.6, 25.6], [0, 1.25, 19.4], 46, t=6, ease="lin")])})

# 3 the swap: a jar of honey lands on the bench with its bees; then the shirt swings onto the rail next to it
B.append({"kicker": "The present swap", "headline": "They [swapped] gifts.", "scene": W3, "transition": "sweep", "accent": GOLD_,
  "world": {"set": "room", "mood": "room", "shadow": 5, "bloom": 0.75, "room": {"color": '#c9962f', "wall": '#c9d2e2', "spot": {"x": 0.0, "z": 3.0, "i": 7, "tx": 0.0, "ty": 0.9}},
    "gift": {"at": "honey", "lag": -0.05, "shake": 9, "x": 0.0, "y": 0.465, "z": 0.42, "s": 0.56, "yaw": 18, "gone": True, "colors": [GOLD_, '#fff3d0'], "ribbon": REDU},
    "jars": [{"at": "honey", "lag": 0.0, "x": 0.0, "y": 0.465, "z": 0.4, "s": 0.86, "h": 0.05, "label": "HONEY", "sub": "BECKHAM'S OWN BRAND", "spin": 0}], "bees": {"at": "honey", "lag": 0.1, "x": 0.0, "y": 1.05, "z": 0.75, "r": 0.55, "n": 16, "s": 0.95},
    "shirts": [{"id": "s2", "fromAt": "Haaland brought", "fromLag": -0.1, "kit": K_CITY, "name": "Man City", "num": "", "x": 1.25, "y": HY, "z": 0.36, "sway": 1.7, "keys": [{"at": "Haaland brought", "lag": -0.1, "x": 2.0, "y": 1.3, "z": 4.2, "spin": 60, "rz": 22}, {"at": "Haaland brought", "lag": 0.45, "x": 1.25, "y": HY, "z": 0.36, "spin": 0, "rz": 0, "ease": "out"}]}],
    "labels": [{"x": 0.0, "y": 0.18, "z": 0.9, "text": "From Beckham", "at": "his own", "lag": -0.1, "color": GOLD_, "scale": 0.85}, {"x": 1.25, "y": 0.18, "z": 0.9, "text": "From Haaland", "at": "brought this", "lag": 0.1, "color": SKYB, "scale": 0.85}], "actors": [],
    "shakes": [{"at": "honey", "lag": -0.05, "amp": 0.08, "dur": 0.35}],
    "cam": [cm([0.8, 1.35, 3.9], [0.05, 1.12, 0.4], 44), cm([0.25, 1.3, 3.3], [0.0, 1.06, 0.4], 44, at="honey", lag=0.05, ease="lin"), cm([-0.1, 1.3, 3.3], [0.02, 1.15, 0.4], 44, at="Haaland brought", lag=-0.15, ease="lin"), cm([0.72, 1.4, 4.9], [0.63, 1.28, 0.4], 46, at="Haaland brought", lag=0.5), cm([0.8, 1.4, 4.6], [0.63, 1.28, 0.4], 46, t=7, ease="lin")]}})

# 4 the reaction, in Haaland's words only: Beckham holds the shirt at arm's length
HOLD = dict(sp=-9, nk=-4, shL=84, shR=10, szL=5, szR=16, elL=6, elR=30, tzL=6, tzR=8, brow=-7, mouth=0.25)
B.append({"kicker": "Haaland's account, 31 December 2026", "headline": "[Not] a fan.", "scene": W3, "transition": "whip", "whipDir": -1, "accent": RED, "hold": 0.3,
  "world": stad(mood="night", crowd=RD, shadow=6, jump=[{"t": 0, "v": 0.5}, {"at": "he doesn't", "lag": 0, "v": 1.6}], fill=1.7,
    shirts=[{"id": "s3", "kit": K_CITY, "name": "Man City", "num": "", "x": 0.46, "y": 1.5, "z": 20.12, "s": 0.9, "sway": 2.2}],
    labels=[{"x": 0, "y": 0.62, "z": 20.6, "text": f"“{QUOTES[0]}”", "sub": "HAALAND ON BECKHAM", "at": "wasn't too", "lag": 0.0, "untilAt": "he doesn't", "untilLag": -0.15, "color": '#ffffff'}, {"x": 0, "y": 0.62, "z": 20.6, "text": f"“{QUOTES[1]}”", "sub": "HAALAND ON BECKHAM", "at": "he doesn't", "lag": 0.0, "color": '#ff5a66', "scale": 1.15}],
    actors=[pl('bec', BEC, x=-0.42, z=20, yaw=78, lookYaw=[{"t": 0, "v": 0}, {"at": "His words", "lag": 0.1, "v": 0}, {"at": "His words", "lag": 0.5, "v": -62}], acts=[{"t": -1, "a": "hold", "pose": HOLD, "in": 0.1}])],
    shakes=[{"at": "he doesn't", "lag": 0.05, "amp": 0.06, "dur": 0.3}],
    cam=[cm([0.6, 1.5, 24.3], [0.05, 1.25, 20], 46), cm([0.1, 1.5, 23.7], [0.05, 1.27, 20], 46, at="His words", lag=0.0, ease="lin"), cm([0.35, 1.55, 23.5], [0.06, 1.3, 20], 46, at="he doesn't", lag=0.1), cm([0.45, 1.55, 23.3], [0.08, 1.31, 20], 46, t=7, ease="lin")])})

# 5 why it stings: a swarm of bees, then nine jars, one per derby goal, stacked in front of Haaland
MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEPT', 'OCT', 'NOV', 'DEC']; JS, JW = 0.56, 0.515
MARKS = [len(m['goals']) for m in sorted(PL_, key=lambda m: m['date'])]; assert len(MARKS) == 11 and sum(MARKS) == 9 and PL_[0]['date'][:4] == '2022' and max(m['date'] for m in PL_)[:4] == '2026'
PYR = [(-0.5 + (i - 1.5) * JW, 0) for i in range(4)] + [(-0.5 + (i - 1) * JW, 1) for i in range(3)] + [(-0.5 + (i - 0.5) * JW, 2) for i in range(2)]; assert len(PYR) == len(GOALS)
B.append({"kicker": "Haaland v Man United, all competitions · ESPN", "headline": "Why it [stings].", "scene": W3, "transition": "vhs", "vhsLabel": "STING", "vhsDur": 0.7, "accent": GOLD_, "hold": 0.3,
  "card": [{"type": "streak", "marks": MARKS, "title": "goals in each derby, 2022 to 2026", "at": "In eleven", "lag": -0.1, "fill": 2.3, "y": 1690, "cell": 86, "color": GOLD_, "clear": False}],
  "world": stad(mood="nightgold", crowd=SK, shadow=8, jump=[{"t": 0, "v": 0.7}, {"at": "nine goals", "lag": 0, "v": 1.6}], fill=1.5, bloom=0.8,
    bees={"t": -1, "x": -0.5, "y": 2.15, "z": 20.9, "r": 0.8, "n": 16, "s": 1.15},
    jars=[{"at": "In eleven", "lag": 0.05 + 0.27 * i, "x": round(x, 3), "y": round(r * JS * 0.985, 3), "z": 20.6, "s": JS, "h": 2.4, "label": f"GOAL {i + 1}", "sub": f"{MON[int(g[5:7]) - 1]} {g[:4]}"} for i, ((x, r), g) in enumerate(zip(PYR, GOALS))],
    labels=[{"x": 0.0, "y": 0.0, "z": 22.1, "text": "9 goals", "sub": "IN 11 MANCHESTER DERBIES", "at": "nine goals", "lag": 0.15, "color": GOLD_, "scale": 1.25}], confettiAt="nine goals", confettiC=[[0.5, 1.2, 2.3], [2, 2, 2], [2.4, 1.7, 0.4]], confettiZ=12,
    actors=[pl('haa', HAA, x=1.1, z=20.0, yaw=-12, idle="hips", acts=[{"at": "nine goals", "lag": 0.0, "a": "arms", "in": 0.3}])],
    cam=[cm([0.95, 1.5, 25.3], [0.45, 1.6, 20.3], 46), cm([0.75, 1.5, 24.9], [0.4, 1.62, 20.3], 46, at="In eleven", lag=-0.35, ease="lin"), cm([0.5, 1.5, 27.0], [0.0, 1.2, 20.5], 46, at="In eleven", lag=0.35), cm([-0.2, 1.5, 27.4], [-0.02, 1.2, 20.5], 46, at="nine goals", lag=0.8, ease="lin"), cm([-0.5, 1.5, 27.0], [-0.02, 1.2, 20.5], 46, t=8, ease="lin")])})

# 6 the question for United fans: the shirt or the honey
B.append({"kicker": "United fans, be honest", "headline": "The [shirt]? Or the [honey]?", "scene": W3, "transition": "whip", "accent": GOLD_, "hold": 0.6,
  "card": [{"type": "stamp", "text": "COMMENT A OR B", "at": "take the honey", "lag": 0.45, "y": 1690, "size": 84, "color": GOLD_, "rot": -0.03, "plate": 0.85, "clear": False}],
  "world": stad(mood="night", crowd={"left": SK, "right": RD}, shadow=12, jump=1.0, bloom=0.85, fill=1.5,
    shirts=[{"id": "q", "kit": K_CITY, "name": "Man City", "num": "", "hanger": False, "sway": 0.9, "keys": [{"at": "keep the shirt", "lag": -0.35, "x": -1.55, "y": 9.5, "z": 16, "s": 3.0}, {"at": "keep the shirt", "lag": 0.2, "x": -1.55, "y": 4.8, "z": 16, "s": 3.0, "ease": "out"}]}],
    jars=[{"at": "take the honey", "lag": 0.0, "x": 1.5, "y": 2.25, "z": 16, "s": 2.45, "h": 4, "label": "HONEY", "sub": "FROM BECKHAM", "spin": 0}], bees={"at": "take the honey", "lag": 0.15, "x": 1.5, "y": 3.5, "z": 17.2, "r": 1.5, "n": 20, "s": 2.2},
    labels=[{"x": -1.5, "y": 2.08, "z": 16.6, "text": "A: the shirt", "at": "keep the shirt", "lag": 0.25, "color": SKYB, "scale": 0.85}, {"x": 1.45, "y": 2.08, "z": 16.6, "text": "B: the honey", "at": "take the honey", "lag": 0.2, "color": GOLD_, "scale": 0.85}],
    shakes=[{"at": "take the honey", "lag": 0.0, "amp": 0.12, "dur": 0.45}],
    actors=[pl('fan', FAN, z=20.6, yaw=180, acts=[{"t": 0, "a": "hips", "in": 0.2, "hold": 1.5, "out": 0.3}, {"at": "or just", "lag": 0.1, "a": "shrug", "in": 0.3}], lookYaw=[{"t": 0, "v": 0}, {"at": "keep the shirt", "lag": 0.0, "v": 0}, {"at": "keep the shirt", "lag": 0.4, "v": 32}, {"at": "or just", "lag": 0.2, "v": 32}, {"at": "or just", "lag": 0.7, "v": -32}])],
    cam=[cm([0.5, 1.6, 26.2], [0, 2.1, 17], 50), cm([0.2, 1.7, 27.0], [0, 2.6, 16], 50, at="keep the shirt", lag=0.1), cm([0, 1.7, 27.5], [0, 2.65, 16], 50, t=8, ease="lin")])})

save(V_, B, VO, "Haaland gave Beckham a Man City shirt", accent=SKY, hook="rivalry", new_build="a 3D present that rattles and bursts, jars of honey that land and wobble, a swarm of bees",
     music={"style": "phonk", "levels": [3, 2, 2, 3, 4, 3]}, outroDur=2.4, ending="split")
