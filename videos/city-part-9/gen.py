# Builds videos/city-part-9/spec.json (run from the repo root). Man City in League Two, Part 9: the Premier League (season 5), matchdays 1-19.
# Every score, position, table and odds figure comes from videos/city-league-two/data/ep9.json (seed 2040, fixed in plan.md before running) and odds9.json (seeds 7 and 9);
# the scorers and the derby's minute come from squad9.json (seed 2042, fixed before running); the ratings from citymodel_p9.json (own numbers, p9model.py);
# the centre-back goals, the weakest slot and the midfield candidates from facts9.json (facts9.py, real ESPN numbers to 10 Dec 2026).
# The left-wing poll is the user's screenshot (10 Dec 2026: Barnes 17%, Rogers 68%, Barcola 15%, 89 votes).
import json
import sys
sys.path.insert(0, 'engine')
from lib import *

D = 'videos/city-league-two/data/'
E9 = json.load(open(D + 'ep9.json')); O9 = json.load(open(D + 'odds9.json')); Q9 = json.load(open(D + 'squad9.json'))
M9 = json.load(open(D + 'citymodel_p9.json')); F9 = json.load(open(D + 'facts9.json')); LW = {p_['name']: p_ for p_ in json.load(open(D + 'left_wing.json'))['players']}
L = {g['md']: g for g in E9['log']}
snap = lambda md: E9['snaps'][str(md)]
pos = lambda md, club='Manchester City': next(r[0] for r in snap(md) if r[1] == club)
pts = lambda md, club='Manchester City': next(r[2] for r in snap(md) if r[1] == club)
pc = lambda x: round(100 * x)
VO = [l.strip() for l in open('videos/city-part-9/vo.txt').read().split('<break time="0.8s" />')]
GOALS = lambda md: [g['scorer'] for g in Q9['goals'] if g['md'] == md]
# --- every number the voice says, checked against the data (a wrong number stops the build)
assert E9['seed'] == 2040 and E9['mds'] == 19 and E9['part'] == 9 and E9['city_models'] == {'1': 'rogers'} and Q9['seed'] == 2042 and O9['n'] == 10000
assert len(E9['table']) == 20 and pos(2) == pos(3) == 20 and pos(11) == 4 and pos(1) == 13                          # hook: "bottom … eight games later … top four"
assert 'bottom of the Premier League' in VO[0] and 'Eight games later' in VO[0] and 'top four' in VO[0]
POLL = [("Barnes", 17), ("Rogers", 68), ("Barcola", 15)]; VOTES = 89                                                 # the user's screenshot
assert max(POLL, key=lambda o: o[1])[0] == 'Rogers' and LW['Morgan Rogers']['club'] == 'Chelsea' and 'signed Morgan Rogers from Chelsea' in VO[1]
R8, RC, RP = M9['ratings_part8'], M9['ratings_ch'], M9['ratings_pl']
assert (R8['Mavropanos']['ovr'], RC['Mavropanos']['ovr'], R8['Doyle']['ovr'], RC['Doyle']['ovr']) == (61, 70, 61, 64)
assert 'sixty-one becomes seventy' in VO[3] and 'Doyle: sixty-four' in VO[3]
MVP, DYP = M9['players']['Mavropanos'], M9['players']['Doyle']
assert (MVP['club'], MVP['g'], DYP['club'], DYP['g']) == ('West Ham United', 7, 'Wrexham', 2)
CB = F9['championship_cb_goals']; assert CB[0]['name'] == 'Konstantinos Mavropanos' and CB[0]['g'] == 7 and CB[1]['g'] == 3 < 7    # "the most of any Championship centre-back"
assert RP['Moylan']['ovr'] > RP['Rogers']['ovr']                                                                       # "the model preferred Moylan"
T_MOY, T_ROG = pc(O9['pre_moylan']['top']), pc(O9['pre_rogers']['top']); assert (T_MOY, T_ROG) == (30, 25) and 'thirty percent' in VO[5] and 'twenty-five' in VO[5]
g1 = L[1]; assert (g1['opp'], g1['venue'], g1['score'], g1['haaland']) == ('Manchester United', 'A', '0-1', False)    # "Opening day at Old Trafford. No Haaland … One-nil United"
DG = Q9['derbies'][0]; assert DG['md'] == 1 and [(x['min'], x['side'], x['scorer']) for x in DG['goals']] == [(46, 'United', 'Matheus Cunha')]   # "just after half-time"
g2 = L[2]; assert (g2['opp'], g2['venue'], g2['score']) == ('Arsenal', 'H', '1-6') and 'six-one at the Etihad' in VO[7]
RUN = [L[m]['res'] for m in range(4, 12)]; assert (RUN.count('W'), RUN.count('D'), RUN.count('L')) == (6, 2, 0) and 'Six wins, two draws, no defeats' in VO[8]
g11 = L[11]; assert (g11['opp'], g11['venue'], g11['score']) == ('Tottenham Hotspur', 'H', '1-0') and GOALS(11) == ['Haaland'] and 'City go fourth' in VO[9]
LOST = [(m, L[m]['opp'], L[m]['score']) for m in range(12, 20) if L[m]['res'] == 'L']
assert [o for _, o, _ in LOST] == ['Liverpool', 'AFC Bournemouth', 'Chelsea', 'Brentford'] and 'four defeats in eight' in VO[10]
SQ = Q9['season']; RG = SQ['Rogers']; assert (RG['goals'], RG['assists']) == (4, 7) and 'Four goals, seven assists' in VO[11]
GA = {k: v['goals'] + v['assists'] for k, v in SQ.items() if k != 'stand-in'}; assert sorted(GA, key=GA.get)[-2:] == ['Rogers', 'Haaland'] and GA['Haaland'] == 15   # "Only Haaland has more"
TB = E9['table']; assert (TB[5][1], TB[5][2], TB[3][2]) == ('Manchester City', 30, 34) and pos(19) == 6 and 'sixth, four points off the top four' in VO[12]
T19, U_DOWN = pc(O9['md19_rogers']['top']), pc(O9['md19_rogers']['clubs']['Manchester United']['relegated'])
assert (T19, U_DOWN) == (22, 28) and 'twenty-two percent' in VO[13] and 'Twenty-eight percent' in VO[13]
assert next(r[0] for r in TB if r[1] == 'Manchester United') == 18
CAP = 99                                                                                                            # the whole team on Part 8's scale, capped at 99 (user's choice, 10 Dec 2026)
NEW = {n: min(CAP, v['ovr']) for n, v in RC.items()}; OLD = {n: v['ovr'] for n, v in R8.items()}
assert set(M9['xi']) - set(OLD) == {'Rogers'} and set(OLD) - set(M9['xi']) == {'Moylan'}                       # Rogers is the only new face; Moylan drops to the bench
assert RC['Haaland']['ovr'] > CAP and NEW['Haaland'] == 99 and NEW['Bowen'] - OLD['Bowen'] == 18 and NEW["O'Reilly"] - OLD["O'Reilly"] == -8
assert max(NEW[n] - OLD[n] for n in M9['xi'] if n in OLD) == 18 and min(NEW[n] - OLD[n] for n in M9['xi'] if n in OLD) == -8   # Bowen the biggest rise in the XI, O'Reilly the biggest fall
assert 'rated on their clubs, not themselves' in VO[2] and 'In Part eight' in VO[2] and 'Haaland: ninety-nine' in VO[4] and 'Bowen: up eighteen' in VO[4] and "O'Reilly: down eight" in VO[4] and 'whole team' in VO[4]
assert min(NEW[n] for n in M9['xi']) == NEW['Ward-Prowse'] == 61                                                   # the weakest spot is also the lowest rating
assert F9['weakest'] == 'Ward-Prowse' and 'Ward-Prowse' in VO[14]
DM = F9['dm_candidates'][:3]; assert [d['name'] for d in DM] == ['Pascal Gross', 'Declan Rice', 'Dominik Szoboszlai'] and 'Gross, Rice or Szoboszlai' in VO[14]
assert all(d['club'] != 'Manchester City' for d in DM) and VO[15] == 'Follow for more.' and len(VO) == 16

