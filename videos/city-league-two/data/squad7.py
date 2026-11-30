# Part 7 squad numbers: City's simulated scorers and assists for matchdays 6-23 (ep7.json), the derby's goal minutes and United's scorers, seed 2037 (plan.md, fixed before running).
# Same method as squad6.py: Haaland's goals are the sim's own; every other City goal goes to a slot by the model's attack weights; P_ASSIST of goals carry an assist. No score changes.
# Draw order: City's goals MD6-23 in order; the derby minutes (uniform 1-90, sorted); the side order (shuffled); United's scorers (weighted by their real Premier League goals, p7_real.json).
import json, random
import squad6 as Q6
E7 = json.load(open('ep7.json')); R7 = json.load(open('p7_real.json')); S6 = json.load(open('squad6.json'))
SEED = 2037; rng = random.Random(SEED); Q6.rng = rng
SLOTS, W, P_ASSIST = Q6.SLOTS, Q6.W, Q6.P_ASSIST
st = {n: dict(v) for n, v in S6['stats_five_games'].items()}; st['stand-in'] = dict(S6['stand_in'] or {'apps': 0, 'goals': 0, 'assists': 0, 'cs': 0, 'conceded': 0})
def Sx(n): return st.setdefault(n, {'apps': 0, 'goals': 0, 'assists': 0, 'cs': 0, 'conceded': 0})
goals = list(S6['goals'])
for g in E7['log'][5:]:
    cg, og = (int(x) for x in g['score'].split('-')); hp, fp = g['haaland'], g['foden']; who = Q6.xi(hp, fp)
    for slot, nm in who.items():
        r = Sx(nm); r['apps'] += 1
        if slot in ('GK', 'RB', 'CB1', 'CB2', 'LB'): r['cs'] += og == 0
        if slot == 'GK': r['conceded'] += og
    hg = g['hgoals'] if hp else 0; assert hg <= cg
    for k in range(cg):
        scorer = 'ST' if k < hg else Q6.pick([s for s in SLOTS if not (s == 'ST' and hp)])
        Sx(who[scorer])['goals'] += 1; ast = None
        if rng.random() < P_ASSIST: ast = who[Q6.pick(SLOTS, exclude=scorer)]; Sx(ast)['assists'] += 1
        goals.append({'md': g['md'], 'opp': g['opp'], 'scorer': who[scorer], 'assist': ast})
# the derby
(md, h, a, x, y), = E7['derby']; cityg = y if a == 'Manchester City' else x; utdg = x if h == 'Manchester United' else y
mins = sorted(rng.randint(1, 90) for _ in range(cityg + utdg))
sides = ['City'] * cityg + ['United'] * utdg; rng.shuffle(sides)
city_derby = [g for g in goals if g['md'] == md]; assert len(city_derby) == cityg
MU = R7['man_united_pl_scorers']; names = sorted(MU); wts = [MU[n]['goals'] for n in names]
derby = []; ci = 0; sc = [0, 0]
for m, s in zip(mins, sides):
    if s == 'City': who = city_derby[ci]['scorer']; ci += 1; sc[1] += 1
    else: who = rng.choices(names, wts)[0]; sc[0] += 1
    derby.append({'min': m, 'side': s, 'scorer': who, 'score': '%d-%d' % tuple(sc)})
out = {'seed': SEED, 'season_md1_23': st, 'goals': goals, 'derby': {'md': md, 'home': h, 'away': a, 'score': [x, y], 'goals': derby}}
json.dump(out, open('squad7.json', 'w'), indent=1)
if __name__ == '__main__':
    print('derby', h, x, '-', y, a); [print('  ', d) for d in derby]
    for n in Q6.NAMES + ['stand-in']: print('%-12s' % n, st.get(n))
    for g in goals[ -60:]:
        if g['md'] >= 6: print(g)
