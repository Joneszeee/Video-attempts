"""The City series, part by part: one entry per part for season.py (user, 9 Dec 2026: one sim, a config per part).
Seeds, matchdays and signings are fixed in ../plan.md before anything runs; each part replays the earlier ones and asserts them.

  python3 season.py verify          Parts 6-8 replayed by the one engine and checked against ep6/ep7/ep8.json and odds7/odds8.json
  python3 season.py verify --quick  the same without the 10,000-run odds
  python3 season.py <part>          play a part and write ep<part>.json (new parts only)

To add a part: a SEASONS entry when a new season starts (its model file: who is in the league and how strong they are; the seed; play-offs or not),
then a PARTS entry: the season, the matchdays it ends on, City's model by matchday ({first matchday: model name}) and the odds it shows.
A model name is a key of the model file's "models" (fan-pick scenarios) or of SIGNINGS below (an XI with new players at their club's level).
"""
import json
import sys

import season as SE

SEASONS = {
    4: dict(name='Championship 2029/30', model='citymodel_c6.json', seed=2034, playoffs=True, relegated=3),
    5: dict(name='Premier League 2030/31', model='citymodel_p9.json', seed=2040, playoffs=False, auto=4, relegated=3),   # Part 9 (plan.md, fixed 10 Dec 2026)
}


def _xi8():
    import c6model as C          # rebuilds citymodel_c6.json exactly as before (deterministic)
    C.TIERS['cb_Mavropanos'] = C.ch_tier('West Ham United'); C.TIERS['cb_Doyle'] = C.ch_tier('Wrexham')
    xi = list(C.XI6); xi[2] = 'cb_Doyle'; xi[3] = 'cb_Mavropanos'
    return C.variants(xi)


SIGNINGS = {'xi8': _xi8,         # Part 8: both centre-backs from matchday 24 (the January window)
            'rice': lambda: json.load(open('citymodel_p10.json'))['models']['rice'],               # Part 10: Rice in Ward-Prowse's slot from matchday 20, everyone on refreshed numbers
            'wardprowse': lambda: json.load(open('citymodel_p10.json'))['models']['wardprowse']}   # ...and the same team without him (for the odds)

PARTS = {
    6: dict(season=4, mds=5, city={1: 'both'}, saved='ep6.json'),
    7: dict(season=4, mds=23, city={1: 'both'}, saved='ep7.json'),
    8: dict(season=4, mds=46, city={1: 'both', 24: 'xi8'}, playoffs_model='xi8', saved='ep8.json'),
    9: dict(season=5, mds=19, city={1: 'rogers'}, saved='ep9.json'),    # Rogers (the fans' pick) at left wing from matchday 1
    10: dict(season=5, mds=38, city={1: 'rogers', 20: 'rice'}),         # Rice (the fans' pick) in midfield from matchday 20; the season's end
}


def load(part):
    P = PARTS[part]; S = SEASONS[P['season']]
    N = json.load(open(S['model']))
    models = dict(N['models'])
    for name in set(P['city'].values()) | {P.get('playoffs_model')}:
        if name and name not in models:
            models[name] = SIGNINGS[name]()
    se = SE.from_model(N, S['seed'], playoffs=S['playoffs'], relegated=S['relegated'], **({'auto': S['auto']} if 'auto' in S else {}))
    starts = sorted(P['city'])
    model_for = lambda md: models[P['city'][max(s for s in starts if s <= md)]]
    return se, model_for, models, N


def play(part, checks=None):
    P = PARTS[part]
    se, model_for, models, N = load(part)
    pm = models[P['playoffs_model']] if P.get('playoffs_model') else None
    return se, se.run(P['mds'], model_for, checks=checks, playoffs_model=pm), models


def J(x):
    return json.loads(json.dumps(x))


