"""Part 9 (season 5, Premier League 2030/31): who is in the league, how strong they are, and City rated on each player's own numbers (user, 8 Dec 2026). Writes citymodel_p9.json.

The league (stand-ins are today's real tables, the series' convention):
  - City, Manchester United and West Ham went up in Part 8.
  - The 16 clubs in today's real Premier League other than the two Manchester clubs, Sunderland and Crystal Palace (those four are in our sim's Championship:
    City and United went up from it, Sunderland lost in the play-offs, Palace finished 7th).
  - Wolves: one of the three clubs our sim sent up a year earlier (Part 6's stand-ins Middlesbrough, Stoke, Wolves) and the real Championship leaders today,
    so they are the one that stayed up.
Club ratings: the Premier League's real results (this season 1.0, last season 0.5; the same ridge Poisson fit as every part) for the 16 clubs and United;
West Ham and Wolves from the Championship's real results moved onto the Premier League scale with the real Premier League v Championship cup ties (gap_pl.json).

City, rated on each player's own numbers (Part 8 rated every signing on his club's results, and a centre-back's goals barely counted):
  - attack: his goals + assists per start, against the average for the positions he actually started in, in his league this season;
  - defence: the goals his team let in per game when he started, against his league's average per team-game;
  - few starts lean on his club's level (the old rule): each is a weighted average in log terms with K_STARTS starts' worth of the club level;
  - then moved onto the Premier League scale (League One -> Championship -> Premier League, with the cup-tie bridges used since Part 4).
Team strength from the XI exactly as before (l4model.team: each slot's attack and defence weights); Haaland and Foden's stand-ins are the academy kids
in their fifth year (GROW 0.20 a year compounds to 0.672). Rogers (the fans' pick, 68% of 89 votes) plays left wing from matchday 1; Moylan to the bench.
Ratings: 60 + 80 x goals per game added against an average player in the slot (squad6.py's rule), on the Premier League scale (60 = an average Premier League player)
and, to answer Part 8's comments like for like, on the Championship scale Part 8 used (60 = an average Championship player)."""
import collections
import json
import math

import l4model as L
import c6model as C

K_STARTS = 5
G = json.load(open('p9_games.json'))
GAMES = G['games']
GROUP = {**{p: 'GK' for p in ('G',)}, **{p: 'CB' for p in ('CD-L', 'CD-R', 'CB', 'SW', 'CD')}, **{p: 'FB' for p in ('LB', 'RB', 'LWB', 'RWB')},
         **{p: 'CM' for p in ('DM', 'CM', 'CM-L', 'CM-R', 'DM-L', 'DM-R', 'M')}, **{p: 'W' for p in ('LM', 'RM', 'AM-L', 'AM-R', 'LW', 'RW')},
         'AM': 'AM', **{p: 'F' for p in ('F', 'CF-L', 'CF-R', 'CF', 'ST', 'FW', 'LF', 'RF', 'RCF', 'LCF')}}
# ESPN names formation slots: in a 4-2-3-1 the two central midfielders are "LM"/"RM" and the wide attackers "AM-L"/"AM-R" (Rice, Tonali, Kamara, Tyler Adams are all "RM"/"LM").
# So a team's LM/RM count as central midfielders when the same team also starts an AM-L or AM-R, and as wide players otherwise (a 4-4-2's wide midfielders).
# (The first Part 9 run grouped every LM/RM as wide; fixed before anything was shown: plan.md.)
def group(pos, team_pos):
    if pos in ('LM', 'RM') and ({'AM-L', 'AM-R'} & team_pos):
        return 'CM'
    return GROUP[pos]
TEAMPOS = {(g['id'], club): {p for nm, cl, p, st, gg, aa, sv in g['players'] if st and cl == club} for g in GAMES for club in (g['home'], g['away'])}

# ---- fits on real results (this season from p9_games.json, last season from the saved files at half weight; Championship play-offs dropped as in l4model.py)
def rows(lg, old):
    now = [(g['home'], g['away'], g['hs'], g['as'], 1.0) for g in GAMES if g['lg'] == lg]
    return now + [(h, a, hs, as_, 0.5) for d, h, a, hs, as_ in old if d < '2026-07-01' and not ('2026-05-04' <= d < '2026-07-01')]
