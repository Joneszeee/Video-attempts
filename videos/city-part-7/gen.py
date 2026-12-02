# Builds videos/city-part-7/spec.json (run from the repo root). Man City in League Two, Part 7: the Championship (season 4), matchdays 6-23: the Old Trafford derby and the run to halfway.
# Every score, position, table and odds figure comes from videos/city-league-two/data/ep7.json (seed 2034, the same stream as Part 6, fixed before running) and odds7.json (seed 9);
# the derby's scorers and minutes and City's season numbers come from squad7.json (seed 2037, fixed before running). The derby poll is the user's screenshot (30 Nov 2026).
# The centre-backs' real numbers are ESPN's (p7_real.json and the rosters, 30 Nov 2026). Nothing about the poll's result is shown (the poll is the user's to run).
import json
import sys
sys.path.insert(0, 'engine')
from lib import *

D = 'videos/city-league-two/data/'
E7 = json.load(open(D + 'ep7.json')); E6 = json.load(open(D + 'ep6.json')); Q7 = json.load(open(D + 'squad7.json')); O7 = json.load(open(D + 'odds7.json'))
R7 = json.load(open(D + 'p7_real.json')); S6 = json.load(open(D + 'squad6.json'))
L = {g['md']: g for g in E7['log']}
snap = lambda md: E7['snaps'][str(md)]
pos = lambda md, club='Manchester City': next(r[0] for r in snap(md) if r[1] == club)
pts = lambda md, club='Manchester City': next(r[2] for r in snap(md) if r[1] == club)
# --- every number the voice says, checked against the data (a wrong number stops the build)
POLL = [("City win", 48), ("Draw", 4), ("City lose", 48)]; VOTES = 29; assert sum(p for _, p in POLL) == 100 and POLL[0][1] == POLL[2][1] == 48       # "Forty-eight, forty-eight"
assert E7['seed'] == 2034 and E7['mds'] == 23 and Q7['seed'] == 2037 and O7['seed'] == 9
assert [E7['log'][i] for i in range(5)] == E6['log']                                                                                                     # Part 6 reproduced
g6 = L[6]; assert (g6['opp'], g6['venue'], g6['score'], g6['haaland'], g6['pos']) == ('Queens Park Rangers', 'A', '1-1', False, 1)                       # "QPR away. No Haaland. One-one, and City go top"
g7 = L[7]; assert (g7['opp'], g7['venue'], g7['score'], g7['haaland'], g7['foden'], g7['pos']) == ('Manchester United', 'A', '0-2', False, False, 4)       # "Haaland's out again. And so is Foden" / "drop to fourth"
DG = Q7['derby']; assert DG['md'] == 7 and DG['home'] == 'Manchester United' and DG['score'] == [2, 0]
assert [(g['min'], g['side'], g['scorer'], g['score']) for g in DG['goals']] == [(76, 'United', 'Joshua Zirkzee', '1-0'), (76, 'United', 'Joshua Zirkzee', '2-0')]   # "Seventy-six minutes: Zirkzee. Same minute: Zirkzee again"
assert (L[10]['opp'], L[10]['res'], L[10]['score']) == ('Watford', 'L', '1-3') and (L[11]['opp'], L[11]['res'], L[11]['score'], L[11]['hgoals']) == ('Lincoln City', 'W', '5-1', 4)
assert (L[12]['opp'], L[12]['res'], L[12]['score'], L[12]['pos']) == ('MK Dons', 'L', '1-3', 6)                                                      # "Watford beat them … four at Lincoln … MK Dons … Sixth"
run = [L[m]['res'] for m in range(13, 24)]; assert 'L' not in run and len(run) == 11 and run.count('W') == 8 and run.count('D') == 3                       # "Eleven games. Eight wins, three draws"
assert L[12]['res'] == 'L'
top = E7['table_md23']; assert top[0][1] == 'Manchester United' and top[1][1] == 'Manchester City' and top[0][2] - top[1][2] == 1                       # "Halfway: second. One point behind United"
NOW = O7['odds']['now']; pr = round(100 * NOW['promoted']); tu = round(100 * NOW['clubs']['Manchester United']['title']); tc = round(100 * NOW['title'])
assert pr == 90 and tu == 90 and tc == 10 and tu == max(round(100 * v['title']) for v in NOW['clubs'].values())                                          # "ninety percent to go up … United … ninety percent"
UP = S6['upgrade_to_premier_league_average']; assert sorted(UP, key=lambda n: -UP[n])[:2] == ['Scarr', 'Watts']                                          # "The weak spot? The centre-backs"
RT = S6['ratings']; assert (RT['Watts']['ovr'], RT['Scarr']['ovr']) == (55, 54)
CB3 = {k: round(100 * O7['odds']['cb_' + k]['promoted'], 1) for k in ('Mavropanos', 'Doyle', 'Stephens')}
assert max(CB3, key=CB3.get) == 'Stephens' and all(v > 100 * NOW['promoted'] for v in CB3.values())                                                  # "Jack Stephens: the model's pick"
RP = R7['players']; MV, DY, ST = RP['Konstantinos Mavropanos'], RP['Callum Doyle'], RP['Jack Stephens']
assert (MV['club'], MV['g'], MV['cb_starts'], MV['starts']) == ('West Ham United', 7, 16, 16)                                                         # "seven league goals this season, as a centre-back"
assert (DY['club'], DY['age'], DY['cb_starts'], DY['g']) == ('Wrexham', 23, 17, 2) and (ST['club'], ST['cb_starts'], ST['cb_against']) == ('Southampton', 12, 9)
HG = sum(L[m]['hgoals'] for m in range(1, 24)); assert HG == E7['haaland'] == Q7['season_md1_23']['Haaland']['goals'] == 14

