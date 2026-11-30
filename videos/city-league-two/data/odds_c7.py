# Part 7: odds after matchday 23 (seed 9, 10,000 runs of matchdays 24-46 + the play-offs; plan.md, 30 Nov 2026). City's XI: as now; with a centre-back candidate at CB2 (Scarr's slot) at his
# real club's Championship level; with Pierce Charles in goal at QPR's level (McCracken kept for cups); and both. Same seed for every version, so the differences are the signings'.
import json
import sim_c6 as S, c6model as C, l4model as L
E7 = json.load(open('ep7.json')); R7 = json.load(open('p7_real.json'))
rounds = [[tuple(m) for m in rd] for rd in E7['fixtures']]; tab = {r[1]: r[2:5] for r in E7['table_md23']}
CANDS = {'Mavropanos': 'West Ham United', 'Kilman': 'West Ham United', 'Doyle': 'Wrexham', 'Tanganga': 'Sheffield United', 'Mepham': 'West Bromwich Albion', 'Stephens': 'Southampton',
         'Neumann': 'Birmingham City', 'Schlotterbeck': 'Southampton', 'McLoughlin': 'Blackburn Rovers'}
for nm, club in CANDS.items(): C.TIERS['cb_' + nm] = C.ch_tier(club)
C.TIERS['charles'] = C.ch_tier('Queens Park Rangers')
XI = C.XI6; assert XI == E7['xi']
def model(cb=None, gk=False):
    x = list(XI)
    if cb: x[3] = 'cb_' + cb
    if gk: x[0] = 'charles'
    return C.variants(x)
out = {'now': S.odds(rounds[23:], tab, 10000, 9, model(), clubs=True), 'charles': S.odds(rounds[23:], tab, 10000, 9, model(gk=True))}
for nm in CANDS:
    out['cb_' + nm] = S.odds(rounds[23:], tab, 10000, 9, model(nm)); out['cb_' + nm + '+charles'] = S.odds(rounds[23:], tab, 10000, 9, model(nm, True))
gd = {k: (lambda m: (m['full'][0] - m['full'][1]))(model(k[3:].split('+')[0] if k.startswith('cb_') else None, 'charles' in k)) for k in out}
json.dump({'seed': 9, 'odds': out, 'gd_full': gd, 'tiers': {k: C.TIERS[k] for k in C.TIERS if k.startswith('cb_') or k == 'charles' or k in ('l2', 'watts', 'mccracken')}}, open('odds7.json', 'w'), indent=1)
if __name__ == '__main__':
    f = lambda d: {k: round(d[k], 3) if isinstance(d[k], float) else d[k] for k in ('title', 'auto', 'playoffs', 'promoted', 'avg_pts')}
    for k, v in out.items(): print('%-26s' % k, 'GD/game %+.3f' % gd[k], f(v))
    print('title', sorted(((round(v['title'], 3), t) for t, v in out['now']['clubs'].items()), reverse=True)[:6])
    print('promoted', sorted(((round(v['promoted'], 3), t) for t, v in out['now']['clubs'].items()), reverse=True)[:6])
    print('tiers', {k: [round(x, 2) for x in C.TIERS[k]] for k in C.TIERS})
