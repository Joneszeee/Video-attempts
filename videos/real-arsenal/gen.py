# Builds videos/real-arsenal/spec.json (run from the repo root). Arsenal 2-4 Real Madrid, Champions League league phase, matchday 6, Emirates Stadium, 9 Dec 2026.
# Every minute, score, stat and table position comes from ESPN's feed (data/fetch.py: summary.json = key events, play-by-play commentary, boxscore, rosters and the recap
# article; std_ucl.json / std_pl.json = the two tables now; sched_arsenal.json = Arsenal's results). The words that describe Mbappé's second goal are ESPN's (the recap) and
# the "one of the great Champions League goals" line is credited to ESPN. Henry's 2006 goal (21 Feb 2006, Real Madrid 0-1 Arsenal, 47', a solo run) is from UEFA's match
# report, ESPN's match page and arsenal.com (research.md); ESPN's recap makes the comparison itself.
import json
import re
import sys
sys.path.insert(0, 'engine')
from lib import *

D = 'videos/real-arsenal/data/'
SM = json.load(open(D + 'summary.json')); UCL = json.load(open(D + 'std_ucl.json')); EPL = json.load(open(D + 'std_pl.json')); SA = json.load(open(D + 'sched_arsenal.json'))
comp = SM['header']['competitions'][0]
ART = ' '.join(re.sub(r'<[^>]+>', ' ', SM['article'].get('story', '')).split())
COM = [(c['time']['displayValue'], c['text']) for c in SM['commentary']]
has = lambda minute, *frags: any(m == minute and all(f in t for f in frags) for m, t in COM)
art = lambda *frags: all(f in ART for f in frags)

