# Builds videos/raphinha-messi/spec.json (run from the repo root). Raphinha v Messi's 50: a goal race up a mountain, in real 3D (scene "world3d").
# Every number comes from ESPN's match feed (data/fetch.py -> raphinha.json, messi.json; data/history.py -> history.json) as of 30 Dec 2026,
# and the simulation (data/sim.py, 10,000 runs, seed 5026 -> odds.json). A wrong number stops the build.
import json
import math
import sys
sys.path.insert(0, 'engine')
from lib import *

F = 'videos/raphinha-messi/'
D = F + 'data/'
V_, VO = start(F)
R = json.load(open(D + 'raphinha.json')); M = json.load(open(D + 'messi.json')); O = json.load(open(D + 'odds.json')); H = json.load(open(D + 'history.json'))
R = R if isinstance(R, list) else R['games']; M = M if isinstance(M, list) else M['games']


def cum(games):
    out, n = [], 0
    for g in games:
        n += len(g['goals']); out.append(n)
    return out


RC, MC = cum(R), cum(M)
# --- every number the voice says
assert len(R) == 18 and len(M) == 38 and RC[-1] == 24 and MC[17] == 19 and RC[-1] - MC[17] == 5 and 'five goals ahead' in VO[0]
assert MC[-1] == 50 and 'Fifty league goals' in VO[1] and "Messi's on nineteen" in VO[3] and 'twenty-four' in VO[3]
rs = sum(g['app'].get('shots') or 0 for g in R if g.get('app')); ms = sum(g['app'].get('shots') or 0 for g in M if g.get('app'))
assert (rs, ms) == (57, 194) and round(rs / 24, 1) == 2.4 and round(ms / 50, 1) == 3.9 and 'almost four' in VO[4] and 'two point four' in VO[4]
assert MC[-1] - MC[17] == 31 and 38 - 18 == 20 and 'last twenty games' in VO[6] and 'thirty-one' in VO[6]
assert 51 - RC[-1] == 27 and 'twenty-seven more' in VO[7] and 'twenty games' in VO[7]
A, Bs, C = O['A'], O['B'], O['C']; assert O['meta']['n'] == 10000 and round(A['beat']) == 51 and round(Bs['beat']) == 1 and C['beat'] == 0 and max(map(int, C['hist'])) == 46
assert 'ten thousand times' in VO[8] and 'fifty-one percent' in VO[8] and 'One percent' in VO[9] and 'Zero' in VO[9]
assert abs(A['conv'] - 24 / 57) < 1e-3 and abs(Bs['conv'] - 50 / 194) < 1e-3
esp = M[36]; assert 'Espanyol' in esp['opp'] and len(esp['goals']) == 4 and MC[36] == 50 and MC[35] == 46 and 'scored four against, to reach fifty' in VO[10]
assert VO[12] == 'Follow for more.' and len(VO) == 13

GOLD_, ICE = '#ffd34d', '#8fd0ff'
W3 = {"type": "world3d"}
STEP, TOP = 2.1, 50
pX = lambda s: 6.5 * math.sin(s * 0.2) * min(1, max(0, s / 6)) ** 2 * (3 - 2 * min(1, max(0, s / 6))) * (1 - (lambda k: k * k * (3 - 2 * k))(min(1, max(0, (s - 43) / 7))))
pY = lambda s: 0.7 * min(s, 51.2) + 0.006 * min(s, 51.2) ** 2
YT, MY, MZ = pY(52) - 0.1, pY(52) + 0.75, -STEP * 54      # summit ground, the monument's base, its depth
LEFT = [-0.5, 0.5, -0.55]                                   # sun ahead of the climbers: it lights their faces when the camera looks back down


def raph(goals=24, side=-0.8, **k):
    return {"who": "raphinha", "goals": goals, "side": side, **k}


def messi(goals=19, side=0.8, **k):
    return {"who": "messi", "ghost": True, "goals": goals, "side": side, **k}


def rail(who, pos, tgt, t=0, **k):
    """A camera on the trail: [metres right, metres up, steps ahead] of a runner or a fixed step."""
    return {"t": t, "rail": who, "pos": pos, "tgt": tgt, **k}