cP, hP, attP, deP = L.fit(rows('eng.1', json.load(open('espn_pl.json'))))
cC, hC, attC, deC = L.fit(rows('eng.2', json.load(open('espn_ch.json'))))
c1, h1, att1, de1 = L.fit(rows('eng.3', []))
avgP, avgC9, avg1_9 = (math.exp(c + h / 2) for c, h in ((cP, hP), (cC, hC), (c1, h1)))
plv, chv1, avgC, avg1 = C.plv, C.chv1, C.avgC, C.avg1   # the bridges: an average PL side v an average Championship side, an average Championship side v an average League One side (neutral)
# a tier (goals for, against v an average side in its league, neutral) moved up one league: the attack meets the better league's average defence, and so on
up_ch = lambda t: (t[0] * chv1[1] / avg1, t[1] * chv1[0] / avg1)      # League One -> Championship (c6model.tier_l1)
up_pl = lambda t: (t[0] * plv[1] / avgC, t[1] * plv[0] / avgC)        # Championship -> Premier League
down_ch = lambda t: (t[0] * avgC / plv[1], t[1] * avgC / plv[0])      # Premier League -> Championship (for the like-for-like ratings)
LG = {'eng.1': (avgP, attP, deP, lambda t: t), 'eng.2': (avgC9, attC, deC, up_pl), 'eng.3': (avg1_9, att1, de1, lambda t: up_pl(up_ch(t)))}

# ---- the league
REAL = collections.defaultdict(lambda: [0, 0, 0])
for g in GAMES:
    if g['lg'] == 'eng.1':
        for t, f, a in ((g['home'], g['hs'], g['as']), (g['away'], g['as'], g['hs'])):
            r = REAL[t]; r[0] += 3 if f > a else 1 if f == a else 0; r[1] += f; r[2] += a
REAL_PL = sorted(REAL, key=lambda t: (-REAL[t][0], -(REAL[t][1] - REAL[t][2]), -REAL[t][1], t))
IN_SIM_CH = ['Manchester City', 'Manchester United', 'Sunderland', 'Crystal Palace']
E8 = json.load(open('ep8.json'))
assert E8['promoted'] == ['Manchester City', 'Manchester United', 'West Ham United'] and 'Sunderland' in [r[1] for r in E8['table_final']] and 'Crystal Palace' in [r[1] for r in E8['table_final']]
STAY = [t for t in REAL_PL if t not in IN_SIM_CH]
assert len(STAY) == 16, STAY
CH_TABLE = collections.defaultdict(lambda: [0, 0, 0])
for g in GAMES:
    if g['lg'] == 'eng.2':
        for t, f, a in ((g['home'], g['hs'], g['as']), (g['away'], g['as'], g['hs'])):
            r = CH_TABLE[t]; r[0] += 3 if f > a else 1 if f == a else 0; r[1] += f; r[2] += a
CH_LEADER = sorted(CH_TABLE, key=lambda t: (-CH_TABLE[t][0], -(CH_TABLE[t][1] - CH_TABLE[t][2]), -CH_TABLE[t][1], t))[0]
WENT_UP_S4 = json.load(open('citymodel_c6.json'))['went_up']
assert CH_LEADER in WENT_UP_S4 and CH_LEADER == 'Wolverhampton Wanderers', (CH_LEADER, WENT_UP_S4)
T = {t: {'att': attP[t], 'def': deP[t]} for t in STAY + ['Manchester United']}
for t in ('West Ham United', CH_LEADER):   # Championship rating moved onto the PL scale: v an average PL side it scores e^att * plv[1] and concedes e^-def * plv[0]
    T[t] = {'att': attC[t] + math.log(avgC9 / avgC) + math.log(plv[1] / avgP), 'def': deC[t] - math.log(avgC9 / avgC) - math.log(plv[0] / avgP)}
T['Manchester City'] = None
assert len(T) == 20