# --- every fact the voice or the screen states, checked against the feed (a wrong number stops the build)
assert [(c['team']['displayName'], c['score'], c['homeAway']) for c in comp['competitors']] == [('Arsenal', '2', 'home'), ('Real Madrid', '4', 'away')] and comp['status']['type']['description'] == 'Full Time'
assert SM['gameInfo']['venue']['fullName'] == 'Emirates Stadium'                                                                              # "at the Emirates"
assert has("2'", 'Goal!', 'Kylian Mbappé', 'right footed shot from the left side of the box to the top right corner', 'Arsenal 0, Real Madrid 1')
assert art('after just 83 seconds')                                                                                                         # "Mbappé needed 83 seconds"
assert has("4'", 'Goal!', 'Yan Diomande', 'right footed shot from the centre of the box to the bottom right corner', 'Arsenal 0, Real Madrid 2')
assert art("Yan Diomande extended the visitors' advantage two minutes and 34 seconds later")                                                 # "Two and a half minutes later, Diomande made it two-nil"
assert 83 + 2 * 60 + 34 == 237                                                                                                              # Diomande's goal at 3:57 on the timeline
assert has("13'", 'Goal!', 'Martin Ødegaard', 'left footed shot from the centre of the box to the centre of the goal', 'Arsenal 1, Real Madrid 2')   # "Ødegaard pulled one back"
assert has("18'", 'Corner, Arsenal') and art('short Arsenal cor')                                                                            # "Then Arsenal took a short corner"
assert art('Real won the ball back and Valverde went long in search of Mbappe')                                                             # "Real won it, and Valverde went long for Mbappé"
assert art('two sublime touches to break into the Arsenal penalty area', 'checking back on his right foot', 'leaving Konsa sliding on his knees', 'coolly converting with his left')
assert has("19'", 'Goal!', 'Kylian Mbappé', 'left footed shot from the centre of the box to the bottom left corner', 'Assisted by Federico Valverde', 'fast break', 'Arsenal 1, Real Madrid 3')
assert art('Kylian Mbappé scored one of the great Champions League goals')                                                                  # "ESPN called it one of the great Champions League goals"
assert has("38'", 'Goal!', 'Viktor Gyökeres', 'header from the right side of the six yard box to the high centre of the goal', 'Declan Rice', 'Arsenal 2, Real Madrid 3')   # "Gyökeres headed one back"
assert has("45'+3'", 'Goal!', 'Jude Bellingham', 'left footed shot from very close range', 'Arsenal 2, Real Madrid 4')                        # "Bellingham made it four before half-time"
box = {t['team']['displayName']: {x['name']: x['displayValue'] for x in t['statistics']} for t in SM['boxscore']['teams']}
assert (box['Arsenal']['totalShots'], box['Arsenal']['shotsOnTarget'], box['Real Madrid']['shotsOnTarget']) == ('17', '3', '6')           # "17 shots, only three on target. Real had six on target"
ros = {t['team']['displayName']: {p['athlete']['displayName']: p.get('jersey') for p in t['roster']} for t in SM['rosters']}
assert ros['Real Madrid']['Kylian Mbappé'] == '10' and ros['Real Madrid']['Yan Diomande'] == '25' and ros['Real Madrid']['Federico Valverde'] == '8' and ros['Real Madrid']['Jude Bellingham'] == '5'
assert ros['Arsenal']['Ezri Konsa'] == '15' and ros['Arsenal']['Martin Ødegaard'] == '8' and ros['Arsenal']['Viktor Gyökeres'] == '14' and ros['Arsenal']['David Raya'] == '1' and ros['Real Madrid']['Thibaut Courtois'] == '1'
assert art("Jose Mourinho's Real Madrid", 'secure a spot in the Round of 16', 'sixth win in six')                                            # "Mourinho's Real Madrid: six wins from six, and into the last 16"
stats = lambda e: {x['name']: x.get('displayValue') for x in e['stats']}
ucl = [(e['team']['displayName'], stats(e)) for e in UCL['children'][0]['standings']['entries']]
assert ucl[0][0] == 'Real Madrid' and (ucl[0][1]['rank'], ucl[0][1]['points'], ucl[0][1]['wins'], ucl[0][1]['gamesPlayed']) == ('1', '18', '6', '6')
UTOP = [(n, int(s['points'])) for n, s in ucl[:3]]
assert UTOP == [('Real Madrid', 18), ('Barcelona', 15), ('Paris Saint-Germain', 14)]
epl = [(e['team']['displayName'], stats(e)) for e in EPL['children'][0]['standings']['entries']]
assert epl[0][0] == 'Arsenal' and (epl[0][1]['rank'], epl[0][1]['points']) == ('1', '31')                                                   # "Arsenal are still top of the Premier League" (31 points)
assert art('extends their winless streak to six matches', "leaves Mikel Arteta's side ninth")
done = sorted([e for e in SA['events'] if e['competitions'][0]['status']['type']['completed']], key=lambda e: e['date'])
def res(e):
    c = e['competitions'][0]; a = [x for x in c['competitors'] if x['team']['id'] == '359'][0]; o = [x for x in c['competitors'] if x['team']['id'] != '359'][0]
    f, g = int(a['score']['displayValue']), int(o['score']['displayValue'])
    return o['team']['displayName'], f'{f}–{g}', 'W' if f > g else 'D' if f == g else 'L'
LAST = [res(e) for e in done[-7:]]
assert [r[2] for r in LAST] == ['W', 'D', 'D', 'D', 'D', 'D', 'L'] and LAST[0][0] == 'Hull City'                                              # six without a win; the last win was Hull, 7 Nov
assert [(o, s) for o, s, _ in LAST[1:]] == [('Newcastle United', '2–2'), ('Borussia Dortmund', '1–1'), ('Manchester City', '2–2'), ('Brentford', '1–1'), ('Tottenham Hotspur', '1–1'), ('Real Madrid', '2–4')]
assert art("Thierry Henry's famous goal at the Bernabeu in 2006")                                                                           # the comparison is ESPN's