CITY = kit(SKY, "#ffffff", SKY, text="#1c2c5b")
MUN = kit("#d6283b", "#ffffff", "#111111", text="#ffffff")
QPR = kit("#1d5ba4", "#ffffff", "#ffffff", text="#ffffff", hoops=["#1d5ba4", "#ffffff"])
LIN = kit("#d6283b", "#111111", "#d6283b", text="#ffffff", stripes=["#d6283b", "#ffffff"])
WHU = kit("#7a263a", "#ffffff", "#7a263a", text="#1bb1e7")
WRX = kit("#d6283b", "#ffffff", "#d6283b", text="#ffffff")
SOU = kit("#d71920", "#111111", "#d71920", text="#ffffff", stripes=["#d71920", "#ffffff"])
GK_CITY = GK_GREEN
LGK = kit("#f7d117", "#111111", "#f7d117", text="#111111")
HAAL = dict(skin="#f1d3bd", hair="#d9b46a", name="HAALAND", num=9, foot="left")
ZIRK = dict(name="ZIRKZEE", num=11, skin="#b07a55", hair="#141010")
MCI = {"name": "MCI", "color": SKY}; MUNB = {"name": "MUN", "color": "#d6283b"}
S_UTD = stadium(["#d6283b", "#ffffff", "#111111", "#d6283b"], 41)
S_QPR = stadium(["#1d5ba4", "#ffffff", "#1d5ba4", SKY], 17)
S_LIN = stadium(["#d6283b", "#ffffff", "#111111", SKY], 27)
S_ETI = stadium([SKY, "#ffffff", SKY, "#1c2c5b"], 6)
S_NIGHT = stadium(["#ffffff", "#1c2c5b", SKY], 9)
S_SIM = stadium(["#2a2f3a", "#3a4356", "#1c2029", "#2c5a66"], 21)
S_WHU = stadium(["#7a263a", "#1bb1e7", "#ffffff", "#7a263a"], 35)
COLORS = {"Manchester City": SKY, "Manchester United": "#d6283b", "Sunderland": "#d6283b", "West Bromwich Albion": "#1c3f8a", "MK Dons": "#e8e8ea", "Crystal Palace": "#1b458f", "Portsmouth": "#1d4fa8",
          "Stockport County": "#1b4fb5", "Blackburn Rovers": "#2d6cc0", "West Ham United": "#7a263a", "Birmingham City": "#1d4fa8", "Southampton": "#d71920", "Bristol City": "#d6283b",
          "Norwich City": "#f7d117", "Millwall": "#1c2c5b", "Sheffield United": "#d6283b", "Watford": "#f7d117", "Wrexham": "#d6283b", "Swansea City": "#ffffff", "Queens Park Rangers": "#1d5ba4"}
