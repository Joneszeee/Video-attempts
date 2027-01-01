# Builds videos/jj-gabriel/spec.json (run from the repo root): JJ Gabriel leaves Man United for Real Madrid, all in real 3D (scene "world3d", props in engine/world3d_story.js).
# Facts: data/facts.json (sources and conflicts in research.md). He is 16, so the story stays on the clubs and the rules, never on him as a person, and his view is only what was reported.
import json
import math
import sys
sys.path.insert(0, 'engine')
from lib import *

V_, VO = start('videos/jj-gabriel/')
F = json.load(open(V_ + 'data/facts.json')); G, PG, OD = F['gabriel'], F['pogba'], F['odegaard']

# --- every fact the voice says, checked against the facts file (a wrong one stops the build)
yrs = lambda born, day: int(day[:4]) - int(born[:4]) - (day[5:] < born[5:])
assert yrs(G['born'], G['hattrick_date']) == 15 and 'He was fifteen' in VO[1] and yrs(G['born'], G['confirmed']) == 16
assert (G['u18_goals'], G['u18_games']) == (23, 23) and 'twenty-three goals in twenty-three league games' in VO[1]
assert G['competition'] == 'UEFA Youth League' and len(G['minutes']) == 3 and G['score'] == '5-0' and "United's youngest ever hat-trick in the competition" in VO[2] and G['hattrick_date'][5:7] == '09'
assert G['never_played_again'] and G['asked_to_leave_reported'] > G['hattrick_date'] and 'Days later' in VO[3] and 'Reports say' in VO[3] and 'first team' in G['reason']
assert G['confirmed'] == '2026-12-31' and "New Year's Eve, both clubs confirmed it" in VO[4] and 'one club per season' in G['youth_league_2026_27']
assert PG['left'] == 2012 and PG['back'] - PG['left'] == 4 and PG['compensation_gbp_reported'] == 800000 and round(PG['fee_gbp'] / 1e6) == 89 and 'a reported eight hundred thousand' in VO[6]
assert yrs(OD['born'], OD['joined_madrid']) == 16 and OD['madrid_games'] == 11 and OD['arsenal_captain_since'] > OD['arsenal_permanent']
COINS = round(PG['fee_gbp'] / PG['compensation_gbp_reported']); assert COINS == 112   # one coin = the 800,000 of 2012

REDU, WHITE, GOLD_, NAVY = '#d6283b', '#ffffff', '#ffd34d', '#1b2340'
K_MU = dict(shirt=REDU, shorts='#ffffff', socks='#15161c', text='#ffffff', trim='#15161c')
K_RM = dict(shirt='#f6f7fa', shorts='#f6f7fa', socks='#f6f7fa', text=NAVY, trim='#d8a93a')
K_ARS = dict(shirt='#e0202e', shorts='#ffffff', socks='#e0202e', text='#ffffff', trim='#ffffff', sleeve='#ffffff')
K_SAB = dict(shirt='#2b6fd0', shorts='#2b6fd0', socks='#2b6fd0', text='#ffffff', trim='#ffffff')
K_GKS = dict(shirt='#f2c230', shorts='#22252d', socks='#f2c230', text='#22252d', trim='#22252d')
look = lambda name, num, skin, hair, style='short', kit=K_MU, **k: dict(name=name, num=num, skin=skin, hair=hair, hairStyle=style, kit=kit, **k)
JJ = lambda kit: look('Gabriel', '', '#e3b692', '#3a2618', 'long', kit=kit, boots='#f4f4f4')   # no shirt number: the reports do not give one
MATE = [look('', 6, '#8a5a3c', '#141010', 'crop'), look('', 8, '#f0c8a8', '#7a5433'), look('', 11, '#d8a67f', '#2b1b12', 'curly')]
OPP = [look('', 4, '#e6b793', '#2c1e15', kit=K_SAB), look('', 5, '#d9a988', '#231810', 'crop', kit=K_SAB)]
OG = lambda kit, num: look('Ødegaard', num, '#f3cfb4', '#a9793f', kit=kit, boots='#f4f4f4')
POG = look('Pogba', 6, '#7a4a30', '#120e0d', 'crop', kit=K_MU, beard='#1a120e', boots='#f4f4f4')


def pl(id_, lk, x=0, z=0, yaw=0, y=0, **k):
    return {"who": id_, "id": id_, "look": lk, **({} if 'pos' in k else {"pos": [{"t": 0, "x": x, "y": y, "z": z}]}), **({"yaw": yaw} if yaw is not None else {}), **k}