# --- looks, kits, scenes
CITY = kit(SKY, "#ffffff", SKY, text="#1c2c5b")
MUN = kit("#d6283b", "#ffffff", "#111111", text="#ffffff")
ARS = kit("#db0007", "#ffffff", "#db0007", text="#ffffff")
TOT = kit("#ffffff", "#132257", "#ffffff", text="#132257")
BHA = kit("#0057b8", "#ffffff", "#0057b8", text="#ffffff", stripes=["#0057b8", "#ffffff"])
LIV = kit("#c8102e", "#c8102e", "#c8102e", text="#ffffff")
TOTGK = kit("#2b2b2b", "#2b2b2b", "#2b2b2b", text="#ffffff")
HAAL = dict(skin="#f1d3bd", hair="#d9b46a", name="HAALAND", num=9, foot="left")
ROGERS = dict(skin="#7a4e32", hair="#141010", name="ROGERS")
MOYLAN = dict(skin="#f0c8a8", hair="#6a4a2a", name="MOYLAN")
MAVRO = dict(name="MAVROPANOS", num=15, skin="#d9a988", hair="#2a1d14")
DOYLE = dict(name="DOYLE", num=5, skin="#f0c8a8", hair="#3a2a1a")
CUNHA = dict(skin="#8a5a3c", hair="#141010", name="CUNHA", num=10)
MCI = {"name": "MCI", "color": SKY}; MUNB = {"name": "MUN", "color": "#d6283b"}; ARSB = {"name": "ARS", "color": "#db0007"}; TOTB = {"name": "TOT", "color": "#ffffff"}
BADGE = {"colors": [SKY, "#1c2c5b", "#ffffff"], "text": "MCI"}
MUBADGE = {"colors": ["#da291c", "#111111", "#f7d117"], "text": "MU", "style": "band"}
S_ETI = stadium([SKY, "#ffffff", SKY, "#1c2c5b"], 6)
S_UTD = stadium(["#d6283b", "#ffffff", "#111111", "#d6283b"], 41)
S_NIGHT = stadium(["#ffffff", "#1c2c5b", SKY], 9)
S_SIM = stadium(["#2a2f3a", "#3a4356", "#1c2029", "#2c5a66"], 21)
HUD = lambda sub: hud(sub, counter=False)

