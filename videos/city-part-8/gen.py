# Builds videos/city-part-8/spec.json (run from the repo root). Man City in League Two, Part 8: the Championship (season 4), matchdays 24-46 and the play-offs.
# Every score, position, table and odds figure comes from videos/city-league-two/data/ep8.json (seed 2034, the same stream as Parts 6-7, fixed in plan.md before running) and odds8.json (seed 9);
# the scorers, the Etihad derby's minutes and the ratings come from squad8.json (seed 2038, fixed before running). The centre-back poll is the user's screenshot (8 Dec 2026: 50% / 50% / 0%, 6 votes).
# The two centre-backs' real numbers are ESPN's (p8_real.json, 8 Dec 2026). The earlier seasons come from official.json (season 1), ep3.json (season 2) and ep5.json (season 3).
import json
import sys
sys.path.insert(0, 'engine')
from lib import *

D = 'videos/city-league-two/data/'
E8 = json.load(open(D + 'ep8.json')); E7 = json.load(open(D + 'ep7.json')); Q8 = json.load(open(D + 'squad8.json')); O8 = json.load(open(D + 'odds8.json'))['odds']
R8 = json.load(open(D + 'p8_real.json')); S1 = json.load(open(D + 'official.json')); E3 = json.load(open(D + 'ep3.json')); E5 = json.load(open(D + 'ep5.json'))
L = {g['md']: g for g in E8['log']}
snap = lambda md: E8['snaps'][str(md)]
pts = lambda md, club='Manchester City': next(r[2] for r in snap(md) if r[1] == club)
pos = lambda md, club='Manchester City': next(r[0] for r in snap(md) if r[1] == club)
VO = [l.strip() for l in open('videos/city-part-8/vo.txt').read().split('<break time="0.8s" />')]
# --- every number the voice says, checked against the data (a wrong number stops the build)
assert E8['seed'] == 2034 and E8['mds'] == 46 and Q8['seed'] == 2038 and E8['log'][:23] == E7['log'] and E8['xi8'][2:4] == ['cb_Doyle', 'cb_Mavropanos']
U23, C23 = round(100 * O8['md23_both']['clubs']['Manchester United']['title']), round(100 * O8['md23_both']['title'])
assert (U23, C23) == (84, 15) and 'eighty-four percent favourites' in VO[0] and 'Fifteen percent' in VO[4]                                   # hook + "City's title chance? Fifteen percent"
assert E8['champions'] == 'Manchester City' and 'Man City won the league' in VO[0]
t23 = E7['table_md23']; assert (t23[0][1], t23[0][2], t23[1][1], t23[1][2]) == ('Manchester United', 49, 'Manchester City', 48)                 # "second, one point behind United"
POLL = [("Mavropanos", 50), ("Callum Doyle", 50), ("Jack Stephens", 0)]; VOTES = 6; assert VOTES * 50 // 100 == 3 and 'three each' in VO[2]  # the user's screenshot: a 3-3 tie
MV, DY = R8['players']['Konstantinos Mavropanos'], R8['players']['Callum Doyle']
assert (MV['club'], MV['g'], MV['starts']) == ('West Ham United', 7, 17) and 'seven league goals for West Ham' in VO[3]                             # real, ESPN 8 Dec 2026
assert (DY['club'], DY['starts'], DY['g']) == ('Wrexham', 18, 2)
RT = Q8['ratings']; assert RT['Mavropanos']['ovr'] == 61 and RT['Doyle']['ovr'] == 61
g24 = L[24]; assert (g24['opp'], g24['venue'], g24['score']) == ('Cardiff City', 'A', '6-1')                                                         # "Doyle's debut, at Cardiff … Six-one"
assert [g['scorer'] for g in Q8['goals'] if g['md'] == 24].count('Doyle') == 2                                                                         # "two goals"
g30 = L[30]; assert (g30['opp'], g30['venue'], g30['score'], g30['pos'], L[29]['pos']) == ('Manchester United', 'H', '3-2', 1, 2)                   # "United at the Etihad" / "City go top"
DG = Q8['derby']; assert DG['md'] == 30 and DG['score'] == [3, 2]
GOALS = [(g['min'], g['side'], g['scorer'].split()[-1], g['score']) for g in DG['goals']]
assert GOALS == [(1, 'City', 'Haaland', '1-0'), (3, 'City', 'Haaland', '2-0'), (42, 'United', 'Dorgu', '2-1'), (75, 'City', 'Foden', '3-1'), (79, 'United', 'Fernandes', '3-2')]
U30 = round(100 * O8['md30_both']['clubs']['Manchester United']['title']); assert U30 == 68 and 'sixty-eight percent' in VO[8]
assert all(pos(m) == 1 for m in range(30, 47))                                                                                                        # "They never give it back"
g45 = L[45]; assert (g45['opp'], g45['venue'], g45['score']) == ('Bolton Wanderers', 'H', '4-1') and 'Mavropanos' in [g['scorer'] for g in Q8['goals'] if g['md'] == 45]
clinch = lambda md: pts(md) > pts(md, 'Manchester United') + 3 * (46 - md); assert clinch(45) and not clinch(44)                                     # "Champions, with a game to spare"
assert pts(46) == 102 and E8['table_final'][0][1:3] == ['Manchester City', 102] and 'A hundred and two points' in VO[10]
assert E8['haaland'] == Q8['season']['Haaland']['goals'] == 31 and 'thirty-one league goals' in VO[10]
assert E8['table_final'][1][1:3] == ['Manchester United', 97] and E8['promoted'] == ['Manchester City', 'Manchester United', 'West Ham United']       # "United, second on ninety-seven"
PO = E8['playoffs']['final']; assert PO['winner'] == 'West Ham United' and PO['pens'] and PO['teams'] == ['West Ham United', 'Southampton'] and PO['score'] == [2, 2]   # "on penalties in the play-off final"
assert E8['relegated'] == ['Bolton Wanderers', 'Charlton Athletic', 'Lincoln City'] and 'Bolton, Charlton and Lincoln' in VO[12]
assert S1['final'][0][1] == 'Manchester City' and E3['promoted'] is False and E3['playoffs']['final']['winner'] == 'Bradford City' and E5['table_final'][0][1] == 'Manchester City'   # "Three titles" in four seasons
assert len(VO) == 16   # 15 beats + the end-screen line

