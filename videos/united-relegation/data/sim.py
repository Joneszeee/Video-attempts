"""Man United relegation sim (plan.md): fit attack/defence ratings on this season's Premier League results, play the 250 fixtures left 10,000 times.
python3 sim.py [seed]  (official run: seed 1878, fixed in plan.md before running; dev runs: seed 7) -> sim.json (only for the official seed)"""
import json, math, sys, collections
import numpy as np

SEED = int(sys.argv[1]) if len(sys.argv) > 1 else 1878
N = 10000
U = 'Manchester United'
R = json.load(open('results.json')); F = json.load(open('fixtures.json'))
assert len(R) + len(F) == 380

# ---- fit (Poisson, home advantage, ridge lambda 2; same scheme as videos/city-league-two/data/fit.py) ----
teams = sorted({r[2] for r in R} | {r[3] for r in R}); ix = {t: i for i, t in enumerate(teams)}; n = len(teams)
assert n == 20
H = np.array([ix[r[2]] for r in R]); A = np.array([ix[r[3]] for r in R]); HS = np.array([r[4] for r in R], float); AS = np.array([r[5] for r in R], float)
c, hm, att, de, lam, lr = 0.2, 0.1, np.zeros(n), np.zeros(n), 2.0, 0.002
for it in range(40000):
    m1 = np.exp(c + hm + att[H] - de[A]); m2 = np.exp(c + att[A] - de[H]); r1 = m1 - HS; r2 = m2 - AS
    gc = r1.sum() + r2.sum(); gh = r1.sum()
    ga = np.bincount(H, r1, n) + np.bincount(A, r2, n) + 2 * lam * att
    gd = -np.bincount(A, r1, n) - np.bincount(H, r2, n) + 2 * lam * de
    c -= lr * gc / 10; hm -= lr * gh / 10; att -= lr * ga; de -= lr * gd
assert max(abs(gc), abs(gh), np.abs(ga).max(), np.abs(gd).max()) < 1e-3, 'fit did not converge'

# ---- table now ----
pts0 = np.zeros(n, int); gf0 = np.zeros(n, int); ga0 = np.zeros(n, int); pl0 = np.zeros(n, int)
for _, _, h, a, hg, ag in R:
    i, j = ix[h], ix[a]; gf0[i] += hg; ga0[i] += ag; gf0[j] += ag; ga0[j] += hg; pl0[i] += 1; pl0[j] += 1
    pts0[i] += 3 if hg > ag else 1 if hg == ag else 0; pts0[j] += 3 if ag > hg else 1 if hg == ag else 0

# ---- simulate ----
rng = np.random.default_rng(SEED)
FH = np.array([ix[f[2]] for f in F]); FA = np.array([ix[f[3]] for f in F])
mu_h = np.exp(c + hm + att[FH] - de[FA]); mu_a = np.exp(c + att[FA] - de[FH])
hg = rng.poisson(mu_h, (N, len(F))); ag = rng.poisson(mu_a, (N, len(F)))
pts = np.tile(pts0, (N, 1)).astype(float); gf = np.tile(gf0, (N, 1)).astype(float); ga = np.tile(ga0, (N, 1)).astype(float)
hp = np.where(hg > ag, 3, np.where(hg == ag, 1, 0)); ap = np.where(ag > hg, 3, np.where(hg == ag, 1, 0))
for k in range(len(F)):
    i, j = FH[k], FA[k]
    pts[:, i] += hp[:, k]; pts[:, j] += ap[:, k]; gf[:, i] += hg[:, k]; ga[:, i] += ag[:, k]; gf[:, j] += ag[:, k]; ga[:, j] += hg[:, k]
key = pts * 1e6 + (gf - ga + 500) * 1e3 + gf + rng.random((N, n)) * 0.5   # points, goal difference, goals scored, then random
order = np.argsort(-key, axis=1); pos = np.empty_like(order); rows = np.arange(N)[:, None]; pos[rows, order] = np.arange(1, n + 1)

