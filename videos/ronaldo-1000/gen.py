"""Ronaldo is 12 goals from 1,000. We simulated when it happens. (standalone, Dec 2026; updated 8 Dec after Al-Gharafa 1-3 Al Nassr)
Data: data/fetch.py (ESPN: every Al Nassr and Portugal game of 2026 with Ronaldo's goals, the 24 scheduled games, the league tables), data/sim.py (plan.md: 10,000 runs, seed 1000) -> data/sim.json.
The count (987 after 24 Nov 2026, 988 after his goal v Al Qadsiah on 4 Dec) is ESPN's goal tracker; the Saudi Pro League's site had 985 after the Al Kholood hat-trick. The disputed goal (23 Oct at Al Faisaly) is an own goal by
Andrei Girotto in ESPN's match data and Ronaldo's 982nd in those counts. Goals by club (Sporting 5, Man United 145, Real Madrid 450, Juventus 101) are the standard figures every breakdown agrees on;
Portugal 146 is his final international total (he retired from Portugal on 5 Nov 2026, videos/ronaldo-146); Al Nassr = the rest (141, the disputed goal included)."""
import json
import sys
sys.path.insert(0, 'engine')
from lib import P, kit, stadium, small, start, save, stamp, goal, goal_dribble, hud, GK_GREEN, TEAL, RED, GOLD  # noqa: E402

F, VO = start('videos/ronaldo-1000/')
D = F + 'data/'
G = json.load(open(D + 'games.json'))
SIM = json.load(open(D + 'sim.json'))
KSA = {r['team']: r for r in json.load(open(D + 'ksa_table.json'))}
FX = SIM['games']
A, B_ = SIM['988 count'], SIM['987 count']
assert len(VO) == 12 and VO[-1] == 'Follow for more.'   # 11 beats + the end-screen line

# ---- facts, asserted ----
NOW = 988
CLUBS = [('Sporting', 5), ('Man United', 145), ('Real Madrid', 450), ('Juventus', 101), ('Al Nassr', 141), ('Portugal', 146)]
assert sum(v for _, v in CLUBS) == NOW                                                     # "...and Portugal: 988 goals"
assert A['need'] == 1000 - NOW == 12 and B_['need'] == 13                                   # "12 goals from 1,000" / "he needs 13"
assert len(FX) == 24 and SIM['runs'] == 10000                                               # "24 games scheduled", "10,000 times"
assert round(A['within'] * 100) == 80 and round(B_['within'] * 100) == 71                   # "drops from 80 to 71 percent"
bi = A['best']; best = FX[bi]
assert best['date'].startswith('2027-04-22') and best['opp'] == 'Al Faisaly' and best['at_home'] and abs(A['best_p'] - 1 / 11) < 0.005   # "The 22nd of April, at home to Al Faisaly" / "About one in eleven"
order = sorted(range(24), key=lambda i: -A['probs'][i])
assert order[0] == bi
sec = FX[order[1]]
assert sec['opp'] == 'Al Kholood' and not sec['at_home'] and sec['date'].startswith('2027-04-29')                                      # "Just behind ... Al Kholood away, a week later"
RUNS1, RUNS2 = round(A['probs'][order[0]] * SIM['runs']), round(A['probs'][order[1]] * SIM['runs'])
assert RUNS1 - RUNS2 == 4                                                                    # "by four runs in 10,000" (909 v 905)
gapg = {t: r['ga'] / r['gp'] for t, r in KSA.items()}
LEAKY = max(gapg, key=gapg.get)
assert LEAKY == 'Al Riyadh'                                                                  # the stack's "leaky" item: the most goals let in a game
hat = [g for g in G if g['date'] == '2026-10-29'][0]
assert hat['home'] == 'Al Nassr' and hat['away'] == 'Al Kholood' and len(hat['goals']) == 3  # "his hat-trick against them" (29 Oct; 29 Apr = six months to the day)
disp = [g for g in G if g['date'] == '2026-10-23'][0]
assert disp['home'] == 'Al Faisaly' and (disp['hs'], disp['as_']) == ('1', '3') and 'Andrei Girotto (Al Faisaly) Own Goal' in disp['own_goals'][0]['text'] and disp['own_goals'][0]['min'] == "49'"
y26 = [g for g in G if g['date'] >= '2026-01-01']
days = {}
for g in y26:
    if g['goals']:
        days[g['date']] = days.get(g['date'], 0) + len(g['goals'])