CITY = kit(SKY, "#ffffff", SKY, text="#1c2c5b")
MUN = kit("#d6283b", "#ffffff", "#111111", text="#ffffff")
WHU = kit("#7a263a", "#ffffff", "#7a263a", text="#1bb1e7")
CAR = kit("#0a5aa8", "#ffffff", "#0a5aa8", text="#ffffff")
BOL = kit("#ffffff", "#1c2c5b", "#ffffff", text="#1c2c5b")
SOUGK = kit("#2b2b2b", "#2b2b2b", "#2b2b2b", text="#ffffff")
LGK = kit("#f7d117", "#111111", "#f7d117", text="#111111")
HAAL = dict(skin="#f1d3bd", hair="#d9b46a", name="HAALAND", num=9, foot="left")
MAVRO = dict(name="MAVROPANOS", num=15, skin="#d9a988", hair="#2a1d14")
DOYLE = dict(name="DOYLE", num=5, skin="#f0c8a8", hair="#3a2a1a")
UTD7 = dict(skin="#8a5a3c", hair="#141010", name="", num=7)
MCI = {"name": "MCI", "color": SKY}; MUNB = {"name": "MUN", "color": "#d6283b"}
BADGE = {"colors": [SKY, "#1c2c5b", "#ffffff"], "text": "MCI"}
BG = {"MUN": {"colors": ["#da291c", "#111111", "#f7d117"], "text": "MU", "style": "band"}, "WHU": {"colors": ["#7a263a", "#1bb1e7", "#ffffff"], "text": "WHU"},
      "BOL": {"colors": ["#ffffff", "#1c2c5b", "#d6283b"], "text": "BWFC"}, "CHA": {"colors": ["#d6283b", "#ffffff", "#111111"], "text": "CAFC"},
      "LIN": {"colors": ["#d6283b", "#ffffff", "#111111"], "text": "LIN", "style": "stripes"}}
S_ETI = stadium([SKY, "#ffffff", SKY, "#1c2c5b"], 6)
S_UTD = stadium(["#d6283b", "#ffffff", "#111111", "#d6283b"], 41)
S_CAR = stadium(["#0a5aa8", "#ffffff", "#0a5aa8", SKY], 13)
S_WEM = stadium(["#7a263a", "#1bb1e7", "#d71920", "#ffffff"], 29)
S_NIGHT = stadium(["#ffffff", "#1c2c5b", SKY], 9)
S_SIM = stadium(["#2a2f3a", "#3a4356", "#1c2029", "#2c5a66"], 21)
COLORS = {"Manchester City": SKY, "Manchester United": "#d6283b", "Sunderland": "#d6283b", "Southampton": "#d71920", "Portsmouth": "#1d4fa8", "West Ham United": "#7a263a",
          "Crystal Palace": "#1b458f", "West Bromwich Albion": "#1c3f8a", "Sheffield United": "#d6283b", "Millwall": "#1c2c5b", "Stockport County": "#1b4fb5", "Norwich City": "#f7d117"}
ZONES = [{"from": 1, "to": 2, "color": GREEN}, {"from": 3, "to": 6, "color": TEAL}]
def rows(md, n=4): return [[r[0], r[1], r[2]] for r in snap(md)[:n]]
def res(md): g = L[md]; return f"MD{md} · {g['res']} {g['score'].replace('-', '–')} {g['opp'].replace('Manchester United', 'Man United').replace(' City', '')}"
HUD = lambda sub: hud(sub, counter=False)
HERO_A = {"pos": [0, 1.45, -2.6], "tgt": [0, 1.3, 4]}; HERO_B = {"pos": [0, 1.45, -2.0], "tgt": [0, 1.3, 4]}

