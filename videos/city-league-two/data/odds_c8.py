# Part 8: odds (seed 9, 10,000 runs of the rest of the season + the play-offs; plan.md, 8 Dec 2026): from the MD23 table with both centre-backs (the moment they signed) and without them
# (Part 7's number), and from the table after matchday 30 (the Etihad derby), with the official XI. Same seed for every version.
import json
import sim_c6 as S
E8 = json.load(open('ep8.json')); E7 = json.load(open('ep7.json')); O7 = json.load(open('odds7.json'))
rounds = [[tuple(m) for m in rd] for rd in E8['fixtures']]
M8 = {k: tuple(v) for k, v in E8['model8'].items()}
def tab_at(md): return {r[1]: [r[2], r[4], r[4] - r[3]] for r in E8['snaps'][str(md)]}   # snaps rows: pos, team, pts, gd, gf -> [pts, gf, ga]
t23 = tab_at(23); assert t23 == {r[1]: r[2:5] for r in E7['table_md23']}
out = {'md23_now': S.odds(rounds[23:], t23, 10000, 9, S.MB, clubs=True), 'md23_both': S.odds(rounds[23:], t23, 10000, 9, M8, clubs=True),
       'md30_both': S.odds(rounds[30:], tab_at(30), 10000, 9, M8, clubs=True)}
assert abs(out['md23_now']['promoted'] - O7['odds']['now']['promoted']) < 1e-9      # Part 7's 90% is reproduced
json.dump({'seed': 9, 'odds': out}, open('odds8.json', 'w'), indent=1)
if __name__ == '__main__':
    f = lambda d: {k: round(d[k], 3) if isinstance(d[k], float) else d[k] for k in ('title', 'auto', 'playoffs', 'promoted', 'avg_pts', 'pts_10_90')}
    for k, v in out.items():
        print('%-10s' % k, f(v)); print('   title', sorted(((round(c['title'], 3), t) for t, c in v['clubs'].items()), reverse=True)[:4])
