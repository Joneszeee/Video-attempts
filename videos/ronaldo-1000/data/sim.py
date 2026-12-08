"""Ronaldo's 1,000th goal: which scheduled game? (plan.md; seed 1000, 10,000 runs; run from the repo root)"""
import json
import numpy as np

D = 'videos/ronaldo-1000/data/'
G = json.load(open(D + 'games.json'))
FX = json.load(open(D + 'fixtures.json'))
KSA = {r['team']: r for r in json.load(open(D + 'ksa_table.json'))}
ACL = {r['team']: r for r in json.load(open(D + 'acl_table.json')) if r['gp']}
NOW, TARGETS = 988, {'988 count': 12, '987 count': 13}   # plan.md update of 8 Dec (was 987: 13 and 14)

# the count: 987 after 24 Nov (ESPN's tracker), 988 after Al Qadsiah (4 Dec, 61'); ESPN's own match data for 2026/27 (from 21 Aug) adds up to 976 + 11 goals + the disputed own goal = 988
club = [g for g in G if g['team'] == 817]
season = [g for g in club if g['date'] >= '2026-08-01']
assert sum(len(g['goals']) for g in season) == 11
q = [g for g in season if g['date'] == '2026-12-04'][0]; assert q['name'] == 'Al Qadsiah at Al Nassr' and len(q['goals']) == 1   # the 988th
disp = [g for g in season if g['date'] == '2026-10-23'][0]
assert not disp['goals'] and 'Andrei Girotto (Al Faisaly) Own Goal' in disp['own_goals'][0]['text']   # the disputed one (the Saudi league counts it)
assert [g for g in season if g['date'] == '2026-11-28'][0]['goals'] == []                            # no goal at Al Hazem since the 987th
gh = [g for g in season if g['date'] == '2026-12-08'][0]; assert gh['name'] == 'Al Nassr at Al-Gharafa' and gh['played'] == 'start' and gh['goals'] == []   # plan.md, 8 Dec evening: started, no goal
assert len(FX) == 24 and sum(f['lg'] == 'ksa.1' for f in FX) == 20 and sum(f['lg'] == 'afc.champions' for f in FX) == 3 and sum(f['lg'] == 'ksa.kings.cup' for f in FX) == 1

# scoring rate: club goals per appearance in calendar 2026
apps26 = [g for g in club if g['date'] >= '2026-01-01' and g['played'] in ('start', 'sub')]
goals26 = sum(len(g['goals']) for g in apps26)
assert sum(len(g['goals']) for g in club if g['date'] >= '2026-01-01' and g['played'] not in ('start', 'sub')) == 0
rate = goals26 / len(apps26)

# chance he plays, by competition, since his first game of 2026/27
first = min(g['date'] for g in season if g['played'] in ('start', 'sub'))
def p_play(lgs):
    gs = [g for g in season if g['lg'] in lgs and g['date'] >= first]
    a = sum(g['played'] in ('start', 'sub') for g in gs)
    return (a + 1) / (len(gs) + 2), a, len(gs)
pl_l, pl_c = p_play(('ksa.1',)), p_play(('afc.champions', 'ksa.kings.cup'))

def factor(team, table, k=5):
    avg = sum(r['ga'] for r in table.values()) / sum(r['gp'] for r in table.values())
    r = table[team]
    return ((r['ga'] + k * avg) / (r['gp'] + k)) / avg

games = []
for f in FX:
    opp = f['away'] if f['home'] == 'Al Nassr' else f['home']
    tab = ACL if f['lg'] == 'afc.champions' else KSA
    games.append(dict(f, opp=opp, at_home=f['home'] == 'Al Nassr', factor=round(factor(opp, tab), 3), p=round((pl_l if f['lg'] == 'ksa.1' else pl_c)[0], 3),
                      lam=round(rate * factor(opp, tab), 3)))

rng = np.random.default_rng(1000)
N = 10000
plays = rng.random((N, len(games))) < np.array([g['p'] for g in games])
goals = rng.poisson(np.array([g['lam'] for g in games]), (N, len(games))) * plays
cum = goals.cumsum(axis=1)
out = {'now': NOW, 'rate': round(rate, 3), 'apps26': len(apps26), 'goals26': goals26, 'p_play_league': pl_l, 'p_play_cups': pl_c, 'runs': N, 'seed': 1000,
       'games': games, 'expected_goals_26': round(float(goals.sum(axis=1).mean()), 2)}
for name, need in TARGETS.items():
    hit = (cum >= need)
    idx = np.where(hit.any(axis=1), hit.argmax(axis=1), -1)
    probs = [float((idx == i).mean()) for i in range(len(games))]
    within = float((idx >= 0).mean())
    best = int(np.argmax(probs))
    srt = np.sort(idx[idx >= 0])
    med = int(np.median(np.where(idx >= 0, idx, 99)))
    out[name] = {'need': need, 'probs': [round(p, 4) for p in probs], 'within': round(within, 4), 'best': best, 'best_p': round(probs[best], 4),
                 'median_game': med, 'by_end_2026': round(float(sum(p for p, g in zip(probs, games) if g['date'] < '2027')), 4)}
json.dump(out, open(D + 'sim.json', 'w'), indent=1, ensure_ascii=False)
print('rate', round(rate, 3), f'({goals26} in {len(apps26)} apps)', 'p_play league', pl_l, 'cups', pl_c, f'E[goals in {len(games)}]', out['expected_goals_26'])
for name in TARGETS:
    o = out[name]
    print(name, f'within {len(games)}:', o['within'], 'best:', games[o['best']]['date'][:10], games[o['best']]['opp'], o['best_p'], 'median game:', o['median_game'], games[o['median_game']]['date'][:10] if o['median_game'] < len(games) else 'beyond')
for i, g in enumerate(games):
    print(i, g['date'][:10], g['lg'][:8].ljust(8), ('v ' if g['at_home'] else '@ ') + g['opp'][:16].ljust(16), g['factor'], g['p'], g['lam'], out['988 count']['probs'][i], out['987 count']['probs'][i])