def cm(pos, tgt, fov=46, t=None, at=None, lag=0, ease=None, **k):
    d = {"pos": pos, "tgt": tgt, "fov": fov, **k}
    if at: d.update(at=at, lag=lag)
    else: d["t"] = 0 if t is None else t
    if ease: d["ease"] = ease
    return d


def ps(*a):
    """Position keys: (t or (phrase, lag), x, z[, ease[, y]])."""
    o = []
    for q in a:
        k = {"at": q[0][0], "lag": q[0][1]} if isinstance(q[0], tuple) else {"t": q[0]}
        o.append({**k, "x": q[1], "z": q[2], "y": q[4] if len(q) > 4 else 0, **({"ease": q[3]} if len(q) > 3 and q[3] else {})})
    return o


W3 = {"type": "world3d"}
RD, MD, NT = [REDU, '#ffffff', REDU, '#15161c'], ['#ffffff', '#f2f3f6', '#ffffff', '#e6c25a', '#dfe3ee'], [REDU, '#ffffff', '#2b6fd0', REDU]
ADS = {"text": ["THEO6K"], "colors": ['#ffd34d', '#ffffff'], "bg": '#1a0508'}
ADW = {"text": ["THEO6K"], "colors": ['#1b2340', '#b8862a'], "bg": '#eef0f5'}
stad = lambda ads=ADS, **k: {"set": "stadium", "ads": ads, **k}
room = lambda color, **k: {"set": "room", "room": {"color": color, **k.pop('room', {})}, **k}
tg = lambda text, color=GOLD_, **k: {"text": text, "color": color, **k}
HY = 1.885   # a shirt on its hanger on the dressing-room rail
B = []

# 1 HOOK (something breaks). Frame 0: a ball is already flying at the camera behind the net. Three strikes, three balls in the net. On "Then he never" the dressing room: his shirt slips off its peg and the lights go out on his name.
KT, HIT = [-0.36, 0.5, 1.3], [0.0, 0.94, 1.74]; BX = [-1.1, 0.0, 1.1]; SP = [(-0.12, 1.02), (0.36, 1.2), (-0.3, 0.72)]; BZ = 5.3
def strike_ball(i):
    kx, h = BX[i], SP[i]
    return [{"t": -1 if i == 0 else 0, "x": kx, "y": 0.13, "z": BZ}, {"t": KT[i], "x": kx, "y": 0.13, "z": BZ, "ease": "lin"}, {"t": HIT[i], "x": h[0], "y": h[1], "z": -1.62, "ease": "lin"}, {"t": HIT[i] + 0.1, "x": h[0], "y": h[1] + 0.02, "z": -2.6, "ease": "out"}, {"t": HIT[i] + 0.75, "x": h[0] * 1.3, "y": 0.13, "z": -1.45, "ease": "in"}, {"t": HIT[i] + 1.5, "x": h[0] * 1.5, "y": 0.13, "z": -1.1, "ease": "out"}]