def smooth_run(c, t0, t1, a, b, start=0):
    """Real cumulative goals (games a..b of list c) as a smooth climb between t0 and t1: the pace changes with his real scoring, but he never stops dead."""
    n = b - a + 1; raw = [start] + [c[i] for i in range(a - 1, b)]; m = len(raw)
    ks = []
    for i in range(0, 41):
        u = i / 40 * (m - 1); w = [(math.exp(-((u - j) / 1.5) ** 2), v) for j, v in enumerate(raw)]; g = sum(x * v for x, v in w) / sum(x for x, _ in w)
        lin = start + (raw[-1] - start) * i / 40; e = min(1, min(i, 40 - i) / 6); g = lin * (1 - e) + (0.6 * g + 0.4 * lin) * e
        ks.append([t0 + (t1 - t0) * i / 40, g])
    for i in range(1, 41):
        ks[i][1] = max(ks[i][1], ks[i - 1][1] + 0.02)
    ks[-1][1] = raw[-1]
    return [{"t": round(t, 3), "g": round(g, 3), "ease": "lin"} for t, g in ks]


def count(c, t0, t1, a, b, start=0):
    """The number over his head: the real total after each game."""
    n = b - a + 1
    return [{"t": 0 if t0 >= 0 else t0, "g": start}] + [{"t": round(t0 + (t1 - t0) * (i + 1) / n, 3), "g": c[a - 1 + i]} for i in range(n)]


RUNR = {"num": "11", "color": GOLD_}; RUNM = {"num": "10", "color": ICE}
hd = lambda who, num=None, **k: {"text": who, **({"num": num} if num else {}), **k}
B = []

# 1. HOOK: his shot smashes the giant golden 50, and Messi's ghost is standing behind it
B.append({"headline": "Raphinha is [5 ahead] of Messi's 50-goal season.", "hookWords": True, "kicker": "", "scene": W3,
          "world": {"mood": "gold", "sun": [0.75, 0.5, 0.6], "shadow": 15, "fans": False, "bloom": 0.8,
                    "actors": [{"who": "raphinha", "pos": [{"t": -1, "x": 0.35, "y": YT, "z": MZ + 15.0}, {"t": 0.1, "x": 0.02, "y": YT, "z": MZ + 11.6, "ease": "lin"}, {"t": 0.7, "x": -0.05, "y": YT, "z": MZ + 10.9, "ease": "out"}], "yaw": 176,
                                "acts": [{"t": 0.1, "a": "kick"}, {"t": 1.3, "a": "arms", "in": 0.35}], "tag": hd("Raphinha", "+5", at="five goals", lag=-0.1)},
                               {"who": "messi", "ghost": True, "pos": [{"t": 0, "x": 0.9, "y": MY, "z": MZ + 0.2}], "yaw": 6, "idle": "hips", "fade": [{"t": 1.25, "v": 0}, {"at": "Messi's", "lag": 0.25, "v": 1}],
                                "brow": -9, "tag": hd("Messi, 2011–12", at="Messi's", lag=0.1)}],
                    "ball": [{"t": -0.2, "x": 0.0, "y": YT + 0.13, "z": MZ + 10.5}, {"t": 0.1, "x": -0.08, "y": YT + 0.13, "z": MZ + 10.5, "ease": "lin"}, {"t": 0.46, "x": 0.4, "y": MY + 2.6, "z": MZ + 0.6, "ease": "lin"}], "ballT1": 0.5,
                    "smash": {"t": 0.46, "hit": [0.4, 2.6], "rate": [{"t": 0.32, "r": 0.2}, {"t": 1.5, "r": 0.75}]}, "shakes": [{"t": 0.46, "amp": 0.35, "dur": 0.8}],
                    "cam": [{"t": 0, "pos": [1.25, YT + 0.95, MZ + 17.2], "tgt": [0.0, YT + 4.7, MZ], "fov": 51}, {"t": 0.5, "pos": [1.3, YT + 0.95, MZ + 16.6], "tgt": [0.0, YT + 4.7, MZ], "fov": 51, "ease": "lin"},
                            {"at": "Messi's", "lag": 0.5, "pos": [1.7, YT + 1.8, MZ + 7.4], "tgt": [0.8, MY + 1.35, MZ], "fov": 44}, {"t": 3.8, "pos": [1.5, YT + 1.9, MZ + 5.6], "tgt": [0.85, MY + 1.4, MZ], "fov": 42, "ease": "lin"}]}})