def balls(dist, lo, hi, zone, n_zone, n=100):
    """Whole balls per finishing place (1 ball = 100 seasons) so the title bin holds exactly the rounded % said in the video (largest remainder, inside and outside the zone)."""
    v = {p: 0.0 for p in range(lo, hi + 1)}
    for p, x in dist.items(): v[min(hi, max(lo, int(p)))] += x
    out = {}
    for grp, tot in (([p for p in v if zone[0] <= p <= zone[1]], n_zone), ([p for p in v if not zone[0] <= p <= zone[1]], n - n_zone)):
        s = sum(v[p] for p in grp) or 1; raw = {p: v[p] / s * tot for p in grp}; fl = {p: int(raw[p]) for p in grp}
        for p in sorted(grp, key=lambda p: -(raw[p] - fl[p]))[:tot - sum(fl.values())]: fl[p] += 1
        out.update(fl)
    assert sum(out.values()) == n and sum(out[p] for p in range(zone[0], zone[1] + 1)) == n_zone
    return out

V, lines = start('videos/city-part-8/')
B = []

# 1 HOOK (pattern: two numbers that clash, the rivalry). Frame 0: a split screen, City's Haaland at the Etihad and a United player at Old Trafford, chest-up, name pills up,
# the red 84% stamp already on United's half; on "won the league" (about 2.6 s) Haaland erupts, CHAMPIONS slams on City's half with confetti, the United player puts his hands on his head.
B.append({"kicker": "Man City in League Two, Part 8 · a football simulation", "headline": "United: [84%] favourites. City won the league.", "hookWords": True, "scene": S_ETI, "accent": GOLD,
  "lights": 0.85, "flashes": 14, "hype": False, "camFrom": HERO_A, "camera": HERO_B, "move": 5, "moveEase": "linear",
  "players": [P(kit=CITY, x=0, z=0, front=True, chest=True, action="celebrate", actionAt="City won", actionLag=-0.05, label="Man City", labelDelay=-0.45, **HAAL)],
  "split": {"scene": S_UTD, "lights": 0.6, "camFrom": HERO_A, "camera": HERO_B,
            "players": [P(kit=MUN, x=0, z=0, front=True, chest=True, action="despair", actionAt="City won", actionLag=0.1, label="Man United", labelDelay=-0.25, **UTD7)]},
  "card": [{"type": "stamp", "text": f"{U23}%", "sub": "title odds · sim", "delay": -1.1, "color": RED, "dx": 270, "y": 1500, "size": 120, "rot": 0.05, "clear": False},
           stamp("CHAMPIONS", "City won", sub="season 4", color=GOLD, y=1500, size=64, lag=-0.05, dx=-270, rot=-0.05), HUD("simulation")],
  "confetti": True, "confettiAt": "City won", "speedlines": [{"t": 0.0, "dur": 0.9, "amount": 0.7}], "shake": [{"at": "City won", "lag": 0.0, "amount": 16}]})

# 2 the recap for new viewers: a golden balance tips to United by one point at halfway (49 v 48)
B.append({"kicker": "Man City in League Two, Part 8 · Championship", "headline": "Halfway: City [second].", "cut": True, "transition": "whip", "scene": S_NIGHT, "accent": GOLD, "lights": 0.6, "focus": 0.35,
  "camFrom": {"pos": [-26, 22, -38], "tgt": [0, 0, 6]}, "camera": {"pos": [22, 14, -24], "tgt": [0, 0, 6]}, "move": 6, "moveEase": "linear", "players": [], "hype": False,
  "card": [{"type": "scales", "y": 1000, "at": "At halfway", "lag": -0.3, "tilt": 0.14, "clear": False,
            "left": {"name": "Man United", "value": t23[0][2], "color": "#d6283b", "text": "#ffffff"}, "right": {"name": "Man City", "value": t23[1][2], "color": SKY, "text": "#1c2c5b"}},
           stamp("−1", "one point behind", sub="after matchday 23", color=RED, y=1540, size=100, lag=-0.1), HUD("Championship · halfway")]})

# 3 the poll as it ended (50 / 50 / 0, the bars already filled); TIED slams on "tied"; on "signed both" the poll goes and both walk in in City's kit, SIGNED BOTH slams
B.append({"kicker": "Your poll · a centre-back for January", "headline": "Your vote: [3–3].", "cut": True, "transition": "whip", "whipDir": -1, "scene": S_ETI, "accent": TEAL, "lights": 0.8, "flashes": 8, "hype": False,
  "camFrom": {"pos": [0, 1.5, -3.6], "tgt": [0, 1.25, 10]}, "camera": {"pos": [0, 1.5, -2.6], "tgt": [0, 1.25, 10]}, "move": 5, "moveEase": "linear",
  "players": [P(kit=CITY, x=-0.7, z=1.3, front=True, enter="walk", fromZ=6.5, at="signed both", lag=-0.7, label="Mavropanos", labelAt="signed both", labelLag=0.2, **MAVRO),
              P(kit=CITY, x=0.7, z=1.3, front=True, enter="walk", fromZ=7.0, at="signed both", lag=-0.55, label="Doyle", labelAt="signed both", labelLag=0.35, **DOYLE)],
  "card": [{"type": "poll", "y": 1000, "delay": -0.2, "question": "Who should City sign?", "clear": False, "hideAt": "So City", "hideLag": -0.1,
            "options": [{"label": nm, "color": c, "fill": p / 100, "pct": f"{p}%"} for (nm, p), c in zip(POLL, ("#7a263a", "#d6283b", "#9aa1ad"))]},
           stamp("TIED", "tied", sub=f"3 votes each · {VOTES} votes", color=GOLD, y=1420, size=100, lag=-0.05, hideAt="So City", hideLag=-0.1),
           stamp("SIGNED BOTH", "signed both", sub="January · simulated", color=GOLD, y=1540, size=84, lag=0.1), HUD("Season 4 · the January window")]})