days['2026-10-23'] = 1                                                                        # the disputed one, in the 988 count
assert sum(days.values()) == 31                                                               # "In 2026 ... he scored 31"
assert 2026 - 1985 == 41                                                                      # born 5 Feb 1985: "the year he turned 41"
played = sorted(g['date'] for g in y26 if g['played'] in ('start', 'sub'))
assert round(SIM['rate'], 2) == 0.69 and round(SIM['p_play_league'][0] * 100) == 93

# ---- looks ----
NASSR = kit('#f7d117', '#13306b', '#f7d117', text='#13306b')
OPP = kit('#f4f4f2', '#1d2230', '#f4f4f2', text='#1d2230')
RON = dict(skin='#c99b7a', hair='#141010')
CROWD = ['#f7d117', '#13306b', '#f7d117', '#ffffff']
HOME = stadium(CROWD, seed=27)
AWAY = small(['#2b3446', '#f4f4f2', '#3a4458'], seed=9, boards=['#f7d117', '#13306b', '#ffffff'])
KICK = 'Ronaldo · the road to 1,000'
fmt_date = lambda d: f"{int(d[8:10])} {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][int(d[5:7]) - 1]} {d[:4]}"
COMP = {'ksa.1': 'Saudi Pro League', 'afc.champions': 'AFC Champions League Elite', 'ksa.kings.cup': "King's Cup"}
def ticket(g, score, **k):
    d = {'comp': COMP[g['lg']], 'teams': f"{g['home']} v {g['away']}", 'score': score, 'date': fmt_date(g['date'][:10]), 'color': '#d9b310'}
    d.update(k)
    return d
pct = lambda p: f"{p * 100:.1f}%"
ODO = lambda **k: dict({'type': 'odometer', 'id': 'odo', 'y': 1560, 'from': NOW, 'to': NOW, 'digits': 4, 'scale': 0.72, 'label': 'career goals', 'clear': False}, **k)
B = []

# 1 HOOK (pattern: a stakes question with a number; the payoff is the exact game). Frame 0: Ronaldo in Al Nassr's yellow mid-run-up, the odometer on 988 with "12 TO GO", the headline readable;
# the shot hits the net at ~1 s; on "We simulated" a glitch cuts to his SIU while the odometer races to 1,000 and goes gold (a SIM tag says it is the simulation)
pl, cards, camk = goal('goals from', -1.7, 41, -1, NASSR, [2.7, 0.9, 52.3], -1, GK_GREEN, OPP, lag=-0.55, label='Ronaldo', num=7, name='RONALDO', **RON)
B.append({'kicker': KICK, 'headline': 'Ronaldo is [12 goals] from 1,000.', 'hookWords': True, 'scene': HOME, 'accent': GOLD, 'lights': 0.9, 'flashes': 16, **camk, 'players': pl,
  'card': cards + [ODO(togo='{n} TO GO', target=1000, rollAt='simulated', dur=1.4, to=1000)],
  'shots': [{'at': 'We simulated', 'lag': -0.45, 'cut': True, 'hype': False, 'headline': 'We [simulated] when it happens.',
             'camFrom': {'pos': [0, 1.3, -1.7], 'tgt': [0, 1.35, 10]}, 'camera': {'pos': [0, 1.4, -0.6], 'tgt': [0, 1.35, 10]}, 'move': 3, 'moveEase': 'linear',
             'players': [P(kit=NASSR, num=7, name='RONALDO', x=0, z=3.6, front=True, chest=True, action='siu', actionDelay=0.1, label='Cristiano Ronaldo', labelDelay=0.5, **RON)],
             'card': [ODO(togo='{n} TO GO', target=1000, rollAt='simulated', dur=1.4, to=1000), hud('SIMULATION', counter=False)],
             'glitch': [{'t': 0.0, 'dur': 0.35, 'amount': 1}], 'shake': [{'t': 0.62, 'amount': 14}], 'confetti': True, 'confettiAt': 'when it happens'}]})

