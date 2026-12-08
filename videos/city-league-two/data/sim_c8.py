# Part 8: Championship 2029/30 (season 4), matchdays 24-46 and the play-offs. Same engine, model and seed stream as sim_c6.py / sim_c7.py:
# random.Random(2034) replays matchdays 1-23 exactly as Part 7 drew them (asserted against ep7.json), then, from matchday 24 (January), City play with both fan picks at centre-back
# (Mavropanos at CB2 at West Ham's Championship level, Doyle at CB1 at Wrexham's level), then the play-offs on the same stream (Part 5's rules). Fixed in plan.md, 8 Dec 2026, before running.
import json, random
import sim_c6 as S, c6model as C
E7 = json.load(open('ep7.json'))
SEED, MDS = 2034, 46
assert S.SEED == SEED and E7['seed'] == SEED and E7['mds'] == 23
rounds = S.fixtures(SEED); assert rounds == [[tuple(m) for m in rd] for rd in E7['fixtures']] and len(rounds) == MDS
C.TIERS['cb_Mavropanos'] = C.ch_tier('West Ham United'); C.TIERS['cb_Doyle'] = C.ch_tier('Wrexham')
XI8 = list(C.XI6); XI8[2] = 'cb_Doyle'; XI8[3] = 'cb_Mavropanos'
assert C.XI6 == E7['xi'] and C.XI6[2] == 'watts' and C.XI6[3] == 'l2'
M8 = C.variants(XI8)
MB = S.MB; teams = S.teams
r = random.Random(SEED); tab = {t: [0, 0, 0] for t in teams}; log = []; hg = 0; cs = 0; snaps = {}; results = {}
for k, rd in enumerate(rounds[:MDS], 1):
    m = MB if k <= 23 else M8
    results[k] = []
    for h, a in rd:
        x, y, hp, fp = S.play(h, a, r, m); S.upd(tab, h, a, x, y); results[k].append([h, a, x, y])
        if 'Manchester City' in (h, a):
            home = h == 'Manchester City'; cg, og = (x, y) if home else (y, x)
            hgo = sum(1 for _ in range(cg) if hp and r.random() < S.H_SHARE); hg += hgo; cs += og == 0
            log.append({'md': k, 'opp': a if home else h, 'venue': 'H' if home else 'A', 'score': f'{cg}-{og}', 'res': 'W' if cg > og else 'D' if cg == og else 'L',
                        'haaland': hp, 'foden': fp, 'hgoals': hgo, 'hg_total': hg, 'clean_sheets': cs})
    o = S.order(tab); log[-1]['pos'] = o.index('Manchester City') + 1; log[-1]['pts'] = tab['Manchester City'][0]
    snaps[k] = [[i + 1, t, tab[t][0], tab[t][1] - tab[t][2], tab[t][1]] for i, t in enumerate(o)]
    if k == 23:   # Part 7 is reproduced exactly
        assert {str(kk): v for kk, v in results.items()} == E7['results'] and log == E7['log']
        assert [[i + 1, t, *tab[t]] for i, t in enumerate(o)] == E7['table_md23'], 'MD23 table differs from ep7.json'
        print('matchdays 1-23 reproduce ep7.json exactly')
o = S.order(tab)
# the play-offs, same stream, Part 5's rules (p5_promotion.py); City's model is M8 if they are in them
def tie(a, b):
    legs = []; ga = gb = 0
    for hh, aa in ((a, b), (b, a)):
        x, y, _, _ = S.play(hh, aa, r, M8); legs.append([hh, aa, x, y])
        if hh == a: ga += x; gb += y
        else: gb += x; ga += y
    pens = ga == gb; win = a if ga > gb else b if gb > ga else (a if r.random() < .5 else b)
    return win, {'legs': legs, 'agg': [a, ga, b, gb], 'pens': pens, 'winner': win}
w1, s1 = tie(o[2], o[5]); w2, s2 = tie(o[3], o[4]); x, y, _, _ = S.play(w1, w2, r, M8); pens = x == y
fin = w1 if x > y else w2 if y > x else (w1 if r.random() < .5 else w2)
po = {'semi1': s1, 'semi2': s2, 'final': {'teams': [w1, w2], 'score': [x, y], 'pens': pens, 'winner': fin}}
derby = [(k, h, a, x_, y_) for k, rd in results.items() for h, a, x_, y_ in rd if {h, a} == {'Manchester City', 'Manchester United'}]
table = [[i + 1, t, *tab[t]] for i, t in enumerate(o)]
res = {'seed': SEED, 'mds': MDS, 'fixtures': rounds, 'log': log, 'haaland': hg, 'clean_sheets': cs, 'results': results, 'snaps': snaps, 'derby': derby,
       'table_final': table, 'playoffs': po, 'champions': o[0], 'automatic': o[:2], 'promoted': [o[0], o[1], fin], 'relegated': o[21:], 'xi': E7['xi'], 'xi8': XI8, 'model8': M8,
       'tiers8': {k: C.TIERS[k] for k in ('cb_Mavropanos', 'cb_Doyle', 'watts', 'l2')}}
json.dump(res, open('ep8.json', 'w'), indent=1)
if __name__ == '__main__':
    print('model full: before %s, with both CBs %s' % (tuple(round(v, 3) for v in MB['full']), tuple(round(v, 3) for v in M8['full'])))
    for g in log[23:]: print(g['md'], g['venue'], '%-24s' % g['opp'], g['score'], g['res'], 'H' if g['haaland'] else '-', 'F' if g['foden'] else '-', g['hgoals'], '| pos', g['pos'], g['pts'])
    print('derbies', derby, '| Haaland', hg, '| clean sheets', cs)
    print('FINAL table:'); [print(*row, row[3] - row[4]) for row in table]
    for k in ('semi1', 'semi2'):
        s = po[k]; print(k, ' | '.join(f'{h} {a_} {x_}-{y_}' for h, a_, x_, y_ in s['legs']), '| agg', s['agg'], '| winner', s['winner'], '(level: coin flip)' if s['pens'] else '')
    print('final', w1, 'v', w2, f'{x}-{y}', '(level: coin flip)' if pens else '', '| winner', fin)
    print('PROMOTED', res['promoted'], '| RELEGATED', res['relegated'])