V, lines = start('videos/city-part-9/')
B = []

# 1 HOOK (pattern: two numbers that clash). Frame 0: City's lift car is already dropping down the league shaft (13th after matchday 1); it slams into 20th on "bottom"
# (impact, shake), then on "Eight games later" it rockets up the floors (a tick per floor) and dings into 4th, in the green top-four floors, on "top four".
B.append({"kicker": "Man City in League Two, Part 9 · a football simulation", "headline": "City: [bottom]. Then [top four].", "hookWords": True, "scene": S_ETI, "accent": GOLD,
  "lights": 0.6, "focus": 0.45, "flashes": 8, "hype": False, "camFrom": {"pos": [-20, 18, -30], "tgt": [0, 0, 6]}, "camera": {"pos": [16, 12, -22], "tgt": [0, 0, 6]}, "move": 6, "moveEase": "linear", "players": [],
  "card": [{"type": "lift", "y": 1130, "delay": -1.1, "floors": 20, "from": pos(1), "title": "Premier League · position", "clear": False,
            "steps": [{"to": pos(3), "at": "bottom", "lag": -0.95, "dur": 1.0, "label": "after 3 games", "impact": True},
                      {"to": pos(11), "at": "Eight games later", "lag": -0.05, "dur": 1.6, "label": "matchday 11"}],
            "zone": {"from": 1, "to": 4, "label": "top four"}, "danger": {"from": 18, "to": 20, "label": "relegation"},
            "badge": BADGE, "color": SKY, "player": dict(kit=CITY, **HAAL)}, HUD("Premier League · season 5")],
  "shake": [{"at": "bottom", "lag": 0.05, "amount": 16}], "speedlines": [{"t": 0.0, "dur": 0.9, "amount": 0.7}, {"at": "Eight games later", "lag": 0.1, "dur": 1.3, "amount": 0.5}]})

# 2 the recap: the poll as it ended (the user's screenshot: 68% of 89 votes), the bars already filled; on "signed" a cut to Rogers walking out at the Etihad in City's kit
B.append({"kicker": "Man City in League Two, Part 9 · Premier League", "headline": "You voted: [Rogers].", "cut": True, "scene": S_ETI, "accent": GOLD, "lights": 0.6, "focus": 0.4, "hype": False,
  "camFrom": {"pos": [-9, 6, -16], "tgt": [0, 1.3, 10]}, "camera": {"pos": [6, 3, -8], "tgt": [0, 1.3, 10]}, "move": 5, "moveEase": "linear", "players": [],
  "card": [{"type": "poll", "y": 1020, "delay": 0.1, "question": "Who should City sign next?", "clear": False, "hideAt": "signed", "hideLag": -0.4,
            "options": [{"label": nm, "color": c_, "fill": p_ / 100, "pct": f"{p_}%"} for (nm, p_), c_ in zip(POLL, ("#9aa0a8", GOLD, "#9aa0a8"))]},
           {"type": "flytext", "text": f"{VOTES} VOTES", "at": "You voted", "lag": -0.1, "color": GOLD, "size": 120, "y": 1480, "endScale": 0.7, "hideAt": "signed", "hideLag": -0.4}, HUD("Season 5 · the summer window")],
  "shots": [{"at": "signed", "lag": -0.35, "cut": True, "headline": "City signed [Rogers].", "scene": S_ETI, "lights": 0.9, "focus": 0, "flashes": 18,
             "camFrom": {"pos": [0.6, 1.5, -3.4], "tgt": [0, 1.35, 8]}, "camera": {"pos": [-0.4, 1.5, -2.3], "tgt": [0, 1.4, 8]}, "move": 3, "moveEase": "linear",
             "players": [P(kit=CITY, x=0, z=1.0, front=True, chest=True, enter="walk", fromZ=6.0, delay=0.0, label="Morgan Rogers", labelDelay=0.35, tag=dict(POLL)['Rogers'], tagLabel="% of your votes",
                           tagDelay=0.8, **ROGERS)],
             "card": [{"type": "flytext", "text": "FROM CHELSEA", "at": "from Chelsea", "lag": -0.15, "color": "#5b9bff", "size": 110, "y": 1560, "endScale": 0.8}, HUD("Season 5 · the summer window")]}]})