ZONES = [{"from": 1, "to": 2, "color": GREEN}, {"from": 3, "to": 6, "color": TEAL}]
def rows(md, n=6): return [[r[0], r[1], r[2]] for r in snap(md)[:n]]
def res(md): g = L[md]; return f"MD{md} · {g['res']} {g['score'].replace('-', '–')} {g['opp'].replace(' City', '').replace('Queens Park Rangers', 'QPR').replace('Manchester United', 'Man United')}"

V, lines = start('videos/city-part-7/')
B = []

# 1 hook: a stakes question with the viewers' own tie. Frame 0: Haaland and a United player face to face under the Old Trafford lights (name pills already up), the derby poll as it ended
# (48 / 4 / 48, the bars already filled), every headline word readable; on "split it" (about 1.3 s) DEAD HEAT slams with a shake.
B.append({"kicker": "Man City in League Two, Part 7 · a football simulation", "headline": "City or United? [48–48].", "hookWords": True, "scene": S_UTD, "accent": TEAL, "lights": 0.8, "flashes": 12, "hype": False,
  "camFrom": {"pos": [0, 1.45, -2.4], "tgt": [0, 1.1, 10]}, "camera": {"pos": [0, 1.45, -1.75], "tgt": [0, 1.1, 10]}, "move": 4.8, "moveEase": "linear",
  "players": [P(kit=CITY, x=-0.62, z=1.0, front=True, chest=True, label="Man City", labelDelay=-0.45, **HAAL),
              P(kit=MUN, skin="#8a5a3c", hair="#141010", name="", num=7, x=0.62, z=1.0, front=True, chest=True, label="Man United", labelDelay=-0.25)],
  "card": [{"type": "poll", "y": 1560, "delay": -2.0, "question": "What will the result be?", "clear": False,
            "options": [{"label": "City win", "color": SKY, "fill": 0.48, "pct": "48%"}, {"label": "Draw", "color": "#9aa1ad", "fill": 0.04, "pct": "4%"}, {"label": "City lose", "color": "#d6283b", "fill": 0.48, "pct": "48%"}]},
           stamp("DEAD HEAT", "split it", sub=f"your derby poll · {VOTES} votes", color=GOLD, y=880, size=92, lag=-0.15)],
  "speedlines": [{"t": 0.0, "dur": 0.9, "amount": 0.7}], "shake": [{"at": "split it", "lag": -0.1, "amount": 14}]})

# 2 matchday 6 at QPR: Haaland breaks up into pixels on "No Haaland"; the 1-1 bug; then City's row climbs to the top (2nd -> 1st) on "City go top"
B.append({"kicker": "Matchday 6 · away", "headline": "QPR away: [1–1].", "cut": True, "transition": "whip", "scene": S_QPR, "accent": TEAL, "lights": 0.75, "hype": False,
  "camFrom": {"pos": [0.3, 1.5, -3.6], "tgt": [0, 1.25, 10]}, "camera": {"pos": [-0.2, 1.5, -2.6], "tgt": [0, 1.25, 10]}, "move": 4.0, "moveEase": "linear",
  "players": [P(kit=CITY, x=0, z=0.6, front=True, chest=True, vanishAt="No Haaland", vanishLag=0.05, vanishDur=1.4, pixelColor=SKY, **HAAL)],
  "card": [bug({"name": "QPR", "color": "#1d5ba4"}, MCI, [1, 1], "MD6", [0, 0], "One–one", 0.0), hud("Championship · matchday 6", counter=False),
           {"type": "climb", "y": 1230, "w": 860, "rowH": 70, "at": "One–one", "lag": 0.1, "show": 6, "stepDur": 0.7, "title": "Championship · the top six", "focus": "Manchester City", "zones": ZONES, "colors": COLORS, "clear": False,
            "steps": [{"rows": rows(5), "label": "after MD5"}, {"at": "City go top", "lag": -0.15, "rows": rows(6), "label": res(6)}]}]})