# 4 the two signings as squad cards (sim rating, real numbers this season, ESPN): Mavropanos lands on his name, Doyle on his; BUYBACK on "buyback clause"
RAR = lambda o: 'elite' if o >= 85 else 'gold' if o >= 75 else 'silver' if o >= 65 else 'bronze'
def card(nm, look, dx, entry, cells, sub, at, **k):
    d = {"type": "scard", "y": 1090, "name": nm, "pos": "CB", "ovr": RT[nm]['ovr'], "rarity": RAR(RT[nm]['ovr']), "player": dict(kit=CITY, **{**look, "name": "", "num": None}), "badge": BADGE,
         "rows": [{"label": sub, "cells": cells}], "foot": "sim rating · real stats (ESPN)", "entry": entry, "dx": dx, "scale": 0.8, "ribbon": "Fan pick", "at": at, "lag": -0.15, "clear": False}
    d.update(k); return d
B.append({"kicker": "The January signings", "headline": "The signings: [both].", "cut": True, "transition": "whip", "scene": S_NIGHT, "accent": TEAL, "lights": 0.65, "focus": 0.4, "flashes": 8, "hype": False,
  "camFrom": {"pos": [1.2, 1.6, -3.6], "tgt": [0, 1.3, 10]}, "camera": {"pos": [-0.8, 1.6, -2.0], "tgt": [0, 1.3, 10]}, "move": 7, "moveEase": "linear", "players": [],
  "card": [card("Mavropanos", MAVRO, -235, "left", [[MV['g'], "league goals"], [MV['starts'], "starts"]], "West Ham · this season", "Mavropanos", tilt=-0.05),
           card("Doyle", DOYLE, 235, "right", [[DY['starts'], "starts"], [DY['g'], "goals"]], "Wrexham · this season", "Callum Doyle", tilt=0.05, seed=17),
           stamp("BUYBACK", "buyback clause", sub="City's option when they sold him in 2025 · per ESPN", color=GOLD, y=1530, size=70, lag=-0.1), HUD("Season 4 · the January window")]})

# 5 the odds the moment they signed (seed 9, 10,000 runs of matchdays 24-46): 100 balls into City's finishing places, 15 land in the title bin
dist = balls(O8['md23_both']['pos'], 1, 6, (1, 1), C23)
B.append({"kicker": "10,000 second halves simulated", "headline": "Still [United's] title.", "cut": True, "transition": "whip", "whipDir": -1, "scene": S_SIM, "accent": RED, "lights": 0.5, "focus": 0.35, "players": [],
  "camFrom": {"pos": [-16, 30, -40], "tgt": [0, 0, 10]}, "camera": {"pos": [10, 10, -16], "tgt": [0, 0, 16]}, "move": 6, "moveEase": "linear",
  "card": [{"type": "plinko", "y": 1060, "w": 960, "h": 1080, "dist": dist, "positions": [1, 6], "n": 100, "each": "1 ball = 100 seasons", "title": "Where Man City finish · with both",
            "startAt": "The model", "startLag": 0.0, "dur": 3.0, "delay": 0, "clear": False, "zone": {"from": 1, "to": 1, "label": "title", "color": GOLD}, "count": {"label": "title"},
            "stamp": {"text": f"{C23}%", "sub": "CITY'S TITLE CHANCE", "color": GOLD}, "stampAt": "Fifteen percent", "stampLag": -0.1},
           hud("season form only", runs=10000, countAt="The model", dur=1.4)]})

# 6 Doyle's debut at Cardiff (matchday 24): a header from a cross on "two goals", then 6-1
pl6, cards6, camk6 = goal_cross("two goals", CITY, LGK, CAR, lag=0.0, label="Doyle", scorer=dict(DOYLE))
B.append({"kicker": "Matchday 24 · Cardiff away · simulated", "headline": "Doyle's debut: [two goals].", "cut": True, "transition": "whip", "scene": S_CAR, "accent": GREEN, **camk6, "players": pl6,
  "card": cards6 + [stamp("6–1", "Six–one", sub="Cardiff 1–6 Man City", color=GREEN, y=1540, size=110, lag=-0.1), HUD("Championship · matchday 24")]})