# ---- each player's own numbers
def own(name):
    st = collections.Counter(); n = 0; ga = 0; gfor = 0; g_ = 0; a_ = 0; club = collections.Counter(); lgs = collections.Counter()
    for g in GAMES:
        for nm, cl, pos, starter, gg, aa, sv in g['players']:
            if nm != name:
                continue
            g_ += gg; a_ += aa; club[cl] += 1; lgs[g['lg']] += 1
            if starter:
                n += 1; st[group(pos, TEAMPOS[(g['id'], cl)])] += 1; home = cl == g['home']; ga += g['as'] if home else g['hs']; gfor += g['hs'] if home else g['as']
    lg = lgs.most_common(1)[0][0]
    return {'lg': lg, 'club': club.most_common(1)[0][0], 'starts': n, 'g': g_, 'a': a_, 'ga': ga, 'gf': gfor, 'pos': dict(st)}

POSAVG = collections.defaultdict(lambda: [0, 0])          # (league, group) -> starts, goals + assists
TEAMGAMES = collections.Counter(); TEAMGOALS = collections.Counter()
for g in GAMES:
    TEAMGAMES[g['lg']] += 2; TEAMGOALS[g['lg']] += g['hs'] + g['as']
    for nm, cl, pos, starter, gg, aa, sv in g['players']:
        if starter:
            p = POSAVG[(g['lg'], group(pos, TEAMPOS[(g['id'], cl)]))]; p[0] += 1; p[1] += gg + aa
RAW_AVG = {lg: TEAMGOALS[lg] / TEAMGAMES[lg] for lg in TEAMGAMES}

def tier(name, slot_has_attack=True):
    o = own(name); lg = o['lg']; avg, att, de, move = LG[lg]; club = o['club']; n = o['starts']
    prior = (avg * math.exp(att[club]), avg * math.exp(-de[club]))                     # the old rule: his club's level
    ra0, rd0 = prior[0] / avg, prior[1] / avg
    e = sum(k * POSAVG[(lg, grp)][1] / POSAVG[(lg, grp)][0] for grp, k in o['pos'].items()) / max(n, 1)   # goals + assists per start expected at his positions
    raw = RAW_AVG[lg]; K = K_STARTS
    # his counts plus K starts' worth of his club's level (so 0 in 6 starts, or 1 start, mostly keeps the old rating)
    ra = (o['g'] + o['a'] + K * e * ra0) / ((n + K) * e) if slot_has_attack and e > 0.01 else ra0
    rd = (o['ga'] + K * raw * rd0) / ((n + K) * raw)
    t_lg = (avg * ra, avg * rd)
    own_raw = ((o['g'] + o['a']) / (n * e) if n and e > 0.01 else None, o['ga'] / (n * raw) if n else None)
    return {**o, 'exp_ga_per_start': e, 'weight_own': n / (n + K), 'prior': prior, 'own_ratio': own_raw, 'league_tier': t_lg, 'pl': move(t_lg), 'old_pl': move(prior)}

SLOTS = ['GK', 'RB', 'CB1', 'CB2', 'LB', 'DM1', 'DM2', 'RW', 'AM', 'LW', 'ST']
XI9 = ['Jon McCracken', 'Rico Lewis', 'Callum Doyle', 'Konstantinos Mavropanos', "Nico O'Reilly", 'Tim Iroegbunam', 'James Ward-Prowse', 'Jarrod Bowen', 'Phil Foden', 'Morgan Rogers', 'Erling Haaland']
SHORT = {n: n.split()[-1] for n in XI9 + ['Jack Moylan']}
P = {n: tier(n, slot_has_attack=(n != 'Jon McCracken')) for n in XI9 + ['Jack Moylan']}
# the stand-ins when Haaland or Foden miss a game: the academy kids, now in their fifth year (c6model's rule, one more year of growth)
GROW5 = 1 - (1 - C.GROW1) ** 5
u21raw = json.load(open('citymodel_l1.json'))['u21_raw']
gu = lambda x: math.exp(math.log(x) * (1 - GROW5) + math.log(avg1) * GROW5)
U21 = up_pl(up_ch((max(u21raw[0], gu(u21raw[0])), gu(u21raw[1]))))
TIERS = {SHORT[n]: P[n]['pl'] for n in P}
TIERS['u21'] = U21; TIERS['avg'] = (avgP, avgP)
XI = [SHORT[n] for n in XI9]
def variants(xi):
    mk = lambda x: L.team(x, TIERS)
    return {'full': mk(xi), 'no_haaland': mk(L.swap(xi, 10, 'u21')), 'no_foden': mk(L.swap(xi, 8, 'u21')), 'no_haaland_foden': mk(L.swap(L.swap(xi, 10, 'u21'), 8, 'u21'))}