u = ix[U]
upos = pos[:, u]; upts = pts[:, u].astype(int)
p_down = float((upos >= 18).mean())
dist = {int(p): round(float((upos == p).mean()) * 100, 2) for p in range(1, 21)}
pts17 = np.array([pts[r, order[r, 16]] for r in range(N)]).astype(int)       # 17th place's points in each run
pts18 = np.array([pts[r, order[r, 17]] for r in range(N)]).astype(int)
line = int(np.median(pts17))
stay_if = {int(x): round(float((upos[upts == x] <= 17).mean()), 3) for x in range(int(upts.min()), int(upts.max()) + 1) if (upts == x).sum() >= 50}
down_by = collections.Counter()
for r in range(N):
    for t in order[r, 17:]: down_by[teams[t]] += 1
ufix = [f for f in F if U in f[2:4]]
exp_u = float(upts.mean() - pts0[u])
nk = next(k for k, f in enumerate(F) if U in f[2:4])                        # United's next game
nf = F[nk]; home = nf[2] == U; ug = hg[:, nk] if home else ag[:, nk]; og = ag[:, nk] if home else hg[:, nk]
nxt = {'date': nf[1], 'home': nf[2], 'away': nf[3], 'opp': nf[3] if home else nf[2], 'at_home': home}
for lab, m in (('win', ug > og), ('draw', ug == og), ('loss', ug < og)):
    nxt['p_' + lab] = round(float(m.mean()), 4); nxt['p_down_if_' + lab] = round(float((upos[m] >= 18).mean()), 4)
strength = {t: round(float(math.exp(c + hm / 2 + att[ix[t]]) - math.exp(c + hm / 2 - de[ix[t]])), 3) for t in teams}   # expected goal difference per game v an average side, neutral

out = {'seed': SEED, 'runs': N, 'results': len(R), 'fixtures_left': len(F), 'c': round(float(c), 4), 'home': round(float(hm), 4),
       'ratings': {t: {'att': round(float(att[ix[t]]), 4), 'def': round(float(de[ix[t]]), 4), 'gd_per_game': strength[t]} for t in teams},
       'table_now': sorted([{'team': t, 'played': int(pl0[ix[t]]), 'pts': int(pts0[ix[t]]), 'gd': int(gf0[ix[t]] - ga0[ix[t]]), 'gf': int(gf0[ix[t]])} for t in teams],
                           key=lambda r: (-r['pts'], -r['gd'], -r['gf'])),
       'united': {'p_down': round(p_down, 4), 'dist': dist, 'pts_now': int(pts0[u]), 'games_left': len(ufix), 'exp_final_pts': round(float(upts.mean()), 2),
                  'exp_pts_left': round(exp_u, 2), 'median_final_pts': int(np.median(upts)), 'p_bottom': round(float((upos == 20).mean()), 4),
                  'p_top_half': round(float((upos <= 10).mean()), 4), 'stay_if': stay_if, 'most_likely_pos': int(max(dist, key=dist.get))},
       'safety': {'median_17th': line, 'p10_17th': int(np.percentile(pts17, 10)), 'p90_17th': int(np.percentile(pts17, 90)), 'median_18th': int(np.median(pts18)),
                  'united_need': line - int(pts0[u])},
       'next': nxt,
       'down_with': {t: round(v / N, 4) for t, v in down_by.most_common(8)}}
print(json.dumps({k: out[k] for k in ('united', 'safety', 'next', 'down_with')}, indent=1))
print('strength (GD per game):', sorted(((v, t) for t, v in strength.items()))[:6])
json.dump(out, open('sim.json' if SEED == 1878 else 'sim_dev.json', 'w'), indent=1)
print('wrote', 'sim.json' if SEED == 1878 else 'sim_dev.json (dev run: not for the video)')
