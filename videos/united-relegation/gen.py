"""Man United finally won. They still go down in 56% of the seasons we simulated. (standalone, Dec 2026; rewritten 8 Dec after the 3-1 win over Coventry)
Data: data/fetch.py (ESPN: every 2026/27 Premier League result, the 250 fixtures left, the table; the Brentford and Newcastle match reports), data/sim.py (plan.md:
season form only, 10,000 runs, seed 1878; re-run on 8 Dec with all 140 results) -> data/sim.json. Pochettino's record start (only the second United manager to lose his first three league games, the first since
John Chapman in 1921) is ESPN's match report of Newcastle 2-1 Man United (summary_newcastle.json, ESPN Global Research), credited on screen. Carrick's sacking (12 Nov 2026):
Al Jazeera, The National, Sky (videos/pochettino-debut/research.md)."""
import json
import os
import re
import html
import sys
sys.path.insert(0, 'engine')
from lib import P, kit, stadium, start, save, stamp, hud, RED, GOLD  # noqa: E402

F, VO = start('videos/united-relegation/')
D = F + 'data/'
SIMF = D + 'sim.json'
if not os.path.exists(SIMF):
    print('WARNING: no official run yet, using the dev run (seed 7): NOT FOR THE VIDEO')
    SIMF = D + 'sim_dev.json'
S = json.load(open(SIMF))
DEV = SIMF.endswith('sim_dev.json')   # dev run: Spurs v Fulham (3 Dec) not in yet
R = json.load(open(D + 'results.json'))
NC = json.load(open(D + 'summary_newcastle.json'))
STORY = re.sub(r'\s+', ' ', re.sub('<[^>]+>', ' ', html.unescape(NC['article']['story'])))
assert len(VO) == 9
U = 'Manchester United'

# ---- facts, asserted ----
mine = [r for r in R if U in r[2:4]]
res = ''.join('W' if (r[4] > r[5]) == (r[2] == U) and r[4] != r[5] else 'D' if r[4] == r[5] else 'L' for r in mine)
OPP = {'Hull City': 'HUL', 'Ipswich Town': 'IPS', 'Everton': 'EVE', 'Manchester City': 'MCI', 'Fulham': 'FUL', 'Tottenham Hotspur': 'TOT', 'Leeds United': 'LEE', 'AFC Bournemouth': 'BOU',
       'Chelsea': 'CHE', 'Aston Villa': 'AVL', 'Liverpool': 'LIV', 'Brentford': 'BRE', 'Newcastle United': 'NEW', 'Coventry City': 'COV'}
opps = [OPP[r[3] if r[2] == U else r[2]] for r in mine]
assert len(mine) == 14 and res.count('W') == 2 and res == 'LWDLDDDLLDLLLW', res                      # "Fourteen games. Two wins"
assert res[1] == 'W' and res[-1] == 'W' and 'W' not in res[2:-1] and len(res[2:-1]) == 11              # "with eleven winless games in between"
win = mine[res.index('W')]; assert win[1][:10] == '2026-08-30' and (win[4], win[5]) == (5, 2)
cov = mine[-1]; assert cov[1][:10] == '2026-12-05' and (cov[2], cov[3], cov[4], cov[5]) == (U, 'Coventry City', 3, 1)   # "Then they beat Coventry, three-one"
UT = S['united']; SA = S['safety']; NX = S['next']
tab = S['table_now']; pos_now = [r['team'] for r in tab].index(U) + 1
assert pos_now == 19 and UT['pts_now'] == 11 and (DEV or all(r['played'] == 14 for r in tab))                 # "Nineteenth, on eleven points"
p3 = mine[-4:-1]; assert [(r[2], r[3], r[4], r[5]) for r in p3] == [('Liverpool', U, 4, 0), (U, 'Brentford', 0, 4), ('Newcastle United', U, 2, 1)]   # "Pochettino lost his first three"
assert 'only the second Man United manager in history to lose their first three league games in charge, and the first since John Chapman in 1921' in STORY   # "John Chapman, in 1921"
assert S['runs'] == 10000 and (DEV or (S['fixtures_left'] == 240 and S['results'] == 140)) and UT['games_left'] == 24 and 'the 24 games left, 10,000 times' in VO[4]
pdown = UT['p_down']; PCT = round(pdown * 100)
assert VO[0].startswith('Manchester United finally won.') and f'still go down in {PCT} percent' in VO[0], (pdown, VO[0])   # hook
assert UT['most_likely_pos'] == 19 and 'nineteenth' in VO[4]                                          # "most likely finish: nineteenth"
LINE, EXP = SA['median_17th'], round(UT['exp_final_pts'])
assert f'About {LINE} points' in VO[5] and f'They have {UT["pts_now"]}' in VO[5] and f'expects {EXP}' in VO[5]
PPG, NEED = round(UT['pts_now'] / 14, 2), round((LINE - UT['pts_now']) / UT['games_left'], 2)
assert f'{PPG:.2f}'[1:] in VO[6] and f'To reach {LINE}, they need {NEED:.2f}' in VO[6], (PPG, NEED)  # "0.62 points a game ... 1.12"
WIN, LOSS = round(NX['p_down_if_win'] * 100), round(NX['p_down_if_loss'] * 100)
assert NX['opp'] == 'Crystal Palace' and not NX['at_home'] and NX['date'].startswith('2026-12-13') and tab[-1]['team'] == 'Crystal Palace'   # "Next: Crystal Palace away, bottom of the league"
assert 'Next: Crystal Palace away, bottom of the league.' in VO[7]
assert f'falls to {WIN} percent' in VO[7] and f"it's {LOSS}." in VO[7]

