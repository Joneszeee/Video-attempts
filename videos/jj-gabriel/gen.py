# Builds videos/jj-gabriel/spec.json (run from the repo root): JJ Gabriel leaves Man United for Real Madrid, all in real 3D (scene "world3d", props in engine/world3d_story.js).
# Facts: data/facts.json (sources and conflicts in research.md). He is 16, so the story stays on the clubs and the rules, never on him as a person. His dad is shown only through what was reported (his career, his job as agent, the family's request); the viral "retire the shirt" quote is called out as satire.
import datetime
import json
import math
import sys
sys.path.insert(0, 'engine')
from lib import *

V_, VO = start('videos/jj-gabriel/')
F = json.load(open(V_ + 'data/facts.json')); G, DAD = F['gabriel'], F['father']; M = json.load(open(V_ + 'data/matches.json'))

# --- every fact the voice says, checked against the facts file (a wrong one stops the build)
yrs = lambda born, day: int(day[:4]) - int(born[:4]) - (day[5:] < born[5:]); D_ = datetime.date.fromisoformat
assert yrs(G['born'], G['hattrick_date']) == 15 and 'He was fifteen' in VO[1] and yrs(G['born'], G['confirmed']) == 16
assert (G['u18_goals'], G['u18_games']) == (23, 23) and 'twenty-three goals in twenty-three league games' in VO[1] and G['squad_number_first_team'] == 77 and 'first-team shirt: seventy-seven' in VO[1]
assert G['competition'] == 'UEFA Youth League' and len(G['minutes']) == 3 and G['never_played_again']
U, C = M['ucl_sabah'], M['cup_brighton']; assert U['date'] == G['hattrick_date'] and U['score'] == {'Manchester United': 4, 'Sabah FK': 0} and not U['gabriel_in_squad'] and 'The night of that hat-trick, the first team played in the Champions League' in VO[2] and 'left off' in G['ucl_a_list']
assert 'Republic of Ireland international' in DAD['career'] and 'agent' in DAD['role'] and "He played for Ireland, and now he's JJ's agent" in VO[3]
assert C['date'] == G['planned_debut'] and (D_(G['planned_debut']) - D_(G['request_date'])).days == 1 and not C['gabriel_in_squad'] and 'one day before he could have made his debut, they asked United to cancel his registration' in VO[4] and VO[4].startswith('Reports say')
assert DAD['viral_views_millions'] >= 3 and 'satire' in DAD['viral_shirt_claim'] and 'it came from a satire account' in VO[5]
WAIT = (D_(G['turned_16']) - D_(G['hattrick_date'])).days; assert WAIT == 26 and 'Twenty-six days after the hat-trick, he turned sixteen' in VO[6] and 'could have been added' in G['ucl_b_list']
assert G['confirmed'] == '2026-12-31' and "New Year's Eve, both clubs confirmed it" in VO[7]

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
SUIT = lambda tie: dict(suit=True, shirt='#1f2636', shorts='#1f2636', socks='#1f2636', text='#1f2636', trim='#1f2636', tie=tie)
JOE = look("O'Cearuill", '', '#b9835f', '#17110f', 'crop', kit=SUIT('#1f9a5a'), boots='#17181d')
OFF = look('Official', '', '#e6bb9c', '#8b8f98', kit=SUIT('#d6283b'), boots='#17181d')   # a generic club official, nobody in particular
K_IRE = dict(shirt='#169b62', shorts='#ffffff', socks='#169b62', text='#ffffff', trim='#f28c28')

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
    "world": room('#a5152a', room={"plates": {"0": "GABRIEL"}, "plateY": 0.93, "spot": {"x": 0.2, "z": 2.5, "i": [{"at": "never", "lag": 1.5, "v": 11}, {"at": "never", "lag": 1.7, "v": 4}], "angle": 0.42}, "boots": [0.34, 0.0, 0.9]},
      bloom=0.6, dim=[{"at": "never", "lag": 1.2, "v": 1}, {"at": "never", "lag": 1.45, "v": 0.3, "ease": "step"}, {"at": "never", "lag": 1.53, "v": 0.8, "ease": "step"}, {"at": "never", "lag": 1.64, "v": 0.3, "ease": "step"}], shadow=4,
      shirts=[{"id": "his", "kit": K_MU, "name": "Gabriel", "num": 77, "x": 0, "y": HY, "z": 0.36, "dropAt": "never", "dropLag": -0.02}] + [{"id": f"n{b}", "kit": K_MU, "name": "", "num": n, "x": b * 1.25, "y": HY, "z": 0.36} for b, n in ((-2, 4), (-1, 8), (1, 10), (2, 11))], actors=[],
      cam=[cm([0.6, 1.45, 3.75], [0.06, 1.42, 0.3], 47), cm([0.12, 1.45, 3.3], [0.0, 1.36, 0.3], 47, t=3.4, ease="lin")])}]})