B.append({"kicker": "10 September 2026 · UEFA Youth League", "headline": "Hat-trick for United. [Then gone].", "hookWords": True, "scene": W3, "accent": RED,
  "world": stad(mood="night", crowd=RD, shadow=9, bloom=0.95, blur=0.8, jump=1.4, sway=0.6,
    balls=[strike_ball(i) for i in range(3)], nets=[{"t": HIT[i], "hit": list(SP[i])} for i in range(3)], shakes=[{"t": h, "amp": 0.1, "dur": 0.4} for h in HIT],
    actors=[pl('jj', JJ(K_MU), yaw=180, pos=ps((-0.8, BX[0] - 0.55, BZ + 0.6), (KT[0], BX[0] - 0.2, BZ + 0.3, "lin"), (KT[1], BX[1] - 0.2, BZ + 0.3, "lin"), (KT[2], BX[2] - 0.2, BZ + 0.3, "lin"), (2.7, BX[2] - 0.5, BZ - 0.3, "out")), acts=[{"t": k, "a": "kick", "foot": "R"} for k in KT] + [{"t": 1.95, "a": "arms", "in": 0.25}],
               tag={"count": [{"t": HIT[i], "g": i + 1} for i in range(3)], "t": HIT[0], "color": GOLD_, "scale": 1.15}),
            pl('gk', look('', 1, '#d9a57f', '#2b1b12', kit=K_GKS), yaw=0, pos=ps((-0.3, 1.0, 0.9), (0.35, 2.3, 0.7, "out"), (1.2, 2.5, 0.7, "lin")), acts=[{"t": -0.2, "a": "dive"}], roll=[{"t": -0.25, "v": 0}, {"t": 0.3, "v": -78}]),
            pl('d1', OPP[0], yaw=180, pos=ps((-0.4, -3.1, 10.6), (1.5, -1.7, 8.4, "out")), acts=[{"t": 1.5, "a": "despair", "in": 0.3}]), pl('d2', OPP[1], yaw=180, pos=ps((-0.4, 3.9, 11.4), (1.9, 2.9, 8.6, "out")), acts=[{"t": 1.9, "a": "slump", "in": 0.3}])],
    cam=[cm([0.2, 1.0, -4.3], [0.0, 1.25, 6.5], 46), cm([-0.1, 1.05, -4.05], [0.05, 1.25, 6.5], 44, t=2.6, ease="lin")]),
  "shots": [{"at": "Then he never", "lag": -0.12, "transition": "cut", "scene": W3, "headline": "Hat-trick for United. [Then gone].",
    "world": room('#a5152a', room={"plates": {"0": "GABRIEL"}, "plateY": 1.42, "spot": {"x": 0.2, "z": 2.5, "i": [{"at": "never", "lag": 1.5, "v": 11}, {"at": "never", "lag": 1.7, "v": 4}], "angle": 0.42}, "boots": [0.34, 0.0, 0.9]},
      bloom=0.6, dim=[{"at": "never", "lag": 1.2, "v": 1}, {"at": "never", "lag": 1.45, "v": 0.3, "ease": "step"}, {"at": "never", "lag": 1.53, "v": 0.8, "ease": "step"}, {"at": "never", "lag": 1.64, "v": 0.3, "ease": "step"}], shadow=4,
      shirts=[{"id": "his", "kit": K_MU, "name": "Gabriel", "x": 0, "y": HY, "z": 0.36, "dropAt": "never", "dropLag": -0.02}] + [{"id": f"n{b}", "kit": K_MU, "name": "", "num": n, "x": b * 1.25, "y": HY, "z": 0.36} for b, n in ((-2, 4), (-1, 8), (1, 10), (2, 11))], actors=[],
      cam=[cm([0.6, 1.45, 3.75], [0.06, 1.42, 0.3], 47), cm([0.12, 1.45, 3.3], [0.0, 1.36, 0.3], 47, t=3.4, ease="lin")])}]})

# 2 who he is: 23 footballs drop out of the night, one per goal
ROWS = [(3, 1.45, 46), (5, 2.35, 62), (7, 3.3, 66), (8, 4.3, 62)]
SPOT = [(r * math.sin(math.radians(a)), 20 - r * math.cos(math.radians(a))) for n, r, w in ROWS for a in [(-w + 2 * w * i / (n - 1)) for i in range(n)]]; assert len(SPOT) == G['u18_goals']
B.append({"kicker": "U18 Premier League · 2025-26", "headline": "15 years old. [23 in 23].", "scene": W3, "transition": "whip", "accent": GOLD_,
  "card": [{"type": "claynum", "text": "23", "color": GOLD_, "labelDy": 92, "at": "twenty-three goals", "lag": 1.1, "y": 1560, "size": 270, "label": "goals in 23 league games (ESPN)", "clear": False}],
  "world": stad(mood="gold", sun=[0.45, 0.5, 0.74], crowd=RD, shadow=9, jump=0.8, fill=1.2, bloom=0.7, drops={"at": "twenty-three goals", "lag": -0.15, "step": 0.075, "spots": [[round(x, 2), round(z, 2)] for x, z in SPOT], "h": 6},
    actors=[pl('jj', JJ(K_MU), z=20, yaw=[{"t": 0, "v": 30}, {"t": 1.0, "v": 0}], idle="hips", acts=[{"at": "under-eighteens", "lag": 0.0, "a": "arms", "in": 0.3}], tag=tg("Age 15", GOLD_, at="fifteen", lag=-0.15, scale=1.1))],
    cam=[cm([2.6, 1.4, 25.2], [0.1, 1.35, 20], 46), cm([1.2, 2.3, 27.4], [0, 1.0, 19.4], 46, at="twenty-three goals", lag=0.2), cm([-1.3, 3.5, 29.2], [0, 0.55, 19.0], 46, t=6, ease="lin")])})

