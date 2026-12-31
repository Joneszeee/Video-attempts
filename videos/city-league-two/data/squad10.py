"""Part 10 squad numbers (plan.md, fixed 31 Dec 2026): City's simulated scorers and assists for matchdays 20-38 (ep10.json), seed 2044, then the derby's minutes and United's scorers, then the minutes of the other games shown.
squad9.py's method exactly: Haaland's goals are the sim's own; every other City goal goes to a slot by the model's attack weights; P_ASSIST of goals carry an assist (never the scorer). Matchdays 1-19 keep squad9.json's scorers."""
import collections
import json
import random

E = json.load(open('ep10.json')); Q = json.load(open('squad.json')); M10 = json.load(open('citymodel_p10.json')); G = json.load(open('p10_games.json')); S9 = json.load(open('squad9.json'))
SEED = 2044
SHOW = [21, 36, 37]          # other City games the video shows (Arsenal away, the day they went top, Brentford away), in matchday order after the derby
rng = random.Random(SEED); P_ASSIST = Q['p_assist']
SLOTS = ['GK', 'RB', 'CB1', 'CB2', 'LB', 'DM1', 'DM2', 'RW', 'AM', 'LW', 'ST']
W = dict(zip(SLOTS, [0, .06, .03, .03, .06, .07, .07, .15, .15, .15, .23])); NAMES = M10['xi']
assert NAMES[6] == 'Rice' and E['seed'] == 2040 and len(E['log']) == 38
LOG = [g for g in E['log'] if g['md'] >= 20]


def xi(hp, fp):
    d = dict(zip(SLOTS, NAMES)); d['AM'] = 'Foden' if fp else 'stand-in'; d['ST'] = 'Haaland' if hp else 'stand-in'; return d


def pick(slots, exclude=None):
    ws = [(s, W[s]) for s in slots if s != exclude and W[s] > 0]; r = rng.random() * sum(w for _, w in ws)
    for s, w in ws:
        r -= w
        if r <= 0:
            return s
    return ws[-1][0]


st = {}
def Sx(n): return st.setdefault(n, {'apps': 0, 'goals': 0, 'assists': 0, 'cs': 0, 'conceded': 0})
goals = []
for g in LOG:
    cg, og = (int(x) for x in g['score'].split('-')); hp, fp = g['haaland'], g['foden']; who = xi(hp, fp)
    for slot, nm in who.items():
        r = Sx(nm); r['apps'] += 1
        if slot in ('GK', 'RB', 'CB1', 'CB2', 'LB'): r['cs'] += og == 0
        if slot == 'GK': r['conceded'] += og
    hg = g['hgoals'] if hp else 0; assert hg <= cg
    for k in range(cg):
        scorer = 'ST' if k < hg else pick([s for s in SLOTS if not (s == 'ST' and hp)])
        ast = who[pick(SLOTS, exclude=scorer)] if rng.random() < P_ASSIST else None
        Sx(who[scorer])['goals'] += 1
        if ast: Sx(ast)['assists'] += 1
        goals.append({'md': g['md'], 'opp': g['opp'], 'venue': g['venue'], 'scorer': who[scorer], 'assist': ast})
assert sum(r['goals'] for r in st.values()) == sum(int(g['score'].split('-')[0]) for g in LOG)
assert st['Haaland']['goals'] + S9['season']['Haaland']['goals'] == E['haaland']

mu = collections.Counter()
for g in G['games']:
    if g['lg'] == 'eng.1':
        for nm, club, pos, starter, gg, aa, sv in g['players']:
            if club == 'Manchester United' and gg: mu[nm] += gg
names = sorted(mu); wts = [mu[n] for n in names]; shown = []
for md in [20] + SHOW:
    h, a, x, y = next(r for r in E['results'][str(md)] if 'Manchester City' in r[:2]); cityg, opg = (x, y) if h == 'Manchester City' else (y, x); opp = a if h == 'Manchester City' else h
    mins = sorted(rng.randint(1, 90) for _ in range(cityg + opg)); sides = ['City'] * cityg + ['Opp'] * opg; rng.shuffle(sides)
    cg_ = [q for q in goals if q['md'] == md]; assert len(cg_) == cityg; out, ci, sc = [], 0, [0, 0]
    for m, s in zip(mins, sides):
        if s == 'City': who_, ast = cg_[ci]['scorer'], cg_[ci]['assist']; ci += 1; sc[0] += 1
        else: who_, ast = (rng.choices(names, wts)[0] if opp == 'Manchester United' else None), None; sc[1] += 1
        out.append({'min': m, 'side': s, 'scorer': who_, 'assist': ast, 'score_city_opp': '%d-%d' % tuple(sc)})
    shown.append({'md': md, 'home': h, 'away': a, 'score': [x, y], 'goals': out})
season = {}
for n in set(st) | set(S9['season']):
    a, b = S9['season'].get(n, {}), st.get(n, {}); season[n] = {k: a.get(k, 0) + b.get(k, 0) for k in ('apps', 'goals', 'assists', 'cs', 'conceded')}
json.dump({'seed': SEED, 'second_half': st, 'season': season, 'goals': goals, 'shown': shown, 'ratings_ch': M10['ratings_ch'], 'ratings_part9_ch': M10['ratings_part9_ch']}, open('squad10.json', 'w'), indent=1, ensure_ascii=False)
if __name__ == '__main__':
    for lab, d in (('second half', st), ('season', season)):
        print(lab, ' | '.join('%s %d+%d (%d)' % (n, s['goals'], s['assists'], s['apps']) for n, s in sorted(d.items(), key=lambda kv: (-kv[1]['goals'], -kv[1]['assists']))))
    for s in shown: print(s['md'], s['home'], s['score'], s['away'], s['goals'])
    print('Rice goals/assists:', [g for g in goals if 'Rice' in (g['scorer'], g['assist'])])
