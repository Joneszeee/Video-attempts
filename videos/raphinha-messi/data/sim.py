"""10,000 runs of Raphinha's last 20 league games -> odds.json.
Each game: he plays with this season's chance (17 of 18), his shots are Poisson (this season's shots per game x how many goals that opponent
concedes against the league average, half-shrunk to 1 and normalised to the opponents he has already faced), and each shot goes in with one
fixed finishing rate per scenario: A this season's (24 of 57), B Messi's in 2011-12 (50 of 194), C Raphinha's own previous four seasons (44 of 310)."""
import json
import numpy as np
R, M, H, T = (json.load(open(f)) for f in ('raphinha.json', 'messi.json', 'history.json', 'standings.json'))
N, SEED = 10000, 5026
app = [x for x in R if x['app'] and (x['app']['starter'] or x['app']['subbedIn'])]
goals, shots = sum(len(x['goals']) for x in R), int(sum(x['app']['shots'] for x in app))
mg, ms = sum(len(x['goals']) for x in M), int(sum(x['app']['shots'] for x in M if x['app'] and (x['app']['starter'] or x['app']['subbedIn'])))
hg, hs = sum(h['goals'] for h in H.values()), int(sum(h['shots'] for h in H.values()))
assert (goals, shots, mg, ms, hg, hs) == (24, 57, 50, 194, 44, 310)
gp = {t['team']: t['pointsAgainst'] / t['gamesPlayed'] for t in T}
avg = sum(t['pointsAgainst'] for t in T) / sum(t['gamesPlayed'] for t in T)
f = {k: 0.5 + 0.5 * v / avg for k, v in gp.items()}
teams = [t for t in gp if t != 'Barcelona']; played = {(x['opp'], x['home']) for x in R}
assert len(played) == 18 and all(o in gp for o, _ in played)
left = [(t, h) for t in teams for h in (True, False) if (t, h) not in played]; assert len(left) == 20
norm = np.mean([f[x['opp']] for x in app]); lam = np.array([shots / len(app) * f[o] / norm for o, _ in left])
p_play = len(app) / 18
rng = np.random.default_rng(SEED); out = {}
for key, conv in (('A', goals / shots), ('B', mg / ms), ('C', hg / hs)):
    plays = rng.random((N, 20)) < p_play
    s = rng.poisson(lam, (N, 20)) * plays
    fin = goals + rng.binomial(s, conv).sum(1)
    out[key] = {'conv': round(conv, 4), 'beat': round(float((fin > 50).mean()) * 100, 2), 'level': round(float((fin == 50).mean()) * 100, 2), 'mean': round(float(fin.mean()), 2), 'median': int(np.median(fin)),
                'p5': int(np.percentile(fin, 5)), 'p95': int(np.percentile(fin, 95)), 'hist': {int(k): int(v) for k, v in zip(*np.unique(fin, return_counts=True))}}
    print(key, {k: v for k, v in out[key].items() if k != 'hist'})
out['meta'] = {'n': N, 'seed': SEED, 'shots_per_app': round(shots / len(app), 3), 'p_play': round(p_play, 4), 'left': left, 'asof': '2026-12-30'}
json.dump(out, open('odds.json', 'w'), indent=1, ensure_ascii=False)