# 3 Old Trafford: the team sheet with the sim ratings; Haaland's disc rings red on "Haaland's out again", Foden's on "Foden"; OUT stamps
RC = {"bronze": ("#d8a070", "#2b1a0e"), "silver": ("#e4e8ee", "#1c2430"), "gold": ("#f1c453", "#3a2a06"), "elite": ("#22305f", "#f1c453")}
rar = lambda ovr: 'elite' if ovr >= 85 else 'gold' if ovr >= 75 else 'silver' if ovr >= 65 else 'bronze'
XY = {'Haaland': (0.5, 0.12), 'Foden': (0.5, 0.32), 'Moylan': (0.18, 0.3), 'Bowen': (0.82, 0.3), 'Iroegbunam': (0.35, 0.5), 'Ward-Prowse': (0.65, 0.5), 'Lewis': (0.86, 0.66), "O'Reilly": (0.14, 0.66),
      'Watts': (0.36, 0.72), 'Scarr': (0.64, 0.72), 'McCracken': (0.5, 0.9)}
def xi_items(warn):
    out = []
    for nm, (x, y) in XY.items():
        col, ink = RC[rar(RT[nm]['ovr'])]; it = {"name": nm, "x": x, "y": y, "color": col, "ink": ink, "ovr": RT[nm]['ovr']}
        if nm in warn: it.update(warnAt=warn[nm][0], warnLag=warn[nm][1])
        out.append(it)
    return out
B.append({"kicker": "Matchday 7 · Old Trafford", "headline": "The derby. [No Haaland].", "cut": True, "transition": "whip", "whipDir": -1, "scene": S_UTD, "accent": RED, "lights": 0.6, "focus": 0.4, "flashes": 10,
  "camFrom": {"pos": [-28, 24, -36], "tgt": [0, 0, 6]}, "camera": {"pos": [20, 13, -22], "tgt": [0, 0, 6]}, "move": 6, "moveEase": "linear", "players": [], "hype": False,
  "card": [{"type": "lineup", "y": 1040, "delay": 0.0, "w": 640, "title": "City · the XI · sim ratings", "clear": False, "instant": True,
            "items": xi_items({'Haaland': ("out again", -0.25), 'Foden': ("Foden", -0.2)})},
           stamp("OUT", "out again", sub="Haaland · not available", color=RED, y=1555, size=84, lag=-0.1, dx=-200, hideAt="Foden", hideLag=-0.3),
           stamp("OUT", "Foden", sub="Foden too", color=RED, y=1555, size=84, lag=-0.1, dx=200), hud("Championship · matchday 7", counter=False)]})

# 4 the goals (seed 2037): Zirkzee dribbles in and finishes on "minutes: Zirkzee" (1-0), then a cut to a cross he finishes at the far post on "again" (2-0), both in the 76th minute
pl, cards, camk, _ = goal_dribble("minutes: Zirkzee", MUN, GK_CITY, CITY, mate_kit=MUN, foot="right", label="Zirkzee", cut=False, scorer=dict(ZIRK))
pl2, cards2, camk2 = goal_cross("again", MUN, GK_CITY, CITY, lag=-0.05, label="Zirkzee", scorer=dict(ZIRK), keeper_label="McCracken", keeper_label_at="Same minute")
B.append({"kicker": "Matchday 7 · Old Trafford · simulated", "headline": "76 minutes: [Zirkzee].", "cut": True, "transition": "whip", "scene": S_UTD, "accent": RED, **camk, "players": pl,
  "card": cards + [bug(MUNB, MCI, [1, 0], "76'", [0, 0], "minutes: Zirkzee", 0.25), hud("Championship · matchday 7", counter=False)],
  "shots": [{"at": "Same minute", "lag": -0.1, "cut": True, "headline": "Same minute: [2–0].", **camk2, "players": pl2,
             "card": cards2 + [bug(MUNB, MCI, [2, 0], "76'", [1, 0], "again", 0.25), hud("Championship · matchday 7", counter=False),
                               stamp("2–0", "Two–nil", sub="Zirkzee 76' · 76' · simulated", color=RED, y=1560, size=110, lag=-0.15)]}]})