# 2 who he is: 23 footballs drop out of the night, one per goal
ROWS = [(3, 1.45, 46), (5, 2.35, 62), (7, 3.3, 66), (8, 4.3, 62)]
SPOT = [(r * math.sin(math.radians(a)), 20 - r * math.cos(math.radians(a))) for n, r, w in ROWS for a in [(-w + 2 * w * i / (n - 1)) for i in range(n)]]; assert len(SPOT) == G['u18_goals']
B.append({"kicker": "U18 Premier League · 2025-26", "headline": "15 years old. [23 in 23].", "scene": W3, "transition": "whip", "accent": GOLD_,
  "card": [{"type": "claynum", "text": "23", "color": GOLD_, "labelDy": 92, "at": "twenty-three goals", "lag": 1.1, "y": 1560, "size": 270, "label": "goals in 23 league games (ESPN)", "clear": False, "hideAt": "United had already", "hideLag": 0.1}],
  "world": stad(mood="gold", sun=[0.45, 0.5, 0.74], crowd=RD, shadow=9, jump=0.8, fill=1.2, bloom=0.7, drops={"at": "twenty-three goals", "lag": -0.15, "step": 0.075, "spots": [[round(x, 2), round(z, 2)] for x, z in SPOT], "h": 6},
    shirts=[{"id": "first", "kit": K_MU, "name": "Gabriel", "num": 77, "hanger": False, "sway": 0.9, "keys": [{"at": "first-team shirt", "lag": -0.25, "x": 0, "y": 12.5, "z": 15.2, "s": 2.9}, {"at": "first-team shirt", "lag": 0.25, "x": 0, "y": 5.0, "z": 15.2, "s": 2.9, "ease": "out"}]}],
    labels=[{"x": 0, "y": 0.1, "z": 22.4, "text": "No. 77", "sub": "FIRST-TEAM SQUAD, 2026-27", "at": "seventy-seven", "lag": 0.0, "color": '#ff5a66', "scale": 1.1}],
    actors=[pl('jj', JJ(K_MU), z=20, yaw=[{"t": 0, "v": 30}, {"t": 1.0, "v": 0}], idle="hips", acts=[{"at": "first-team shirt", "lag": 0.1, "a": "arms", "in": 0.3}], tag=tg("Age 15", GOLD_, at="fifteen", lag=-0.15, scale=1.1))],
    cam=[cm([2.6, 1.4, 25.2], [0.1, 1.35, 20], 46), cm([1.2, 2.3, 27.4], [0, 1.0, 19.4], 46, at="twenty-three goals", lag=0.2), cm([-1.3, 3.5, 29.2], [0, 0.55, 19.0], 46, at="United had already", lag=0.0, ease="lin"), cm([0.2, 1.7, 28.0], [0, 2.75, 18], 50, at="first-team shirt", lag=0.35), cm([0, 1.7, 27.2], [0, 2.8, 18], 50, t=10.5, ease="lin")])})

