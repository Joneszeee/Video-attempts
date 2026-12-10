"""Part 9 odds (plan.md, fixed 10 Dec 2026), 10,000 runs each -> odds9.json:
  - pre-season (all 38 matchdays from an empty table) on seed 7, with Rogers at left wing and with Moylan there instead (what the fans' pick changes);
  - after matchday 19 (the official run's table, ep9.json) on seed 9, with Rogers.
Top-flight keys: title, top (top 4 = Champions League places), relegated, avg_pts, pts_10_90, pos; clubs: every club's title / top-4 / relegation odds."""
import json

import parts

se, model_for, models, N = parts.load(9)
E = json.load(open('ep9.json'))
rounds = se.fixtures()
assert rounds == [[tuple(g) for g in rd] for rd in E['fixtures']] or [[list(g) for g in rd] for rd in rounds] == E['fixtures']
empty = {t: [0, 0, 0] for t in se.teams}
J = lambda x: json.loads(json.dumps(x))
out = {'n': 10000, 'pre_seed': 7, 'after_seed': 9,
       'pre_rogers': J(se.odds(rounds, empty, 10000, 7, models['rogers'], clubs=True)),
       'pre_moylan': J(se.odds(rounds, empty, 10000, 7, models['moylan'], clubs=True))}
t19 = {r[1]: r[2:5] for r in E['table']}
out['md19_rogers'] = J(se.odds(rounds[19:], t19, 10000, 9, models['rogers'], clubs=True))
json.dump(out, open('odds9.json', 'w'), indent=1)
if __name__ == '__main__':
    for k in ('pre_rogers', 'pre_moylan', 'md19_rogers'):
        o = out[k]
        print('%-12s City: title %.1f%%  top 4 %.1f%%  relegated %.1f%%  avg pts %.1f (10-90%%: %s)' % (k, 100 * o['title'], 100 * o['top'], 100 * o['relegated'], o['avg_pts'], o['pts_10_90']))
    for k in ('pre_rogers', 'md19_rogers'):
        cl = out[k]['clubs']
        print(k, 'title:', ', '.join('%s %.1f%%' % (t, 100 * v['title']) for t, v in sorted(cl.items(), key=lambda kv: -kv[1]['title'])[:6]))
        print(k, 'down:', ', '.join('%s %.1f%%' % (t, 100 * v['relegated']) for t, v in sorted(cl.items(), key=lambda kv: -kv[1]['relegated'])[:6]))