# 5 you called it: the poll comes back with the "City lose" bar, YOU CALLED IT slams; then City's row drops 1st -> 4th on "fourth". United's players celebrate behind
B.append({"kicker": "Your poll · the result", "headline": "48% of you [called it].", "cut": True, "transition": "whip", "whipDir": -1, "scene": S_UTD, "accent": RED, "lights": 0.65, "focus": 0.35, "flashes": 16,
  "camFrom": {"pos": [1.5, 1.7, -6.5], "tgt": [0, 1.2, 8]}, "camera": {"pos": [-1.2, 1.9, -4.8], "tgt": [0, 1.2, 8]}, "move": 4.5, "moveEase": "linear", "hype": False,
  "players": [P(kit=MUN, x=-1.3, z=2.5, front=True, action="celebrate", **{k: v for k, v in ZIRK.items()}), P(kit=MUN, x=1.4, z=3.4, front=True, action="celebrate", skin="#8a5a3c", hair="#141010", name="", num=7)],
  "card": [{"type": "poll", "y": 900, "delay": -0.3, "question": "What will the result be?", "clear": False, "hideAt": "City drop", "hideLag": -0.25,
            "options": [{"label": "City win", "color": SKY, "fill": 0.48, "pct": "48%"}, {"label": "Draw", "color": "#9aa1ad", "fill": 0.04, "pct": "4%"}, {"label": "City lose", "color": "#d6283b", "fill": 0.48, "pct": "48%"}]},
           stamp("YOU CALLED IT", "called it", sub="City lose · 48%", color=GOLD, y=1300, size=80, lag=-0.15, hideAt="City drop", hideLag=-0.25),
           {"type": "climb", "y": 1230, "w": 860, "rowH": 70, "at": "City drop", "lag": -0.2, "show": 6, "stepDur": 0.7, "title": "Championship · the top six", "focus": "Manchester City", "zones": ZONES, "colors": COLORS, "clear": False,
            "steps": [{"rows": rows(6), "label": "after MD6"}, {"at": "fourth", "lag": -0.3, "rows": rows(7), "label": res(7)}]}]})

# 6 the wobble: Lincoln's net from behind the goal; LOST stamps for Watford (MD10) and MK Dons (MD12) around Haaland's four (MD11, a barrage of four into the net); 6TH on "Sixth"
END = [[-2.4, 1.0, 52.3], [2.2, 1.6, 52.3], [-0.6, 0.5, 52.3], [2.8, 0.8, 52.3]]
barrage = [{"type": "ballpath", "world": True, "at": "scores four", "lag": round(-0.45 + i * 0.5, 2), "dur": 0.42, "slowmo": False, "points": [[x * -0.4, 0.11, 38], [x * 0.2, 1.4, 46], [x, y, z]]} for i, (x, y, z) in enumerate(END)]
reach = [{"action": "dive" if i == 3 else "lunge", "dir": -1 if x > 0 else 1, "at": "scores four", "lag": round(-0.35 + i * 0.5, 2)} for i, (x, y, z) in enumerate(END)]
B.append({"kicker": "Matchdays 10–12", "headline": "Then City [wobble].", "cut": True, "transition": "whip", "scene": S_LIN, "accent": RED, "lights": 0.8, "hype": False,
  "camFrom": {"pos": [1.5, 2.3, 60.5], "tgt": [0, 1.0, 40]}, "camera": {"pos": [0.6, 2.1, 58.8], "tgt": [0, 1.0, 40]}, "move": 6.5, "moveEase": "linear",
  "players": [P(kit=LGK, skin="#f0c8a8", hair="#3a2a1a", gloves="#f2f2f2", x=0, z=51.4, pose="keeper", actions=reach)],
  "card": barrage + [hud("Championship · matchdays 10–12", counter=False),
           stamp("LOST 3–1", "Watford", sub="matchday 10 · at Watford", color=RED, y=1420, size=84, lag=-0.15, hideAt="scores four", hideLag=-0.6),
           big(L[11]['hgoals'], "scores four", "Haaland · at Lincoln · won 5–1", frm=0, y=1420, size=170, dur=1.6, lag=-0.4, hideAt="MK Dons", hideLag=-0.3),
           stamp("LOST 3–1", "MK Dons", sub="matchday 12 · at home", color=RED, y=1420, size=84, lag=-0.15, hideAt="Sixth", hideLag=-0.25),
           stamp("6TH", "Sixth", sub="after matchday 12", color=RED, y=1420, size=120, lag=-0.15)],
  "shake": [{"at": "Watford", "lag": 0.0, "amount": 8}, {"at": "MK Dons", "lag": 0.0, "amount": 8}]})