# 3 the debut: he runs at the camera, arms out, with the stadium screen behind him slamming in the three minutes
MIN = G['minutes']
B.append({"kicker": "Man United U19 5-0 Sabah", "headline": "His debut: [hat-trick].", "scene": W3, "transition": "vhs", "vhsLabel": "10 SEPT 2026", "vhsDur": 0.9, "accent": RED,
  "world": stad(mood="night", crowd=NT, shadow=11, jump=[{"t": 0, "v": 0.5}, {"at": "One.", "lag": 0, "v": 1.5}], bloom=0.85,
    screen={"x": 0, "y": 7.3, "z": -3.2, "w": 6.9, "h": 6.5, "title": "GABRIEL HAT-TRICK", "sub": "UEFA YOUTH LEAGUE", "rows": [{"at": w, "lag": -0.05, "text": f"{m}'", "sub": s} for w, m, s in zip(("One.", "Two.", "Three."), MIN, ("GOAL 1", "GOAL 2", "GOAL 3"))], "foot": {"at": "United's youngest", "lag": 0, "text": "FULL TIME 5-0"}},
    shakes=[{"at": w, "lag": 0.0, "amp": 0.22, "dur": 0.45} for w in ("One.", "Two.", "Three.")], confettiAt="United's youngest", confettiC=[[2.2, 0.2, 0.3], [2, 2, 2], [2.2, 1.6, 0.3]], confettiZ=6,
    fireworks=[{"at": w, "lag": 0.0, "x": x, "y": y, "z": -16, "s": 0.8, "c": c} for w, x, y, c in (("One.", -5.5, 14.5, [2.4, 0.5, 0.5]), ("Two.", 5.5, 16, [2.4, 2.2, 2.2]), ("Three.", -4.5, 17.5, [2.4, 1.6, 0.4]))],
    actors=[pl('jj', JJ(K_MU), yaw=[{"t": 0, "v": 172}, {"at": "One.", "lag": -0.85, "v": 172}, {"at": "One.", "lag": -0.3, "v": 4}], pos=ps((0, -0.5, 15.5), (("One.", -0.5), -0.1, 11.6, "lin"), (("Three.", 0.5), 0.15, 14.6, "io"), (9, 0.2, 15.0, "out")), acts=[{"at": "One.", "lag": -0.1, "a": "fist", "in": 0.2, "hold": 0.5}, {"at": "Two.", "lag": -0.05, "a": "arms", "in": 0.22}]),
            pl('m1', MATE[0], yaw=None, pos=ps((0, -3.4, 13.5), (("Two.", 0), -3.2, 12.6, "lin"), (("United's youngest", 0.7), -0.95, 14.2, "out")), acts=[{"at": "Two.", "lag": 0.1, "a": "arms", "in": 0.3}]),
            pl('m2', MATE[2], yaw=None, pos=ps((0, 3.6, 12.5), (("Two.", 0), 3.4, 12.0, "lin"), (("United's youngest", 0.9), 1.25, 14.0, "out")), acts=[{"at": "Two.", "lag": 0.2, "a": "fist", "in": 0.3}])],
    cam=[cm([1.5, 1.5, 21.5], [0.2, 3.9, 4], 50), cm([0.9, 1.35, 21.6], [0.1, 5.0, 0], 50, at="One.", lag=0.0), cm([0.5, 1.35, 21.0], [0.1, 5.0, 0], 50, at="Three.", lag=0.55, ease="lin"), cm([0.35, 1.5, 19.3], [0.1, 3.0, 8], 50, t=8.4)])})

# 4 he asks to leave: at the end of the tunnel, a pair of shut doors. He turns and walks away; the sign above them flickers on: FIRST TEAM
TUN = {"z0": 60, "z1": 84, "from": '#a5152a', "to": '#f2f3f6', "words": ["UNITED", "MADRID"]}
B.append({"kicker": "September 2026 · reported by ESPN and Sky", "headline": "Days later, [he asks to leave].", "scene": W3, "transition": "whip", "whipDir": -1, "accent": RED, "hold": 0.3,
  "world": stad(mood="tunnel", crowd=RD, shadow=9, shadowAt=[0, 1, 79], fill=2.6, bloom=0.9, tunnel={**TUN, "doors": {"label": "FIRST TEAM", "at": "the first team", "lag": -0.05}},
    actors=[pl('jj', JJ(K_MU), yaw=[{"t": 0, "v": 0}, {"at": "he asked", "lag": -0.15, "v": 0}, {"at": "he asked", "lag": 0.35, "v": 180}], dust=False, pos=ps((0, 0, 81.6), (("he asked", 0.1), 0, 81.6), (("Reports say", 1.3), -1.15, 73.0, "lin")), acts=[{"t": 0, "a": "lookUp", "in": 0.1, "hold": 0.5}])],
    shakes=[{"at": "the first team", "lag": 0, "amp": 0.05, "dur": 0.4}],
    cam=[cm([0.75, 1.5, 76.6], [0.05, 1.5, 84], 48), cm([0.55, 1.5, 76.0], [0.0, 1.5, 84], 48, at="Reports say", lag=-0.1, ease="lin"), cm([0.1, 1.5, 77.6], [0.0, 1.95, 84], 46, at="the first team", lag=0.0), cm([0.0, 1.5, 78.1], [0.0, 1.98, 84], 46, t=7, ease="lin")])})