# 2. THE RECORD: the smash rewinds, the 50 stands again; the calendar runs from 2012 to today
B.append({"headline": "The record: [50 league goals] in one season.", "transition": "sweep",
          "card": [{"type": "calendar", "y": 1430, "shiftX": 225, "w": 440, "h": 440, "from": 2012, "to": 2026, "start": 0.1, "dur": 1.5, "title": "Since", "color": "#a50044", "caption": "STILL THE RECORD", "captionPill": True, "at": "Nobody", "lag": -0.25}],
          "world": {"mood": "gold", "sun": [0.75, 0.5, 0.6], "shadow": 15, "fans": False, "bloom": 0.8,
                    "actors": [{"who": "messi", "ghost": True, "pos": [{"t": 0, "x": -1.75, "y": YT, "z": MZ + 7.2}], "yaw": 14, "acts": [{"at": "Fifty", "lag": 0.5, "a": "arms", "in": 0.5}], "tag": hd("Messi, 2011–12")}],
                    "smash": {"t": 0, "hit": [0.4, 2.6], "tau0": 2.5, "rate": [{"t": 0, "r": -2.1}]}, "shakes": [{"t": 1.2, "amp": 0.16, "dur": 0.4}],
                    "cam": [{"t": 0, "pos": [2.2, YT + 0.9, MZ + 18.0], "tgt": [0.0, YT + 4.0, MZ], "fov": 50}, {"t": 6.2, "pos": [-1.2, YT + 0.8, MZ + 16.8], "tgt": [0.1, YT + 4.0, MZ], "fov": 50, "ease": "lin"}]}})

# 3. THE RACE: boxes grow into a mountain, the 50 steps drop in, and the camera dives to the start line
B.append({"headline": "The race: [one step] for every goal.", "transition": "sweep",
          "world": {"mood": "gold", "shadow": 44, "form": [{"t": -0.35, "v": 0.1}, {"at": "Same club", "lag": 0.75, "v": 1, "ease": "lin"}],
                    "actors": [raph([{"t": 0, "g": -0.5}, {"at": "One step", "lag": 0.2, "g": -0.5}, {"at": "every goal", "lag": 0.5, "g": 2.2, "ease": "in"}, {"t": 4.6, "g": 4.0, "ease": "lin"}], acts=[{"at": "Same club", "lag": 0.1, "a": "set", "in": 0.35, "hold": 0.75, "out": 0.3}], tag=hd("Raphinha", at="One step")),
                               messi([{"t": 0, "g": -0.5}, {"at": "One step", "lag": 0.2, "g": -0.5}, {"at": "every goal", "lag": 0.5, "g": 2.4, "ease": "in"}, {"t": 4.6, "g": 4.4, "ease": "lin"}], acts=[{"at": "Same club", "lag": 0.1, "a": "set", "in": 0.35, "hold": 0.75, "out": 0.3}], tag=hd("Messi", at="One step", lag=0.12))],
                    "cam": [{"t": 0, "pos": [15, 15, 27], "tgt": [0, 15, -60], "fov": 54}, {"at": "Same club", "lag": 0.1, "pos": [7, 9, 19], "tgt": [0, 12, -50], "fov": 54, "ease": "lin"}, {"at": "One step", "lag": 0.25, "pos": [0.5, 1.7, 7.2], "tgt": [0, 3.1, -10], "fov": 52}, {"t": 4.6, "pos": [0.4, 2.2, 4.4], "tgt": [0.4, 4.4, -12], "fov": 52, "ease": "lin"}]}})

# 4. AFTER 18 GAMES: Messi's real climb to 19, then Raphinha goes past him to 24
tM, tR = 1.8, 1.75   # Messi reaches 19 on the word "nineteen" (timed to the final voice)
B.append({"headline": "After [18 games]…",
          "card": [{"type": "race", "id": "race", "y": 1690, "delay": 0, "max": 50, "total": 38, "label": "RECORD: 50", "games": [{"t": 0, "g": 1}] + [{"t": round(0.1 + tM * (i + 1) / 18, 3), "g": i + 1} for i in range(18)],
                    "runners": [{**RUNM, "keys": count(MC, 0.1, tM, 1, 18)}, {**RUNR, "keys": count(RC, 0.1, tM, 1, 18)}]}],
          "world": {"mood": "gold", "sun": LEFT, "shadow": 13, "actors": [messi(smooth_run(MC, 0.0, tM + 0.35, 1, 18), 0.0, tag=hd("Messi", count=count(MC, 0.1, tM, 1, 18)), acts=[{"t": tM + 0.45, "a": "tired", "in": 0.3}])],
                    "cam": [rail("messi", [0.7, 2.0, 2.6], [0, 1.15, -0.6], fov=50), rail("messi", [-0.5, 1.6, 2.1], [0, 1.2, -0.6], t=3.2, fov=48, ease="lin")]},
          "shots": [{"at": "Raphinha's", "lag": -0.12, "headline": "After 18 games: [24] v 19.", "transition": "whip", "scene": W3,
                     "world": {"mood": "gold", "shadow": 13, "actors": [messi(19, 0.95, acts=[{"t": -1, "a": "tired"}], tag=hd("Messi", "19")), raph([{"t": 0, "g": 13.5}, {"at": "twenty-four", "lag": 0.35, "g": 24, "ease": "out"}], -0.85, acts=[{"at": "twenty-four", "lag": 0.4, "a": "arms", "in": 0.3}], tag=hd("Raphinha", count=[{"t": 0, "g": 15}, {"t": 0.3, "g": 18}, {"t": 0.55, "g": 19}, {"t": 0.75, "g": 21}, {"t": 0.95, "g": 22}, {"at": "twenty-four", "lag": 0.1, "g": 24}]))],
                               "cam": [rail("raphinha", [1.5, 2.2, -2.4], [0.45, 1.6, 2.5], fov=54), rail("raphinha", [1.1, 1.5, -1.9], [0.45, 1.75, 2.5], t=2.2, fov=52, ease="lin")]}}]})

