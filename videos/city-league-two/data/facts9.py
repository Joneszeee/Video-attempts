# Part 9's extra facts from the same data and model as citymodel_p9.json (run: python3 facts9.py; writes facts9.json, read by videos/city-part-9/gen.py).
# 1. The most league goals by a Championship centre-back this season (real, ESPN via p9_games.json): a player counts as a centre-back when most of his starts are there.
# 2. City's weakest slot on the Premier League scale: the goal difference per game an average Premier League player would add in each slot (p9model's ratings).
# 3. Central midfielders for the January poll: every Premier League player with 8+ starts, most of them in central midfield (not at the real Man City),
#    rated on his own numbers with p9model's rule and put in Ward-Prowse's slot: the goal difference per game he would add to City's XI.
import collections
import json
import p9model as M

G = M.GAMES
starts = collections.defaultdict(collections.Counter); goals = collections.Counter(); clubs = {}
for g in G:
    if g['lg'] != 'eng.2':
        continue
    for nm, cl, pos, st, gg, aa, sv in g['players']:
        goals[nm] += gg; clubs[nm] = cl
        if st:
            starts[nm][M.group(pos, M.TEAMPOS[(g['id'], cl)])] += 1
cbs = sorted(((goals[n], n, clubs[n]) for n in starts if starts[n].most_common(1)[0][0] == 'CB'), reverse=True)
cb_top = [{'name': n, 'club': c, 'g': g_} for g_, n, c in cbs[:6]]

gain = {nm: round(-r['impact'], 4) for nm, r in M.RATE_PL.items() if nm in M.XI}
weakest = max(gain, key=gain.get)

pl_starts = collections.defaultdict(collections.Counter)
for g in G:
    if g['lg'] != 'eng.1':
        continue
    for nm, cl, pos, st, gg, aa, sv in g['players']:
        if st:
            pl_starts[nm][M.group(pos, M.TEAMPOS[(g['id'], cl)])] += 1
cands = []
T = dict(M.TIERS); base = M.L.team(M.XI, T); slot = M.XI.index(weakest)
for nm, cnt in pl_starts.items():
    if sum(cnt.values()) < 8 or cnt.most_common(1)[0][0] != 'CM':
        continue
    o = M.tier(nm)
    if o['club'] == 'Manchester City':
        continue
    T['cand'] = o['pl']; gf, ga = M.L.team(M.L.swap(M.XI, slot, 'cand'), T)
    cands.append({'name': nm, 'club': o['club'], 'starts': o['starts'], 'g': o['g'], 'a': o['a'], 'ga_per_start': round(o['ga'] / o['starts'], 2),
                  'adds': round((gf - base[0]) + (base[1] - ga), 5)})
cands.sort(key=lambda d: -d['adds'])
out = {'asof': M.G['asof'], 'championship_cb_goals': cb_top, 'pl_gain_by_slot': gain, 'weakest': weakest, 'dm_candidates': cands}
json.dump(out, open('facts9.json', 'w'), indent=1, ensure_ascii=False)
if __name__ == '__main__':
    print('Championship centre-backs, league goals:', cb_top)
    print('goal difference per game an average PL player adds, by slot:', gain, '-> weakest', weakest)
    for i, d in enumerate(cands[:12]):
        print(i + 1, d)
    for d in cands:
        if d['name'] in ('Declan Rice', 'Romeo Lavia', 'Pascal Gross', 'Pascal Groß'):
            print('*', cands.index(d) + 1, d)