# 3 flashback to Part 8 (polaroid): the two centre-backs' cards as they were, 61 each, rated on their clubs' team strength (West Ham, Wrexham), not their own numbers
# (plan.md, the Part 8 ratings note); the pen circles each 61 as he is named, writes "club rating", then a green arrow to "own numbers" (only the user raised it, so no "you said")
RAR = lambda o: 'elite' if o >= 85 else 'gold' if o >= 75 else 'silver' if o >= 65 else 'bronze'
def scard(nm, look, dx, ovr, cells, sub, foot, **k):
    d = {"type": "scard", "y": 1080, "name": nm, "pos": "CB", "ovr": ovr, "rarity": RAR(ovr), "player": dict(kit=CITY, **{**look, "name": "", "num": None}), "badge": BADGE,
         "rows": [{"label": sub, "cells": cells}], "foot": foot, "dx": dx, "scale": 0.8, "clear": False}
    d.update(k); return d
B.append({"kicker": "Part 8 · the ratings", "headline": "Rated on their [clubs]?", "cut": True, "transition": "polaroid", "polaroidLabel": "Part 8", "scene": {"type": "studio", "glow": SKY}, "accent": RED, "players": [],
  "card": [scard("Mavropanos", MAVRO, -235, R8['Mavropanos']['ovr'], [[MVP['g'], "goals"], [MVP['starts'], "starts"]], "West Ham · real", "Part 8 rating", snap=True, delay=-0.4, tilt=-0.05),
           scard("Doyle", DOYLE, 235, R8['Doyle']['ovr'], [[DYP['starts'], "starts"], [DYP['g'], "goals"]], "Wrexham · real", "Part 8 rating", snap=True, delay=-0.3, tilt=0.05, seed=17),
           {"type": "pen", "delay": 0.0, "color": "#ff4d5e", "strokes": [{"kind": "ellipse", "cx": 190, "cy": 880, "rx": 80, "ry": 66, "at": "Mavropanos", "lag": -0.1, "dur": 0.5},
                                                                       {"kind": "ellipse", "cx": 660, "cy": 880, "rx": 80, "ry": 66, "at": "Doyle", "lag": -0.1, "dur": 0.5},
                                                                       {"kind": "text", "text": "club rating", "x": 540, "y": 1500, "size": 76, "align": "center", "at": "their clubs", "lag": -0.1, "dur": 0.5},
                                                                       {"kind": "arrow", "points": [[540, 1535], [540, 1615]], "color": "#3fe08a", "at": "not themselves", "lag": -0.15, "dur": 0.3},
                                                                       {"kind": "text", "text": "own numbers", "x": 540, "y": 1700, "size": 70, "align": "center", "color": "#3fe08a", "at": "not themselves", "lag": 0.1, "dur": 0.5}]}]})

# 4 the re-rating on their own numbers (a centre-back's goals and the goals let in with him; Championship scale, so the same as Part 8's 61): 61 -> 70 and 61 -> 64,
# with the real Championship centre-backs' goal chart on "Seven goals"
CBN = {'Konstantinos Mavropanos': 'Mavropanos', 'Ladislav Krejcí': 'Krejčí', 'Jimmy Dunne': 'Dunne'}
B.append({"kicker": "Rated on his own numbers · Championship scale", "headline": "Mavropanos: [70].", "cut": True, "scene": S_NIGHT, "accent": GREEN, "lights": 0.55, "focus": 0.45, "players": [], "hype": False,
  "camFrom": {"pos": [-14, 9, -20], "tgt": [0, 1, 10]}, "camera": {"pos": [12, 7, -16], "tgt": [0, 1, 10]}, "move": 7, "moveEase": "linear",
  "card": [{"type": "swing", "y": 760, "delay": 0.0, "rowH": 150, "title": "Rating · Part 8 → own numbers", "leftHead": "Part 8", "rightHead": "now", "clear": False,
            "rows": [{"label": "Mavropanos", "from": R8['Mavropanos']['ovr'], "to": RC['Mavropanos']['ovr'], "toAt": "seventy", "toLag": 0.35, "good": True},
                     {"label": "Doyle", "from": R8['Doyle']['ovr'], "to": RC['Doyle']['ovr'], "toAt": "sixty-four", "toLag": -0.2, "good": True}]},
           {"type": "bars", "y": 1250, "at": "Seven goals", "lag": -0.4, "label": "Championship centre-backs · league goals · real", "clear": False,
            "rows": [{"name": CBN[c_['name']], "value": c_['g'], "accent": i == 0} for i, c_ in enumerate(CB[:3])]}]})