# 5. SHOTS PER GOAL: the finish, then 3.9 against 2.4
end = [2.55, 1.95, -0.95]
play = lambda dt=0, tag=hd("Raphinha"): {"actors": [
    {"who": "raphinha", "pos": [{"t": -0.6 - dt, "x": -6.4, "z": 23.5}, {"t": 0.95 - dt, "x": -3.0, "z": 16.0, "ease": "lin"}, {"t": 1.6 - dt, "x": -2.4, "z": 14.6, "ease": "out"}, {"t": 2.2 - dt, "x": -2.2, "z": 14.0}, {"t": 6.5 - dt, "x": 0.9, "z": 7.2, "ease": "lin"}],
     "acts": [{"t": 0.95 - dt, "a": "kick"}, {"t": 2.1 - dt, "a": "arms", "in": 0.3}], "tag": tag},
    {"who": "keeper", "pos": [{"t": -1 - dt, "x": 0.3, "y": 0, "z": 0.7}, {"t": 1.12 - dt, "x": 0.1, "y": 0, "z": 0.8}, {"t": 1.7 - dt, "x": -1.7, "y": 0.35, "z": 0.7, "ease": "out"}, {"t": 2.0 - dt, "x": -1.9, "y": 0.12, "z": 0.7, "ease": "in"}], "yaw": 0, "roll": [{"t": 1.12 - dt, "v": 0}, {"t": 1.7 - dt, "v": 78, "ease": "out"}], "acts": [{"t": 1.12 - dt, "a": "dive"}]},
    {"who": "def1", "pos": [{"t": -1 - dt, "x": 1.6, "z": 8.0}, {"t": 0.95 - dt, "x": -1.2, "z": 12.3, "ease": "lin"}, {"t": 1.8 - dt, "x": -0.6, "z": 12.9}, {"t": 4 - dt, "x": -4.6, "z": 12.5}], "yaw": [{"t": 1.8 - dt, "v": -35}, {"t": 2.4 - dt, "v": 160}]},
    {"who": "def2", "pos": [{"t": -1 - dt, "x": -2.9, "z": 4.2}, {"t": 1.0 - dt, "x": -2.3, "z": 6.6, "ease": "lin"}, {"t": 1.5 - dt, "x": -2.2, "z": 6.8}], "yaw": [{"t": 0 - dt, "v": -10}, {"t": 2 - dt, "v": 60}], "acts": [{"t": 2.0 - dt, "a": "slump"}]}],
    "ball": [{"t": -0.6 - dt, "x": -6.2, "y": 0.13, "z": 22.6}, {"t": 0.95 - dt, "x": -2.86, "y": 0.13, "z": 15.2, "ease": "lin"}, {"t": 1.55 - dt, "x": end[0], "y": end[1], "z": end[2], "ease": "lin"}, {"t": 2.1 - dt, "x": 2.4, "y": 0.13, "z": -1.3, "ease": "in"}], "netT": 1.53 - dt, "ballHit": [end[0], end[1]]}