def verify(quick=False):
    E = {p: json.load(open(PARTS[p]['saved'])) for p in PARTS if PARTS[p].get('saved')}   # parts already played
    for p in sorted(E):
        prev = [q for q in E if q < p and PARTS[q]['season'] == PARTS[p]['season']]
        checks = {}
        for q in prev:                                     # the earlier parts, replayed inside this one
            e = E[q]
            def chk(st, e=e, q=q):
                assert {str(k): v for k, v in J(st['results']).items()} == e['results'], f'results differ from Part {q}'
                assert J(st['log']) == e['log'], f'log differs from Part {q}'
            checks[PARTS[q]['mds']] = chk
        se, out, models = play(p, checks)
        e = E[p]
        assert J(out['fixtures']) == e['fixtures'] and {str(k): v for k, v in J(out['results']).items()} == e['results']
        assert J(out['log']) == e['log'] and J(out['snaps']) == e['snaps'] and out['haaland'] == e['haaland'] and out['clean_sheets'] == e['clean_sheets']
        tkey = {6: 'table_md5', 7: 'table_md23', 8: 'table_final'}.get(p, 'table')
        assert J(out['table']) == e[tkey], f'Part {p} table'
        if p == 8:
            assert J(out['playoffs']) == e['playoffs'] and out['champions'] == e['champions'] and out['promoted'] == e['promoted'] and out['relegated'] == e['relegated']
            assert J({k: list(v) for k, v in models['xi8'].items()}) == e['model8']
        print(f'Part {p}: {PARTS[p]["mds"]} matchdays, every result, log line, table' + (' and the play-offs' if p == 8 else '') + f' match {PARTS[p]["saved"]}')
    if quick:
        return 0
    sub = lambda d, ref: {k: d[k] for k in ref}
    se, model_for, models, N = load(6)
    rounds = se.fixtures(); empty = {t: [0, 0, 0] for t in se.teams}
    for k in ('neither', 'moylan_only', 'bowen_only', 'both'):
        o = J(se.odds(rounds, empty, 10000, 7, models[k], clubs=(k == 'both')))
        assert sub(o, E[6]['pre'][k]) == E[6]['pre'][k], f'Part 6 pre-season odds ({k})'
    t5 = {r[1]: r[2:5] for r in E[6]['table_md5']}
    assert sub(J(se.odds(rounds[5:], t5, 10000, 9, models['both'], clubs=True)), E[6]['odds_after']) == E[6]['odds_after']
    print('Part 6: pre-season odds (4 scenarios) and odds after matchday 5 match ep6.json')
    O7 = json.load(open('odds7.json'))['odds']; O8 = json.load(open('odds8.json'))['odds']
    t23 = {r[1]: r[2:5] for r in E[7]['table_md23']}
    now = J(se.odds(rounds[23:], t23, 10000, 9, models['both'], clubs=True))
    assert sub(now, O7['now']) == O7['now'] and sub(now, O8['md23_now']) == O8['md23_now']
    se8, _, m8, _ = load(8)
    t30 = {r[1]: [r[2], r[4], r[4] - r[3]] for r in E[8]['snaps']['30']}
    for key, rd, tab in (('md23_both', 23, t23), ('md30_both', 30, t30)):
        o = J(se8.odds(rounds[rd:], tab, 10000, 9, m8['xi8'], clubs=True))
        assert sub(o, O8[key]) == O8[key], key
    print('Parts 7-8: odds after matchday 23 (as is, with both centre-backs) and after matchday 30 match odds7.json / odds8.json')
    return 0


def main(argv):
    if not argv or argv[0] == 'verify':
        return verify(quick='--quick' in argv)
    part = int(argv[0])
    if part in PARTS and PARTS[part].get('saved'):
        sys.exit(f'Part {part} is already played ({PARTS[part]["saved"]}); "verify" replays it')
    checks = {}
    for q in PARTS:                                        # the season's earlier parts, replayed inside this one and asserted
        if q < part and PARTS[q]['season'] == PARTS[part]['season'] and PARTS[q].get('saved'):
            e = json.load(open(PARTS[q]['saved']))
            def chk(st, e=e, q=q):
                assert {str(k): v for k, v in J(st['results']).items()} == e['results'] and J(st['log']) == e['log'] and J(st['table']) == e['table'], f'Part {q} not reproduced'
                print(f'Part {q} replayed exactly: matchdays 1-{len(e["log"])}')
            checks[PARTS[q]['mds']] = chk
    se, out, models = play(part, checks)
    out.pop('tab'); out.pop('rounds')
    json.dump({**out, 'part': part, 'city_models': PARTS[part]['city']}, open(f'ep{part}.json', 'w'), indent=1)
    print(f'wrote ep{part}.json')
    return 0