# 3 the same night: the big screen shows the first team in the Champions League; he stands under it and watches
SCR = lambda rows, **k: {"x": 0, "y": 7.3, "z": -3.2, "w": 6.9, "h": 6.5, "rows": rows, **k}
B.append({"kicker": "10 September 2026 · the same night", "headline": "Not on [the list].", "scene": W3, "transition": "vhs", "vhsLabel": "SAME NIGHT", "vhsDur": 0.9, "accent": RED, "hold": 0.2,
  "world": stad(mood="night", crowd=RD, shadow=11, jump=[{"t": 0, "v": 0.5}, {"at": "the first team played", "lag": 0.2, "v": 1.5}, {"at": "JJ couldn't", "lag": 0, "v": 0.3}], bloom=0.85,
    screen=SCR([{"at": "the first team played", "lag": 0.1, "text": "4-0", "sub": "FIRST TEAM WIN"}, {"at": "JJ couldn't", "lag": 0.0, "text": "JJ", "sub": "CAN'T PLAY", "color": '#ff5a66'}, {"at": "left him off", "lag": 0.0, "text": "15", "sub": "NOT ON THE LIST", "color": '#ff5a66'}], title="CHAMPIONS LEAGUE", sub="MAN UNITED v SABAH", color='#1b3a8f', color2='#0c1c4d'),
    fireworks=[{"at": "the first team played", "lag": 0.15 + 0.4 * i, "x": x, "y": y, "z": -16, "s": 0.8, "c": [2.4, 0.6 + i * 0.6, 0.5]} for i, (x, y) in enumerate(((-5.5, 14.5), (5.5, 16), (-4, 17.5)))],
    shakes=[{"at": w, "lag": 0.0, "amp": 0.16, "dur": 0.4} for w in ("the first team played", "JJ couldn't", "left him off")],
    actors=[pl('jj', JJ(K_MU), yaw=[{"t": 0, "v": 180}, {"at": "left him off", "lag": 0.35, "v": 180}, {"at": "left him off", "lag": 1.0, "v": 20}], pos=ps((0, 0, 16.8), (("the first team played", 0.0), 0, 14.6, "lin")), acts=[{"at": "the first team played", "lag": 0.0, "a": "lookUp", "in": 0.3, "hold": 1.9, "out": 0.3}, {"at": "JJ couldn't", "lag": 0.1, "a": "slump", "in": 0.35}])],
    cam=[cm([1.3, 1.5, 22.6], [0.15, 3.4, 4], 50), cm([0.7, 1.35, 21.6], [0.1, 4.9, 0], 50, at="the first team played", lag=0.1), cm([0.3, 1.35, 20.9], [0.05, 4.8, 0], 50, at="left him off", lag=0.2, ease="lin"), cm([0.15, 1.5, 19.6], [0.05, 4.0, 3], 50, t=8.4, ease="io")])})

# 4 his dad: a dressing room in green, his Ireland shirt swings onto the rail, he walks in; on "JJ's agent" his son joins him
B.append({"kicker": "Joe O'Cearuill · former defender", "headline": "Meet [his dad].", "scene": W3, "transition": "sweep", "accent": '#35c98a', "hold": 0.5,
  "world": room('#12704a', mood="room", shadow=5, bloom=0.7, room={"wall": '#dfe6e2', "spot": {"x": 0.4, "z": 3.0, "i": 6, "tx": 0.4}},
    shirts=[{"id": "ire", "kit": K_IRE, "name": "O'Cearuill", "num": "", "x": 0, "y": HY, "z": 0.36, "sway": 1.6, "fromAt": "He played", "fromLag": -0.3, "keys": [{"at": "He played", "lag": -0.3, "x": 0.3, "y": 1.3, "z": 4.4, "spin": 50, "rz": 20}, {"at": "He played", "lag": 0.25, "x": 0, "y": HY, "z": 0.36, "spin": 0, "rz": 0, "ease": "out"}]}],
    labels=[{"x": 0.02, "y": 0.98, "z": 0.7, "text": "Ireland", "sub": "INTERNATIONAL", "at": "Ireland", "lag": 0.05, "color": '#35c98a', "scale": 0.8}],
    actors=[pl('joe', JOE, yaw=[{"t": 0, "v": -90}, {"t": 1.15, "v": -90}, {"t": 1.5, "v": 2}], dust=False, pos=ps((0, 2.5, 1.0), (1.15, 0.82, 1.0, "lin")), acts=[{"at": "He played", "lag": 0.1, "a": "hips", "in": 0.3}], tag=tg("Joe", '#35c98a', at="Joe", lag=-0.1, scale=0.95)),
            pl('jj', JJ(K_MU), yaw=[{"at": "now he's", "lag": 0.0, "v": -90}, {"at": "now he's", "lag": 0.35, "v": -6}], fromAt="now he's", fromLag=-1.1, dust=False, pos=ps((("now he's", -1.1), 3.1, 0.95), (("now he's", 0.05), 1.54, 0.95, "lin")), tag=tg("JJ", '#ff5a66', at="JJ's agent", lag=0.0, scale=0.95))],
    cam=[cm([0.9, 1.5, 4.9], [0.75, 1.35, 0.6], 46), cm([0.5, 1.45, 4.5], [0.42, 1.3, 0.6], 46, at="He played", lag=0.1), cm([0.9, 1.45, 5.95], [0.78, 1.22, 0.6], 46, at="now he's", lag=-0.15), cm([0.85, 1.45, 5.7], [0.78, 1.22, 0.6], 46, t=7, ease="lin")])})