B.append({"headline": "And he needs [fewer shots].", "transition": "sweep",
          "world": {"set": "stadium", "shadow": 17, "jump": [{"t": 1.4, "v": 0.45}, {"t": 1.7, "v": 1.5}], "shadowAt": [-1.5, 0, 10], "shakes": [{"t": 1.53, "amp": 0.12}], **play(),
                    "cam": [{"t": 0, "pos": [-6.9, 1.25, 25.6], "tgt": [-2.6, 1.5, 8.0], "fov": 48}, {"t": 0.95, "pos": [-4.9, 1.2, 20.6], "tgt": [-1.0, 1.5, 2.0], "fov": 46, "ease": "lin"}, {"t": 2.2, "pos": [-3.3, 1.5, 17.8], "tgt": [0.6, 1.6, -1.0], "fov": 40}]},
          "shots": [{"at": "Messi took", "lag": -0.1, "headline": "Shots needed [per goal]", "transition": "whip", "scene": W3,
                     "card": [{"type": "xg", "y": 1590, "delay": 0, "max": 3.9, "decimals": 1, "gap": 470, "pills": True, "dur": 0.7, "items": [{"label": "Messi, 2011–12", "value": 3.9, "color": "#4f9be8", "textColor": ICE, "at": "almost four", "lag": -0.25}, {"label": "Raphinha, this season", "value": 2.4, "color": "#d9a21b", "textColor": GOLD_, "at": "two point four", "lag": -0.25}]}],
                     "world": {"set": "stadium", "shadow": 13, "jump": 1.6, "shadowAt": [0, 0, 9], "confettiT": 0, **play(2.35, None),
                               "cam": [{"t": 0, "pos": [2.0, 1.5, 5.9], "tgt": [-1.7, 0.05, 13.0], "fov": 48}, {"t": 4.2, "pos": [3.0, 1.6, 0.6], "tgt": [0.5, 0.0, 7.6], "fov": 48, "ease": "lin"}]}}]})

# 6. RE-HOOK: the weather turns, and the ghost's eyes light up
B.append({"headline": "But the ghost is about to [speed up].", "transition": "shatter",
          "world": {"mood": [{"t": 0, "m": "gold"}, {"at": "problem", "lag": 0.5, "m": "storm", "dur": 1.1}], "sun": LEFT, "shadow": 12, "jump": [{"t": 0.4, "v": 0.6}, {"t": 1.4, "v": 0.08}], "snow": [{"at": "problem", "v": 0}, {"t": 3, "v": 0.7}], "wind": 7,
                    "lightning": [{"at": "problem", "lag": 0.15}, {"at": "speed up", "lag": 0.05, "amp": 1.3}],
                    "actors": [raph(24, -0.75, yaw=[{"t": 0, "v": 180}], acts=[{"at": "problem", "lag": -0.15, "a": "lookBack", "in": 0.35}], ), messi(19, 0.55, acts=[{"at": "Messi's", "lag": -0.1, "a": "set", "in": 0.6}], eyes=[{"at": "Messi's", "lag": 0.1, "v": 0}, {"at": "speed up", "lag": 0.1, "v": 1.0}], tag=hd("Messi", "19", t1=2.0))],
                    "cam": [rail("raphinha", [0.55, 1.75, 1.5], [0.12, 1.12, -0.8], fov=48), rail("raphinha", [0.6, 1.7, 1.25], [0.2, 1.1, -0.9], t=None, at="Messi's", lag=-0.1, fov=47, ease="lin"), rail(19, [0.75, 1.35, 1.35], [0.5, 1.12, -0.3], t=None, at="speed up", lag=0.45, fov=40)]}})

# 7. THE GHOST RUNS: his real last 20 games, 19 to 50
t7 = 2.0   # ...and 50 as the voice says "thirty-one"
B.append({"headline": "Messi's [last 20 games].",
          "card": [{"type": "race", "id": "race2", "y": 1690, "delay": 0, "max": 50, "total": 38, "label": "RECORD: 50", "games": count(list(range(1, 39)), 0.1, t7, 19, 38, 18), "runners": [{**RUNR, "keys": [{"t": 0, "g": 24}]}, {**RUNM, "keys": count(MC, 0.1, t7, 19, 38, 19)}]},
                   {"type": "big", "at": "thirty-one", "lag": -0.35, "from": 0, "value": 31, "prefix": "+", "countDur": 0.5, "label": "Messi, last 20 games of 2011–12", "labelPill": True, "y": 1330, "size": 210}],
          "world": {"mood": "storm", "sun": [0.4, 0.45, 0.8], "shadow": 13, "snow": 0.9, "wind": 11, "jump": 0.1, "blur": 1.5, "lightning": [{"t": 1.2, "amp": 0.8}, {"t": t7 + 0.1, "amp": 1.2}], "shakes": [{"t": 0.45, "amp": 0.14, "dur": 0.5}],
                    "actors": [raph(24, -1.1, acts=[{"t": -1, "a": "lookBack", "out": 0.3, "hold": 1.3}] ), messi(smooth_run(MC, 0.0, t7 + 0.25, 19, 38, 19), 0.45, eyes=1, acts=[{"t": t7 + 0.25, "a": "arms", "in": 0.25}], tag=hd("Messi", count=count(MC, 0.1, t7, 19, 38, 19)))],
                    "cam": [rail("messi", [0.8, 1.9, -1.7], [0.1, 1.2, 3.0], fov=58), rail("messi", [-0.6, 1.5, -1.8], [0.1, 1.4, 3.0], t=1.3, fov=66), rail("messi", [0.8, 1.1, -2.5], [0.1, 2.3, 3.0], t=t7 + 0.6, fov=54)]}})