# --- kits and looks (Arsenal in their home red with white sleeves, Real in white; the keepers in colours of our own)
ARS = kit("#db0007", "#ffffff", "#ffffff", text="#ffffff", sleeves="#ffffff")
RMA = kit("#f4f4f4", "#f4f4f4", "#f4f4f4", text="#1f2a5c")
GKA = kit("#19a37a", "#111111", "#19a37a", text="#111111")       # Raya
GKR = kit("#7a4de0", "#111111", "#7a4de0", text="#ffffff")       # Courtois
HEN = kit("#f2c500", "#1b2a4a", "#f2c500", text="#1b2a4a")       # Henry, 2005-06: Arsenal's yellow away kit (worn at the Bernabéu)
MBA = dict(skin="#7a4a30", hair="#141010", name="MBAPPÉ", num=10)
DIO = dict(skin="#4a2e1f", hair="#141010", name="DIOMANDE", num=25)
BEL = dict(skin="#a87452", hair="#141010", name="BELLINGHAM", num=5)
VAL = dict(skin="#e7b593", hair="#2a1a10", name="VALVERDE", num=8)
ODE = dict(skin="#f0d2bd", hair="#a07a4a", name="ØDEGAARD", num=8)
GYO = dict(skin="#f0c8a8", hair="#2a1a10", name="GYÖKERES", num=14)
KON = dict(skin="#4a2e1f", hair="#141010", name="KONSA", num=15)
THA = dict(skin="#5a3a26", hair="#141010", name="HENRY", num=14)
AFC = {"name": "ARS", "color": "#db0007"}
RMB = {"name": "RMA", "color": "#e9e2c8"}
abug = lambda score, mn, frm=None, goalAt=None, **k: bug(AFC, RMB, score, mn, frm=frm, goalAt=goalAt, **k)
CROWD = ["#db0007", "#ffffff", "#db0007", "#9c0006"]
S_A, S_B, S_C, S_D = stadium(CROWD, 11), stadium(CROWD, 23), stadium(CROWD + ["#ffffff"], 31), stadium(CROWD, 47)
S_BER = stadium(["#ffffff", "#f4f4f4", "#1f2a5c", "#e9e2c8"], 5)          # the Bernabéu, 2006
KICK = "Arsenal 2–4 Real Madrid · Champions League"

V, lines = start('videos/real-arsenal/')
B = []

# 1 HOOK (pattern: result first, on a big name). Frame 0: Mbappé mid run-up in Real's white, close and filling the frame, every headline word readable, the stopwatch
# already racing; the shot flies into the top corner and the stopwatch locks at 83 on "83 seconds" (about 1.2 s), the bug flips to 0-1
pl, cards, camk = goal("83 seconds", -8.6, 40.6, -1, RMA, [2.7, 1.95, 52.3], -1, GKA, ARS, lag=-0.3, label=None, foot="right", **MBA)
camk.update(camFrom={"pos": [-10.6, 1.5, 36.9], "tgt": [-2.2, 1.25, 46.0]}, camera={"pos": [-11.6, 2.0, 33.4], "tgt": [-2.0, 1.1, 49.0]}, move=4.6)
B.append({"kicker": KICK, "headline": "Mbappé needed [83 seconds] vs the Premier League leaders.", "hookWords": True, "scene": S_A, "accent": TEAL, "lights": 0.95, "flashes": 14, **camk, "players": pl,
  "card": cards + [abug([0, 1], "2'", frm=[0, 0], goalAt="83 seconds", lag=0.55),
                   {"type": "stopwatch", "value": 83, "max": 60, "unit": "SEC", "delay": -0.7, "lockAt": "83 seconds", "lockLag": 0.55, "label": "KICK-OFF → GOAL", "r": 140, "y": 1470, "dx": 270, "color": "#ff4d5e", "clear": False}],
  "speedlines": [{"t": 0.0, "dur": 0.9, "amount": 0.7}]})