MODELS = {'rogers': variants(XI), 'moylan': variants(L.swap(XI, 9, 'Moylan'))}

def ratings(T_, xi, avg):
    T_ = dict(T_); T_['avg'] = (avg, avg); gf, ga = L.team(xi, T_); out = {}
    for i, nm in enumerate(xi):
        x = list(xi); x[i] = 'avg'; g2, a2 = L.team(x, T_); imp = (gf - g2) + (a2 - ga)
        out[nm] = {'impact': round(imp, 4), 'ovr': round(60 + 80 * imp), 'slot': SLOTS[i]}
    return out
RATE_PL = ratings(TIERS, XI + [], avgP)
RATE_PL['Moylan'] = ratings(TIERS, L.swap(XI, 9, 'Moylan'), avgP)['Moylan']
T_CH = {k: down_ch(v) for k, v in TIERS.items()}
RATE_CH = ratings(T_CH, XI, avgC)
RATE_CH['Moylan'] = ratings(T_CH, L.swap(XI, 9, 'Moylan'), avgC)['Moylan']
S8 = json.load(open('squad8.json'))['ratings']

out = {'avg': avgP, 'c': cP, 'home': hP, 'k_starts': K_STARTS, 'grow5': GROW5, 'bridges': {'plv': plv, 'chv1': chv1, 'avgC_part6': avgC, 'avg1_part4': avg1},
       'league_avgs': {'eng.1': avgP, 'eng.2': avgC9, 'eng.3': avg1_9}, 'raw_avg': RAW_AVG, 'stay': STAY, 'came_up': ['Manchester City', 'Manchester United', 'West Ham United'],
       'stayed_up': CH_LEADER, 'real_pl_today': REAL_PL, 'ch_leader_today': CH_LEADER,
       'teams': T, 'xi': XI, 'xi_names': XI9, 'tiers': TIERS, 'players': {SHORT[n]: P[n] for n in P},
       'ratings_pl': RATE_PL, 'ratings_ch': RATE_CH, 'ratings_part8': S8, 'models': MODELS, 'asof': G['asof']}
json.dump(out, open('citymodel_p9.json', 'w'), indent=1, ensure_ascii=False)

if __name__ == '__main__':
    print('Premier League fit: base %.3f home %.3f avg %.3f | Championship avg %.3f | League One avg %.3f' % (cP, hP, avgP, avgC9, avg1_9))
    print('raw goals per team-game', {k: round(v, 3) for k, v in RAW_AVG.items()})
    print('Premier League 2030/31 (att + def on the PL scale):')
    for t, v in sorted(T.items(), key=lambda kv: -(9 if kv[1] is None else kv[1]['att'] + kv[1]['def'])):
        print('  %-26s' % t, 'CITY' if v is None else '%+.2f %+.2f = %+.2f' % (v['att'], v['def'], v['att'] + v['def']))
    print('%-12s %-6s %-24s %3s %3s %3s %5s | own att def| club GF GA | w   | PL tier       | PL ovr | Ch ovr | Part 8' % ('', 'lg', 'club', 'st', 'G', 'A', 'GA/s', ))
    for n in XI9 + ['Jack Moylan']:
        p = P[n]; s = SHORT[n]
        print('%-12s %-6s %-24s %3d %3d %3d %5.2f | %4.2f %4.2f | %4.2f %4.2f | %.2f | %4.2f %4.2f | %6d | %6d | %s' % (
            s, p['lg'], p['club'], p['starts'], p['g'], p['a'], p['ga'] / max(p['starts'], 1), p['own_ratio'][0] or 0, p['own_ratio'][1], *p['prior'], p['weight_own'], *p['pl'],
            RATE_PL[s]['ovr'], RATE_CH[s]['ovr'], S8.get(s, {}).get('ovr', '-')))
    print('u21 stand-in (PL scale)', tuple(round(x, 2) for x in U21))
    for k, m in MODELS.items(): print(k, {kk: tuple(round(x, 3) for x in vv) for kk, vv in m.items()})