# 7 re-hook (pattern break: VHS "BUT", then the streak): eleven unbeaten, ticks count in on "Eleven games", the W/D form strip of the run on "Eight wins"; City's players celebrate
B.append({"kicker": "Matchdays 13–23", "headline": "Then City [stop losing].", "cut": True, "transition": "vhs", "vhsLabel": "BUT", "vhsDur": 1.0, "scene": S_ETI, "accent": GREEN, "lights": 0.85, "focus": 0.3, "flashes": 14, "hype": False,
  "camFrom": {"pos": [-1.5, 1.6, -6.0], "tgt": [0, 1.2, 8]}, "camera": {"pos": [1.4, 1.8, -4.4], "tgt": [0, 1.2, 8]}, "move": 5.5, "moveEase": "linear",
  "players": [P(kit=CITY, x=-1.2, z=2.8, front=True, action="celebrate", actionAt="stop losing", actionLag=0.0, skin="#f0c8a8", hair="#4a3324", name="BOWEN", num=20),
              P(kit=CITY, x=1.3, z=3.6, front=True, action="celebrate", actionAt="stop losing", actionLag=0.2, **HAAL)],
  "card": [{"type": "streak", "y": 930, "n": 11, "cols": 6, "cell": 92, "at": "Eleven games", "lag": -0.5, "fill": 1.3, "title": "unbeaten since matchday 13", "label": "games unbeaten", "clear": False},
           {"type": "form", "y": 1530, "w": 960, "h": 300, "at": "Eight wins", "lag": -0.4, "step": 0.08, "results": "".join(run), "title": "matchdays 13–23",
            "opps": [L[m]['opp'][:3].upper().replace('WES', 'WHU' if 'Ham' in L[m]['opp'] else 'WBA').replace('SHE', 'SHU').replace('BRI', 'BRC') for m in range(13, 24)]},
           hud("Championship · matchdays 13–23", counter=False)]})

# 8 halfway: the table climb from 6th (MD12) to 2nd (MD23), United's row on top, a "-1" pill
B.append({"kicker": "Halfway · after matchday 23", "headline": "Halfway: [second].", "cut": True, "transition": "whip", "whipDir": -1, "scene": S_NIGHT, "accent": GOLD, "lights": 0.8, "fans": True, "flashes": 10, "hype": False,
  "camFrom": {"pos": [9.0, 1.6, 22.0], "tgt": [0, 1.2, 40]}, "camera": {"pos": [-7.0, 2.2, 24.0], "tgt": [0, 1.2, 40]}, "move": 4.5, "moveEase": "linear", "players": [],
  "card": [{"type": "climb", "y": 1080, "w": 900, "rowH": 72, "delay": 0.0, "show": 8, "stepDur": 0.6, "title": "Championship · the top eight", "focus": "Manchester City", "zones": ZONES, "colors": COLORS, "clear": False,
            "steps": [{"rows": rows(12, 8), "label": res(12)}, {"t": 0.6, "rows": rows(17, 8), "label": res(17)}, {"at": "second", "lag": -0.3, "rows": rows(23, 8), "label": res(23)}]},
           stamp("−1", "One point behind", sub=f"Man United {top[0][2]} · Man City {top[1][2]}", color=RED, y=1555, size=110, lag=-0.1), hud("Championship · halfway", counter=False)]})

# 9 the odds (seed 9, 10,000 runs of the second half): 90 squares light for promotion; then a whip to United: a coin lands on 90% for the title
B.append({"kicker": "10,000 second halves simulated", "headline": "Going up: [90%].", "cut": True, "transition": "whip", "scene": S_SIM, "accent": TEAL, "lights": 0.5, "focus": 0.3,
  "camFrom": {"pos": [-26, 22, -38], "tgt": [0, 0, 6]}, "camera": {"pos": [24, 14, -22], "tgt": [0, 0, 6]}, "move": 7, "moveEase": "linear", "players": [],
  "card": [hud("Season 4 · 10,000 runs", dur=1.6),
           {"type": "odds", "y": 1030, "cell": 60, "title": "City · chance of promotion", "lit": pr, "litStep": 0.016, "litAt": "ninety percent chance", "litLag": -0.35, "label": "{n}%", "clear": False}],
  "shots": [{"at": "The title", "lag": -0.15, "cut": True, "transition": "whip", "whipDir": -1, "headline": "The title: [United].", "accent": RED, "scene": S_UTD, "lights": 0.6, "focus": 0.3, "hype": False,
             "camFrom": {"pos": [-4.0, 2.4, 20.0], "tgt": [0, 1.2, 40]}, "camera": {"pos": [4.0, 3.0, 22.0], "tgt": [0, 1.2, 40]}, "move": 4, "moveEase": "linear", "players": [],
             "card": [{"type": "coin", "y": 1060, "text": f"{tu}%", "sub": "UNITED", "label": "chance to win the league", "landAt": "ninety percent.", "landLag": -0.3, "delay": 0.0, "clear": False},
                      stamp(f"CITY {tc}%", "the favourites", sub="title odds · simulated", color=SKY, y=1620, size=80, lag=0.1), hud("Season 4 · 10,000 runs", counter=False)]}]})