# 2 Diomande, two minutes 34 seconds later: a dribble and a low finish into the bottom right corner (one long shot: the camera swings to him as it goes in);
# the timeline zooms into the first five minutes: Mbappé's pin at 1:23 is already there, Diomande's drops at 3:57 and the bracket says 2 MIN 34 SEC
pl, cards, camk, _ = goal_dribble("two-nil", RMA, GKA, ARS, mate_kit=RMA, foot="right", lag=-0.1, label="Diomande", scorer=DIO, cut=False)
B.append({"kicker": KICK, "headline": "Two and a half minutes later: [2–0].", "cut": True, "transition": "vhs", "vhsLabel": "+2:34", "vhsDur": 0.8, "scene": S_B, "accent": TEAL, "lights": 0.95, **camk, "players": pl,
  "card": cards + [abug([0, 2], "4'", frm=[0, 1], goalAt="two-nil", lag=0.0),
                   {"type": "timeline", "y": 1450, "delay": 0.0, "w": 860, "title": "The first five minutes", "left": "0:00", "right": "5:00", "mid": "2:30", "clear": False,
                    "events": [{"pos": 83 / 300, "label": "MBAPPÉ 1:23", "color": "#f4f4f4", "t": -1.0, "below": True}, {"pos": 237 / 300, "label": "DIOMANDE 3:57", "color": "#f4f4f4", "at": "two-nil", "lag": -0.1, "below": True}],
                    "bracket": {"from": 83 / 300, "to": 237 / 300, "label": "2 MIN 34 SEC", "at": "Two and a half minutes", "lag": 0.1}}]})

# 3 Ødegaard pulls one back (left foot, centre of the box, down the middle); the picture cracks as the line ends (the next beat shatters it: the pattern break)
pl, cards, camk = goal("pulled one back", 0.6, 40.8, 1, ARS, [0.2, 0.9, 52.3], 1, GKR, RMA, lag=-0.35, foot="left", **ODE)
pl[0].update(label="Ødegaard", labelDelay=0.1)
B.append({"kicker": KICK, "headline": "13': [Ødegaard]. 1–2.", "cut": True, "scene": S_C, "accent": TEAL, "lights": 0.95, **camk, "players": pl,
  "card": cards + [abug([1, 2], "13'", frm=[0, 2], goalAt="pulled one back", lag=0.45)],
  "crackAt": "pulled one back", "crackLag": 1.15})

# 4 the pattern break (the re-hook): the glass shatters into the tactics board, Real's goal at the top. The short corner (Arsenal roll it to a team-mate), Real win it
# (the ball changes hands: WON IT BACK), and Valverde's long ball arcs down the board, off it towards Arsenal's goal, with Mbappé sprinting on to it.
# Drawn from ESPN's report: positions approximate (said on the board)
B.append({"kicker": "18' · Arsenal corner", "headline": "A [short] corner. Then the [counter].", "cut": True, "transition": "shatter", "shatterPoint": [540, 1150], "scene": {"type": "studio"}, "accent": TEAL,
  "players": [],
  "card": [{"type": "tactic", "y": 1180, "delay": 0.0, "w": 960, "h": 1060, "note": "Positions approximate · from ESPN's report", "home": "#db0007", "away": "#e9e2c8", "r": 34, "ball": 0,
            "players": [{"n": "", "x": 0.04, "y": 0.04, "team": "home"}, {"n": "", "x": 0.17, "y": 0.12, "team": "home"}, {"n": "", "x": 0.48, "y": 0.14, "team": "home"}, {"n": "", "x": 0.6, "y": 0.18, "team": "home"},
                        {"n": 8, "x": 0.27, "y": 0.21, "team": "away", "name": "Valverde", "nameAt": "Valverde"}, {"n": 10, "x": 0.76, "y": 0.64, "team": "away", "name": "Mbappé", "nameAt": "Mbappé", "label": "left"},
                        {"n": 15, "x": 0.54, "y": 0.74, "team": "home", "name": "Konsa", "nameAt": "Mbappé", "label": "left"}],
            "moves": [{"from": 0, "to": 1, "at": "short corner", "lag": -0.1, "dur": 0.5, "kind": "pass"},
                      {"from": 1, "to": 4, "at": "won it", "lag": -0.15, "dur": 0.5, "kind": "pass"},
                      {"from": 4, "to": [0.74, 0.985], "at": "went long", "lag": -0.1, "dur": 1.0, "kind": "pass", "curve": -0.3},
                      {"from": 5, "to": [0.74, 0.985], "at": "went long", "lag": -0.1, "dur": 1.0, "kind": "run"}],
            "tags": [{"at": "short corner", "lag": 0.3, "x": 0.22, "y": 0.04, "text": "SHORT", "color": "#db0007"},
                     {"at": "won it", "lag": 0.2, "x": 0.36, "y": 0.31, "text": "WON IT BACK", "color": "#1f2a5c"},
                     {"at": "Mbappé", "lag": 0.2, "x": 0.34, "y": 0.93, "text": "TO ARSENAL'S GOAL ↓", "color": "#1f2a5c"}], "clear": False}]})