# 4b the whole team re-rated (user, 10 Dec 2026: "do this for all players on the team… keeps the viewer updated on who's in the team and what rating they are"): every man in the XI
# with his Part 8 rating, the new one rolling in beside it (green up, red down), Rogers marked NEW, Moylan on the bench; the highlight follows the voice (Haaland, Bowen, O'Reilly)
SLOT = {'GK': 'GK', 'RB': 'RB', 'CB1': 'CB', 'CB2': 'CB', 'LB': 'LB', 'DM1': 'CM', 'DM2': 'CM', 'RW': 'RW', 'AM': 'AM', 'LW': 'LW', 'ST': 'ST'}
ORDER = ['McCracken', 'Lewis', 'Doyle', 'Mavropanos', "O'Reilly", 'Iroegbunam', 'Ward-Prowse', 'Rogers', 'Foden', 'Bowen', 'Haaland']
assert sorted(ORDER) == sorted(M9['xi'])
RROWS = [{"pos": SLOT[RC[n]['slot']], "name": n, "from": OLD.get(n), "to": NEW[n]} for n in ORDER] + [{"pos": "LW", "name": "Moylan", "from": OLD['Moylan'], "to": NEW['Moylan'], "bench": True}]
B.append({"kicker": "Part 8 → Part 9 · on their own numbers", "headline": "Whole team: [rated again].", "cut": True, "scene": {"type": "studio", "glow": GREEN}, "accent": GREEN, "players": [],
  "card": [{"type": "rerate", "y": 1105, "delay": -0.2, "title": "Man City · the ratings", "sub": "Part 8's scale · capped at 99 · own numbers", "oldHead": "Part 8", "newHead": "now",
            "start": 0.35, "step": 0.13, "rows": RROWS, "clear": False,
            "focus": [{"name": "Haaland", "at": "Haaland", "lag": -0.1}, {"name": "Bowen", "at": "Bowen", "lag": -0.1}, {"name": "O'Reilly", "at": "O'Reilly", "lag": -0.1}]}]})

# 5 THE ONE STAGE BEAT: the fans' pick v the model's pick under two spotlights; a crown drops on Moylan on "preferred Moylan"; each gets his top-four chance (pre-season, 10,000 runs, seed 7)
B.append({"kicker": "Pre-season · 10,000 seasons simulated", "headline": "The model: [Moylan].", "cut": True, "scene": {"type": "stage"}, "accent": GOLD, "zoomFrom": 1.0, "zoom": 1.1, "lights": 0.85,
  "players": [P(kit=CITY, front=True, sx=0.3, sy=1420, scale=0.95, label="Moylan", labelDelay=0.15, tag=T_MOY, tagLabel="% top four", tagAt="thirty percent", **MOYLAN),
              P(kit=CITY, front=True, sx=0.7, sy=1420, scale=0.95, label="Rogers", labelDelay=0.3, tag=T_ROG, tagLabel="% top four", tagAt="twenty-five", **ROGERS)],
  "card": [{"type": "crown", "on": 0, "at": "preferred Moylan", "lag": 0.0}, hud("pre-season odds", runs=10000, countAt="thirty percent", dur=1.2)]})

# 6 opening day at Old Trafford (matchday 1): Haaland breaks into pixels on "No Haaland"; then Cunha dribbles in and scores just after half-time (46', squad9 derby draw)
plC, cardsC, camkC, _ = goal_dribble("half-time", MUN, GK_GREEN, CITY, mate_kit=MUN, foot="right", label="Cunha", scorer={k: v for k, v in CUNHA.items()}, cut=False)
B.append({"kicker": "Matchday 1 · Old Trafford · simulated", "headline": "Opening day: [no Haaland].", "cut": True, "transition": "vhs", "vhsLabel": "MATCHDAY 1", "vhsDur": 1.0, "scene": S_UTD, "accent": RED,
  "lights": 0.8, "flashes": 8, "hype": False, "camFrom": {"pos": [0.5, 1.5, -3.2], "tgt": [0, 1.35, 8]}, "camera": {"pos": [-0.4, 1.5, -2.4], "tgt": [0, 1.4, 8]}, "move": 4, "moveEase": "linear",
  "players": [P(kit=CITY, x=0, z=0.8, front=True, chest=True, label="Haaland", labelDelay=0.2, vanishAt="No Haaland", vanishLag=-0.1, **HAAL)],
  "card": [bug(MUNB, MCI, [0, 0], "KO"), HUD("Premier League · matchday 1")],
  "shots": [{"at": "Cunha scored", "lag": -0.25, "cut": True, "headline": "46': [Cunha].", **camkC, "players": plC,
             "card": cardsC + [bug(MUNB, MCI, [1, 0], "46'", [0, 0], "half-time", 0.3), HUD("Premier League · matchday 1")]}]})