# 2 the career on a route map: an arc to each club on its name, Portugal last, the total counting to 988
LIS, MAN, MAD, TUR, RIY = (-9.14, 38.72), (-2.24, 53.48), (-3.70, 40.42), (7.68, 45.07), (46.72, 24.71)
stop = lambda name, sub, ll, value, at, **k: dict({'name': name, 'sub': sub, 'lon': ll[0], 'lat': ll[1], 'value': value, 'at': at, 'lag': 0.1}, **k)
B.append({'kicker': 'Where the 988 came from', 'headline': 'Five clubs. One country. [988].', 'cut': True, 'transition': 'whip', 'scene': HOME, 'accent': GOLD, 'lights': 0.75, 'focus': 0.6, 'players': [],
  'camFrom': {'pos': [0, 40, -70], 'tgt': [0, 0, 0]}, 'camera': {'pos': [12, 24, -36], 'tgt': [0, 0, 6]}, 'move': 8, 'moveEase': 'linear',
  'card': [{'type': 'route', 'y': 1120, 'w': 1000, 'h': 920, 'title': 'Career goals', 'view': [-24, 17, 54, 62], 'delay': 0, 'labelScale': 1.2, 'total': {'label': 'goals'},
            'stops': [stop('Sporting', 'Lisbon · 2002', LIS, 5, 'Sporting', dy=124, dx=-30),
                      stop('Man United', '2 spells', MAN, 145, 'Manchester United', dur=0.8, dy=-62),
                      stop('Real Madrid', '2009–18', MAD, 450, 'Real Madrid', dur=0.7, dy=58, dx=110),
                      stop('Juventus', '2018–21', TUR, 101, 'Juventus', dur=0.7, dy=-62, dx=30),
                      {'name': '', 'lon': MAN[0], 'lat': MAN[1], 'from': 3, 'pin': False, 'at': 'Al Nassr', 'lag': -0.55, 'dur': 0.45},
                      stop('Al Nassr', 'Riyadh · 2023–', RIY, 141, 'Al Nassr', dur=1.1, dy=-64, dx=-60, **{'from': 4}),
                      stop('Portugal', '2003–26', LIS, 146, 'Portugal', dy=-64, dx=-20, color='#c8102e', **{'from': False})]}]})

# 3 2026 on a heat-map calendar: 31 goals, the year he turned 41; one October day carries a "?" (the disputed goal, paid off in beat 6)
B.append({'kicker': '2026', 'headline': 'The year he turned 41: [31 goals].', 'cut': True, 'transition': 'whip', 'whipDir': -1, 'scene': HOME, 'accent': GOLD, 'lights': 0.7, 'focus': 0.4, 'players': [],
  'camFrom': {'pos': [-22, 20, -24], 'tgt': [0, 0, 20]}, 'camera': {'pos': [6, 5, -2], 'tgt': [0, 0, 24]}, 'move': 5.5, 'moveEase': 'linear',
  'card': [{'type': 'heatcal', 'y': 1150, 'w': 1000, 'title': 'Ronaldo · 2026', 'from': '2026-01', 'months': 12, 'cols': 4, 'days': days, 'played': played, 'sweepAt': 'In 2026', 'sweep': 3.3,
            'counter': {'label': '{n} goals in 2026'}, 'mark': {'date': '2026-10-23', 'label': '?', 'at': 'he scored 31', 'lag': 0.35}, 'color': '#f7d117', 'delay': 0}]})

# 4 the games: a fan of the next five match tickets ("+ 19 more"), the SIM run counter racing to 10,000
nxt = FX[:5]
B.append({'kicker': 'The simulation', 'headline': '[24] games left. [10,000] runs.', 'cut': True, 'transition': 'whip', 'scene': HOME, 'accent': GOLD, 'lights': 0.65, 'focus': 0.35, 'players': [],
  'camFrom': {'pos': [0, 6, -30], 'tgt': [0, 1, 20]}, 'camera': {'pos': [0, 3, -14], 'tgt': [0, 1, 20]}, 'move': 6, 'moveEase': 'linear',
  'card': [{'type': 'tickets', 'y': 1080, 'delay': 0, 'at': 'Al Nassr have', 'lag': 0.1, 'tickets': [ticket(g, '? – ?') for g in nxt[::-1]], 'done': 5, 'count': f'+ {len(FX) - 5} more · {len(FX)} games', 'clear': False},
           hud(f'{len(FX)} scheduled games · undrawn knockouts left out', runs=10000, countAt='10,000 times', dur=1.3)]})