# 5 the request: father and son in front of the FIRST TEAM doors. The doors open on his planned debut... and they turn round and walk away
TUN = {"z0": 60, "z1": 84, "from": '#a5152a', "to": '#f2f3f6', "words": ["UNITED", "MADRID"]}
B.append({"kicker": "15 September 2026 · as reported", "headline": "So close to [a debut].", "scene": W3, "transition": "whip", "whipDir": -1, "accent": RED, "hold": 0.3,
  "world": stad(mood="tunnel", crowd=RD, shadow=9, shadowAt=[0, 1, 79], fill=2.6, bloom=0.9, tunnel={**TUN, "doors": {"label": "FIRST TEAM", "at": "the first team", "lag": -0.05, "open": [{"at": "one day before", "lag": 0.0, "v": 0}, {"at": "one day before", "lag": 0.9, "v": 1, "ease": "io"}]}},
    actors=[pl('jj', JJ(K_MU), yaw=[{"t": 0, "v": 0}, {"at": "they asked", "lag": -0.1, "v": 0}, {"at": "they asked", "lag": 0.4, "v": 180}], dust=False, pos=ps((0, 0.36, 79.2), (1.2, 0.36, 81.0, "lin"), (("they asked", 0.35), 0.36, 81.0), (("his registration", 1.0), 0.5, 76.4, "lin")), acts=[{"t": 1.3, "a": "lookUp", "in": 0.3, "hold": 2.2, "out": 0.4}]),
            pl('joe', JOE, yaw=[{"t": 0, "v": 0}, {"at": "they asked", "lag": -0.3, "v": 0}, {"at": "they asked", "lag": 0.2, "v": 180}], dust=False, pos=ps((0, -0.42, 79.4), (1.2, -0.42, 81.2, "lin"), (("they asked", 0.15), -0.42, 81.2), (("his registration", 1.0), -0.5, 76.0, "lin")), acts=[{"t": 1.3, "a": "hips", "in": 0.3, "hold": 2.4, "out": 0.4}])],
    glows=[{"at": "one day before", "lag": 0.55, "x": 0, "y": 1.2, "z": 83.4, "s": 2.2, "dur": 0.9, "c": [5, 4.2, 2.6]}],
    labels=[{"x": 0, "y": 0.28, "z": 79.6, "text": "16 September", "sub": "DUE TO BE IN THE SQUAD v BRIGHTON", "at": "could have made", "lag": 0.1, "untilAt": "they asked", "untilLag": 0.1, "color": GOLD_}, {"x": 0, "y": 0.42, "z": 75.2, "text": "Cancel his registration", "sub": "THE FAMILY'S REQUEST, AS REPORTED", "at": "cancel", "lag": 0.0, "color": '#ff5a66', "scale": 1.0}],
    cam=[cm([0.8, 1.6, 74.6], [0.0, 1.55, 84], 48), cm([0.3, 1.55, 75.4], [0.0, 1.75, 84], 48, at="the first team", lag=0.0), cm([0.1, 1.55, 76.0], [0.0, 1.75, 84], 48, at="they asked", lag=0.0, ease="lin"), cm([0.0, 1.6, 71.6], [0.0, 1.35, 80], 48, at="his registration", lag=0.9, ease="io"), cm([0.0, 1.6, 71.4], [0.0, 1.35, 80], 48, t=12, ease="lin")])})

