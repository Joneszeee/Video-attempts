"""Part 10 odds (plan.md, fixed 31 Dec 2026), 10,000 runs each, seed 9 -> odds10.json: after matchday 19 with Rice, and with Ward-Prowse kept (what the fans' pick changes);
and before the last matchday(s) the video shows, from the official run's tables (ep10.json)."""
import json
import parts

se, model_for, models, N = parts.load(10); models['wardprowse'] = parts.SIGNINGS['wardprowse']()
E9 = json.load(open('ep9.json')); E = json.load(open('ep10.json')); rounds = se.fixtures(); J = lambda x: json.loads(json.dumps(x))
assert J(rounds) == E['fixtures']
t19 = {r[1]: r[2:5] for r in E9['table']}
out = {'n': 10000, 'seed': 9, 'md19_rice': J(se.odds(rounds[19:], t19, 10000, 9, models['rice'], clubs=True)), 'md19_wardprowse': J(se.odds(rounds[19:], t19, 10000, 9, models['wardprowse'], clubs=True))}
for md in (30, 34, 36, 37):
    tab = {r[1]: [r[2], r[4], r[4] - r[3]] for r in E['snaps'][str(md)]}
    out[f'md{md}'] = J(se.odds(rounds[md:], tab, 10000, 9, models['rice'], clubs=True))
json.dump(out, open('odds10.json', 'w'), indent=1)
if __name__ == '__main__':
    for k, o in out.items():
        if isinstance(o, dict):
            cl = o['clubs']; top = sorted(cl.items(), key=lambda kv: -kv[1]['title'])[:4]; dn = sorted(cl.items(), key=lambda kv: -kv[1]['relegated'])[:6]
            print('%-16s City title %.1f%% top4 %.1f%% pts %.1f | title: %s | down: %s' % (k, 100 * o['title'], 100 * o['top'], o['avg_pts'], ', '.join('%s %.0f%%' % (t, 100 * v['title']) for t, v in top), ', '.join('%s %.0f%%' % (t, 100 * v['relegated']) for t, v in dn)))