# 5 THE GOAL (new build: goal_checkback): two touches (each a real ball path he runs onto) into the box, a drag back across himself, Konsa lunges, drops onto his knees and
# skids past (rig action kneeslide), a set touch, and a low finish with his left into the bottom left corner while Raya goes the other way; the camera swings round to him (one shot: the line ends on the goal).
pl, cards, camk, _ = goal_checkback("his left", RMA, GKA, ARS, mate_kit=RMA, lag=0.05, label="Mbappé", scorer=MBA, def_label="Konsa", def_label_at="Konsa", def_look=KON, cut_lag=0.3, cut=False)
B.append({"kicker": KICK, "headline": "Two touches. A [check back].", "cut": True, "transition": "whip", "scene": S_D, "accent": TEAL, "lights": 0.95, **camk, "players": pl,
  "card": cards + [abug([1, 3], "19'", frm=[1, 2], goalAt="his left", lag=0.15),
                   {"type": "pen", "anchor": 2, "strokes": [{"kind": "ellipse", "cx": 0, "cy": -0.32, "rx": 0.62, "ry": 0.42, "at": "Konsa", "lag": 0.05, "dur": 0.5, "color": GOLD, "width": 8}]}]})

# 6 ESPN's verdict, in the commentary booth: the screens show the score, a polaroid of the goal spins in (Mbappé, arms folded, the net behind) and the stamp carries ESPN's words
B.append({"kicker": "Per ESPN's match report", "headline": "\"One of the [great] Champions League goals.\"", "cut": True, "accent": GOLD,
  "scene": {"type": "booth", "crowd": CROWD, "seed": 9, "screenLeft": ["ARS 1–3 RMA", "19'"], "screenRight": ["MBAPPÉ", "SOLO GOAL"]},
  "players": [P(kit=kit("#2b2f3a", "#2b2f3a", "#2b2f3a"), skin="#e2b08c", hair="#3a2a1a", headset=True, sx=0.9, scale=0.55, front=True, pose="arms_up")],
  "card": [{"type": "photo", "y": 1060, "delay": 0.0, "spin": 0.8, "scene": "goal", "caption": "Mbappé · 19'", "crowd": CROWD, "tilt": -0.06, "flashT": 0.9,
            "player": {**MBA, "kit": RMA, "action": "fold"}, "clear": False},
           stamp("ONE OF THE GREATS", "great Champions League goals", sub="ESPN match report", color=GOLD, y=1580, size=78, lag=-0.1)]})

