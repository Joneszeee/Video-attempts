"""Part 10 (plan.md, fixed 31 Dec 2026): City re-rated on their own real numbers up to the run date, with Declan Rice in Ward-Prowse's slot -> citymodel_p10.json.
Part 9's rule exactly (p9model.tier / ratings), fed with p10_games.json; the scales stay Part 9's (its league averages and cup-tie bridges), so a rating here compares like for like with Part 9's board.
The other 19 clubs are not touched: clubs keep their ratings for the whole season."""
import collections
import json
import math

import p9model as M      # deterministic: rebuilds citymodel_p9.json exactly as saved

N9 = json.load(open('citymodel_p9.json'))
G = json.load(open('p10_games.json'))
assert G['asof'] > N9['asof'] and len(G['games']) > len(M.GAMES)

# ---- feed Part 9's functions the refreshed games
M.GAMES = G['games']
M.TEAMPOS = {(g['id'], club): {p for nm, cl, p, st, gg, aa, sv in g['players'] if st and cl == club} for g in M.GAMES for club in (g['home'], g['away'])}
_x, _y, attP, deP = M.L.fit(M.rows('eng.1', json.load(open('espn_pl.json'))))
_x, _y, attC, deC = M.L.fit(M.rows('eng.2', json.load(open('espn_ch.json'))))
_x, _y, att1, de1 = M.L.fit(M.rows('eng.3', []))
M.LG = {'eng.1': (M.avgP, attP, deP, M.LG['eng.1'][3]), 'eng.2': (M.avgC9, attC, deC, M.LG['eng.2'][3]), 'eng.3': (M.avg1_9, att1, de1, M.LG['eng.3'][3])}   # each club's level refreshed, the scales kept
M.POSAVG = collections.defaultdict(lambda: [0, 0]); tg, tgo = collections.Counter(), collections.Counter()
for g in M.GAMES:
    tg[g['lg']] += 2; tgo[g['lg']] += g['hs'] + g['as']
    for nm, cl, pos, starter, gg, aa, sv in g['players']:
        if starter:
            p = M.POSAVG[(g['lg'], M.group(pos, M.TEAMPOS[(g['id'], cl)]))]; p[0] += 1; p[1] += gg + aa
M.RAW_AVG = {lg: tgo[lg] / tg[lg] for lg in tg}

XI10 = ['Declan Rice' if n == 'James Ward-Prowse' else n for n in M.XI9]
ALL = XI10 + ['James Ward-Prowse', 'Jack Moylan']
SHORT = {n: n.split()[-1] for n in ALL}
P = {n: M.tier(n, slot_has_attack=(n != 'Jon McCracken')) for n in ALL}
TIERS = {SHORT[n]: P[n]['pl'] for n in P}; TIERS['u21'] = M.TIERS['u21']; TIERS['avg'] = (M.avgP, M.avgP)
XI = [SHORT[n] for n in XI10]; assert XI[6] == 'Rice'
M.TIERS = TIERS
MODELS = {'rice': M.variants(XI), 'wardprowse': M.variants(M.L.swap(XI, 6, 'Ward-Prowse'))}

def board(T_, avg):
    r = M.ratings(T_, XI, avg)
    r['Ward-Prowse'] = M.ratings(T_, M.L.swap(XI, 6, 'Ward-Prowse'), avg)['Ward-Prowse']
    r['Moylan'] = M.ratings(T_, M.L.swap(XI, 9, 'Moylan'), avg)['Moylan']
    return r
RATE_PL = board(TIERS, M.avgP)
RATE_CH = board({k: M.down_ch(v) for k, v in TIERS.items()}, M.avgC)
out = {'avg': M.avgP, 'xi': XI, 'xi_names': XI10, 'tiers': TIERS, 'players': {SHORT[n]: P[n] for n in P}, 'ratings_pl': RATE_PL, 'ratings_ch': RATE_CH,
       'ratings_part9_ch': N9['ratings_ch'], 'ratings_part9_pl': N9['ratings_pl'], 'models': MODELS, 'asof': G['asof'], 'asof_part9': N9['asof']}
json.dump(out, open('citymodel_p10.json', 'w'), indent=1, ensure_ascii=False)

if __name__ == '__main__':
    print('%-12s %-26s st  G  A  GA | PL ovr  9->10 | board (Championship scale) 9->10' % ('', ''))
    for n in ALL:
        p, s = P[n], SHORT[n]; o9 = N9['ratings_ch'].get(s, {}).get('ovr'); q9 = N9['ratings_pl'].get(s, {}).get('ovr'); p9 = N9['players'].get(s)
        print('%-12s %-26s %2d %2d %2d %3d | %4s %4d | %4s -> %3d   (Part 9: %s)' % (s, p['club'], p['starts'], p['g'], p['a'], p['ga'], q9, RATE_PL[s]['ovr'], o9, RATE_CH[s]['ovr'], p9 and (p9['starts'], p9['g'], p9['a'], p9['ga'])))
    print('Part 9 rogers', {k: tuple(round(x, 3) for x in v) for k, v in N9['models']['rogers'].items()})
    for k, m in MODELS.items(): print(k, {kk: tuple(round(x, 3) for x in vv) for kk, vv in m.items()})