# 7 Arsenal win 6-1 at the Etihad (matchday 2): City's shield sinks a notch per Arsenal goal; on "bottom" it goes under (the picture cracks for the shatter into the re-hook)
st7 = [{"at": "Arsenal won", "lag": -0.05 + 0.22 * i} for i in range(6)] + [{"at": "bottom", "lag": -0.15, "count": False, "drop": True}]
B.append({"kicker": "Matchday 2 · the Etihad · simulated", "headline": "Arsenal: [six].", "cut": True, "transition": "whip", "scene": S_ETI, "accent": RED, "lights": 0.45, "focus": 0.4, "players": [], "hype": False,
  "camFrom": {"pos": [0, 6, -26], "tgt": [0, 3, 40]}, "camera": {"pos": [0, 4.5, -16], "tgt": [0, 3, 40]}, "move": 5, "moveEase": "linear",
  "card": [bug(MCI, ARSB, [1, 6], "FT"), {"type": "sinking", "y": 1130, "delay": 0.0, "badge": BADGE, "steps": st7, "sink": 0.05, "label": "Arsenal goals", "w": 520, "h": 660, "badgeH": 280, "clear": False},
           HUD("Premier League · matchday 2")],
  "crackAt": "bottom", "crackLag": 0.2})

# 8 RE-HOOK (pattern break: the glass shatters): a dressing-room chalkboard, matchdays 4-11: six wins scratched in, two draws, and a circled 0 for defeats
B.append({"kicker": "Matchdays 4–11 · simulated", "headline": "Then it [clicked].", "cut": True, "transition": "shatter", "shatterPoint": [540, 1000], "scene": {"type": "studio", "glow": GREEN}, "accent": GREEN, "players": [],
  "zoomFrom": 1.0, "zoom": 1.2, "punch": [{"at": "no defeats", "lag": 0.1, "amount": 0.08, "dur": 1.0}],
  "card": [{"type": "chalk", "y": 1050, "delay": 0.0, "w": 880, "h": 620, "push": 0.035, "pushMax": 0.16, "title": "Matchdays 4–11", "clear": False,
            "rows": [{"label": "W", "n": RUN.count('W'), "at": "Six wins", "lag": -0.15, "step": 0.13, "color": "#9be7a8"},
                     {"label": "D", "n": RUN.count('D'), "at": "two draws", "lag": -0.1, "step": 0.16},
                     {"label": "L", "n": RUN.count('L'), "at": "no defeats", "lag": 0.0, "color": "#ff8a8a"}]},
           HUD("Premier League · matchdays 4–11")]})

# 9 matchday 11 v Spurs: Haaland's header from a cross is the only goal, then the #4 banner slams on "fourth"
pl9, cards9, camk9 = goal_cross("goal beats", CITY, TOTGK, TOT, lag=0.0, label="Haaland", scorer=dict(HAAL), header=True)
B.append({"kicker": "Matchday 11 · Spurs at home · simulated", "headline": "Haaland: [1–0].", "cut": True, "scene": S_ETI, "accent": SKY, **camk9, "players": pl9,
  "card": cards9 + [bug(MCI, TOTB, [1, 0], "FT", [0, 0], "goal beats", 0.25),
                    {"type": "rank", "n": pos(11), "name": "Man City", "sub": "after matchday 11", "y": 1540, "at": "fourth", "lag": -0.25}, HUD("Premier League · matchday 11")]})

# 10 the slide (matchdays 12-19): a split-flap board flips to the four defeats, the highlight walking down as each is named
SHORTN = {'Liverpool': 'LIVERPOOL', 'AFC Bournemouth': 'BOURNEMOUTH', 'Chelsea': 'CHELSEA', 'Brentford': 'BRENTFORD'}
SAY = {'Liverpool': 'Liverpool', 'AFC Bournemouth': 'Bournemouth', 'Chelsea': 'Chelsea', 'Brentford': 'Brentford'}
B.append({"kicker": "Matchdays 12–19 · simulated", "headline": "Four defeats in [eight].", "cut": True, "scene": {"type": "booth", "crowd": [SKY, "#1c2c5b"], "screenLeft": ["MD 12–19", "4 L"], "screenRight": ["MAN CITY", "SIM"]},
  "accent": RED, "players": [],
  "card": [{"type": "board", "y": 1060, "delay": 0.0, "label": "Matchdays 12–19 · the defeats", "cols": 11, "vcols": 3, "clear": False,
            "rows": [{"name": SHORTN[o], "value": s.replace('-', '–')} for _, o, s in LOST],
            "focusPath": [{"t": 0, "row": 0}] + [{"at": SAY[o], "row": i} for i, (_, o, _) in enumerate(LOST)][1:]},
           {"type": "flytext", "text": "4 IN 8", "at": "four defeats", "lag": -0.1, "color": RED, "size": 150, "y": 1560, "endScale": 0.8}, HUD("Premier League · matchdays 12–19")]})

