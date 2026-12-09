"""One season engine for the City series (user, 9 Dec 2026: streamline). sim_c6.py, sim_c7.py and sim_c8.py were three copies of the same loop;
this is that loop once, with a config per part in parts.py. Same maths, same random stream, so it replays Parts 6-8 exactly:

  python3 season.py verify        replays Parts 6, 7 and 8 and the odds of Parts 6-8 and asserts every result, table, log line, play-off and odds number
  python3 season.py <part>        plays a part from parts.py (seed and matchdays fixed in plan.md first) and writes ep<part>.json

How a season works (unchanged since Part 4): each club has attack and defence ratings; a game's goals are Poisson draws, home side first; City's ratings
come from their XI (a model per matchday range, so a January signing starts on its matchday); Haaland and Foden are available in 90% / 85% of games, and
each City goal is Haaland's with probability 0.38 when he plays. The table is sorted on points, goal difference, goals scored, then name.
A league either has play-offs (3rd v 6th and 4th v 5th over two legs, then a one-game final; level means a coin flip) or not (the Premier League).
Odds: the rest of the season (and the play-offs) played 10,000 times from a table, on their own seed.
"""
import collections
import json
import math
import random


class Season:
    def __init__(self, teams, c, home, avg, seed, p_h=0.90, p_f=0.85, h_share=0.38, playoffs=True, auto=2, relegated=3, city='Manchester City'):
        """teams: {name: (att, def)} with City's entry None (City's ratings come from the model passed to each game)."""
        self.T = dict(teams)
        self.teams = sorted(self.T)
        self.c, self.hm, self.avg, self.seed = c, home, avg, seed
        self.p_h, self.p_f, self.h_share = p_h, p_f, h_share
        self.playoffs, self.auto, self.relegated, self.city = playoffs, auto, relegated, city

    # ---- one game
    def city_rates(self, h, f, m):
        k = 'full' if h and f else 'no_foden' if h else 'no_haaland' if f else 'no_haaland_foden'
        gf, ga = m[k]
        return math.log(gf / self.avg), -math.log(ga / self.avg)

    @staticmethod
    def pois(l, r):
        L = math.exp(-l); k = 0; p = 1.0
        while True:
            p *= r.random()
            if p <= L:
                return k
            k += 1

    def play(self, h, a, r, m):
        hp = fp = True; cr = None
        if self.city in (h, a):
            hp = r.random() < self.p_h; fp = r.random() < self.p_f; cr = self.city_rates(hp, fp, m)
        ah, dh = cr if h == self.city else self.T[h]
        aa, da = cr if a == self.city else self.T[a]
        return self.pois(math.exp(self.c + self.hm + ah - da), r), self.pois(math.exp(self.c + aa - dh), r), hp, fp

    # ---- the fixture list (a round robin, home and away alternating where it can; the second half mirrors the first)
    def fixtures(self):
        fx = random.Random(self.seed + 1).sample(self.teams, len(self.teams)); n = len(fx); rounds = []; last = {}; homes = {}; arr = fx[:]
        for k in range(n - 1):
            rd = []
            for i in range(n // 2):
                a, b = arr[i], arr[n - 1 - i]; la, lb = last.get(a), last.get(b)
                if la == 'A' and lb != 'A': h_, a_ = a, b
                elif lb == 'A' and la != 'A': h_, a_ = b, a
                else: h_, a_ = (a, b) if homes.get(a, 0) <= homes.get(b, 0) else (b, a)
                rd.append((h_, a_)); last[h_] = 'H'; last[a_] = 'A'; homes[h_] = homes.get(h_, 0) + 1
            rounds.append(rd); arr = [arr[0]] + [arr[-1]] + arr[1:-1]
        return rounds + [[(b, a) for a, b in rd] for rd in rounds]

    # ---- tables
    @staticmethod
    def upd(tab, h, a, x, y):
        for t, gf, ga in ((h, x, y), (a, y, x)):
            s = tab[t]; s[1] += gf; s[2] += ga; s[0] += 3 if gf > ga else 1 if gf == ga else 0

    def order(self, tab):
        return sorted(self.teams, key=lambda t: (-tab[t][0], -(tab[t][1] - tab[t][2]), -tab[t][1], t))

    # ---- the rest of a season, many times
    def finish(self, tab, rounds_left, r, m):
        tab = {t: list(v) for t, v in tab.items()}
        for rd in rounds_left:
            for h, a in rd:
                x, y, _, _ = self.play(h, a, r, m); self.upd(tab, h, a, x, y)
        o = self.order(tab); pos = o.index(self.city) + 1
        if not self.playoffs:
            return pos, pos <= self.auto, tab[self.city][0], o, None

        def tie(a, b):
            ga = gb = 0
            for hh, aa in ((a, b), (b, a)):
                x, y, _, _ = self.play(hh, aa, r, m)
                if hh == a: ga += x; gb += y
                else: gb += x; ga += y
            return a if ga > gb else b if gb > ga else (a if r.random() < .5 else b)
        w1 = tie(o[2], o[5]); w2 = tie(o[3], o[4]); x, y, _, _ = self.play(w1, w2, r, m)
        fin = w1 if x > y else w2 if y > x else (w1 if r.random() < .5 else w2)
        return pos, pos <= 2 or fin == self.city, tab[self.city][0], o, fin

    def odds(self, rounds, tab0, n, seed, m, clubs=False):
        r = random.Random(seed); P = collections.Counter(); up = 0; pts = []; title = collections.Counter(); prom = collections.Counter(); down = collections.Counter()
        for _ in range(n):
            pos, u, p, o, fin = self.finish(tab0, rounds, r, m); P[pos] += 1; up += u; pts.append(p)
            title[o[0]] += 1
            for t in (o[0], o[1], fin) if self.playoffs else o[:self.auto]:
                prom[t] += 1
            for t in o[len(o) - self.relegated:]:
                down[t] += 1
        pts.sort()
        res = {'title': P[1] / n, 'auto': sum(P[k] for k in range(1, self.auto + 1)) / n, 'promoted': up / n, 'avg_pts': sum(pts) / n,
               'pts_10_90': (pts[n // 10], pts[9 * n // 10]), 'pos': {k: v / n for k, v in sorted(P.items())}}
        if self.playoffs:
            res['playoffs'] = sum(P[k] for k in range(3, 7)) / n
            res = {k: res[k] for k in ('title', 'auto', 'playoffs', 'promoted', 'avg_pts', 'pts_10_90', 'pos')}   # Part 6-8's key order
        res['relegated'] = sum(P[k] for k in range(len(self.teams) - self.relegated + 1, len(self.teams) + 1)) / n
        if not self.playoffs:   # top-flight names: 'auto' is the top-N (Champions League places), 'promoted' means the same
            res['top'] = res.pop('auto'); res.pop('promoted')
        if clubs:
            res['clubs'] = {t: ({'title': title[t] / n, 'promoted': prom[t] / n} if self.playoffs else
                                {'title': title[t] / n, 'top': prom[t] / n, 'relegated': down[t] / n}) for t in self.teams}
        return res

    # ---- the official run: played once, on the seed
    def run(self, mds, model_for, checks=None, playoffs_model=None):
        """mds: matchdays to play; model_for(md) -> City's model that matchday; checks: {md: fn(state)} asserts on the way (earlier parts replayed).
        Returns everything the videos use. The stream: each game's draws (City's availability, home goals, away goals), then Haaland's share of
        City's goals, game by game; after the last matchday of the season, the play-offs on the same stream."""
        rounds = self.fixtures()
        r = random.Random(self.seed); tab = {t: [0, 0, 0] for t in self.teams}; log = []; hg = 0; cs = 0; snaps = {}; results = {}
        for k, rd in enumerate(rounds[:mds], 1):
            m = model_for(k); results[k] = []
            for h, a in rd:
                x, y, hp, fp = self.play(h, a, r, m); self.upd(tab, h, a, x, y); results[k].append([h, a, x, y])
                if self.city in (h, a):
                    home = h == self.city; cg, og = (x, y) if home else (y, x)
                    hgo = sum(1 for _ in range(cg) if hp and r.random() < self.h_share); hg += hgo; cs += og == 0
                    log.append({'md': k, 'opp': a if home else h, 'venue': 'H' if home else 'A', 'score': f'{cg}-{og}', 'res': 'W' if cg > og else 'D' if cg == og else 'L',
                                'haaland': hp, 'foden': fp, 'hgoals': hgo, 'hg_total': hg, 'clean_sheets': cs})
            o = self.order(tab); log[-1]['pos'] = o.index(self.city) + 1; log[-1]['pts'] = tab[self.city][0]
            snaps[k] = [[i + 1, t, tab[t][0], tab[t][1] - tab[t][2], tab[t][1]] for i, t in enumerate(o)]
            if checks and k in checks:
                checks[k]({'results': results, 'log': log, 'table': [[i + 1, t, *tab[t]] for i, t in enumerate(o)], 'hg': hg, 'cs': cs})
        o = self.order(tab)
        out = {'seed': self.seed, 'mds': mds, 'fixtures': rounds, 'log': log, 'haaland': hg, 'clean_sheets': cs, 'results': results, 'snaps': snaps,
               'table': [[i + 1, t, *tab[t]] for i, t in enumerate(o)], 'tab': tab, 'rounds': rounds}
        if mds == len(rounds):
            out['champions'] = o[0]; out['relegated'] = o[len(o) - self.relegated:]
            if self.playoffs:
                pm = playoffs_model or model_for(mds)

                def tie(a, b):
                    legs = []; ga = gb = 0
                    for hh, aa in ((a, b), (b, a)):
                        x, y, _, _ = self.play(hh, aa, r, pm); legs.append([hh, aa, x, y])
                        if hh == a: ga += x; gb += y
                        else: gb += x; ga += y
                    pens = ga == gb; win = a if ga > gb else b if gb > ga else (a if r.random() < .5 else b)
                    return win, {'legs': legs, 'agg': [a, ga, b, gb], 'pens': pens, 'winner': win}
                w1, s1 = tie(o[2], o[5]); w2, s2 = tie(o[3], o[4]); x, y, _, _ = self.play(w1, w2, r, pm); pens = x == y
                fin = w1 if x > y else w2 if y > x else (w1 if r.random() < .5 else w2)
                out['playoffs'] = {'semi1': s1, 'semi2': s2, 'final': {'teams': [w1, w2], 'score': [x, y], 'pens': pens, 'winner': fin}}
                out['automatic'] = o[:2]; out['promoted'] = [o[0], o[1], fin]
            else:
                out['top'] = o[:self.auto]
        return out


def from_model(N, seed, **k):
    """A Season from a citymodel_*.json (teams with att/def, City None, base c, home advantage, average goals)."""
    T = {t: (None if v is None else (v['att'], v['def'])) for t, v in N['teams'].items()}
    return Season(T, N['c'], N['home'], N['avg'], seed, **k)


if __name__ == '__main__':
    import sys
    import parts
    sys.exit(parts.main(sys.argv[1:]))