# ---- looks ----
UTD = kit('#da291c', '#ffffff', '#111111', text='#ffffff')
PAL = kit('#1b458f', '#1b458f', '#1b458f', text='#ffffff', stripes=['#c4122e', '#1b458f'])
POCH = dict(outfit='suit', suitColor='#1b2230', tie='#7a1420', skin='#e2b08c', hair='#9c9a96')
CROWD = ['#da291c', '#ffffff', '#1a1a1a', '#da291c']
OT = stadium(CROWD, seed=19)
SHIELD = {'colors': ['#da291c', '#111111', '#f7d117'], 'text': 'MU', 'style': 'band'}
KICK = 'Man United · the simulation'
B = []

def balls(dist, lo, hi, zone, n_zone, n=100):
    """Whole balls per finishing place (1 ball = 100 seasons) so the relegation bins hold exactly the rounded % said in the video (largest remainder, inside and outside the zone)."""
    v = {p: 0.0 for p in range(lo, hi + 1)}
    for p, x in dist.items():
        v[max(lo, int(p))] += x
    out = {}
    for grp, tot in (([p for p in v if zone[0] <= p <= zone[1]], n_zone), ([p for p in v if not zone[0] <= p <= zone[1]], n - n_zone)):
        s = sum(v[p] for p in grp) or 1; raw = {p: v[p] / s * tot for p in grp}; fl = {p: int(raw[p]) for p in grp}
        for p in sorted(grp, key=lambda p: -(raw[p] - fl[p]))[:tot - sum(fl.values())]:
            fl[p] += 1
        out.update(fl)
    assert sum(out.values()) == n and sum(out[p] for p in range(zone[0], zone[1] + 1)) == n_zone
    return out

# 1 HOOK (pattern: result first, pain). Frame 0: the United shield wobbling on a trapdoor at a dark Old Trafford, the headline readable; on "go down" the doors open and it
# drops (RELEGATED · 67% OF SEASONS); then 100 squares light red, 67 of them
B.append({'kicker': KICK, 'headline': f'United won. Still down in [{PCT}%] of seasons.', 'hookWords': True, 'scene': OT, 'accent': RED, 'lights': 0.55, 'flashes': 6, 'players': [],
  'camFrom': {'pos': [0, 7, -24], 'tgt': [0, 4, 40]}, 'camera': {'pos': [0, 5, -12], 'tgt': [0, 4, 40]}, 'move': 4.5, 'moveEase': 'linear', 'focus': 0.25,
  'card': [{'type': 'trapdoor', 'y': 1210, 'scale': 1.7, 'delay': -0.6, 'clear': False, 'items': [{'name': 'Man United', 'badge': SHIELD, 'at': 'go down', 'lag': -0.05, 'tag': f'{PCT}% OF SEASONS'}]},
           {'type': 'odds', 'y': 1655, 'n': 100, 'cols': 20, 'cell': 34, 'lit': PCT, 'litAt': f'{PCT} percent', 'litLag': 0.1, 'litStep': 0.016, 'label': '{n} in 100 seasons',
            'color': '#ff4d5e', 'offColor': '#3a3f4a', 'delay': 0, 'clear': False},
           stamp('WON 3–1', at='finally won', lag=-0.45, sub='v Coventry', y=560, size=54, color='#3fe08a', dx=272, rot=0.08),
           hud('simulation', counter=False)],
  'shake': [{'at': 'go down', 'lag': 0.25, 'amount': 18}]})

