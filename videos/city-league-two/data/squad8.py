# Part 8 squad numbers: City's simulated scorers and assists for matchdays 24-46 (ep8.json), the Etihad derby's goal minutes and United's scorers, seed 2038 (plan.md, fixed before running).
# Same method as squad7.py: Haaland's goals are the sim's own; every other City goal goes to a slot by the model's attack weights; P_ASSIST of goals carry an assist. No score changes.
# From matchday 24 Doyle plays CB1 (Watts's slot) and Mavropanos CB2 (Scarr's slot). Ratings for the new XI by squad6.py's rule.
# Draw order: City's goals MD24-46 in order; the derby minutes (uniform 1-90, sorted); the side order (shuffled); United's scorers (weighted by their real Premier League goals, p8_real.json).
import json, random
import squad6 as Q6, l4model as L, c6model as C
E8 = json.load(open('ep8.json')); R8 = json.load(open('p8_real.json')); S7 = json.load(open('squad7.json'))
SEED = 2038; rng = random.Random(SEED); Q6.rng = rng
SLOTS, W, P_ASSIST = Q6.SLOTS, Q6.W, Q6.P_ASSIST
NEW = {'CB1': 'Doyle', 'CB2': 'Mavropanos'}
def xi8(hp, fp): d = Q6.xi(hp, fp); d.update(NEW); return d
st = {n: dict(v) for n, v in S7['season_md1_23'].items()}
since = {}                       # MD24-46 only
def Sx(n, d=st): return d.setdefault(n, {'apps': 0, 'goals': 0, 'assists': 0, 'cs': 0, 'conceded': 0})
goals = list(S7['goals'])
assert [g['md'] for g in E8['log']] == list(range(1, 47))
for g in E8['log'][23:]:
    cg, og = (int(x) for x in g['score'].split('-')); hp, fp = g['haaland'], g['foden']; who = xi8(hp, fp)
    for d in (st, since):
        for slot, nm in who.items():
            r = Sx(nm, d); r['apps'] += 1
            if slot in ('GK', 'RB', 'CB1', 'CB2', 'LB'): r['cs'] += og == 0
            if slot == 'GK': r['conceded'] += og
    hg = g['hgoals'] if hp else 0; assert hg <= cg
    for k in range(cg):
        scorer = 'ST' if k < hg else Q6.pick([s for s in SLOTS if not (s == 'ST' and hp)])
        ast = None
        if rng.random() < P_ASSIST: ast = who[Q6.pick(SLOTS, exclude=scorer)]
        for d in (st, since):
            Sx(who[scorer], d)['goals'] += 1
            if ast: Sx(ast, d)['assists'] += 1
        goals.append({'md': g['md'], 'opp': g['opp'], 'scorer': who[scorer], 'assist': ast})
# the Etihad derby (matchday 30)
(md, h, a, x, y), = [d for d in E8['derby'] if d[0] > 23]; assert (md, h, a) == (30, 'Manchester City', 'Manchester United')
cityg, utdg = x, y
mins = sorted(rng.randint(1, 90) for _ in range(cityg + utdg))
sides = ['City'] * cityg + ['United'] * utdg; rng.shuffle(sides)
city_derby = [g for g in goals if g['md'] == md]; assert len(city_derby) == cityg
MU = R8['man_united_pl_scorers']; names = sorted(MU); wts = [MU[n]['goals'] for n in names]
derby = []; ci = 0; sc = [0, 0]
for m, s in zip(mins, sides):
    if s == 'City': who = city_derby[ci]['scorer']; ast = city_derby[ci]['assist']; ci += 1; sc[0] += 1
    else: who = rng.choices(names, wts)[0]; ast = None; sc[1] += 1
    derby.append({'min': m, 'side': s, 'scorer': who, 'assist': ast, 'score': '%d-%d' % tuple(sc)})
# ratings for the new XI (squad6.py's rule)
T = dict(C.TIERS); T['cb_Mavropanos'] = C.ch_tier('West Ham United'); T['cb_Doyle'] = C.ch_tier('Wrexham'); T['avg'] = (C.avgC, C.avgC); T['pl'] = tuple(C.plv)
XI = E8['xi8']; NAMES8 = [NEW.get(s, n) for s, n in zip(SLOTS, Q6.NAMES)]; gf, ga = L.team(XI, T)
rating, upgrade = {}, {}
for i, nm in enumerate(NAMES8):
    x_ = list(XI); x_[i] = 'avg'; g2, a2 = L.team(x_, T); imp = (gf - g2) + (a2 - ga)
    y_ = list(XI); y_[i] = 'pl'; g3, a3 = L.team(y_, T)
    rating[nm] = {'impact': round(imp, 4), 'ovr': round(60 + 80 * imp), 'pos': SLOTS[i][:2]}; upgrade[nm] = round((g3 - gf) + (ga - a3), 4)
out = {'seed': SEED, 'season': st, 'since_md24': since, 'goals': goals, 'derby': {'md': md, 'home': h, 'away': a, 'score': [x, y], 'goals': derby},
       'ratings': rating, 'upgrade_to_premier_league_average': upgrade, 'team': {'gf': gf, 'ga': ga}}
json.dump(out, open('squad8.json', 'w'), indent=1)
if __name__ == '__main__':
    print('derby', h, x, '-', y, a); [print('  ', d) for d in derby]
    print('%-12s %-3s %-4s | season apps G A CS GC | since MD24 apps G A CS | upgrade to PL average' % ('', 'pos', 'ovr'))
    for n in sorted(NAMES8, key=lambda n: -rating[n]['ovr']):
        s = st[n]; s2 = since.get(n, {}); print('%-12s %-3s %-4d | %3d %3d %3d %3d %3d | %3d %3d %3d %3d | %+.3f' % (n, rating[n]['pos'], rating[n]['ovr'], s['apps'], s['goals'], s['assists'], s['cs'], s['conceded'], s2.get('apps', 0), s2.get('goals', 0), s2.get('assists', 0), s2.get('cs', 0), upgrade[n]))
    print('stand-in', st.get('stand-in'), '| Watts', st.get('Watts'), '| Scarr', st.get('Scarr'))
    print('City goals MD24-46', sum(int(g['score'].split('-')[0]) for g in E8['log'][23:]), 'allocated', sum(v['goals'] for v in since.values()))
    for g in goals:
        if g['md'] >= 24 and (g['scorer'] in NEW.values() or g['assist'] in NEW.values() or g['md'] in (30, 36, 45)): print(g)