# 7 Gyökeres heads one back from Rice's corner (into the high centre), then Bellingham from very close range just before half-time
pl, cards, camk = goal_cross("headed one back", ARS, GKR, RMA, lag=-0.1, label="Gyökeres", scorer=GYO, header=True, celebrate=False)
pl2, cards2, camk2 = goal("made it four", -0.9, 47.2, -1, RMA, [0.15, 1.95, 52.3], 1, GKA, ARS, lag=-0.3, foot="left", **BEL)
pl2[0].update(label="Bellingham", labelDelay=0.1)
B.append({"kicker": KICK, "headline": "38': [Gyökeres] heads it. 2–3.", "cut": True, "transition": "whip", "scene": S_A, "accent": TEAL, "lights": 0.95, **camk, "players": pl,
  "card": cards + [abug([2, 3], "38'", frm=[1, 3], goalAt="headed one back", lag=0.0)],
  "shots": [{"at": "Bellingham", "lag": 0.05, "cut": True, "headline": "45+3': [Bellingham]. 2–4.", "scene": S_B, **camk2, "players": pl2,
             "card": cards2 + [abug([2, 4], "45+3'", frm=[2, 3], goalAt="made it four", lag=0.55)]}]})

# 8 the numbers: a hard cut to the box after the final whistle, Arsenal players down, the stacked counter on the words (17 shots, 3 on target; Real 6 on target, 4 goals)
down = [P(kit=ARS, skin="#f0c8a8", hair="#2a1a10", x=-1.4, z=40.0, front=True, action="despair", actionDelay=0.3, name="GYÖKERES", num=14),
        P(kit=ARS, skin="#f0d2bd", hair="#a07a4a", x=1.8, z=42.5, front=True, action="despair", actionDelay=0.8, name="ØDEGAARD", num=8),
        P(kit=RMA, skin="#a87452", hair="#141010", x=4.6, z=44.0, front=False, action="celebrate", actionDelay=0.4)]
B.append({"kicker": "The numbers · ESPN", "headline": "17 shots. Only [3] on target.", "cut": True, "scene": S_C, "accent": RED, "lights": 0.75, "flashes": 6, "hype": False,
  "camFrom": {"pos": [0.2, 1.6, 33.0], "tgt": [0.2, 1.3, 44.0]}, "camera": {"pos": [0.2, 1.5, 35.4], "tgt": [0.2, 1.3, 44.0]}, "move": 6.6, "moveEase": "linear", "players": down,
  "card": [{"type": "stack", "y": 1420, "size": 150, "delay": 0, "items": [{"value": 17, "label": "Arsenal shots", "at": "17 shots", "lag": -0.1},
                                                                         {"value": 3, "label": "Arsenal on target", "at": "three on target", "color": "#ff4d5e"},
                                                                         {"value": 6, "label": "Real on target", "at": "six on target"},
                                                                         {"value": 4, "label": "Real goals", "at": "scored four", "gold": True}], "clear": False}]})

# 9 on the stage (the one stage beat): Mourinho in the spotlight, the league-phase table (Real 18 points from six games, first) and LAST 16 slammed on the words
B.append({"kicker": "Champions League · league phase", "headline": "Mourinho's Real: [six from six].", "cut": True, "scene": {"type": "stage"}, "accent": GOLD,
  "zoomFrom": 1.0, "zoom": 1.1, "lights": 0.85,
  "players": [P(kit=kit("#2a2d33", "#2a2d33", "#2a2d33"), outfit="suit", suitColor="#2a2d33", tie="#2a2d33", skin="#f0c8a8", hair="#c9c9c9", name="MOURINHO", x=0, z=2, front=True, chest=True,
                sx=0.5, sy=1700, scale=0.9, label="Mourinho", labelDelay=0.1, action="fold", actionAt="six wins", actionLag=0.0)],
  "card": [{"type": "flytext", "text": "6 FROM 6", "mode": "through", "delay": 0.0, "color": GOLD, "size": 210},
           {"type": "table", "y": 820, "delay": 0.0, "scale": 1.1, "label": "League phase · after 6 games", "pill": "6/6", "pillRow": 0, "clear": False,
            "rows": [{"pos": i + 1, "name": n, "color": c, "pts": p, "highlight": i == 0} for i, ((n, p), c) in enumerate(zip(UTOP, ["#f4f4f4", "#a50044", "#004170"]))]},
           stamp("LAST 16", "last 16", sub="secured · ESPN", color=GOLD, y=1110, size=96, lag=-0.1)]})