# 8. THE GAP: 27 steps light up one by one, all the way to the top
B.append({"headline": "He needs [27 more] in 20 games.", "transition": "vhs", "vhsLabel": "BACK TO GAME 18", "vhsDur": 0.7,
          "card": [{"type": "race", "id": "race3", "y": 1690, "delay": 0, "max": 50, "total": 38, "label": "RECORD: 50", "games": [{"t": 0, "g": 18}], "runners": [{**RUNR, "keys": [{"t": 0, "g": 24}]}], "gap": {"from": 24, "to": 50, "label": "20 GAMES LEFT", "at": "In twenty", "dur": 0.7}}],
          "world": {"mood": "dusk", "sun": [0.5, 0.4, 0.75], "shadow": 20, "jump": 0.7, "lightPath": {"at": "needs", "lag": 0.05, "from": 25, "to": 50, "dur": 1.7},
                    "actors": [raph(24, -0.5, acts=[{"t": 0, "a": "lookUp", "in": 0.4}], tag=hd("Raphinha needs", "27", at="twenty-seven", lag=-0.05))],
                    "cam": [rail(24, [0.75, 1.0, -1.9], [-0.2, 2.1, 3.0], fov=52), rail(24, [0.6, 1.5, -2.6], [0.0, 3.0, 8.0], t=1.6, fov=52), rail(24, [0.6, 5.6, -5.0], [0.3, 1.6, 9.0], t=3.9, fov=54, ease="lin")]}})

# 9. 10,000 RAPHINHAS (simulated): each one stops on the total he finishes that run with
sw = lambda S, **k: {"hist": S['hist'], "from": 24, "max": 64, **k}
SIMA = hud("Raphinha's last 20 games", at="We simulated", lag=0.0, dur=1.4, countT=0.3, runs=10000, plate=True)
B.append({"headline": "[10,000] simulated seasons.", "transition": "sweep",
          "card": [{**SIMA, "id": "simA"}],
          "world": {"mood": "gold", "sun": [0.35, 0.42, 0.8], "shadow": 30, "fans": False, "swarm": sw(A, t=-0.5, dur=5.3), "actors": [], "blur": 1.3,
                    "cam": [rail(19, [2.6, 2.4, -1.5], [0.3, 1.6, 5.0], fov=56), rail(28, [3.0, 7.0, -5.0], [0, 0.8, 7.0], t=2.2, fov=56, ease="lin")]},
          "shots": [{"at": "If he keeps", "lag": -0.1, "headline": "If he keeps [finishing like this]…", "transition": "whip", "scene": W3,
                     "card": [{"type": "simhud", "plate": True, "delay": 0, "dur": 0, "clear": False, "sub": "Raphinha's last 20 games"},
                              {"type": "big", "at": "fifty-one", "lag": -0.3, "value": 51, "suffix": "%", "countDur": 0.6, "label": "of runs beat 50 (simulated)", "labelPill": True, "y": 1420, "size": 240}],
                     "world": {"mood": "gold", "sun": [0.35, 0.42, 0.8], "shadow": 30, "fans": False, "swarm": sw(A, at="We simulated", lag=-0.5, dur=5.3), "actors": [], "bloom": 1.1,
                               "cam": [rail(44, [8.0, 11.0, -5.5], [0, 0.5, 3.0], fov=54), rail(47, [-2.5, 14.5, -6.0], [0.0, 0.5, 5.2], t=3.6, fov=54, ease="lin")]}}]})