# 7 the Etihad derby (matchday 30): a drone sweep over the ground, then Haaland dribbles in and scores on "first minute", a cut to him celebrating, the clock races to 3' on "the third"
pl7, cards7, camk7, _ = goal_dribble("first minute", CITY, GK_GREEN, MUN, mate_kit=CITY, foot="left", label="Haaland", scorer={k: v for k, v in HAAL.items() if k != "foot"}, cut=False)
B.append({"kicker": "Matchday 30 · the Etihad", "headline": "United at the [Etihad].", "cut": True, "transition": "whip", "whipDir": -1, "scene": S_ETI, "accent": SKY, "lights": 0.8, "flashes": 16, "hype": False,
  "camFrom": {"pos": [-34, 30, -40], "tgt": [0, 0, 4]}, "camera": {"pos": [20, 16, -26], "tgt": [0, 0, 6]}, "move": 4, "moveEase": "linear", "players": [],
  "card": [bug(MCI, MUNB, [0, 0], "KO"), HUD("Championship · matchday 30")],
  "shots": [{"at": "Haaland scores", "lag": -1.05, "cut": True, "headline": "1 minute: [Haaland].", **camk7, "players": pl7,
             "card": cards7 + [bug(MCI, MUNB, [1, 0], "1'", [0, 0], "first minute", 0.25, hideAt="the third", hideLag=-0.3),
                               {**bug(MCI, MUNB, [2, 0], "3'", [1, 0], "the third", 0.1), "at": "the third", "lag": -0.3},
                               {"type": "clock", "y": 1500, "scale": 0.7, "at": "And the third", "lag": -0.35, "from": 1, "to": 3, "dur": 0.7, "events": [{"min": 3, "text": "3' Haaland · 2–0"}]},
                               HUD("Championship · matchday 30")]}]})

# 8 the rest of the derby goal by goal (seed 2038 minutes): a seesaw, Dorgu 42', Foden 75', Fernandes 79', then the whistle and FULL TIME
side = {"City": "left", "United": "right"}
items8 = [{"side": side[s], "min": f"{m}'", "who": w, "score": sc.replace('-', '–'), **({"t": 0.0} if m <= 3 else {"at": w, "lag": -0.15})} for m, s, w, sc in GOALS]
B.append({"kicker": "Matchday 30 · Man City v Man United · simulated", "headline": "Then it gets [nervy].", "cut": True, "transition": "whip", "scene": S_ETI, "accent": RED, "lights": 0.7,
  "focus": 0.35, "fans": True, "flashes": 10, "hype": False, "camFrom": {"pos": [6, 2.4, 18], "tgt": [0, 1.2, 40]}, "camera": {"pos": [-6, 3.2, 22], "tgt": [0, 1.2, 40]}, "move": 6, "moveEase": "linear",
  "players": [P(kit=MUN, x=-1.2, z=30, front=True, action="celebrate", actionAt="Dorgu", actionLag=0.1, **UTD7), P(kit=CITY, x=1.4, z=31, front=True, action="celebrate", actionAt="Foden", actionLag=0.1, **HAAL)],
  "card": [{"type": "seesaw", "y": 1160, "rowH": 100, "delay": 0.0, "title": "Man City v Man United · matchday 30", "clear": False,
            "left": {"name": "Man City", "color": SKY, "text": "#1c2c5b"}, "right": {"name": "Man United", "color": "#d6283b", "text": "#ffffff"}, "items": items8},
           {"type": "sound", "name": "whistle", "at": "hold on", "lag": 0.1},
           stamp("FULL TIME", "hold on", sub="Man City 3–2 Man United", color=GREEN, y=1560, size=76, lag=0.05), HUD("Championship · matchday 30")]})

# 9 RE-HOOK (pattern break: a glitch): the table climbs, City's row to 1st on "City go top"; then the model still backs United: a dial swings and settles on 68% for United
B.append({"kicker": "After matchday 30", "headline": "City go [top].", "cut": True, "transition": "whip", "scene": S_NIGHT, "accent": GOLD, "lights": 0.6, "focus": 0.4, "hype": False,
  "camFrom": {"pos": [9.0, 1.6, 22.0], "tgt": [0, 1.2, 40]}, "camera": {"pos": [-7.0, 2.2, 24.0], "tgt": [0, 1.2, 40]}, "move": 5, "moveEase": "linear", "players": [],
  "card": [{"type": "climb", "y": 690, "w": 860, "rowH": 70, "delay": 0.0, "show": 3, "stepDur": 0.6, "title": "Championship · the top three", "focus": "Manchester City", "zones": ZONES, "colors": COLORS, "clear": False,
            "steps": [{"rows": rows(29, 3), "label": res(29)}, {"at": "City go top", "lag": -0.45, "rows": rows(30, 3), "label": res(30)}]},
           {"type": "gauge", "y": 1340, "r": 280, "at": "the model", "lag": -0.2, "title": "Title chance · 10,000 runs", "zones": [{"label": "Man City", "color": SKY}, {"label": "Man United", "color": "#d6283b"}],
            "value": U30 / 100, "settleAt": "sixty-eight percent", "settleLag": -0.6, "verdict": f"UNITED {U30}%", "verdictColor": "#ff4d5e", "clear": False}, HUD("Championship · after matchday 30")],
  "glitch": [{"at": "And the model", "lag": -0.1, "dur": 0.35, "amount": 0.7}]})