# 10 Arsenal at night: Arteta in a suit, the form strip (the last win was Hull on 7 Nov; then six without one), and the Premier League lead
FORM = [(o, s, r) for o, s, r in LAST[1:]]
ABBR = {'Newcastle United': 'NEW', 'Borussia Dortmund': 'BVB', 'Manchester City': 'MCI', 'Brentford': 'BRE', 'Tottenham Hotspur': 'TOT', 'Real Madrid': 'RMA'}
B.append({"kicker": "Arteta · Arsenal", "headline": "Top of the league. [Six without a win].", "cut": True, "scene": S_D, "accent": RED, "lights": 0.6, "flashes": 6, "hype": False,
  "camFrom": {"pos": [0, 1.6, -2.6], "tgt": [0, 1.45, 10]}, "camera": {"pos": [0, 1.55, -0.8], "tgt": [0, 1.45, 10]}, "move": 5.4, "moveEase": "linear",
  "players": [P(kit=kit("#1b1d22", "#1b1d22", "#111111"), outfit="suit", suitColor="#1b1d22", tie="#1b1d22", skin="#e7b593", hair="#141010", name="", x=0, z=2.0, front=True,
                action="despair", actionAt="without a win", actionLag=0.0, label="Arteta", labelDelay=0.2)],
  "card": [stamp("1ST", "top of the Premier League", sub="Premier League · 31 pts", color=GREEN, y=640, size=92, lag=-0.1, dx=-250),
           {"type": "form", "y": 1590, "delay": 0.0, "w": 900, "h": 330, "title": "Arsenal · last six games", "results": "".join(r for _, _, r in FORM),
            "opps": [f"{ABBR[o]} · {s}" for o, s, _ in FORM], "step": 0.35, "startT": 0.6, "bracket": {"from": 0, "to": 5, "label": "6 WITHOUT A WIN"}, "bracketAt": "without a win", "bracketLag": 0.0, "clear": False}]})

# 11 the ending (split screen, X or Y; ESPN made the comparison): Henry at the Bernabéu in 2006 on the left, Mbappé at the Emirates on the right (slides in on his name)
B.append({"kicker": "Your call", "headline": "Henry or [Mbappé]: which was better?", "cut": True, "transition": "polaroid", "polaroidLabel": "Bernabéu · 2006", "scene": S_BER, "accent": GOLD, "lights": 0.9, "flashes": 8, "hype": False,
  "camFrom": {"pos": [0, 1.45, -2.6], "tgt": [0, 1.35, 10]}, "camera": {"pos": [0, 1.45, -1.9], "tgt": [0, 1.35, 10]}, "move": 6.0, "moveEase": "linear",
  "players": [P(kit=HEN, x=0, z=2.4, front=True, chest=True, **THA)],
  "split": {"scene": S_A, "lights": 0.95, "at": "Mbappé's", "lag": -0.1, "camFrom": {"pos": [0, 1.45, -2.6], "tgt": [0, 1.35, 10]}, "camera": {"pos": [0, 1.45, -1.9], "tgt": [0, 1.35, 10]},
            "players": [P(kit=RMA, x=0, z=2.0, front=True, chest=True, action="fold", **MBA)]},
  "card": [stamp("HENRY 2006", "Henry", sub="Bernabéu · Real 0–1 Arsenal", color=GOLD, y=1560, size=58, lag=-0.1, dx=-268, rot=-0.05),
           stamp("MBAPPÉ 2026", "Mbappé's", sub="Emirates · Arsenal 2–4 Real", color=GOLD, y=1560, size=58, lag=0.1, dx=268, rot=0.05)]})

save(V, B, lines, "Arsenal 2–4 Real Madrid", accent=TEAL, hookZoom=True, ballScale=1.8, hook='result',
     new_build="goal_checkback builder: two real touches, a check-back, Konsa's knee slide (rig action kneeslide) and Mbappé's arms-folded celebration (loop fold); goal photo scene")