# 5 New Year's Eve: he runs through the tunnel from the red end to the white end; the light takes him and he comes out in white, under fireworks
MZ = 60.0; RUN = lambda *e: ps((0, 0.0, 80.5), (("He's joining", -0.05), 0.0, 62.2, "lin"), (("He's joining", 2.9), 0.0, 51.5, "out"))
FW = [(-0.2, -7, 21, -20, [2.4, 1.8, 0.5]), (0.5, 6, 25, -24, [2.2, 2.2, 2.6]), (1.1, -2, 28, -22, [2.5, 1.5, 0.4]), (1.7, 8, 22, -20, [2.4, 2.4, 2.6]), (2.3, -8, 26, -24, [2.5, 1.7, 0.4]), (2.9, 3, 24, -18, [2.2, 2.2, 2.6]), (3.5, -4, 29, -24, [2.5, 1.6, 0.4]), (4.1, 7, 27, -22, [2.3, 2.3, 2.6])]
B.append({"kicker": "31 December 2026 · official", "headline": "JJ Gabriel joins [Real Madrid].", "scene": W3, "transition": "cut", "accent": GOLD_, "hold": 0.3,
  "world": stad(ADW, mood=[{"t": 0, "m": "tunnel"}, {"at": "He's joining", "lag": 0.5, "m": "nightgold", "dur": 0.6}], crowd=MD, shadow=9, fill=2.4, bloom=0.9, sat=1.0, jump=1.3, tunnel={**TUN},
    fireworks=[{"t": a, "x": x, "y": y, "z": z, "s": 1.5, "c": c} for a, x, y, z, c in FW], glows=[{"at": "He's joining", "lag": 0.0, "x": 0, "y": 1.2, "z": 62, "s": 3.4, "dur": 0.7, "c": [5, 4.7, 4]}],
    actors=[pl('jj', JJ(K_MU), yaw=180, dust=False, untilAt="He's joining", untilLag=0.02, pos=RUN()), pl('jjw', JJ(K_RM), yaw=180, fromAt="He's joining", fromLag=0.02, pos=RUN(), acts=[{"at": "Real Madrid", "lag": 0.1, "a": "arms", "in": 0.35}])],
    cam=[cm([0.5, 1.65, 4.6], [0, 1.25, -3], 50, on='jj', fixTgt=False), cm([0.1, 1.7, 4.3], [0, 1.5, -4], 50, at="He's joining", lag=-0.05, ease="lin", on='jjw'), cm([-0.5, 1.5, 4.9], [0, 3.1, -6], 52, t=6.0, on='jjw')])})