# 10 the weak spot: the team sheet again, the two centre-backs ring red (55, 54: the lowest ratings)
B.append({"kicker": "The weak spot · the model", "headline": "The weak spot: [centre-back].", "cut": True, "transition": "whip", "scene": S_SIM, "accent": RED, "lights": 0.5, "focus": 0.35,
  "camFrom": {"pos": [30, 26, -40], "tgt": [0, 0, 5]}, "camera": {"pos": [-24, 20, -34], "tgt": [0, 0, 5]}, "move": 4, "moveEase": "linear", "players": [],
  "card": [{"type": "lineup", "y": 1060, "delay": 0.0, "w": 700, "title": "City · the XI · sim ratings", "clear": False, "instant": True,
            "items": xi_items({'Watts': ("centre-backs", -0.35), 'Scarr': ("centre-backs", -0.2)})},
           hud("Season 4 · the January window", counter=False)],
  "punch": [{"at": "centre-backs", "lag": -0.2, "amount": 0.1, "dur": 1.2}]})

# 11 Mavropanos: the header lands on his name (6 of his 7 are headers, ESPN), then a cut on "seven league goals" to his card and the counter (so the celebration never drags)
pl3, cards3, camk3 = goal_cross("Mavropanos", WHU, LGK, kit("#222", "#222", "#222"), lag=0.0, label="Mavropanos", scorer=dict(name="MAVROPANOS", num=15, skin="#d9a988", hair="#2a1d14"))
def cand(name, tag, kt, sx, word, lag, stats, note, skin, hair, y=980, w=290, h=400):
    return {"type": "pcard", "y": y, "w": w, "h": h, "shiftX": sx, "side": "left" if sx < 0 else "right", "at": word, "lag": lag,
            "player": dict(kit=kt, skin=skin, hair=hair, name=""), "tag": tag, "caption": name, "stats": stats, "statsNote": note, "clear": False}
B.append({"kicker": "Your vote · a centre-back for January", "headline": "Option 1: [Mavropanos].", "cut": True, "transition": "whip", "whipDir": -1, "scene": S_WHU, "accent": TEAL, **camk3, "players": pl3,
  "card": cards3 + [hud("Real stats · ESPN · Championship", counter=False)],
  "shots": [{"at": "seven league goals", "lag": -0.35, "cut": True, "transition": "whip", "headline": "Mavropanos: [7 goals].", "players": [], "hype": False, "lights": 0.65, "focus": 0.3,
             "camFrom": {"pos": [0, 1.6, -3.0], "tgt": [0, 1.3, 10]}, "camera": {"pos": [0.4, 1.6, -1.9], "tgt": [0, 1.3, 10]}, "move": 3.5, "moveEase": "linear",
             "card": [cand("Mavropanos", "WEST HAM", WHU, 0, "seven league goals", -0.3, [[MV['cb_starts'], "starts"], [6, "headers"]], "real stats · Championship", "#d9a988", "#2a1d14", y=900, w=360, h=500),
                      {"type": "big", "at": "seven league goals", "lag": 0.0, "from": 0, "value": MV['g'], "countDur": 0.9, "label": "league goals · as a centre-back", "y": 1500, "size": 160},
                      hud("Real stats · ESPN · Championship", counter=False)]}]})