# 2 the season so far: the form strip (one W ringed, a bracket over the eleven without a win) and the bottom of the table
bottom = tab[15:20]
B.append({'kicker': 'Premier League 2026/27', 'headline': '14 games. 2 wins. [19th].', 'cut': True, 'transition': 'whip', 'scene': OT, 'accent': RED, 'lights': 0.5, 'focus': 0.45,
  'camFrom': {'pos': [-6, 2.2, -10], 'tgt': [0, 1.2, 6]}, 'camera': {'pos': [2, 1.8, -5], 'tgt': [0, 1.2, 8]}, 'move': 5, 'moveEase': 'linear',
  'players': [P(kit=UTD, num=8, x=0.6, z=8, pose='idle', path=[[0.6, 8], [1.6, 14]], pathDur=8)],
  'card': [{'type': 'form', 'y': 700, 'w': 980, 'results': res, 'opps': opps, 'title': 'Man United · league results', 'step': 0.1, 'startT': 0.2,
            'winAt': 'Two wins', 'winLabel': '5 DEC · 3–1', 'bracket': {'from': 2, 'to': 12, 'label': '11 WITHOUT A WIN'}, 'bracketAt': 'eleven winless', 'clear': False},
           {'type': 'table', 'y': 1400, 'at': 'Nineteenth', 'lag': -0.4, 'label': 'The bottom five', 'clear': False,
            'rows': [{'pos': 16 + i, 'name': r['team'].replace('Nottingham Forest', "Nott'm Forest"), 'pts': r['pts'], 'highlight': r['team'] == U, 'color': '#da291c' if r['team'] == U else '#5a6170'} for i, r in enumerate(bottom)]}]})

# 3 Carrick out, Pochettino in (the fourth official's board), then three defeats (a tally of three red crosses) and the 1921 stamp, credited to ESPN
B.append({'kicker': 'The manager', 'headline': 'Carrick out. [Pochettino] in.', 'cut': True, 'transition': 'whip', 'whipDir': -1, 'scene': OT, 'accent': RED, 'lights': 0.7, 'hype': False,
  'camFrom': {'pos': [-1.2, 1.6, -4.2], 'tgt': [0.3, 1.3, 4]}, 'camera': {'pos': [-0.6, 1.5, -3.0], 'tgt': [0.3, 1.3, 4]}, 'move': 3.2, 'moveEase': 'linear',
  'players': [P(x=1.15, z=1.6, front=True, label='Pochettino', labelAt='Pochettino', enter='walk', fromX=2.7, fromZ=1.6, delay=0.0, **POCH)],
  'card': [{'type': 'subboard', 'y': 1200, 'dx': -235, 'out': {'num': '', 'name': 'CARRICK'}, 'in': {'num': '', 'name': 'POCHETTINO'}, 'swapAt': 'Pochettino', 'swapLag': -0.1, 'w': 520, 'delay': 0, 'clear': False}],
  'shots': [{'at': 'lost his first three', 'lag': -0.2, 'cut': True, 'headline': 'First 3 games: [3 defeats].', 'lights': 0.5,
             'camFrom': {'pos': [0, 1.55, -2.6], 'tgt': [0, 1.35, 6]}, 'camera': {'pos': [0, 1.5, -1.7], 'tgt': [0, 1.35, 6]}, 'move': 5, 'moveEase': 'linear',
             'players': [P(x=0, z=1.2, front=True, label='Pochettino', labelDelay=0.1, labelUntilAt='1921', labelUntilLag=-0.3, **POCH)],
             'card': [{'type': 'tally', 'y': 1520, 'title': "Pochettino's league games", 'r': 54, 'gap': 34, 'delay': 0, 'clear': False,
                       'items': [{'mark': 'x', 'label': 'LIV 4–0', 'at': 'first three', 'lag': -0.25}, {'mark': 'x', 'label': 'BRE 0–4', 'at': 'first three', 'lag': 0.05},
                                 {'mark': 'x', 'label': 'NEW 2–1', 'at': 'first three', 'lag': 0.35}, {'mark': 'check', 'label': 'COV 3–1', 'at': 'beat Coventry', 'lag': 0.0}]},
                      stamp('FIRST SINCE 1921', at='1921', lag=-0.2, sub='per ESPN · John Chapman', y=640, size=84, rot=-0.06)]}]})