# 10 the run-in: City's and United's points race (the second half drawn), then Mavropanos heads in v Bolton (matchday 45), then the champions celebrate under confetti
pl10, cards10, camk10 = goal_cross("Mavropanos scores", CITY, LGK, BOL, lag=0.0, label="Mavropanos", scorer=dict(MAVRO))
champ = [P(kit=CITY, x=0, z=1.2, front=True, chest=True, trophy=True, pose="arms_up", **HAAL),
         P(kit=CITY, x=-1.3, z=2.4, front=True, action="celebrate", **MAVRO), P(kit=CITY, x=1.35, z=2.6, front=True, action="celebrate", actionDelay=0.2, **DOYLE)]
B.append({"kicker": "Matchdays 31–46 · simulated", "headline": "City never [give it back].", "cut": True, "transition": "whip", "whipDir": -1, "scene": S_SIM, "accent": GOLD, "lights": 0.5, "focus": 0.35, "players": [], "hype": False,
  "camFrom": {"pos": [-24, 26, -40], "tgt": [0, 0, 6]}, "camera": {"pos": [22, 14, -22], "tgt": [0, 0, 6]}, "move": 6, "moveEase": "linear",
  "card": [{"type": "pace", "y": 1090, "delay": 0.0, "startT": 0.1, "dur": 1.6, "warp": [[0, 0.5], [1, 1]], "title": "Points after each matchday", "names": {"expected": "Man United", "actual": "Man City"},
            "expected": [pts(m, 'Manchester United') for m in range(1, 47)], "actual": [pts(m) for m in range(1, 47)],
            "pins": [{"i": 29, "label": "DERBY 3–2", "color": SKY}, {"i": 44, "label": "TITLE", "color": GOLD, "dy": -50}], "clear": False}, HUD("Championship · matchdays 31–46")],
  "shots": [{"at": "Bolton at home", "lag": -0.2, "cut": True, "transition": "whip", "headline": "Matchday 45: [Bolton].", "kicker": "Matchday 45 · Bolton at home · simulated", "scene": S_ETI, "lights": 1, "focus": 0,
             **camk10, "players": pl10, "card": cards10 + [stamp("4–1", "four–one", sub="Man City v Bolton", color=GREEN, y=1540, size=100, lag=-0.1), HUD("Championship · matchday 45")]},
            {"at": "Champions", "lag": -0.15, "cut": True, "headline": "[Champions].", "scene": S_ETI, "lights": 0.9, "focus": 0, "flashes": 24, "players": champ,
             "camFrom": {"pos": [1.2, 1.5, -3.4], "tgt": [0, 1.4, 8]}, "camera": {"pos": [-1.0, 1.4, -2.2], "tgt": [0, 1.5, 8]}, "move": 3, "moveEase": "linear",
             "card": [stamp("CHAMPIONS", "Champions", sub="with a game to spare", color=GOLD, y=1540, size=84, lag=0.0), HUD("Championship · matchday 45")],
             "confetti": True, "confettiAt": "Champions", "punch": [{"at": "Champions", "lag": 0.0, "amount": 0.12, "dur": 1.2}]}]})

# 11 the totals: an odometer rolls to 102 (gold, confetti), Haaland with the trophy, his 31 pops on "thirty-one"
B.append({"kicker": "Season 4 · the final numbers · simulated", "headline": "[102] points.", "cut": True, "transition": "whip", "scene": S_NIGHT, "accent": GOLD, "lights": 0.8, "flashes": 16, "hype": False,
  "camFrom": {"pos": [0.5, 1.5, -2.9], "tgt": [0, 1.35, 8]}, "camera": {"pos": [-0.3, 1.5, -2.0], "tgt": [0, 1.35, 8]}, "move": 5, "moveEase": "linear",
  "players": [P(kit=CITY, x=0, z=0.6, front=True, chest=True, trophy=True, pose="arms_up", tag=E8['haaland'], tagLabel="league goals", tagAt="thirty-one", tagLag=-0.2, **HAAL)],
  "card": [{"type": "odometer", "y": 1580, "from": t23[1][2], "to": pts(46), "digits": 3, "scale": 0.62, "label": "points", "target": pts(46), "rollAt": "A hundred and two", "rollLag": -0.6, "dur": 1.1, "clear": False},
           HUD("Championship · final table")]})

