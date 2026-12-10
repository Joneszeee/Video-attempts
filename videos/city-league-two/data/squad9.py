"""Part 9 squad numbers (plan.md, fixed 10 Dec 2026): City's simulated scorers and assists for matchdays 1-19 (ep9.json), seed 2042, then the Manchester derby's minutes and United's scorers.
Same method as squad6/7/8.py: Haaland's goals are the sim's own; every other City goal goes to a slot by the model's attack weights (W); P_ASSIST of goals carry an assist (never the scorer);
everyone plays every league game, Haaland and Foden by the sim's own availability (their stand-ins are the academy kids). No score changes.
Derby draws (only for a derby in matchdays 1-19): one uniform minute 1-90 per goal (sorted), the side order (shuffled), and United's scorers weighted by their real Premier League goals this season (p9_games.json)."""
import collections
import json
import random

E9 = json.load(open('ep9.json')); Q = json.load(open('squad.json')); M9 = json.load(open('citymodel_p9.json')); G9 = json.load(open('p9_games.json'))
SEED = 2042
rng = random.Random(SEED)
P_ASSIST = Q['p_assist']
SLOTS = ['GK', 'RB', 'CB1', 'CB2', 'LB', 'DM1', 'DM2', 'RW', 'AM', 'LW', 'ST']
W = dict(zip(SLOTS, [0, .06, .03, .03, .06, .07, .07, .15, .15, .15, .23]))      # squad6.py's attack weights (l4model.POS)
NAMES = M9['xi']
assert NAMES == ['McCracken', 'Lewis', 'Doyle', 'Mavropanos', "O'Reilly", 'Iroegbunam', 'Ward-Prowse', 'Bowen', 'Foden', 'Rogers', 'Haaland']
assert E9['seed'] == 2040 and [g['md'] for g in E9['log']] == list(range(1, 20))


def xi(hp, fp):
    d = dict(zip(SLOTS, NAMES)); d['AM'] = 'Foden' if fp else 'stand-in'; d['ST'] = 'Haaland' if hp else 'stand-in'; return d


def pick(slots, exclude=None):
    ws = [(s, W[s]) for s in slots if s != exclude and W[s] > 0]
    r = rng.random() * sum(w for _, w in ws)
    for s, w in ws:
        r -= w
        if r <= 0:
            return s
    return ws[-1][0]


st = {}
def Sx(n): return st.setdefault(n, {'apps': 0, 'goals': 0, 'assists': 0, 'cs': 0, 'conceded': 0})
goals = []
for g in E9['log']:
    cg, og = (int(x) for x in g['score'].split('-')); hp, fp = g['haaland'], g['foden']; who = xi(hp, fp)
    for slot, nm in who.items():
        r = Sx(nm); r['apps'] += 1
        if slot in ('GK', 'RB', 'CB1', 'CB2', 'LB'): r['cs'] += og == 0
        if slot == 'GK': r['conceded'] += og
    hg = g['hgoals'] if hp else 0
    assert hg <= cg
    for k in range(cg):
        scorer = 'ST' if k < hg else pick([s for s in SLOTS if not (s == 'ST' and hp)])
        ast = who[pick(SLOTS, exclude=scorer)] if rng.random() < P_ASSIST else None
        Sx(who[scorer])['goals'] += 1
        if ast: Sx(ast)['assists'] += 1
        goals.append({'md': g['md'], 'opp': g['opp'], 'venue': g['venue'], 'scorer': who[scorer], 'assist': ast})
assert sum(r['goals'] for r in st.values()) == sum(int(g['score'].split('-')[0]) for g in E9['log'])
assert st['Haaland']['goals'] == E9['haaland']

# the Manchester derby in matchdays 1-19
derbies = []
mu_goals = collections.Counter()
for g in G9['games']:
    if g['lg'] == 'eng.1':
        for nm, club, pos, starter, gg, aa, sv in g['players']:
            if club == 'Manchester United' and gg: mu_goals[nm] += gg
names = sorted(mu_goals); wts = [mu_goals[n] for n in names]
for md in range(1, 20):
    for h, a, x, y in E9['results'][str(md)]:
        if {h, a} == {'Manchester City', 'Manchester United'}:
            cityg, utdg = (x, y) if h == 'Manchester City' else (y, x)
            mins = sorted(rng.randint(1, 90) for _ in range(cityg + utdg))
            sides = ['City'] * cityg + ['United'] * utdg; rng.shuffle(sides)
            cg_ = [gl for gl in goals if gl['md'] == md]; assert len(cg_) == cityg
            out, ci, sc = [], 0, [0, 0]
            for m, s in zip(mins, sides):
                if s == 'City': who_, ast = cg_[ci]['scorer'], cg_[ci]['assist']; ci += 1; sc[0] += 1
                else: who_, ast = rng.choices(names, wts)[0], None; sc[1] += 1
                out.append({'min': m, 'side': s, 'scorer': who_, 'assist': ast, 'score_city_utd': '%d-%d' % tuple(sc)})
            derbies.append({'md': md, 'home': h, 'away': a, 'score': [x, y], 'goals': out})

res = {'seed': SEED, 'season': st, 'goals': goals, 'derbies': derbies, 'united_pl_scorers_real': dict(mu_goals), 'ratings_pl': M9['ratings_pl'], 'ratings_ch': M9['ratings_ch']}
json.dump(res, open('squad9.json', 'w'), indent=1, ensure_ascii=False)
if __name__ == '__main__':
    print('%-12s apps  G  A  CS' % '')
    for n in sorted(st, key=lambda n: (-st[n]['goals'], -st[n]['assists'])):
        s = st[n]; print('%-12s %4d %2d %2d %3d' % (n, s['apps'], s['goals'], s['assists'], s['cs']))
    print('derbies', derbies)
    print('United real PL scorers', mu_goals.most_common())
    for g in goals:
        if g['scorer'] in ('Rogers', 'Mavropanos', 'Doyle') or g['assist'] == 'Rogers' or g['md'] in (2, 11, 15): print(g)