# 6 RE-HOOK: the viral post. His 77 is hoisted under the roof like a retired shirt... then "satire" cuts the rope
B.append({"kicker": "A viral post on X", "headline": "Retire [the shirt]?", "scene": W3, "transition": "vhs", "vhsLabel": "WAIT...", "vhsDur": 1.0, "accent": GOLD_, "hold": 0.8,
  "card": [{"type": "stamp", "text": "SATIRE", "sub": "Flagged by readers on X", "at": "satire account", "lag": 0.0, "y": 1210, "size": 190, "color": '#ff4d5e', "rot": -0.06, "plate": 0.85, "clear": False}],
  "world": stad(mood=[{"t": 0, "m": "night"}, {"at": "his dad wanted", "lag": 0.0, "m": "nightgold", "dur": 0.5}, {"at": "satire account", "lag": 0.0, "m": "nightred", "dur": 0.2}], crowd=RD, shadow=12, jump=[{"t": 0, "v": 0.5}, {"at": "retire the shirt", "lag": 0, "v": 1.5}, {"at": "satire account", "lag": 0.0, "v": 0.15}], bloom=0.9, fill=1.5,
    shirts=[{"id": "ret", "kit": K_MU, "name": "Gabriel", "num": 77, "sway": 0.7, "keys": [{"t": 0, "x": 0, "y": 3.1, "z": 17, "s": 2.3, "spin": -14}, {"at": "his dad wanted", "lag": 0.0, "x": 0, "y": 3.3, "z": 17, "s": 2.3, "spin": 10, "ease": "lin"}, {"at": "retire the shirt", "lag": 0.9, "x": 0, "y": 6.6, "z": 15, "s": 2.9, "spin": 0, "ease": "io"}, {"at": "satire account", "lag": 0.0, "x": 0, "y": 6.75, "z": 15, "s": 2.9, "spin": 0, "ease": "lin"}, {"at": "satire account", "lag": 0.75, "x": 0.4, "y": -3.0, "z": 15, "s": 2.9, "spin": 50, "rz": 35, "ease": "in"}]}],
    glows=[{"at": "retire the shirt", "lag": 0.85, "x": 0, "y": 5.2, "z": 14.4, "s": 3.2, "dur": 1.2, "c": [3.4, 2.6, 1.0]}], fireworks=[{"at": "retire the shirt", "lag": 0.5 + 0.35 * i, "x": x, "y": y, "z": -14, "s": 1.0, "c": [2.4, 1.7, 0.5]} for i, (x, y) in enumerate(((-6, 15), (6, 17), (-3, 19)))],
    shakes=[{"at": "satire account", "lag": 0.0, "amp": 0.24, "dur": 0.5}],
    labels=[{"x": 0, "y": 0.9, "z": 18.5, "text": "Retire No. 77?", "sub": "THE CLAIM IN THE POST", "at": "retire the shirt", "lag": -0.1, "untilAt": "Three million", "untilLag": -0.1, "color": '#ffffff', "scale": 1.05}, {"x": 0, "y": 0.9, "z": 18.5, "text": "3 million views", "sub": "ON ONE POST", "at": "Three million", "lag": 0.0, "untilAt": "satire account", "untilLag": 0.0, "color": GOLD_, "scale": 1.25}],
    actors=[], cam=[cm([0.9, 1.5, 25.0], [0, 2.6, 17], 48), cm([0.5, 1.45, 25.4], [0, 2.8, 17], 48, at="his dad wanted", lag=0.0, ease="lin"), cm([0.1, 1.35, 26.0], [0, 4.1, 15], 52, at="retire the shirt", lag=0.9, ease="io"), cm([-0.3, 1.35, 25.2], [0, 4.1, 15], 52, at="satire account", lag=0.0, ease="lin"), cm([-0.3, 1.5, 26.0], [0, 2.7, 15], 52, at="satire account", lag=0.7, ease="io"), cm([-0.1, 1.5, 25.6], [0, 2.7, 15], 52, t=13, ease="lin")])})

