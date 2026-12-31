# Part 10's extra facts (run: python3 facts10.py; writes facts10.json, read by videos/city-part-10/gen.py). Same data and model as citymodel_p10.json, same rule as facts9.py:
# City's three weakest slots for season 6 on the Premier League scale, and for each the real Premier League player (10+ starts, most of them in that position, not at the real Man City) who adds the most to City's XI.
import collections
import json
import p10model as P
M = P.M

gain = {nm: round(-r['impact'], 4) for nm, r in P.RATE_PL.items() if nm in P.XI}
order = sorted(gain, key=gain.get, reverse=True); weakest = order[:3]
GROUPS = {0: ('goalkeeper', {'G'}), 1: ('right-back', {'RB', 'RWB'}), 4: ('left-back', {'LB', 'LWB'}), 2: ('centre-back', {'CD', 'CD-L', 'CD-R', 'CB', 'CB-L', 'CB-R'}), 3: ('centre-back', {'CD', 'CD-L', 'CD-R', 'CB', 'CB-L', 'CB-R'})}
starts = collections.defaultdict(collections.Counter)
for g in M.GAMES:
    if g['lg'] == 'eng.1':
        for nm, cl, pos, st, gg, aa, sv in g['players']:
            if st: starts[nm][pos] += 1
T = dict(P.TIERS); base = M.L.team(P.XI, T); out = {'asof': P.G['asof'], 'gain_by_slot': gain, 'weakest': weakest, 'cands': {}}
for w in weakest:
    slot = P.XI.index(w); label, codes = GROUPS[slot]; c = []
    for nm, cnt in starts.items():
        if sum(cnt.values()) < 10 or sum(v for k, v in cnt.items() if k in codes) <= sum(cnt.values()) / 2: continue
        o = M.tier(nm, slot_has_attack=label != 'goalkeeper')
        if o['club'] == 'Manchester City': continue
        T['cand'] = o['pl']; gf, ga = M.L.team(M.L.swap(P.XI, slot, 'cand'), T)
        c.append({'name': nm, 'club': o['club'], 'starts': o['starts'], 'g': o['g'], 'a': o['a'], 'ga': o['ga'], 'adds': round((gf - base[0]) + (base[1] - ga), 5)})
    c.sort(key=lambda d: -d['adds'])
    top = M.tier(c[0]['name'], slot_has_attack=label != 'goalkeeper')['pl']   # his rating on the board's scale (Championship, uncapped), standing in this place
    c[0]['ovr'] = M.ratings({k: M.down_ch(v) for k, v in {**P.TIERS, 'cand': top}.items()}, M.L.swap(P.XI, slot, 'cand'), M.avgC)['cand']['ovr']
    out['cands'][w] = {'position': label, 'slot': slot, 'top': c[:6]}
json.dump(out, open('facts10.json', 'w'), indent=1, ensure_ascii=False)
if __name__ == '__main__':
    print('goal difference a game an average Premier League player adds:', {k: gain[k] for k in order})
    for w, d in out['cands'].items():
        print('\n', w, d['position'])
        for x in d['top']: print('  ', x)