# 12 who else went up (the standing rule): three tiles flip, City CHAMPIONS (already), United on "United, second", West Ham on "West Ham"; then the play-off final's winning penalty
plP, cardsP, camkP = penalty("final", WHU, SOUGK, outcome="scored", corner=-1, label="West Ham", kicker=dict(skin="#e7b593", hair="#141010", num=10, name=""), ref=False)
B.append({"kicker": "Promoted to the Premier League · simulated", "headline": "Who else [went up]?", "cut": True, "transition": "whip", "whipDir": -1, "scene": S_ETI, "accent": GREEN, "lights": 0.6, "focus": 0.3, "flashes": 14,
  "players": [P(kit=CITY, x=-1.2, z=2.8, front=True, action="celebrate", **MAVRO), P(kit=CITY, x=1.3, z=3.6, front=True, action="celebrate", actionDelay=0.2, **DOYLE), P(kit=CITY, x=0.1, z=5.5, front=True, action="celebrate", actionDelay=0.1, **HAAL)],
  "camFrom": {"pos": [1.8, 1.7, -6.4], "tgt": [0, 1.2, 8]}, "camera": {"pos": [-1.6, 1.9, -4.2], "tgt": [0, 1.2, 8]}, "move": 6, "moveEase": "linear", "hype": False,
  "card": [{"type": "fates", "y": 1100, "title": "Promoted to the Premier League", "delay": -0.05, "clear": False, "items": [
              {"name": "Man City", "sub": f"1st · {pts(46)} pts", "badge": BADGE, "fate": "win", "label": "CHAMPIONS"},
              {"name": "Man United", "sub": f"2nd · {E8['table_final'][1][2]} pts", "badge": BG["MUN"], "fate": "up", "label": "PROMOTED", "at": "United, second", "lag": -0.2},
              {"name": "West Ham", "sub": "play-offs", "badge": BG["WHU"], "fate": "up", "label": "PROMOTED", "at": "And West Ham", "lag": -0.1}]}, HUD("Championship · final table")],
  "shots": [{"at": "on penalties", "lag": -0.35, "cut": True, "transition": "whip", "headline": "Play-off final: [penalties].", "kicker": "Play-off final · West Ham v Southampton · simulated", "scene": S_WEM,
             "lights": 0.95, "focus": 0, **camkP, "players": plP,
             "card": cardsP + [stamp("WON ON PENS", "final", sub="2–2 v Southampton", color=GREEN, y=1550, size=74, lag=0.35), HUD("Play-off final")]}]})

# 13 who went down: three shields on a stage floor, each drops through its trapdoor on its name
B.append({"kicker": "Relegated to League One · simulated", "headline": "Down go [three].", "cut": True, "transition": "whip", "scene": S_SIM, "accent": RED, "lights": 0.45, "focus": 0.4, "players": [], "hype": False,
  "camFrom": {"pos": [0, 7, -24], "tgt": [0, 4, 40]}, "camera": {"pos": [0, 5, -14], "tgt": [0, 4, 40]}, "move": 4, "moveEase": "linear",
  "card": [{"type": "trapdoor", "y": 1180, "scale": 1.15, "delay": -0.3, "clear": False, "items": [
              {"name": "Bolton", "badge": BG["BOL"], "at": "Bolton", "lag": -0.1}, {"name": "Charlton", "badge": BG["CHA"], "at": "Charlton", "lag": -0.1}, {"name": "Lincoln", "badge": BG["LIN"], "at": "Lincoln", "lag": -0.1}]},
           HUD("Championship · final table")]})

# 14 the journey: League Two -> League One -> League One -> Championship -> Premier League, the gold marker reaching each stop on its word
GREY = "#5c6370"
B.append({"kicker": "Man City in League Two · four seasons", "headline": "Four seasons. [Three titles].", "cut": True, "transition": "whip", "whipDir": -1, "scene": S_ETI, "accent": GOLD, "lights": 0.6, "focus": 0.4, "flashes": 12, "hype": False,
  "camFrom": {"pos": [-1.5, 1.6, -6.0], "tgt": [0, 1.2, 8]}, "camera": {"pos": [1.4, 1.8, -4.4], "tgt": [0, 1.2, 8]}, "move": 6, "moveEase": "linear",
  "players": [P(kit=CITY, x=-1.2, z=2.8, front=True, action="celebrate", **MAVRO), P(kit=CITY, x=1.3, z=3.6, front=True, action="celebrate", actionDelay=0.2, **DOYLE)],
  "card": [{"type": "career", "y": 1090, "delay": 0.0, "rowH": 168, "title": "Man City · season by season · simulated", "clear": False, "items": [
              {"name": "League Two", "sub": "season 1", "color": GREY, "result": "CHAMPIONS", "good": True, "at": "League Two", "lag": -0.5},
              {"name": "League One", "sub": "season 2", "color": GREY, "result": "LOST PLAY-OFF FINAL", "at": "Three titles", "lag": -0.6},
              {"name": "League One", "sub": "season 3", "color": GREY, "result": "CHAMPIONS", "good": True, "at": "Three titles", "lag": -0.1},
              {"name": "Championship", "sub": "season 4", "color": GREY, "result": "CHAMPIONS", "good": True, "at": "titles later", "lag": 0.1},
              {"name": "Premier League", "sub": "season 5", "color": SKY, "result": "BACK", "good": True, "at": "Premier League", "lag": -0.5}]}, HUD("four seasons · simulated")]})