# 5 what goes in: a dribble and finish while the inputs stack up on their words (rate, the chance he plays, the leakiest defence)
pl, cards, camk, cut2 = goal_dribble('leaky', NASSR, GK_GREEN, OPP, mate_kit=NASSR, label='Ronaldo', scorer=dict(num=7, name='RONALDO', **RON), cut=False)
B.append({'kicker': 'What goes in', 'headline': 'Rate. Minutes. [Defences].', 'cut': True, 'transition': 'whip', 'scene': HOME, 'accent': GOLD, 'lights': 0.9, 'flashes': 10, **camk, 'players': pl,
  'card': cards + [{'type': 'stack', 'y': 1640, 'size': 120, 'delay': 0, 'clear': False,
                    'items': [{'value': round(SIM['rate'], 2), 'decimals': 2, 'label': 'club goals a game in 2026', 'at': 'scoring rate', 'lag': -0.2},
                              {'value': 93, 'suffix': '%', 'label': 'chance he plays a league game', 'at': 'the chance he plays', 'lag': -0.1},
                              {'value': round(gapg[LEAKY], 2), 'decimals': 2, 'label': f'{LEAKY} let in a game: the most', 'at': 'leaky', 'lag': -0.1, 'gold': True}]},
                   hud('the model', counter=False)]})

# 6 RE-HOOK (pattern break: VHS rewind to 23 October): the goal at Al Faisaly goes in, freezes, and the VAR-style monitor lays out the dispute (facts with their source)
pl, cards, camk = goal('At Al Faisaly', 1.6, 40.5, 1, NASSR, [-2.6, 0.7, 52.3], 1, GK_GREEN, OPP, lag=0.1, label='Ronaldo', num=7, name='RONALDO', **RON)
B.append({'kicker': '23 October · Al Faisaly 1–3 Al Nassr', 'headline': 'But one goal is [disputed].', 'cut': True, 'transition': 'vhs', 'vhsLabel': '23 OCT', 'vhsDur': 1.2,
  'scene': small(['#2b3446', '#f4f4f2', '#3a4458'], seed=14, boards=['#f7d117', '#13306b', '#ffffff']), 'accent': RED, 'lights': 0.85, **camk, 'players': pl, 'freezeAt': 'the match data', 'freezeLag': -0.2,
  'card': cards + [{'type': 'varcheck', 'badge': 'DATA', 'title': "49' · who scored?", 'y': 1330, 'w': 940, 'rowH': 84, 'verdictH': 190, 'source': "ESPN match data · Saudi Pro League · ESPN's tracker", 'at': 'At Al Faisaly', 'lag': 0.3, 'clear': False,
                    'steps': [{'text': 'The ball goes in', 'kind': 'goal', 'at': 'At Al Faisaly', 'lag': 0.5},
                              {'text': 'Goal counts: Ronaldo, No. 982', 'kind': 'goal', 'tag': 'RONALDO', 'tagColor': GOLD, 'at': 'October', 'lag': 0.0},
                              {'text': 'ESPN match data: own goal, Girotto', 'kind': 'ball', 'color': '#38a0ff', 'tag': 'OWN GOAL', 'tagColor': RED, 'at': 'own goal', 'lag': -0.4}],
                    'verdict': {'text': 'DISPUTED', 'color': RED, 'at': 'own goal', 'lag': 0.35, 'size': 110}}]})