# 7 the real twist: 26 days crossed off one by one, he turns 16, and the list would have been open to him
B.append({"kicker": "10 September to 6 October 2026", "headline": "[26 days] later...", "scene": W3, "transition": "whip", "accent": GOLD_, "hold": 0.3,
  "card": [{"type": "crossoff", "at": "Twenty-six days", "lag": -0.2, "y": 1470, "title": "Until he turned 16", "days": WAIT, "cols": 7, "cell": 92, "crossT": 0.25, "dur": 1.5, "caption": "{n} days", "clear": False, "hideAt": "From then on", "hideLag": -0.1}],
  "world": stad(mood="night", crowd=RD, shadow=11, jump=[{"t": 0, "v": 0.6}, {"at": "turned sixteen", "lag": 0.2, "v": 1.5}], bloom=0.85, fill=1.6,
    screen=SCR([{"at": "United could have", "lag": 0.0, "text": "16", "sub": "YEARS OLD"}, {"at": "added him", "lag": 0.0, "text": "JJ", "sub": "COULD BE ADDED", "color": '#4be08f'}], title="CHAMPIONS LEAGUE", sub="SQUAD LIST, FROM 6 OCTOBER", color='#1b3a8f', color2='#0c1c4d'),
    shakes=[{"at": "added him", "lag": 0.0, "amp": 0.16, "dur": 0.4}], confettiAt="turned sixteen", confettiC=[[2.2, 0.2, 0.3], [2, 2, 2], [2.2, 1.6, 0.3]], confettiZ=10,
    labels=[{"x": 0, "y": 2.2, "z": 14.6, "text": "Aged 15", "t": 0.3, "untilAt": "turned sixteen", "untilLag": 0.3, "color": '#ffffff', "scale": 0.9}, {"x": 0, "y": 2.2, "z": 14.6, "text": "Aged 16", "at": "turned sixteen", "lag": 0.3, "untilAt": "From then on", "untilLag": 0.0, "color": GOLD_, "scale": 1.15}],
    actors=[pl('jj', JJ(K_MU), yaw=[{"t": 0, "v": 12}, {"at": "From then on", "lag": -0.1, "v": 0}, {"at": "From then on", "lag": 0.4, "v": 180}], z=14.6, idle="hips", acts=[{"at": "turned sixteen", "lag": 0.2, "a": "arms", "in": 0.3, "hold": 0.9, "out": 0.4}, {"at": "added him", "lag": 0.1, "a": "slump", "in": 0.4}])],
    cam=[cm([0.8, 1.6, 20.9], [0.05, 1.32, 14.6], 50), cm([0.2, 1.55, 20.3], [0.0, 1.28, 14.6], 50, at="From then on", lag=-0.25, ease="lin"), cm([0.5, 1.35, 21.6], [0.1, 4.9, 0], 50, at="From then on", lag=0.45), cm([0.2, 1.35, 20.8], [0.05, 4.9, 0], 50, t=9.5, ease="lin")])})