# 4 the honest caveat: the model only knows this season's results; Pochettino glitches and breaks into pixels on "the new manager"
B.append({'kicker': 'The model', 'headline': 'This season\'s results. [Nothing else].', 'cut': True, 'transition': 'whip', 'scene': OT, 'accent': GOLD, 'lights': 0.6, 'hype': False,
  'camFrom': {'pos': [0, 1.55, -1.4], 'tgt': [0, 1.35, 6]}, 'camera': {'pos': [0, 1.5, -0.6], 'tgt': [0, 1.35, 6]}, 'move': 5, 'moveEase': 'linear',
  'players': [P(x=0, z=1.8, front=True, label='the new manager?', labelAt='new manager', labelLag=-0.3, vanishAt='new manager', vanishLag=0.1, vanishDur=1.5, pixelColor=GOLD, **POCH)],
  'card': [hud('the model · 130 games of 2026/27', counter=False)],
  'glitch': [{'at': "doesn't know", 'lag': -0.1, 'dur': 0.35, 'amount': 1}]})

# 5 10,000 seasons through a peg board: 100 balls (1 = 100 seasons) into finishing places 11-20, the relegation bins glow red, 19th stamped
B.append({'kicker': 'The simulation', 'headline': 'We played it [10,000] times.', 'cut': True, 'transition': 'whip', 'whipDir': -1, 'scene': OT, 'accent': RED, 'lights': 0.55, 'focus': 0.35, 'players': [],
  'camFrom': {'pos': [-16, 30, -40], 'tgt': [0, 0, 10]}, 'camera': {'pos': [10, 10, -16], 'tgt': [0, 0, 16]}, 'move': 6, 'moveEase': 'linear',
  'card': [{'type': 'plinko', 'y': 1060, 'w': 960, 'h': 1080, 'dist': balls({int(k): v for k, v in UT['dist'].items()}, 11, 20, (18, 20), PCT), 'positions': [11, 20], 'firstLabel': '1–11', 'n': 100,
            'each': '1 ball = 100 seasons', 'title': 'Where Man United finish', 'startAt': 'We played', 'startLag': 0.1, 'dur': 3.4, 'delay': 0, 'clear': False,
            'zone': {'from': 18, 'to': 20, 'label': 'relegated', 'color': '#ff4d5e'}, 'count': {'label': 'relegated'},
            'stamp': {'text': '19TH', 'sub': 'MOST LIKELY', 'color': '#ff4d5e'}, 'stampAt': 'nineteenth', 'stampLag': -0.1},
           hud('season form only', runs=10000, countAt='10,000 times', dur=1.6)]})

# 6 RE-HOOK (pattern break: the picture shatters): the safety line, about 36; a ladder with United now (8) and the model's forecast (32), both short of it
B.append({'kicker': 'The safety line', 'headline': 'What keeps them [up]?', 'cut': True, 'transition': 'shatter', 'shatterPoint': [540, 1000], 'scene': OT, 'accent': GOLD, 'lights': 0.6, 'focus': 0.1, 'players': [],
  'camFrom': {'pos': [18, 7, -26], 'tgt': [0, 1, 20]}, 'camera': {'pos': [-12, 1.8, -4], 'tgt': [0, 1, 28]}, 'move': 5, 'moveEase': 'linear',
  'card': [{'type': 'ladder', 'y': 1110, 'w': 900, 'h': 1000, 'max': LINE, 'step': 4, 'maxLabel': f'SAFETY LINE · {LINE} PTS', 'at': 'what keeps them up', 'lag': -0.2, 'clear': False,
            'items': [{'name': 'Now', 'value': UT['pts_now'], 'color': '#ff4d5e', 'note': f"{LINE - UT['pts_now']} SHORT", 'at': 'They have', 'lag': -0.1, 'dur': 0.7},
                      {'name': "Model's forecast", 'value': EXP, 'color': '#f1c453', 'note': f'{LINE - EXP} SHORT', 'at': 'The model expects', 'lag': 0.0, 'dur': 1.0}]}]})