# 7 the two counts: the odometer rolls back to 987 (13 TO GO), then a photo-finish race for the chance in the 24 games: counted 80%, not counted 71%, the gap pops on "71"
B.append({'kicker': 'Count it or not?', 'headline': 'Without it: [13] to go.', 'cut': True, 'transition': 'whip', 'scene': HOME, 'accent': RED, 'lights': 0.55, 'focus': 0.25, 'players': [],
  'camFrom': {'pos': [-10, 9, -30], 'tgt': [0, 0, 18]}, 'camera': {'pos': [6, 4, -12], 'tgt': [0, 0, 24]}, 'move': 7.5, 'moveEase': 'linear',
  'card': [{'type': 'odometer', 'y': 760, 'from': NOW, 'to': NOW, 'digits': 4, 'scale': 0.62, 'steps': [{'value': NOW - 1, 'at': 'Without it', 'lag': 0.1, 'dur': 0.6}], 'label': 'without the disputed goal',
            'togo': '{n} TO GO', 'target': 1000, 'delay': 0, 'clear': False},
           {'type': 'photofinish', 'y': 1360, 'w': 960, 'at': 'his chance', 'lag': -0.3, 'dur': 2.6, 'decimals': 0, 'floor': 60, 'title': f'Chance of 1,000 in the {len(FX)} games', 'clear': False,
            'rows': [{'name': f'Counting it ({NOW})', 'value': round(A['within'] * 100), 'color': GOLD}, {'name': f'Not counting it ({NOW - 1})', 'value': round(B_['within'] * 100), 'color': RED}],
            'gap': f"−{round(A['within'] * 100) - round(B_['within'] * 100)}", 'gapAt': '71 percent', 'gapLag': 0.1}]})

# 8 PAYOFF: the most likely game. Two runners-up fan out with their chances; the Al Faisaly ticket lands on top on its name, stamped MOST LIKELY
t3 = [FX[order[3]], FX[order[2]]]
B.append({'kicker': 'The answer · in our simulation', 'headline': '22 April 2027. [Al Faisaly] at home.', 'cut': True, 'transition': 'whip', 'scene': HOME, 'accent': GOLD, 'lights': 0.8, 'focus': 0.35, 'players': [],
  'camFrom': {'pos': [-14, 22, -30], 'tgt': [0, 0, 10]}, 'camera': {'pos': [6, 10, -16], 'tgt': [0, 0, 14]}, 'move': 7, 'moveEase': 'linear',
  'card': [{'type': 'tickets', 'y': 1040, 'delay': 0, 'clear': False, 'stampDx': 125, 'stampDy': 52, 'stampScale': 0.66,
            'tickets': [ticket(g, pct(A['probs'][FX.index(g)])) for g in t3] + [ticket(best, pct(A['best_p']), stamp='MOST LIKELY', stampColor='#c9930c')],
            'done': 2, 'newAt': 'Al Faisaly', 'newLag': -0.3}]})

# 9 "Yes, them again": Ronaldo face to face with an Al Faisaly player (the team from the disputed goal), THEM AGAIN slams, then the odds grid lights 9 in 100 on "one in eleven"
B.append({'kicker': 'The most likely game', 'headline': 'Al Faisaly. Yes, [them again].', 'cut': True, 'transition': 'whip', 'whipDir': -1, 'scene': HOME, 'accent': RED, 'lights': 0.6, 'focus': 0, 'hype': False, 'flashes': 6,
  'camFrom': {'pos': [0, 1.45, 0.0], 'tgt': [0, 1.25, 10]}, 'camera': {'pos': [0, 1.4, 0.9], 'tgt': [0, 1.25, 10]}, 'move': 4, 'moveEase': 'linear',
  'players': [P(kit=NASSR, num=7, name='RONALDO', x=-0.85, z=4.2, front=True, pose='fists', label='Ronaldo', labelDelay=0.2, **RON),
              P(kit=OPP, num=4, x=0.85, z=4.2, front=True, label='Al Faisaly', labelDelay=0.3, enter='walk', fromX=3.2, fromZ=4.2, delay=0.0, skin='#b98563', hair='#1a1410')],
  'card': [stamp('THEM AGAIN', at='them again', lag=-0.1, y=1330, rot=-0.08, size=120, color='#d6283b'),
           {'type': 'odds', 'y': 1610, 'n': 100, 'cols': 20, 'cell': 34, 'lit': round(A['best_p'] * 100), 'litAt': 'one in eleven', 'litLag': -0.2, 'litStep': 0.07, 'label': '{n} in 100 runs',
            'at': 'About one in eleven', 'lag': -0.35, 'color': '#f1c453', 'clear': False}]})