# 11 the fans' pick paid off: Rogers chest-up at the Etihad, his goals (gold) and assists (sky) rain into a counter; on "Only Haaland" Haaland steps in with his 15
B.append({"kicker": "Morgan Rogers · matchdays 1–19 · simulated", "headline": "Rogers: [11].", "cut": True, "transition": "whip", "scene": S_ETI, "accent": GOLD, "lights": 0.8, "flashes": 12, "hype": False,
  "camFrom": {"pos": [0.5, 1.5, -3.1], "tgt": [0, 1.35, 8]}, "camera": {"pos": [-0.3, 1.5, -2.8], "tgt": [0, 1.35, 8]}, "move": 5, "moveEase": "linear",
  "players": [P(kit=CITY, x=-0.62, z=0.6, front=True, chest=True, label="Rogers", labelDelay=0.1, **ROGERS),
              P(kit=CITY, x=0.15, z=3.4, front=True, chest=True, enter="walk", fromZ=8.0, at="Only Haaland", lag=-0.6, label="Haaland", labelAt="Only Haaland",
                tag=GA['Haaland'], tagLabel="goals + assists", tagAt="has more", **HAAL)],
  "card": [{"type": "rain", "y": 1300, "shiftX": 280, "delay": 0.0, "cols": 4, "cell": 80, "icon": "ball", "label": "goals + assists", "clear": False,
            "groups": [{"n": RG['goals'], "color": GOLD, "at": "Four goals", "lag": -0.2, "dur": 0.5}, {"n": RG['assists'], "color": SKY, "at": "seven assists", "lag": -0.2, "dur": 0.7}]},
           HUD("Premier League · matchdays 1–19")]})

# 12 halfway: the top six, City's row highlighted in sixth, a "−4" pill on it (four points behind fourth)
COL = {'AFC Bournemouth': ('#da291c', '#111111'), 'Arsenal': ('#db0007', '#ffffff'), 'Liverpool': ('#c8102e', None), 'Brentford': ('#e30613', '#ffffff'), 'Everton': ('#003399', None), 'Manchester City': (SKY, None)}
NAME = {'AFC Bournemouth': 'Bournemouth', 'Manchester City': 'Man City'}
B.append({"kicker": "Premier League · after matchday 19 · simulated", "headline": "Halfway: [sixth].", "cut": True, "scene": S_NIGHT, "accent": SKY, "players": [], "lights": 0.55, "focus": 0.45, "hype": False,
  "camFrom": {"pos": [18, 14, -26], "tgt": [0, 0, 8]}, "camera": {"pos": [-14, 9, -18], "tgt": [0, 0, 8]}, "move": 4, "moveEase": "linear",
  "card": [{"type": "table", "y": 1060, "delay": 0.0, "scale": 1.12, "label": "The top six · halfway", "pill": f"−{TB[3][2] - TB[5][2]}", "pillRow": 5, "clear": False,
            "rows": [{"pos": r[0], "name": NAME.get(r[1], r[1]), "pts": r[2], "color": COL[r[1]][0], "color2": COL[r[1]][1], "highlight": r[1] == 'Manchester City'} for r in TB[:6]]},
           {"type": "pen", "delay": 0.0, "color": "#e9b949", "strokes": [{"kind": "ellipse", "cx": 540, "cy": 1308, "rx": 440, "ry": 62, "at": "four points off", "lag": -0.2, "dur": 0.6}]},
           HUD("Premier League · matchday 19")]})

# 13 the odds from here (seed 9, 10,000 second halves): City's finishing places build up, the top-four zone stamps 22%; then United's shield rattles on its trapdoor: 28% to go down
DIST = {int(k): round(100 * v, 2) for k, v in O9['md19_rogers']['pos'].items()}
B.append({"kicker": "10,000 second halves simulated", "headline": "Top four: [22%].", "cut": True, "scene": S_SIM, "accent": GREEN, "lights": 0.5, "focus": 0.35, "players": [], "hype": False,
  "camFrom": {"pos": [-16, 30, -40], "tgt": [0, 0, 10]}, "camera": {"pos": [10, 10, -16], "tgt": [0, 0, 16]}, "move": 6, "moveEase": "linear",
  "card": [{"type": "simrun", "y": 1080, "delay": 0.0, "dist": DIST, "positions": [1, 20], "zone": {"from": 1, "to": 4, "label": "top four", "color": GREEN}, "title": "Where Man City finish",
            "countT": 0.1, "dur": 1.6, "stamp": {"text": f"{T19}%", "sub": "TOP-FOUR CHANCE"}, "stampAt": "twenty-two percent", "stampLag": -0.2, "clear": False},
           HUD("10,000 second halves · season form only")],
  "shots": [{"at": "And United", "lag": -0.15, "cut": True, "headline": "United: [28%] down.", "kicker": "10,000 second halves simulated", "lights": 0.4, "focus": 0.45,
             "camFrom": {"pos": [0, 7, -30], "tgt": [0, 3, 40]}, "camera": {"pos": [0, 4.5, -16], "tgt": [0, 3, 40]}, "move": 4, "moveEase": "linear",
             "card": [{"type": "trapdoor", "y": 1250, "scale": 1.25, "delay": 0.0, "clear": False,
                       "items": [{"name": "Man United", "badge": MUBADGE, "at": "Twenty-eight percent", "lag": -0.3, "stay": True, "rattle": 4.0, "glow": False, "tag": f"{U_DOWN}% DOWN", "tagColor": RED}]},
                      HUD("10,000 second halves · season form only")]}]})