# 6 RE-HOOK: the tape rewinds to the hat-trick (the ball flies back out of the net), then the Youth League door slams shut in front of him
B.append({"kicker": "UEFA Youth League rules", "headline": "Here's the [weird part].", "scene": W3, "transition": "vhs", "vhsLabel": "REWIND", "vhsDur": 1.5, "accent": RED,
  "world": stad(mood="night", crowd=RD, shadow=9, jump=1.0, ball=[{"t": 0, "x": 2.3, "y": 1.7, "z": -1.9}, {"t": 0.55, "x": 2.3, "y": 1.7, "z": -1.9}, {"t": 1.35, "x": 0.15, "y": 0.13, "z": 10.6, "ease": "lin"}, {"t": 2.6, "x": -0.6, "y": 0.13, "z": 13.4, "ease": "lin"}], spin=-9, nets=[{"t": -0.1, "hit": [2.3, 1.7]}],
    actors=[pl('jj', JJ(K_MU), yaw=188, pos=ps((0, 0.3, 10.0), (1.0, 0.0, 11.3, "lin"), (2.6, -0.8, 14.2, "lin"))), pl('gk', look('', 1, '#d9a57f', '#2b1b12', kit=K_GKS), yaw=0, pos=ps((0, 1.9, 0.5), (1.3, 0.2, 0.7, "io")), pose=None, acts=[{"t": -2, "a": "dive", "out": 0.1}][:0], roll=[{"t": 0.2, "v": -62}, {"t": 1.0, "v": 0}]),
            pl('d1', OPP[0], yaw=20, pos=ps((0, -1.2, 7.2), (2.6, -2.2, 10.2, "lin"))), pl('d2', OPP[1], yaw=-10, pos=ps((0, 2.2, 6.4), (2.6, 2.9, 9.0, "lin")))],
    cam=[cm([-4.4, 1.6, 18.4], [0.5, 1.5, 5.0], 46), cm([-4.2, 1.7, 20.6], [0.2, 1.4, 8.0], 46, t=3, ease="lin")]),
  "shots": [{"at": "That hat-trick", "lag": -0.1, "transition": "cut", "scene": W3, "headline": "No Youth League [for Madrid].",
    "world": stad(ADW, mood="tunnel", crowd=MD, shadow=9, shadowAt=[0, 1, 67], fill=2.6, bloom=0.85, tunnel={**TUN, "shutter": {"at": "can't play", "lag": 0.1, "z": 63.2, "label": "YOUTH LEAGUE\nCLOSED", "sub": "ONE CLUB PER SEASON"}},
      actors=[pl('jjw', JJ(K_RM), yaw=180, dust=False, pos=ps((0, 0.0, 74.5), (("can't play", -0.1), 0.0, 66.6, "lin"), (("can't play", 0.35), 0.0, 65.9, "out")), acts=[{"at": "can't play", "lag": 0.15, "a": "despair", "in": 0.25, "hold": 1.5, "out": 0.4}, {"at": "One club", "lag": 0.0, "a": "shrug", "in": 0.3}])],
      shakes=[{"at": "can't play", "lag": 0.1, "amp": 0.3, "dur": 0.7}],
      cam=[cm([0.7, 2.1, 79.2], [0, 1.5, 66], 46), cm([0.45, 2.5, 72.6], [0, 1.75, 63.4], 48, at="can't play", lag=0.1, ease="lin"), cm([0.1, 2.5, 72.0], [0, 1.72, 63.4], 48, at="One club", lag=-0.35, ease="lin"), cm([-1.35, 1.75, 63.75], [0.05, 1.5, 66.4], 62, at="One club", lag=0.55), cm([-1.15, 1.7, 63.65], [0.05, 1.52, 66.4], 60, t=9, ease="lin")],
      labels=[{"x": 0, "y": 2.45, "z": 68, "text": "Played for United", "sub": "10 SEPTEMBER", "at": "That hat-trick", "lag": 0.35, "untilAt": "can't play", "untilLag": -0.1, "color": '#ff5a66'}, {"x": 0, "y": 0.75, "z": 65.9, "text": "One club", "sub": "PER SEASON", "at": "One club", "lag": 0.45, "color": GOLD_}])}]})

# 7 United have been here before: Pogba on one coin (the 800,000 of 2012); "Four years later" the tower shoots up under him to 112 coins
CH = 0.11; UPK = [{"at": "Four years later", "lag": 0.25, "v": 1}, {"at": "to get him back", "lag": 0.0, "v": COINS, "ease": "io"}]
B.append({"kicker": "Man United, 2012 and 2016", "headline": "Remember [Pogba]?", "scene": W3, "transition": "whip", "accent": GOLD_, "hold": 0.3,
  "card": [{"type": "ledger", "at": "Paul Pogba", "lag": 0.0, "y": 1570, "title": "Pogba leaves United", "sub": "Accounts · 2012", "step": 0.35, "rows": [["Joins", "Juventus"], ["Aged", str(PG["age_2012"])]], "total": {"label": "Reported fee", "value": 800000, "prefix": "£"}, "hideAt": "Four years later", "hideLag": -0.05, "clear": False}],
  "world": stad(mood="night", crowd=RD, shadow=10, jump=0.7, coins=[{"x": 0, "z": 20, "r": 0.95, "h": CH, "n": [{"t": -1, "v": 1}] + UPK, "y": [{"t": 0, "v": 5}, {"t": 0.42, "v": 0, "ease": "in"}]}], shakes=[{"t": 0.42, "amp": 0.2, "dur": 0.5}],
    actors=[pl('pog', POG, yaw=[{"t": 0, "v": -20}, {"t": 1.2, "v": 0}], dust=False, pos=[{"t": 0, "x": 0, "y": 5 + CH, "z": 20}, {"t": 0.42, "x": 0, "y": CH, "z": 20, "ease": "in"}] + [{**k, "x": 0, "z": 20, "y": round(k["v"] * CH, 3)} for k in [{kk: vv for kk, vv in u.items()} for u in UPK]], idle="hips", acts=[{"at": "Four years later", "lag": 0.35, "a": "flail", "in": 0.3, "hold": 0.9, "out": 0.4}, {"at": "to get him back", "lag": -0.1, "a": "arms", "in": 0.35}],
               tag=tg("Pogba", REDU, at="Paul Pogba", lag=-0.1, scale=1.05, untilAt="Four years later", untilLag=0.1))],
    labels=[{"x": 0, "y": COINS * CH - 1.5, "z": 21.2, "text": "£89.3m", "sub": "2016, A WORLD RECORD THEN", "at": "eighty-nine", "lag": 0.75, "color": GOLD_, "scale": 1.25}],
    cam=[cm([1.5, 1.5, 26.6], [0, 0.95, 20], 46), cm([0.9, 1.3, 25.9], [0, 0.75, 20], 46, at="Four years later", lag=0.2, ease="lin"), cm([0.7, COINS * CH + 0.9, 28.0], [0, COINS * CH + 0.55, 20], 50, at="to get him back", lag=0.0, ease="io"), cm([-0.6, COINS * CH + 1.5, 27.2], [0, COINS * CH + 0.7, 20], 50, t=12, ease="out")])})