# 10. THE CATCH: Messi's finishing (1%), then his own last four seasons (0%), and the trail breaks away
ODO = {"type": "odometer", "id": "odo", "y": 1375, "delay": 0, "digits": 2, "scale": 0.92, "from": 51, "label": "% of runs beat 50 · simulated", "dur": 0.7}
B.append({"headline": "If he finishes like [Messi did]…",
          "card": [{"type": "simhud", "plate": True, "delay": 0, "dur": 0, "clear": False, "sub": "Raphinha's last 20 games"}, {**ODO, "from": 51, "steps": [{"value": 51, "t": 0}, {"at": "One percent", "lag": -0.15, "value": 1}]}],
          "transition": "sweep",
          "world": {"mood": "cold", "sun": [0.4, 0.4, 0.75], "shadow": 30, "fans": False, "snow": 0.5, "wind": 5, "swarm": sw(Bs, t=-2.2, dur=4.6), "actors": [],
                    "cam": [rail(38, [-8.0, 10.5, -6.0], [0, 0.4, 5.0], fov=54), rail(42, [-5.0, 9.0, -6.5], [0.2, 0.0, 6.0], t=3.1, fov=54, ease="lin")]},
          "shots": [{"at": "And like his own", "lag": -0.1, "headline": "Like his own [last four seasons]…", "scene": W3, "transition": "shatter",
                     "card": [{"type": "simhud", "plate": True, "delay": 0, "dur": 0, "clear": False, "sub": "Raphinha's last 20 games"}, {**ODO, "id": "odo2", "from": 1, "steps": [{"value": 1, "t": 0}, {"at": "Zero", "lag": -0.2, "value": 0}], "dur": 0.4}],
                     "world": {"mood": "storm", "sun": [0.4, 0.45, 0.75], "shadow": 22, "fans": False, "snow": 0.9, "wind": 9, "swarm": sw(C, t=-6, dur=4.2), "actors": [], "lightning": [{"at": "Zero", "lag": -0.1, "amp": 1.2}],
                               "collapse": {"at": "last four", "lag": -0.2, "from": 38, "to": 50}, "shakes": [{"at": "last four", "lag": -0.2, "amp": 0.16, "dur": 1.6}],
                               "cam": [rail(38, [7.0, 8.5, -5.5], [0, 0.6, 4.0], fov=54), rail(40, [5.0, 7.0, -5.5], [0, 0.2, 4.5], t=2.6, fov=52, ease="lin")]}}]})

# 11. NEXT: Espanyol, the club he scored four against to reach 50 (four echoes of the ghost, one for each goal)
ESP = {"kit": {"shirt": "#f4f6fb", "stripes": ["#f4f6fb", "#1f6fc4"], "shorts": "#1f6fc4", "socks": "#f4f6fb", "text": "#0b1d3a", "trim": "#0b1d3a", "sleeve": "#1f6fc4"}}
spots = [(-1.95, 12.6, 2.7, 1.9), (-0.68, 11.4, -2.7, 0.6), (0.68, 11.9, -2.5, 1.95), (1.98, 12.8, 2.2, 0.5)]
B.append({"headline": "Next: [Espanyol] away, 2 January.", "transition": "sweep",
          "world": {"set": "stadium", "shadow": 18, "shadowAt": [0, 0, 11], "jump": 0.5, "actors": [
              raph(None, 0, pos=[{"t": -0.5, "x": 0.9, "z": 23}, {"t": 2.6, "x": 0.4, "z": 13.5, "ease": "lin"}], tag=hd("Raphinha", "24")),
              {"id": "e1", "who": "def1", "look": ESP, "pos": [{"t": -0.5, "x": -2.6, "z": 8}, {"t": 2.6, "x": -1.5, "z": 10.4, "ease": "lin"}], "yaw": 20}, {"id": "e2", "who": "def2", "look": ESP, "pos": [{"t": -0.5, "x": 3.2, "z": 7}, {"t": 2.6, "x": 2.2, "z": 9.4, "ease": "lin"}], "yaw": -15}, {"id": "ek", "who": "keeper", "pos": [{"t": 0, "x": 0.1, "z": 0.8}], "yaw": 0, "acts": [{"t": -1, "a": "tired"}]}],
              "ball": [{"t": -0.5, "x": 1.15, "y": 0.13, "z": 22}, {"t": 2.6, "x": 0.6, "y": 0.13, "z": 12.6, "ease": "lin"}],
              "cam": [{"t": 0, "pos": [3.0, 1.5, 28.5], "tgt": [0.2, 1.6, 8], "fov": 48}, {"t": 2.2, "pos": [2.2, 1.45, 22.4], "tgt": [0.0, 1.6, 4], "fov": 48, "ease": "lin"}]},
          "shots": [{"at": "The club", "lag": -0.1, "scene": W3, "transition": "whip", "headline": "Messi scored [4] against them to reach 50.",
                     "world": {"set": "stadium", "shadow": 18, "shadowAt": [0, 0, 11], "jump": 1.3, "actors": [], "balls": [], "nets": [],
                               "cam": [{"t": 0, "pos": [0.8, 2.3, 24.6], "tgt": [0, 1.6, 6], "fov": 50}, {"t": 2.6, "pos": [0.0, 2.0, 22.6], "tgt": [0, 1.5, 4], "fov": 50, "ease": "lin"}]}}]})