# 7 the pace: a United attacker carries the ball at the camera; the swing card shows points per game so far -> needed
B.append({'kicker': 'The pace', 'headline': f'So far: [{PPG:.2f}] points a game.', 'cut': True, 'transition': 'whip', 'scene': OT, 'accent': GOLD, 'lights': 0.8, 'hype': False,
  'camFrom': {'pos': [1.0, 1.6, -3.0], 'tgt': [0, 1.0, 12]}, 'camera': {'pos': [0.6, 1.5, -1.2], 'tgt': [0, 1.0, 12]}, 'move': 6, 'moveEase': 'linear',
  'players': [P(kit=UTD, num=10, x=0.3, z=9, front=True, path=[[0.3, 9], [0.15, 3.4]], pathDur=6.2, dribble=True),
              P(kit=PAL, num=4, x=-1.5, z=10.4, path=[[-1.5, 10.4], [-0.95, 4.6]], pathDur=6.2)],
  'card': [{'type': 'swing', 'y': 1470, 'w': 900, 'leftHead': 'so far', 'rightHead': 'needed', 'delay': 0, 'clear': False,
            'rows': [{'label': 'points per game', 'from': PPG, 'to': NEED, 'decimals': 2, 'good': False, 'at': 'So far', 'lag': -0.1, 'toAt': f'{NEED:.2f}', 'toLag': 0.2}]}]})

# 8 SPLIT: Saturday's game decides a lot. Left: a United win (he celebrates) and the chance falls; right: a defeat (he goes down) and it rises
B.append({'kicker': 'Crystal Palace v Man United · Sun 13 Dec', 'headline': 'Next: [Crystal Palace].', 'cut': True, 'transition': 'whip', 'whipDir': -1, 'scene': OT, 'accent': GOLD, 'lights': 0.85, 'hype': False,
  'camFrom': {'pos': [0, 1.45, -2.6], 'tgt': [0, 1.3, 4]}, 'camera': {'pos': [0, 1.45, -2.0], 'tgt': [0, 1.3, 4]}, 'move': 6, 'moveEase': 'linear',
  'players': [P(kit=UTD, num=10, x=0, z=0, front=True, chest=True, action='celebrate', actionAt='Win', actionLag=0.0)],
  'split': {'scene': stadium(CROWD, seed=23), 'lights': 0.45, 'at': 'Lose', 'camFrom': {'pos': [0, 1.45, -2.6], 'tgt': [0, 1.3, 4]}, 'camera': {'pos': [0, 1.45, -2.0], 'tgt': [0, 1.3, 4]},
            'players': [P(kit=UTD, num=10, x=0, z=0, front=True, chest=True, action='despair', actionAt="it's", actionLag=-0.2)]},
  'card': [{'type': 'table', 'y': 1480, 'at': 'Crystal Palace away', 'lag': -0.1, 'hideAt': 'Win', 'hideLag': -0.1, 'label': 'The bottom two', 'clear': False,
            'rows': [{'pos': 19 + i, 'name': r['team'], 'pts': r['pts'], 'highlight': r['team'] == U, 'color': '#da291c' if r['team'] == U else '#1b458f'} for i, r in enumerate(tab[18:20])]},
           stamp(f'{WIN}%', at='falls to', lag=0.3, sub='IF THEY WIN', y=1520, size=120, color='#3fe08a', dx=-270, rot=-0.05),
           stamp(f'{LOSS}%', at="it's", lag=0.2, sub='IF THEY LOSE', y=1520, size=120, color='#ff4d5e', dx=270, rot=0.05)]})

# 9 the question (comment trigger): the shield back on the trapdoor, rattling; the doors hold for now ("?")
B.append({'kicker': 'Your call', 'headline': 'Are United [going down]?', 'cut': True, 'transition': 'whip', 'scene': OT, 'accent': RED, 'lights': 0.5, 'flashes': 8, 'players': [], 'focus': 0.2,
  'camFrom': {'pos': [0, 5, -12], 'tgt': [0, 4, 40]}, 'camera': {'pos': [0, 4, -6], 'tgt': [0, 4, 40]}, 'move': 5, 'moveEase': 'linear',
  'card': [{'type': 'trapdoor', 'y': 1000, 'scale': 1.5, 'delay': 0, 'clear': False, 'items': [{'name': 'Man United', 'badge': SHIELD, 'stay': True, 'glow': False, 'rattle': 6, 'at': 'going down', 'lag': -0.3, 'tag': '?', 'tagColor': '#4a5160'}]},
           {'type': 'poll', 'y': 1560, 'w': 720, 'at': 'Yes or no', 'lag': -0.2, 'question': 'Will United go down?',
            'options': [{'label': 'Yes', 'color': '#d6283b', 'fill': 0.02}, {'label': 'No', 'color': '#2a56c6', 'fill': 0.02}]}]})

save(F, B, VO, 'Man United relegation: the simulation', accent=RED, hook='stakes')