# 8 New Year's Eve: he runs through the tunnel from the red end to the white end; the light takes him and he comes out in white, under fireworks
MZ = 60.0; RUN = lambda *e: ps((0, 0.0, 80.5), (("He's joining", -0.05), 0.0, 62.2, "lin"), (("He's joining", 2.9), 0.0, 51.5, "out"))
FW = [(-0.2, -7, 21, -20, [2.4, 1.8, 0.5]), (0.5, 6, 25, -24, [2.2, 2.2, 2.6]), (1.1, -2, 28, -22, [2.5, 1.5, 0.4]), (1.7, 8, 22, -20, [2.4, 2.4, 2.6]), (2.3, -8, 26, -24, [2.5, 1.7, 0.4]), (2.9, 3, 24, -18, [2.2, 2.2, 2.6]), (3.5, -4, 29, -24, [2.5, 1.6, 0.4]), (4.1, 7, 27, -22, [2.3, 2.3, 2.6])]
B.append({"kicker": "31 December 2026 · official", "headline": "JJ Gabriel joins [Real Madrid].", "scene": W3, "transition": "cut", "accent": GOLD_, "hold": 0.3,
  "world": stad(ADW, mood=[{"t": 0, "m": "tunnel"}, {"at": "He's joining", "lag": 0.5, "m": "nightgold", "dur": 0.6}], crowd=MD, shadow=9, fill=2.4, bloom=0.9, sat=1.0, jump=1.3, tunnel={**TUN},
    fireworks=[{"t": a, "x": x, "y": y, "z": z, "s": 1.5, "c": c} for a, x, y, z, c in FW], glows=[{"at": "He's joining", "lag": 0.0, "x": 0, "y": 1.2, "z": 62, "s": 3.4, "dur": 0.7, "c": [5, 4.7, 4]}],
    actors=[pl('jj', JJ(K_MU), yaw=180, dust=False, untilAt="He's joining", untilLag=0.02, pos=RUN()), pl('jjw', JJ(K_RM), yaw=180, fromAt="He's joining", fromLag=0.02, pos=RUN(), acts=[{"at": "Real Madrid", "lag": 0.1, "a": "arms", "in": 0.35}])],
    cam=[cm([0.5, 1.65, 4.6], [0, 1.25, -3], 50, on='jj', fixTgt=False), cm([0.1, 1.7, 4.3], [0, 1.5, -4], 50, at="He's joining", lag=-0.05, ease="lin", on='jjw'), cm([-0.5, 1.5, 4.9], [0, 3.1, -6], 52, t=6.0, on='jjw')])})

# 9 the question: a club official and his dad face each other, he stands between them, and the scales never settle
B.append({"kicker": "You decide", "headline": "Who got this [wrong]?", "scene": W3, "transition": "whip", "accent": GOLD_, "hold": 0.8,
  "card": [{"type": "scales", "at": "Man United", "lag": -0.15, "y": 1330, "arm": 270, "tilt": 0.13, "undecided": True, "left": {"name": "Man United", "value": 1, "color": REDU, "sub": "A"}, "right": {"name": "His dad", "value": 1, "color": '#169b62', "sub": "B"}, "clear": False}],
  "world": stad(mood="night", crowd={"left": RD, "right": MD}, shadow=10, jump=1.0, bloom=0.8, fill=1.7,
    actors=[pl('off', OFF, x=-1.0, z=18.8, yaw=52, acts=[{"at": "Man United", "lag": 0.0, "a": "shrug", "in": 0.3}]), pl('joe', JOE, x=1.0, z=18.8, yaw=-52, idle="hips", acts=[{"at": "or his dad", "lag": 0.0, "a": "shrug", "in": 0.3}]),
            pl('jjw', JJ(K_RM), x=0, z=16.2, yaw=0, idle="hips", lookYaw=[{"t": 0, "v": 0}, {"at": "Man United", "lag": 0.0, "v": 0}, {"at": "Man United", "lag": 0.35, "v": -34}, {"at": "or his dad", "lag": 0.0, "v": -34}, {"at": "or his dad", "lag": 0.4, "v": 34}])],
    cam=[cm([0.5, 1.5, 25.9], [0, 0.95, 19], 48), cm([0.15, 1.5, 25.6], [0, 0.72, 19], 48, at="Man United", lag=0.1), cm([0, 1.5, 25.2], [0, 0.7, 19], 48, t=8, ease="lin")])})

save(V_, B, VO, "JJ Gabriel: Man United to Real Madrid", accent=RED, hook="breaks", new_build="3D transfer story: a dressing room with shirts of real cloth that fall off the peg, a tunnel from United to Madrid with doors that open, a shirt hoisted like a retired one, a stadium screen, adults in suits, scales that never settle, fireworks",
     music={"style": "story", "levels": [3, 2, 3, 2, 2, 4, 2, 4, 3]}, outroDur=2.4)