# 12 Doyle: the shirt flips from City's academy to Wrexham on "own academy", then BUYBACK CLAUSE slams on "buyback" (ESPN: about £7.5m, with a buyback option for City)
B.append({"kicker": "Your vote · a centre-back for January", "headline": "Option 2: [Callum Doyle].", "cut": True, "transition": "whip", "scene": S_ETI, "accent": TEAL, "lights": 0.6, "focus": 0.3, "hype": False,
  "camFrom": {"pos": [0, 1.6, -3.0], "tgt": [0, 1.3, 10]}, "camera": {"pos": [0, 1.6, -1.8], "tgt": [0, 1.3, 10]}, "move": 5, "moveEase": "linear", "players": [],
  "card": [{"type": "shirtflip", "y": 820, "delay": 0.0, "size": 380, "from": {"color": SKY, "color2": "#1c2c5b", "name": "CITY ACADEMY"}, "to": {"color": "#d6283b", "color2": "#ffffff", "name": "DOYLE"},
            "flipAt": "own academy", "flipLag": -0.1, "clear": False},
           stamp("WREXHAM", "own academy", sub=f"{DY['cb_starts']} starts · age {DY['age']} · real", color="#d6283b", y=1420, size=84, lag=0.3, hideAt="buyback", hideLag=-0.35),
           stamp("BUYBACK CLAUSE", "buyback", sub="sold to Wrexham in 2025 · per ESPN", color=GOLD, y=1420, size=76, lag=-0.2),
           hud("Real stats · ESPN · Championship", counter=False)],
  "punch": [{"at": "buyback", "lag": -0.1, "amount": 0.08, "dur": 1.0}]})

# 13 Stephens: his card, then the model's pick: City's promotion odds with him (the swing from now to with him)
B.append({"kicker": "Your vote · a centre-back for January", "headline": "Option 3: [Jack Stephens].", "cut": True, "transition": "whip", "whipDir": -1, "scene": S_NIGHT, "accent": GOLD, "lights": 0.6, "focus": 0.3, "hype": False,
  "camFrom": {"pos": [0.6, 1.6, -3.2], "tgt": [0, 1.3, 10]}, "camera": {"pos": [-0.6, 1.6, -1.8], "tgt": [0, 1.3, 10]}, "move": 4, "moveEase": "linear", "players": [],
  "card": [cand("Jack Stephens", "SOUTHAMPTON", SOU, 0, "Jack Stephens", -0.5, [[ST['cb_starts'], "starts"], [ST['cb_against'], "conceded"]], "real stats · Championship", "#f0c8a8", "#6a4a2a", y=900, w=360, h=500),
           stamp("MODEL'S PICK", "model's pick", sub=f"promotion {pr}% now · {CB3['Stephens']:.0f}% with him · simulated", color=GOLD, y=1440, size=80, lag=-0.1),
           hud("Real stats · ESPN · Championship", counter=False)]})

# 14 the question: the three cards side by side and the poll (no results: the poll is the user's to run)
B.append({"kicker": "January · your vote", "headline": "Who should City [sign]?", "cut": True, "transition": "whip", "whipDir": -1, "scene": S_ETI, "accent": GOLD, "lights": 0.6, "focus": 0.3, "hype": False,
  "camFrom": {"pos": [0, 1.6, -3.0], "tgt": [0, 1.3, 10]}, "camera": {"pos": [0, 1.6, -1.8], "tgt": [0, 1.3, 10]}, "move": 4, "moveEase": "linear", "players": [],
  "card": [cand("Mavropanos", "WEST HAM", WHU, -335, "Who should", -0.6, [[MV['g'], "goals"], [MV['cb_starts'], "starts"]], "real stats", "#d9a988", "#2a1d14"),
           cand("Callum Doyle", "WREXHAM", WRX, 0, "Who should", -0.45, [[DY['cb_starts'], "starts"], ["CITY", "academy"]], "real stats", "#f0c8a8", "#3a2a1a"),
           cand("Jack Stephens", "SOUTHAMPTON", SOU, 335, "Who should", -0.3, [[ST['cb_starts'], "starts"], [ST['cb_against'], "conceded"]], "real stats", "#f0c8a8", "#6a4a2a"),
           {"type": "poll", "y": 1560, "at": "Vote in the poll", "lag": -0.5, "question": "Who should City sign?", "clear": False,
            "options": [{"label": "Mavropanos", "color": "#7a263a", "fill": 0.34}, {"label": "Doyle", "color": "#d6283b", "fill": 0.33}, {"label": "Stephens", "color": "#d71920", "fill": 0.33}]}]})

save(V, B, lines, "Man City in League Two · Part 7", accent=TEAL)