# 15 the question (user, 8 Dec 2026: "the poll at the end should be who should we sign next"): the team sheet, Moylan's left-wing disc rings red on "left winger"
# (the model's biggest gap to a Premier League side: squad8.json upgrade_to_premier_league_average); then a cut to three real Premier League left wingers (ESPN, left_wing.json),
# each card on his name, and the poll (no results: the poll is the user's to run)
LW = {p_['name']: p_ for p_ in json.load(open(D + 'left_wing.json'))['players']}
UP = Q8['upgrade_to_premier_league_average']; assert max(UP, key=UP.get) == 'Moylan' and 'need a left winger' in VO[14]                        # "The model says City need a left winger"
BAR, ROG, BCL = LW['Harvey Barnes'], LW['Morgan Rogers'], LW['Bradley Barcola']
assert (BAR['club'], BAR['g'], BAR['a'], BAR['left'], BAR['starts']) == ('Newcastle United', 6, 2, 14, 14)
assert max(LW.values(), key=lambda p_: p_['g'] + p_['a'])['name'] == 'Harvey Barnes'                                                                  # the most goals + assists of any Premier League left winger (5+ starts on the left)
assert (ROG['club'], ROG['g'], ROG['a']) == ('Chelsea', 5, 2) and (BCL['club'], BCL['g'], BCL['a']) == ('Liverpool', 1, 4)
assert 'Barnes, Rogers or Barcola' in VO[14] and VO[15] == 'Follow for more.' and len(VO) == 16
# Rogers: signed by Man City from West Brom in 2019 and left without a first-team game; Chelsea paid Aston Villa a reported British-record GBP 117m in July 2026 (Sky Sports, Al Jazeera)
NEW8 = {'McCracken': (0.5, 0.9), 'Lewis': (0.86, 0.66), 'Doyle': (0.36, 0.72), 'Mavropanos': (0.64, 0.72), "O'Reilly": (0.14, 0.66), 'Iroegbunam': (0.35, 0.5), 'Ward-Prowse': (0.65, 0.5),
        'Bowen': (0.82, 0.3), 'Foden': (0.5, 0.32), 'Moylan': (0.18, 0.3), 'Haaland': (0.5, 0.12)}
assert set(NEW8) == set(RT)
NEW_KIT = kit("#111111", "#111111", "#111111", text="#ffffff", stripes=["#111111", "#f4f4f2"])
CHE = kit("#034694", "#034694", "#ffffff", text="#ffffff")
LIV = kit("#c8102e", "#c8102e", "#c8102e", text="#ffffff")
def cand(name, tag, kt, sx, word, lag, stats, note, skin, hair, y=960, w=290, h=400):
    return {"type": "pcard", "y": y, "w": w, "h": h, "shiftX": sx, "side": "left" if sx < 0 else "right", "at": word, "lag": lag,
            "player": dict(kit=kt, skin=skin, hair=hair, name=""), "tag": tag, "caption": name, "stats": stats, "statsNote": note, "clear": False}
B.append({"kicker": "Next season · the Premier League", "headline": "Next: the [Premier League].", "cut": True, "transition": "whip", "scene": S_ETI, "accent": GOLD, "lights": 0.6, "focus": 0.35, "hype": False,
  "camFrom": {"pos": [26, 24, -38], "tgt": [0, 0, 5]}, "camera": {"pos": [-20, 18, -30], "tgt": [0, 0, 5]}, "move": 5, "moveEase": "linear", "players": [],
  "card": [{"type": "lineup", "y": 1080, "delay": 0.0, "w": 700, "title": "Man City · the XI", "clear": False, "instant": True,
            "items": [dict({"name": nm, "x": x, "y": y, "color": SKY, "ink": "#1c2c5b"}, **({"warnAt": "left winger", "warnLag": -0.4} if nm == 'Moylan' else {})) for nm, (x, y) in NEW8.items()]},
           stamp("LEFT WING", "left winger", sub="the model's biggest gap", color=RED, y=1640, size=90, lag=-0.1)],
  "shots": [{"at": "Barnes", "lag": -1.2, "cut": True, "transition": "whip", "whipDir": -1, "headline": "Who should City [sign next]?", "kicker": "Your vote · a left winger",
             "lights": 0.55, "focus": 0.3, "camFrom": {"pos": [0, 1.6, -3.0], "tgt": [0, 1.3, 10]}, "camera": {"pos": [0, 1.6, -1.8], "tgt": [0, 1.3, 10]}, "move": 5, "moveEase": "linear", "players": [],
             "card": [cand("Harvey Barnes", "NEWCASTLE", NEW_KIT, -335, "Barnes", -0.2, [[BAR['g'], "goals"], [BAR['a'], "assists"]], "real stats · Premier League", "#e8b896", "#2a1d14"),
                      cand("Morgan Rogers", "CHELSEA", CHE, 0, "Rogers", -0.3, [[ROG['g'], "goals"], [ROG['a'], "assists"]], "ex-City academy", "#7a4e32", "#141010"),
                      cand("Bradley Barcola", "LIVERPOOL", LIV, 335, "Barcola", -0.3, [[BCL['g'], "goals"], [BCL['a'], "assists"]], "real stats · Premier League", "#6b4430", "#141010"),
                      {"type": "poll", "y": 1560, "delay": 0.15, "question": "Who should City sign next?", "clear": False,
                       "options": [{"label": "Barnes", "color": "#9aa0a8", "fill": 0.45}, {"label": "Rogers", "color": "#034694", "fill": 0.45}, {"label": "Barcola", "color": "#c8102e", "fill": 0.45}]}]}]})

save(V, B, lines, "Man City in League Two · Part 8", accent=GOLD, hook='clash', vote=True)