# 8 Madrid have been here too: the dressing room in white and gold; 11 balls for Odegaard's 11 games, then the camera runs along the rail to Arsenal
LOANS = [(1, 'Heerenveen', dict(shirt='#1f4fa8', stripes=['#1f4fa8', '#ffffff'], text='#d6283b', trim='#1f4fa8')), (2, 'Vitesse', dict(shirt='#f5cf1b', stripes=['#f5cf1b', '#15161c'], text='#ffffff', trim='#15161c')), (3, 'R. Sociedad', dict(shirt='#1f5fc4', stripes=['#1f5fc4', '#ffffff'], text='#1b2340', trim='#1f5fc4'))]
assert [n.split('. ')[-1].split()[-1] for _, n, _ in LOANS] == [l.split()[-1] for l in OD['loans']]
BX8 = [(-1.05 + 0.42 * (i % 6), 1.25 + 0.5 * (i // 6)) for i in range(OD['madrid_games'])]; b_ = lambda n: n * 1.25
B.append({"kicker": "Real Madrid, 2015 to 2021", "headline": "So have [Real Madrid].", "scene": W3, "transition": "sweep", "accent": GOLD_, "hold": 0.3,
  "world": room('#c9962f', mood="room", shadow=6, bloom=0.7, room={"wall": '#d9dde6', "plates": {"-1": "REAL MADRID", "4": "ARSENAL"}, "plateY": 0.9, "spot": {"x": -0.9, "z": 3.0, "i": 5, "tx": -1.0}},
    shirts=[{"id": "od", "kit": K_RM, "name": "Ødegaard", "x": b_(-1), "y": HY, "z": 0.36, "sway": 1.6, "keys": [{"at": "Martin", "lag": -0.35, "x": b_(-1) + 0.2, "y": 1.3, "z": 4.6, "spin": 40, "rz": 18}, {"at": "Martin", "lag": 0.2, "x": b_(-1), "y": HY, "z": 0.36, "spin": 0, "rz": 0, "ease": "out"}]}] + [{"id": n, "kit": k, "name": "Ødegaard", "x": b_(b), "y": HY, "z": 0.36} for b, n, k in LOANS] + [{"id": "ars", "kit": {**K_ARS, "armband": '#ffd34d'}, "name": "Ødegaard", "num": 8, "x": b_(4), "y": HY, "z": 0.36}] + [{"id": f"w{b}", "kit": K_RM, "num": n, "name": "", "x": b_(b), "y": HY, "z": 0.36} for b, n in ((-3, 7), (-2, 9))],
    drops={"at": "He played", "lag": 0.0, "step": 0.085, "h": 2.3, "spots": [[round(b_(-1) + 0.95 + x, 2), round(z + 0.1, 2)] for x, z in BX8]},
    labels=[{"x": b_(-1) + 0.9, "y": 0.42, "z": 2.0, "text": "11 games", "sub": "IN 6 YEARS AT MADRID", "at": "eleven", "lag": 0.25, "untilAt": "Then he left", "untilLag": 0.1, "color": GOLD_}] + [{"x": b_(b), "y": 1.0, "z": 0.7, "text": n, "sub": "LOAN", "at": "Then he left", "lag": 0.0, "untilAt": "became Arsenal's", "untilLag": 0.35, "color": '#ffffff', "scale": 0.8} for b, n, _ in LOANS],
    actors=[pl('od', OG(K_RM, ''), yaw=[{"at": "Martin", "lag": 0.9, "v": -90}, {"at": "Martin", "lag": 1.25, "v": 4}], dust=False, pos=ps((("Martin", -0.3), b_(-1) + 3.0, 0.95), (("Martin", 1.0), b_(-1) + 0.95, 0.95, "lin")), acts=[{"at": "He played", "lag": 0.3, "a": "shrug", "in": 0.3}], tag=tg("Aged 16", GOLD_, at="at sixteen", lag=-0.15, scale=0.9)),
            pl('oda', OG(K_ARS, 8), x=b_(4) + 0.95, z=1.0, yaw=-8, dust=False, acts=[{"at": "became Arsenal's", "lag": 0.15, "a": "arms", "in": 0.3}], tag=tg("Arsenal captain", '#ff5a66', at="became Arsenal's", lag=0.3, scale=0.9))],
    cam=[cm([b_(-1) + 0.9, 1.5, 5.4], [b_(-1) + 0.42, 1.35, 0.5], 46), cm([b_(-1) + 0.55, 1.45, 4.7], [b_(-1) + 0.45, 1.2, 0.6], 46, at="Then he left", lag=-0.05, ease="lin"), cm([b_(4) + 0.3, 1.45, 5.3], [b_(4) + 0.5, 1.4, 0.6], 46, at="became Arsenal's", lag=0.2, ease="io"), cm([b_(4) + 0.6, 1.45, 4.9], [b_(4) + 0.55, 1.4, 0.6], 46, t=11, ease="lin")])})

# 9 the question: two giant shirts over the pitch, and him in between
GS, GY, gx = 3.5, 5.15, 1.62
B.append({"kicker": "You decide", "headline": "Next [Pogba]? Or next [Ødegaard]?", "scene": W3, "transition": "whip", "accent": GOLD_, "hold": 0.6,
  "card": [{"type": "stamp", "text": "COMMENT YOUR PICK", "at": "Ødegaard?", "lag": 0.2, "y": 1690, "size": 76, "color": GOLD_, "rot": -0.03, "plate": 0.85, "clear": False}],
  "world": stad(mood="night", crowd={"left": RD, "right": MD}, shadow=13, jump=1.0, bloom=0.85, fill=1.5,
    shirts=[{"id": "p", "kit": K_MU, "name": "Pogba", "num": 6, "x": -gx, "y": GY, "z": 15, "s": GS, "sway": 0.8, "hanger": False, "keys": [{"at": "the next Pogba", "lag": -0.35, "x": -gx, "y": 12.0, "z": 15, "s": GS}, {"at": "the next Pogba", "lag": 0.15, "x": -gx, "y": GY, "z": 15, "s": GS, "ease": "out"}]},
            {"id": "o", "kit": K_RM, "name": "Ødegaard", "num": "", "x": gx, "y": GY, "z": 15, "s": GS, "sway": 0.8, "ph": 2, "hanger": False, "keys": [{"at": "or the next", "lag": -0.1, "x": gx, "y": 12.0, "z": 15, "s": GS}, {"at": "or the next", "lag": 0.4, "x": gx, "y": GY, "z": 15, "s": GS, "ease": "out"}]}],
    labels=[{"x": -gx, "y": 2.15, "z": 15.6, "text": "£89m back", "sub": "UNITED BOUGHT HIM BACK", "at": "the next Pogba", "lag": 0.45, "color": '#ff5a66', "scale": 0.92}, {"x": gx, "y": 2.15, "z": 15.6, "text": "11 games", "sub": "THEN A STAR ELSEWHERE", "at": "Ødegaard?", "lag": 0.1, "color": GOLD_, "scale": 0.92}],
    actors=[pl('jjw', JJ(K_RM), z=19.3, yaw=180, acts=[{"t": 0, "a": "hips", "in": 0.2}], lookYaw=[{"t": 0, "v": 0}, {"at": "the next Pogba", "lag": 0.0, "v": 0}, {"at": "the next Pogba", "lag": 0.45, "v": 34}, {"at": "or the next", "lag": 0.0, "v": 34}, {"at": "or the next", "lag": 0.55, "v": -34}])],
    cam=[cm([0.5, 1.5, 25.4], [0, 2.4, 17], 50), cm([0.2, 1.6, 26.6], [0, 2.9, 15], 50, at="the next Pogba", lag=0.2), cm([0, 1.7, 27.3], [0, 2.95, 15], 50, t=9, ease="lin")])})

save(V_, B, VO, "JJ Gabriel: Man United to Real Madrid", accent=RED, hook="breaks", new_build="3D transfer story: a dressing room with shirts of real cloth that fall off the peg, a tunnel from United to Madrid with doors and a slamming shutter, a stadium screen, a tower of coins that lifts a player, fireworks",
     music={"style": "story", "levels": [3, 2, 4, 1, 4, 2, 3, 2, 3]}, outroDur=2.4, ending="split")