# 10 just behind, by four runs in 10,000: Al Kholood away a week later (golden scales that barely tip), then a polaroid flashback to his hat-trick against them on 29 Oct (six months to the day)
B.append({'kicker': 'Second most likely', 'headline': 'Just behind: [Al Kholood] away.', 'cut': True, 'transition': 'whip', 'scene': AWAY, 'accent': GOLD, 'lights': 0.75, 'focus': 0.3, 'players': [],
  'camFrom': {'pos': [10, 14, -24], 'tgt': [0, 0, 14]}, 'camera': {'pos': [-4, 8, -13], 'tgt': [0, 0, 16]}, 'move': 6, 'moveEase': 'linear',
  'card': [{'type': 'scales', 'y': 980, 'at': 'Just behind', 'lag': -0.2, 'tilt': 0.035, 'clear': False,
            'left': {'name': 'Al Faisaly', 'value': RUNS1, 'color': '#f4f4f2', 'text': '#1d2230', 'sub': f'{RUNS1} runs'},
            'right': {'name': 'Al Kholood', 'value': RUNS2, 'color': '#3a4458', 'text': '#ffffff', 'sub': f'{RUNS2} runs'}},
           stamp(f'{RUNS1 - RUNS2} RUNS', sub='the gap in 10,000 seasons', at='four runs', lag=0.0, y=1540, rot=-0.05, size=110, color=GOLD)],
  'shots': [{'at': 'Six months', 'lag': -0.2, 'cut': True, 'transition': 'polaroid', 'polaroidLabel': '29 Oct 2026', 'scene': HOME, 'hype': False,
             'kicker': '29 October 2026 · Al Nassr v Al Kholood', 'headline': '6 months to the day after his [hat-trick].', 'focus': 0, 'flashes': 18, 'lights': 0.9,
             'camFrom': {'pos': [0, 1.3, -1.8], 'tgt': [0, 1.35, 10]}, 'camera': {'pos': [0, 1.4, -0.7], 'tgt': [0, 1.35, 10]}, 'move': 3.5, 'moveEase': 'linear',
             'players': [P(kit=NASSR, num=7, name='RONALDO', x=0, z=3.6, front=True, chest=True, action='siu', actionAt='hat-trick', actionLag=-0.3, label='Ronaldo', labelDelay=0.3, **RON)],
             'card': [{'type': 'balls', 'y': 1680, 'n': 3, 'r': 48, 'step': 0.28, 'at': 'hat-trick', 'lag': -0.5, 'label': 'hat-trick v Al Kholood · 29 Oct 2026', 'clear': False}],
             'shake': [{'at': 'hat-trick', 'lag': 0.2, 'amount': 12}], 'confetti': True, 'confettiAt': 'hat-trick'}]})

# 11 the question (comment trigger): Ronaldo with the odometer back on 988, viewers' guesses floating up (illustrative bubbles, not real comments)
B.append({'kicker': 'Your guess', 'headline': 'When does he hit [1,000]?', 'cut': True, 'transition': 'whip', 'scene': HOME, 'accent': GOLD, 'lights': 0.85, 'flashes': 10, 'hype': False,
  'camFrom': {'pos': [0, 1.35, -1.9], 'tgt': [0, 1.35, 10]}, 'camera': {'pos': [0, 1.4, -1.0], 'tgt': [0, 1.35, 10]}, 'move': 5, 'moveEase': 'linear',
  'players': [P(kit=NASSR, num=7, name='RONALDO', x=0, z=3.6, front=True, chest=True, pose='fists', label='Cristiano Ronaldo', labelDelay=0.2, **RON)],
  'card': [ODO(y=1560, togo='{n} TO GO', target=1000, delay=0, id='odo_end'),
           {'type': 'comments', 'y': 1200, 'delay': 0.4, 'step': 0.7, 'items': [{'text': 'Al Kholood away', 'x': -250, 'y': 830}, {'text': 'Al Hilal, last day', 'x': 250, 'y': 760},
                                                                {'text': 'Next season', 'x': -270, 'y': 690}, {'text': 'Al Faisaly, obviously', 'x': 220, 'y': 620}]}]})

save(F, B, VO, "Ronaldo's 1,000th goal: the simulation", accent=GOLD, hook='countdown')