w11 = B[-1]["shots"][0]["world"]
for i, (x, z, ex, ey) in enumerate(spots):
    t0 = 0.45 + i * 0.38                                  # one strike every 0.38 s, the fourth in on "fifty", on "scored four against"
    w11["actors"].append({"id": f"echo{i}", "who": "messi", "ghost": True, "ph": i * 1.7, "pos": [{"t": t0 - 1.4, "x": x * 1.25, "z": z + 6.5}, {"t": t0, "x": x, "z": z, "ease": "lin"}, {"t": t0 + 0.5, "x": x * 0.96, "z": z - 0.9, "ease": "out"}], "yaw": math.degrees(math.atan2(ex - x, -(z + 1))),
                          "acts": [{"t": t0, "a": "kick"}, {"t": t0 + 0.75, "a": "arms", "in": 0.3}], "tag": hd("", str(47 + i), t=t0 + 0.32, scale=0.85)})
    w11["balls"].append([{"t": t0, "x": x - 0.1, "y": 0.13, "z": z - 0.75}, {"t": t0 + 0.38, "x": ex, "y": ey, "z": -1.2, "ease": "lin"}, {"t": t0 + 0.75, "x": ex * 0.95, "y": 0.13, "z": -1.4, "ease": "in"}])
    w11["nets"].append({"t": t0 + 0.37, "hit": [ex, ey]})
w11["actors"] += [{"id": "ek", "who": "keeper", "pos": [{"t": 0.55, "x": 0.2, "y": 0, "z": 0.8}, {"t": 1.0, "x": -1.3, "y": 0.35, "z": 0.7, "ease": "out"}, {"t": 1.35, "x": -1.5, "y": 0.12, "z": 0.7}], "yaw": 0, "roll": [{"t": 0.55, "v": 0}, {"t": 1.0, "v": 75, "ease": "out"}], "acts": [{"t": 0.55, "a": "dive"}]},
                  {"id": "e1", "who": "def1", "look": ESP, "pos": [{"t": 0, "x": -3.6, "z": 6.5}, {"t": 2.0, "x": -3.9, "z": 8.6, "ease": "lin"}, {"t": 2.6, "x": -3.9, "z": 8.8}], "yaw": 10, "acts": [{"t": 2.4, "a": "slump"}]},
                  {"id": "e2", "who": "def2", "look": ESP, "pos": [{"t": 0, "x": 3.8, "z": 6.0}, {"t": 1.6, "x": 4.0, "z": 8.0, "ease": "lin"}, {"t": 2.2, "x": 4.0, "z": 8.3}], "yaw": -12, "acts": [{"t": 2.2, "a": "slump"}]}]

# 12. THE QUESTION: the two of them on step 24, and a number to guess
B.append({"headline": "How many does he [finish on]?", "transition": "sweep",
          "card": [{"type": "dial", "y": 1400, "at": "number", "lag": -0.1, "from": 34, "to": 64, "record": 50, "title": "Comment your number", "stops": [47, 52, 44, 55, 50, 58, 49]}],
          "world": {"mood": "dusk", "sun": [0.5, 0.35, 0.8], "shadow": 13, "jump": 0.8, "lightPath": {"t": -3, "from": 25, "to": 50, "dur": 0.1},
                    "actors": [raph(24, -0.62, yaw=180, lookYaw=[{"t": 0.3, "v": 0}, {"t": 0.8, "v": -48}, {"t": 2.0, "v": -48}, {"t": 2.6, "v": 0}], acts=[{"t": 2.0, "a": "lookUp", "in": 0.5}], tag=hd("Raphinha", "24")),
                               messi(24, 0.62, yaw=180, lookYaw=[{"t": 0.5, "v": 0}, {"t": 1.0, "v": 46}, {"t": 2.2, "v": 46}, {"t": 2.8, "v": 0}], acts=[{"t": 2.2, "a": "lookUp", "in": 0.5}], tag=hd("Messi", "50"))],
                    "cam": [rail(24, [0.2, 1.25, -2.3], [0.0, 1.75, 3.0], fov=54), rail(24, [0.0, 1.9, -3.6], [0.0, 2.4, 6.0], t=5.6, fov=54, ease="lin")]}})
for b in B:   # rail(..., t=None, at=...) keys: the phrase sets the time
    for w in [b.get("world")] + [s.get("world") for s in b.get("shots", [])]:
        for c in (w or {}).get("cam", []):
            if c.get("t", 0) is None: c.pop("t")
        for a in (w or {}).get("actors", []):
            if a.get("goals", 0) is None: a.pop("goals"); a.pop("side", None)

save(F, B, VO, "Raphinha v Messi's 50", accent="#E9B949", hook="breaks",
     music={"style": "chase", "levels": [4, 2, 2, 3, 3, 0, 4, 1, 2, 1, 3, 2]},   # opens on the drop; a held chord on "here's the problem"; everything back in as the ghost runs
     new_build="real 3D scenes (three.js): procedural mountain, 10,000 instanced runners, physics smash, ghost player, light-sweep wipe, race bar, guess dial")
