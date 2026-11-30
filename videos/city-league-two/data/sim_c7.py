# Part 7: Championship 2029/30 (season 4), matchdays 6-23 (the Old Trafford derby and the run to halfway). Same engine, model and seed stream as sim_c6.py:
# random.Random(2034) replays matchdays 1-5 exactly as Part 6 drew them (asserted against ep6.json), then plays on to matchday 23 (fixed in plan.md, 30 Nov 2026, before running).
# Odds after matchday 23 (seed 9) are added by odds_c7.py once the centre-back candidates are rated.
import json, random
import sim_c6 as S
E6 = json.load(open('ep6.json'))
SEED, MDS = 2034, 23
assert S.SEED == SEED and E6['seed'] == SEED and E6['mds'] == 5
rounds = S.fixtures(SEED); assert rounds == [[tuple(m) for m in rd] for rd in E6['fixtures']]
MB = S.MB; teams = S.teams
r = random.Random(SEED); tab = {t: [0, 0, 0] for t in teams}; log = []; hg = 0; cs = 0; snaps = {}; results = {}
for k, rd in enumerate(rounds[:MDS], 1):
    results[k] = []
    for h, a in rd:
        x, y, hp, fp = S.play(h, a, r, MB); S.upd(tab, h, a, x, y); results[k].append([h, a, x, y])
        if 'Manchester City' in (h, a):
            home = h == 'Manchester City'; cg, og = (x, y) if home else (y, x)
            hgo = sum(1 for _ in range(cg) if hp and r.random() < S.H_SHARE); hg += hgo; cs += og == 0
            log.append({'md': k, 'opp': a if home else h, 'venue': 'H' if home else 'A', 'score': f'{cg}-{og}', 'res': 'W' if cg > og else 'D' if cg == og else 'L',
                        'haaland': hp, 'foden': fp, 'hgoals': hgo, 'hg_total': hg, 'clean_sheets': cs})
    o = S.order(tab); log[-1]['pos'] = o.index('Manchester City') + 1; log[-1]['pts'] = tab['Manchester City'][0]
    snaps[k] = [[i + 1, t, tab[t][0], tab[t][1] - tab[t][2], tab[t][1]] for i, t in enumerate(o)]
    if k == 5:   # Part 6 is reproduced exactly
        assert {str(kk): v for kk, v in results.items()} == E6['results'] and log == E6['log']
        assert [[i + 1, t, *tab[t]] for i, t in enumerate(o)] == E6['table_md5'], 'MD5 table differs from ep6.json'
        print('matchdays 1-5 reproduce ep6.json exactly')
o = S.order(tab)
derby = [(k, h, a, x, y) for k, rd in results.items() for h, a, x, y in rd if {h, a} == {'Manchester City', 'Manchester United'}]
res = {'seed': SEED, 'mds': MDS, 'fixtures': rounds, 'log': log, 'haaland': hg, 'clean_sheets': cs, 'results': results, 'snaps': snaps, 'derby': derby,
       'table_md23': [[i + 1, t, *tab[t]] for i, t in enumerate(o)], 'xi': E6['xi']}
json.dump(res, open('ep7.json', 'w'), indent=1)
if __name__ == '__main__':
    for g in log: print(g['md'], g['venue'], '%-24s' % g['opp'], g['score'], g['res'], 'H' if g['haaland'] else '-', 'F' if g['foden'] else '-', g['hgoals'], '| pos', g['pos'], g['pts'])
    print('derby', derby, '| Haaland', hg, '| clean sheets', cs)
    print('MD23 table:'); [print(i + 1, t, *tab[t], tab[t][1] - tab[t][2]) for i, t in enumerate(o)]