# 14 the question: the team sheet, Ward-Prowse's disc rings red; then the model's top three central midfielders (real Premier League numbers, ESPN) and the poll
XY = {'McCracken': (0.5, 0.9), 'Lewis': (0.86, 0.66), 'Doyle': (0.36, 0.72), 'Mavropanos': (0.64, 0.72), "O'Reilly": (0.14, 0.66), 'Iroegbunam': (0.35, 0.5), 'Ward-Prowse': (0.65, 0.5),
      'Bowen': (0.82, 0.3), 'Foden': (0.5, 0.32), 'Rogers': (0.18, 0.3), 'Haaland': (0.5, 0.12)}
assert list(XY) == M9['xi']
def cand(d, tag, kt, sx, word, lag, skin, hair):
    return {"type": "pcard", "y": 960, "w": 290, "h": 400, "shiftX": sx, "side": "left" if sx < 0 else "right", "at": word, "lag": lag,
            "player": dict(kit=kt, skin=skin, hair=hair, name=""), "tag": tag, "caption": d['name'], "stats": [[d['g'], "goals"], [d['a'], "assists"]],
            "statsNote": f"{d['starts']} starts · real", "clear": False}
GRO, RIC, SZO = DM
B.append({"kicker": "January window · the model's weakest spot", "headline": "City need a [midfielder].", "cut": True, "transition": "whip", "scene": S_ETI, "accent": GOLD, "lights": 0.6, "focus": 0.35, "hype": False,
  "camFrom": {"pos": [26, 24, -38], "tgt": [0, 0, 5]}, "camera": {"pos": [-20, 18, -30], "tgt": [0, 0, 5]}, "move": 5, "moveEase": "linear", "players": [],
  "card": [{"type": "lineup", "y": 1080, "delay": 0.0, "w": 700, "title": "Man City · the XI · ratings", "clear": False, "instant": True,
            "items": [dict({"name": nm, "x": x, "y": y, "color": SKY, "ink": "#1c2c5b", "ovr": NEW[nm]}, **({"warnAt": "Ward-Prowse", "warnLag": -0.3} if nm == 'Ward-Prowse' else {})) for nm, (x, y) in XY.items()]},
           HUD("Season 5 · the January window")],
  "shots": [{"at": "Gross", "lag": -0.9, "cut": True, "headline": "Who should City [sign]?", "kicker": "Your vote · a central midfielder",
             "lights": 0.55, "focus": 0.3, "camFrom": {"pos": [0, 1.6, -3.0], "tgt": [0, 1.3, 10]}, "camera": {"pos": [0, 1.6, -1.8], "tgt": [0, 1.3, 10]}, "move": 5, "moveEase": "linear", "players": [],
             "card": [cand(GRO, "BRIGHTON", BHA, -335, "Gross", -0.2, "#f0c8a8", "#6b4a2a"),
                      cand(RIC, "ARSENAL", ARS, 0, "Rice", -0.2, "#e8b896", "#2a1d14"),
                      cand(SZO, "LIVERPOOL", LIV, 335, "Szoboszlai", -0.2, "#f1d3bd", "#a07a4a"),
                      {"type": "poll", "y": 1560, "delay": 0.15, "question": "Who should City sign?", "clear": False,
                       "options": [{"label": "Gross", "color": "#0057b8", "fill": 0.45}, {"label": "Rice", "color": "#db0007", "fill": 0.45}, {"label": "Szoboszlai", "color": "#c8102e", "fill": 0.45}]}]}]})

save(V, B, lines, "Man City in League Two · Part 9", accent=GOLD, hook='clash', vote=True,
     new_build="lift card (a league table as a lift shaft: the car rides between position floors with a floor display, ticks and an arrival ding) + rerate card (the whole team's ratings, old to new) + chalk tally rows")
