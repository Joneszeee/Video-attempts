# Builds videos/city-part-10/spec.json (run from the repo root). Man City in League Two, Part 10: the Premier League (season 5), matchdays 20-38, in real 3D (scene "world3d").
# Every score, position and table comes from videos/city-league-two/data/ep10.json (seed 2040 continued, fixed in plan.md before running), the scorers and minutes from squad10.json (seed 2044),
# the ratings from citymodel_p10.json (own numbers, p10model.py), the three weakest places and their candidates from facts10.json (real ESPN numbers to 30 Dec 2026).
# The January poll is the user's screenshot (31 Dec 2026: Gross 19%, Rice 46%, Szoboszlai 35%, 46 votes).
import json
import sys
sys.path.insert(0, 'engine')
from lib import *

D = 'videos/city-league-two/data/'
E = json.load(open(D + 'ep10.json')); Q = json.load(open(D + 'squad10.json')); M = json.load(open(D + 'citymodel_p10.json')); F = json.load(open(D + 'facts10.json')); O = json.load(open(D + 'odds10.json'))
V_, VO = start('videos/city-part-10/')
L = {g['md']: g for g in E['log']}; snap = lambda md: E['snaps'][str(md)]
row = lambda md, club: next(r for r in snap(md) if r[1] == club)
CTY, MU, AFC = 'Manchester City', 'Manchester United', 'Arsenal'

# --- every number the voice says, checked against the data (a wrong number stops the build)
assert E['seed'] == 2040 and E['mds'] == 38 and Q['seed'] == 2044 and len(E['table']) == 20 and E['part'] == 10
POLL = {'Gross': 19, 'Rice': 46, 'Szoboszlai': 35}; VOTES = 46
assert max(POLL, key=POLL.get) == 'Rice' and sum(POLL.values()) == 100 and M['players']['Rice']['club'] == AFC and 'City took Declan Rice from Arsenal' in VO[1] and 'football simulation, Part ten' in VO[1]
g20, g21 = L[20], L[21]
assert (g20['opp'], g20['venue'], g20['score']) == (MU, 'H', '3-0') and 'Manchester derby. Three nil' in VO[2]
G20 = [(x['min'], x['scorer']) for x in Q['shown'][0]['goals']]; assert G20 == [(35, 'Rogers'), (39, 'Doyle'), (46, 'Iroegbunam')]
assert (g21['opp'], g21['venue'], g21['score']) == (AFC, 'A', '1-1') and 'Arsenal away' in VO[3] and 'One all' in VO[3]
G21 = [(x['min'], x['side'], x['scorer']) for x in Q['shown'][1]['goals']]; assert G21 == [(57, 'City', 'Rogers'), (82, 'Opp', None)]
CAP = 99; R9 = {n: min(CAP, v['ovr']) for n, v in M['ratings_part9_ch'].items()}; R10 = {n: min(CAP, v['ovr']) for n, v in M['ratings_ch'].items()}
assert R10['Rice'] == 90 and 'Rice' not in R9 and 'Rice: ninety' in VO[4] and R10['Rogers'] - R9['Rogers'] == 8 and 'Rogers: up eight' in VO[4] and R9['Haaland'] == R10['Haaland'] == 99 and 'still ninety-nine' in VO[4]
POS = [L[m]['pos'] for m in range(26, 39)]; RUN = [L[m]['res'] for m in range(27, 37)]
assert POS[0] == 6 and RUN.count('W') == 9 and RUN.count('L') == 1 and L[36]['pos'] == 1 and 'City were sixth' in VO[5] and 'nine of the next ten' in VO[5] and 'Two games left. Top of the league' in VO[5]
g37 = L[37]; assert (g37['opp'], g37['venue'], g37['score'], g37['pos']) == ('Brentford', 'A', '0-4', 2) and 'Brentford beat them four nil' in VO[6]
A37, C37, B37, U37 = (row(37, c) for c in (AFC, CTY, 'Brentford', MU))
assert (A37[2], C37[2], B37[2]) == (70, 68, 68) and A37[3] - C37[3] == 16                       # a City win (71) needs Arsenal to lose: a draw also makes 71, with a far better goal difference
last = {(h, a): (x, y) for h, a, x, y in E['results']['38']}
assert (AFC, MU) in last and (CTY, 'Brighton & Hove Albion') in last and "Arsenal must lose… to Man United" in VO[7] and 'they need Man United to win' in VO[0]
below = [r for r in snap(37) if r[0] >= 18]; assert (U37[0], U37[2]) == (17, 41) and U37[2] + 3 > max(r[2] + 3 for r in below) and 'A win keeps them up' in VO[7]   # 44 points: nobody below could pass them
assert last[(AFC, MU)] == (3, 0) and E['champions'] == AFC and 'Arsenal three. United nil. Arsenal are champions' in VO[8]
down = [r[1] for r in E['table'][17:]]; assert down == [MU, 'Ipswich Town', 'Wolverhampton Wanderers'] and 'Man United… are relegated. With Ipswich and Wolves' in VO[8]
assert last[(CTY, 'Brighton & Hove Albion')] == (1, 1) and E['table'][1][1] == CTY and [r[1] for r in E['table'][:4]] == [AFC, CTY, 'Brentford', 'Liverpool'] and "Second. But it's the Champions League" in VO[9]
assert 'Four seasons ago, they were in League Two' in VO[9]                                      # season 1 = League Two (Part 1); this is season 5
XI = M['xi']; low = sorted(XI, key=lambda n: R10[n])[:3]
assert {R10[n] for n in low} == {65} and set(low) == set(F['weakest']) == {'Doyle', 'McCracken', "O'Reilly"} and min(R10[n] for n in XI if n not in low) > 65 and 'still on sixty-five' in VO[10]
CD = {w: F['cands'][w]['top'][0] for w in F['weakest']}
assert (CD['Doyle']['name'], CD['Doyle']['club']) == ('Gabriel Magalhães', AFC) and "Doyle, for Arsenal's Gabriel" in VO[10]
assert (CD['McCracken']['name'], CD['McCracken']['club']) == ('Bart Verbruggen', 'Brighton & Hove Albion') and "McCracken, for Brighton's Verbruggen" in VO[10]
assert (CD["O'Reilly"]['name'], CD["O'Reilly"]['club']) == ('Keane Lewis-Potter', 'Brentford') and "O'Reilly, for Brentford's Lewis-Potter" in VO[10]
CR = {'Gabriel': CD['Doyle']['ovr'], 'Verbruggen': CD['McCracken']['ovr'], 'Lewis-Potter': CD["O'Reilly"]['ovr']}; assert CR == {'Gabriel': 80, 'Verbruggen': 74, 'Lewis-Potter': 87}                                        # the same scale (p10model's board with each man in the place)
assert VO[11] == 'Follow for more.' and len(VO) == 12

# --- looks
SKYB, NAVY, REDU, REDA, GOLD_ = '#6cabdd', '#1c2c5b', '#d6283b', '#e0141e', '#ffd34d'
K_CITY = dict(shirt=SKYB, shorts='#ffffff', socks=SKYB, text=NAVY, trim='#ffffff')
K_GK = dict(shirt='#f2c230', shorts='#22252d', socks='#f2c230', text='#22252d', trim='#22252d')
K_MU = dict(shirt=REDU, shorts='#ffffff', socks='#15161c', text='#ffffff', trim='#15161c')
K_ARS = dict(shirt=REDA, shorts='#ffffff', socks=REDA, text='#ffffff', trim='#ffffff', sleeve='#ffffff')
K_BRE = dict(shirt='#e30613', stripes=['#e30613', '#ffffff'], shorts='#15161c', socks='#15161c', text='#15161c', trim='#15161c', sleeve='#e30613')
K_IPS = dict(shirt='#2a4fb8', shorts='#ffffff', socks='#2a4fb8', text='#ffffff', trim='#ffffff')
K_WOL = dict(shirt='#fdb913', shorts='#15161c', socks='#fdb913', text='#15161c', trim='#15161c')
look = lambda name, num, skin, hair, style='short', kit=K_CITY, **k: dict(name=name, num=num, skin=skin, hair=hair, hairStyle=style, kit=kit, **k)
LK = {
    'Haaland': look('Haaland', 9, '#f1cdb4', '#e0bd72', 'bun', boots='#f4f4f4'), 'Rogers': look('Rogers', 27, '#7a4e32', '#141010', 'crop', boots='#ff7a36'), 'Foden': look('Foden', 47, '#f0c8a8', '#4a3524', boots='#f4f4f4'),
    'Bowen': look('Bowen', 20, '#ecc3a2', '#4a3220', beard='#7a5a44', boots='#e8f04a'), 'Rice': look('Rice', 41, '#f0c8a8', '#4b3526', beard='#a5795c', boots='#f4f4f4'), 'Iroegbunam': look('Iroegbunam', 42, '#6d452c', '#120e0d', 'crop', boots='#f4f4f4'),
    "O'Reilly": look("O'Reilly", 33, '#d8a67f', '#3a2718', 'curly', boots='#ff5a36'), 'Mavropanos': look('Mavropanos', 15, '#d9a988', '#231810', beard='#4a3528', boots='#f4f4f4'), 'Doyle': look('Doyle', 5, '#f0c8a8', '#3a2a1a', boots='#4fd1ff'),
    'Lewis': look('Lewis', 82, '#e6b793', '#2c1e15', boots='#ff5a36'), 'McCracken': look('McCracken', 1, '#f0c8a8', '#7a5433', kit=K_GK), 'Ward-Prowse': look('Ward-Prowse', 8, '#f0c8a8', '#6b4a2e', boots='#f4f4f4'), 'Moylan': look('Moylan', 11, '#f0c8a8', '#6a4a2a', boots='#f4f4f4'),
}
MUL = [look('', 8, '#e6b793', '#2c1e15', kit=K_MU), look('', 10, '#8a5a3c', '#141010', 'curly', kit=K_MU), look('', 19, '#6d452c', '#120e0d', 'crop', kit=K_MU), look('', 4, '#f0c8a8', '#7a5433', kit=K_MU)]
ARL = [look('', 7, '#7a4e32', '#141010', 'curly', kit=K_ARS), look('', 8, '#f1cdb4', '#d8b06a', kit=K_ARS), look('', 11, '#c68d66', '#1c120d', 'crop', kit=K_ARS)]
GKO = lambda c, num=1: look('', num, '#d9a57f', '#2b1b12', kit=dict(shirt=c, shorts='#15161c', socks=c, text='#15161c', trim='#15161c'))


def pl(id_, lk, x=0, z=0, yaw=0, y=0, **k):
    """One player: lk = a look; x/z = a place or key lists via pos."""
    return {"who": id_, "id": id_, "look": lk, **({} if 'pos' in k else {"pos": [{"t": 0, "x": x, "y": y, "z": z}]}), **({"yaw": yaw} if yaw is not None else {}), **k}


def cm(pos, tgt, fov=46, t=None, at=None, lag=0, ease=None, **k):
    d = {"pos": pos, "tgt": tgt, "fov": fov, **k}
    if at: d.update(at=at, lag=lag)
    else: d["t"] = 0 if t is None else t
    if ease: d["ease"] = ease
    return d


W3 = {"type": "world3d"}
HUD = lambda sub: hud(sub, counter=False, plate=True)
SK, RD = [SKYB, '#ffffff', SKYB, NAVY], [REDU, '#ffffff', REDU, '#15161c']; AR = [REDA, '#ffffff', REDA, REDA]
ADS = {"text": ["THEO6K", "PART 10"], "colors": ['#ffd34d', '#8fd0ff'], "bg": '#04102c'}
MCI, MUN, ARSB, BREB, BHAB = ({"name": n, "color": c} for n, c in (("MCI", SKYB), ("MUN", REDU), ("ARS", REDA), ("BRE", '#e30613'), ("BHA", '#2a6fd6')))
stad = lambda **k: {"set": "stadium", "ads": ADS, **k}
tg = lambda text, color=SKYB, **k: {"text": text, "color": color, **k}
B = []

# 1 HOOK (stakes). Frame 0: a giant trophy is already falling through the night; it slams onto the pitch in front of Haaland. On "But" the floodlights turn red and it slides away to a Man United player.
B.append({"kicker": "Man City in League Two, Part 10 · a football simulation", "headline": "Man City need [Man United] to win.", "hookWords": True, "scene": W3, "accent": RED,
  "card": [HUD("Premier League · final day")],
  "world": stad(mood=[{"t": 0, "m": "night"}, {"at": "But they", "lag": 0.55, "m": "nightred", "dur": 0.6}], crowd={"left": SK, "right": RD}, shadow=9, bloom=0.9, jump=[{"t": 0, "v": 1.3}, {"t": 2.6, "v": 0.5}],
    trophies=[{"glow": True, "slams": [0.3], "keys": [{"t": -0.25, "x": 0, "y": 1.35, "z": 19, "s": 3.1, "spin": -190, "rz": 14}, {"t": 0.3, "x": 0, "y": 0, "z": 19, "s": 3.1, "spin": 0, "rz": 0, "ease": "in"}, {"at": "But they", "lag": 0.05, "x": 0, "y": 0, "z": 19, "s": 3.1, "spin": 25, "ease": "lin"}, {"at": "But they", "lag": 0.75, "x": 1.35, "y": 0, "z": 18.2, "s": 3.1, "spin": 330, "ease": "io"}, {"t": 6, "x": 1.35, "y": 0, "z": 18.2, "s": 3.1, "spin": 360, "ease": "lin"}]}],
    actors=[pl('Haaland', LK['Haaland'], yaw=[{"t": 0, "v": 150}, {"t": 0.75, "v": 150}, {"t": 1.15, "v": 28}, {"at": "But they", "lag": 0.1, "v": 28}, {"at": "But they", "lag": 0.6, "v": 70}], pos=[{"t": -0.6, "x": -2.6, "y": 0, "z": 24.6}, {"t": 0.8, "x": -1.0, "y": 0, "z": 21.0, "ease": "lin"}],
               acts=[{"at": "win the", "lag": -0.15, "a": "arms", "in": 0.28, "hold": 1.15, "out": 0.25}, {"at": "But they", "lag": 0.35, "a": "despair", "in": 0.35}]),
            pl('mu1', MUL[0], yaw=[{"t": 0, "v": -8}], t0=1.2, pos=[{"at": "But they", "lag": -0.25, "x": 4.4, "y": 0, "z": 20.6}, {"at": "But they", "lag": 0.75, "x": 1.62, "y": 0, "z": 20.6, "ease": "out"}], acts=[{"at": "But they", "lag": 0.6, "a": "shrug", "in": 0.3}],
               tag=tg("Man United", REDU, at="Man United", lag=-0.1, scale=1.0))],
    shakes=[{"t": 0.3, "amp": 0.34, "dur": 0.7}],
    cam=[cm([0.5, 0.75, 28.2], [0.0, 2.0, 18.6], 47), cm([0.25, 0.85, 26.9], [-0.1, 1.75, 18.8], 47, at="But they", lag=-0.1, ease="lin"), cm([0.95, 1.05, 26.4], [0.75, 1.7, 18.9], 46, at="But they", lag=0.85), cm([1.15, 1.1, 25.5], [0.95, 1.65, 19], 45, t=6.4, ease="lin")])})

# 2 the January vote: a phone with the poll as it ended, then Rice spins out of Arsenal's shirt and into City's
B.append({"kicker": "Man City in League Two, Part 10 · Premier League", "headline": "January: you voted [Rice].", "scene": W3, "transition": "vhs", "vhsLabel": "JANUARY", "vhsDur": 1.0, "accent": GOLD_,
  "card": [{"type": "phone", "y": 1080, "delay": 0.05, "w": 500, "h": 900, "tag": "Poll", "caption": "Declan Rice to City\n46% of your votes", "bg": ["#3a1218", "#0d0f14"], "clear": False, "player": dict(kit=kit(REDA, '#ffffff', REDA, text='#ffffff'), skin='#f0c8a8', hair='#4b3526', name='', num=41)}, HUD("Season 5 · the January window")],
  "world": stad(mood="night", crowd={"left": AR, "right": SK}, shadow=9, blur=1, actors=[], cam=[cm([-3.5, 5.0, 34], [-1, 4.5, 0], 46), cm([3.0, 4.2, 27], [0.6, 4.0, 0], 46, t=4.4, ease="lin")]),
  "shots": [{"at": "and City took", "lag": -0.25, "transition": "whip", "scene": W3, "headline": "City took [Rice].", "card": [HUD("Season 5 · the January window")],
    "world": stad(mood="night", crowd={"left": AR, "right": SK}, shadow=6, jump=1.2, confettiAt="Rice from", confettiC=[[0.35, 1.1, 2.0], [2, 2, 2], [0.35, 1.1, 2.0]],
      actors=[pl('riceA', {**LK['Rice'], 'kit': K_ARS}, z=14, yaw=[{"t": 0, "v": 0}, {"at": "Declan", "lag": -0.1, "v": 0, "ease": "lin"}, {"at": "Declan", "lag": 0.45, "v": 540, "ease": "io"}], untilAt="Declan", untilLag=0.17, idle="hips"),
              pl('Rice', LK['Rice'], z=14, yaw=[{"t": 0, "v": 0}, {"at": "Declan", "lag": -0.1, "v": 0, "ease": "lin"}, {"at": "Declan", "lag": 0.45, "v": 720, "ease": "io"}], fromAt="Declan", fromLag=0.17, idle="hips", acts=[{"at": "Rice from", "lag": 0.0, "a": "arms", "in": 0.3}], tag=tg("Declan Rice", at="Rice from", lag=-0.1))],
      cam=[cm([0.5, 1.45, 17.9], [0, 1.32, 14], 46), cm([-0.35, 1.4, 17.3], [0, 1.36, 14], 45, t=3.2, ease="lin")])}]})

# 3 the derby: Rice runs out, then three City goals in eleven minutes (35', 39', 46') past the United keeper, one after another
KT = [("Manchester", 0.05), ("Manchester", 0.72), ("Three nil", 0.12)]
SHOT = [('Rogers', -1.45, 12.6, 'R', [2.5, 1.75, -0.9]), ('Doyle', 1.3, 11.6, 'L', [-2.4, 0.55, -1.0]), ('Iroegbunam', 0.0, 13.4, 'R', [1.3, 2.0, -0.8])]
def striker(id_, lk, x, z, foot, ph, lag, tag=None, back=5.2, start=None):
    sx = 0.9 if foot == 'R' else -0.9
    return pl(id_, lk, yaw=None, pos=[{"at": ph, "lag": lag - 1.0, "x": start[0] if start else x - sx, "y": 0, "z": start[1] if start else z + back}, {"at": ph, "lag": lag, "x": x, "y": 0, "z": z, "ease": "lin"}, {"at": ph, "lag": lag + 0.45, "x": x + sx * 0.2, "y": 0, "z": z - 1.0, "ease": "out"}],
              acts=[{"at": ph, "lag": lag, "a": "kick", "foot": foot}, {"at": ph, "lag": lag + 0.75, "a": "arms", "in": 0.25}], **({"tag": tag} if tag else {}))
def shot_ball(x, z, foot, ph, lag, end, fly=0.42, frm=None):
    """A pass rolls in from off the frame, is struck first time on ph + lag, hits the net and drops."""
    bx = x + (0.24 if foot == 'R' else -0.24); fx = frm if frm is not None else (-4.6 if x < 0 else 4.6)
    return [{"at": ph, "lag": lag - 0.62, "x": fx, "y": 0.13, "z": z + 0.3}, {"at": ph, "lag": lag, "x": bx, "y": 0.13, "z": z - 0.72, "ease": "lin"}, {"at": ph, "lag": lag + fly, "x": end[0], "y": end[1], "z": end[2], "ease": "lin"}, {"at": ph, "lag": lag + fly + 0.45, "x": end[0] * 0.96, "y": 0.13, "z": end[2] - 0.2, "ease": "in"}]
def keeper(id_, lk, ph, lag, side, z=0.7, side2=1.0):
    return pl(id_, lk, yaw=0, pos=[{"t": -1, "x": 0, "y": 0, "z": z}, {"at": ph, "lag": lag + 0.05, "x": side * 0.1, "y": 0, "z": z}, {"at": ph, "lag": lag + 0.5, "x": side * 1.7 * side2, "y": 0.35, "z": z, "ease": "out"}, {"at": ph, "lag": lag + 0.8, "x": side * 1.9 * side2, "y": 0.12, "z": z, "ease": "in"}], roll=[{"at": ph, "lag": lag + 0.05, "v": 0}, {"at": ph, "lag": lag + 0.5, "v": -78 * side, "ease": "out"}], acts=[{"at": ph, "lag": lag + 0.05, "a": "dive"}])
def dfn(id_, lk, x, z, x2, z2, yaw=180, **k):
    return pl(id_, lk, yaw=yaw, pos=[{"t": -0.5, "x": x, "y": 0, "z": z}, {"t": 1.6, "x": x2, "y": 0, "z": z2, "ease": "lin"}], **k)
B.append({"kicker": "Matchday 20 · Man City v Man United", "headline": "Rice's debut: the [derby].", "scene": W3, "transition": "whip", "accent": SKYB,
  "card": [bug(MCI, MUN, [3, 0], "", y=1560, seq=[{"at": ph, "lag": lg + 0.42, "score": [i + 1, 0], "min": f"{G20[i][0]}'"} for i, (ph, lg) in enumerate(KT)]), HUD("Matchday 20 · one simulated match")],
  "world": stad(mood="night", crowd=SK, shadow=15, shadowAt=[0, 0, 9], jump=[{"at": "Manchester", "lag": 0.4, "v": 0.5}, {"at": "Manchester", "lag": 0.8, "v": 1.8}],
    actors=[pl('Rice', LK['Rice'], yaw=None, pos=[{"t": -0.4, "x": 0.35, "y": 0, "z": 23.0}, {"at": "The", "lag": 0.1, "x": 0.5, "y": 0, "z": 16.2, "ease": "lin"}, {"at": "Manchester", "lag": 0.55, "x": 3.9, "y": 0, "z": 11.4, "ease": "lin"}], tag=tg("Rice", t=0.1, untilAt="Manchester", untilLag=-0.1))]
           + [striker(n, LK[n], x, z, f, ph, lg, back=4.0, start=(-2.4, 16.8) if i == 2 else None, tag=tg(f"{n} {G20[i][0]}'", at=ph, lag=lg + 0.35, **(dict(untilAt=KT[i + 1][0], untilLag=KT[i + 1][1] + 0.3) if i < 2 else {}))) for i, ((n, x, z, f, e), (ph, lg)) in enumerate(zip(SHOT, KT))]
           + [keeper('mugk', GKO('#4bd07a'), *KT[0], -1), dfn('mu2', MUL[1], 0.5, 5.2, -0.45, 8.6, yaw=20, acts=[{"at": "Manchester", "lag": 1.1, "a": "despair", "in": 0.3}]), dfn('mu3', MUL[2], -3.2, 4.6, -2.3, 7.4, yaw=-10, acts=[{"at": "Three nil", "lag": 0.3, "a": "slump", "in": 0.3}]), dfn('mu4', MUL[3], 3.4, 4.6, 2.35, 7.2, yaw=5, acts=[{"at": "Manchester", "lag": 0.9, "a": "despair", "in": 0.3}])],
    balls=[shot_ball(x, z, f, ph, lg, e) for (n, x, z, f, e), (ph, lg) in zip(SHOT, KT)], nets=[{"at": ph, "lag": lg + 0.41, "hit": [s[4][0], s[4][1]]} for s, (ph, lg) in zip(SHOT, KT)],
    shakes=[{"at": ph, "lag": lg + 0.41, "amp": 0.12, "dur": 0.4} for ph, lg in KT],
    cam=[cm([0.2, 1.7, 27.5], [0.5, 1.3, 12], 50), cm([-0.5, 1.9, 20.4], [0.0, 1.3, 5], 50, at="Manchester", lag=-0.1, ease="lin"), cm([0.5, 1.9, 19.6], [0.0, 1.35, 4], 50, at="Three nil", lag=0.0, ease="lin"), cm([0.7, 1.7, 18.4], [0.1, 1.4, 4], 49, t=4.6, ease="lin")])})

# 4 Arsenal away: Rice walks into his old ground (red flares), then the camera sits in City's net for Arsenal's 82nd-minute equaliser
B.append({"kicker": "Matchday 21 · Arsenal v Man City", "headline": "Next: Rice's [old club].", "scene": W3, "cut": True, "accent": RED,
  "card": [HUD("Matchday 21 · one simulated match")],
  "world": stad(mood="nightred", crowd=AR, shadow=8, jump=0.9, flares=[[-7, 0, -5, [1.5, 0.16, 0.12]], [7, 0, -5, [1.5, 0.16, 0.12]]], fill=1.7,
    actors=[pl('Rice', LK['Rice'], yaw=0, pos=[{"t": -0.4, "x": 0.25, "y": 0, "z": 10.5}, {"t": 3.2, "x": -0.1, "y": 0, "z": 14.6, "ease": "lin"}], lookYaw=[{"t": 0.4, "v": 0}, {"t": 0.9, "v": 38}, {"t": 1.5, "v": 34}, {"t": 2.0, "v": -30}], tag=tg("Rice", at="His old", lag=-0.1))],
    cam=[cm([-0.6, 0.95, 16.9], [0.1, 1.55, 11], 50), cm([0.5, 1.0, 18.6], [0, 1.5, 13], 47, t=3.4, ease="lin")]),
  "shots": [{"at": "One all", "lag": -0.55, "transition": "whip", "scene": W3, "headline": "82nd minute: [one all].", "card": [bug(ARSB, MCI, [1, 1], "57'", frm=[0, 1], y=1560, seq=[{"at": "One all", "lag": 0.18, "score": [1, 1], "min": "82'"}]), HUD("Matchday 21 · one simulated match")],
    "world": stad(mood="night", crowd=AR, shadow=13, shadowAt=[0, 0, 8], jump=[{"at": "One all", "lag": 0.1, "v": 0.5}, {"at": "One all", "lag": 0.4, "v": 1.8}],
      actors=[striker('ar1', ARL[0], -0.15, 11.0, 'L', "One all", -0.25), keeper('McCracken', LK['McCracken'], "One all", -0.25, 1, side2=0.3), pl('ar2', ARL[1], yaw=170, pos=[{"t": -0.4, "x": 3.2, "y": 0, "z": 16}, {"t": 2.6, "x": 1.6, "y": 0, "z": 8.6, "ease": "lin"}]),
              dfn('Mavropanos', LK['Mavropanos'], 2.2, 8.0, 1.15, 10.2, yaw=-20), dfn('Doyle', LK['Doyle'], -2.9, 6.0, -2.0, 7.8, yaw=30)],
      balls=[shot_ball(-0.15, 11.0, 'L', "One all", -0.25, [-0.75, 1.45, -1.05], 0.44, frm=-5.0)], nets=[{"at": "One all", "lag": 0.18, "hit": [-0.75, 1.45]}], shakes=[{"at": "One all", "lag": 0.18, "amp": 0.2, "dur": 0.5}],
      cam=[cm([0.15, 1.0, -4.3], [-0.1, 1.55, 9], 58), cm([-0.15, 1.05, -3.9], [-0.25, 1.6, 9], 55, t=2.6, ease="lin")])}]})

# 5 the whole team re-rated: the eleven in formation, every number rolls from Part 9 to Part 10; then the camera flies to Rice, Rogers and Haaland
FORM = {'Haaland': (0, 10.2), 'Rogers': (-3.7, 13.9), 'Foden': (0, 14.7), 'Bowen': (3.7, 13.9), 'Iroegbunam': (1.9, 18.7), 'Rice': (-1.9, 18.7), "O'Reilly": (-4.2, 22.8), 'Doyle': (-1.5, 23.4), 'Mavropanos': (1.5, 23.4), 'Lewis': (4.2, 22.8), 'McCracken': (0, 27.0), 'Ward-Prowse': (-1.7, 30.4), 'Moylan': (1.7, 30.4)}
assert set(FORM) == set(XI) | {'Ward-Prowse', 'Moylan'}
def delta(n):
    if n not in R9: return 'NEW'
    d = R10[n] - R9[n]; return f'▲{d}' if d > 0 else f'▼{-d}' if d < 0 else '='
def team(roll=None, **k):
    out = []
    for i, (n, (x, z)) in enumerate(FORM.items()):
        r = {"name": n, "to": R10[n], "delta": delta(n)}
        if roll: r.update({"from": R9.get(n, 0), **roll(i)})
        else: r["t"] = -1
        if n in ('Ward-Prowse', 'Moylan'): r["sub"] = "BENCH"
        out.append(pl(n, LK[n], x=x, z=z, yaw=0, idle='hips' if i % 3 == 0 else 'idle', ph=i * 1.7, dust=False, tag={"rate": r}, **k.get(n, {})))
    return out
WIDE = cm([0, 19.5, 47.5], [0, 0.4, 18.7], 38)
near = lambda n, dx=0.0, dz=4.4, h=1.75: ([FORM[n][0] + dx, h, FORM[n][1] + dz], [FORM[n][0], 1.62, FORM[n][1]])
SOLO = lambda *a: [{"t": -1, "who": None}] + list(a)
B.append({"kicker": "Every player's own numbers · Part 8's scale, capped at 99", "headline": "The team, [re-rated].", "scene": W3, "transition": "sweep", "accent": GOLD_,
  "card": [HUD("Ratings from real stats, 30 Dec 2026")],
  "world": stad(mood="night", crowd=SK, shadow=21, shadowAt=[0, 0, 20], fill=1.6, blur=0.8,
    actors=team(roll=lambda i: {"at": "The whole", "lag": 0.05 + 0.03 * i}, Rice=dict(acts=[{"at": "Rice", "lag": 0.1, "a": "arms", "in": 0.3}]), Rogers=dict(acts=[{"at": "Rogers", "lag": 0.1, "a": "fist", "in": 0.25}]), Haaland=dict(acts=[{"at": "Haaland", "lag": 0.0, "a": "arms", "in": 0.35}])),
    bars=[{"z": 28.7, "w": 9.5}], solo=SOLO(*[{"at": n, "lag": 0.0, "who": [n]} for n in ('Rice', 'Rogers', 'Haaland')]), rings=[{"x": FORM[n][0], "z": FORM[n][1], "r": 0.75, "color": GOLD_, "at": n, "lag": -0.1} for n in ('Rice', 'Rogers', 'Haaland')],
    cam=[cm([0, 17.5, 50], [0, 0.4, 17.4], 38), cm([0, 18.5, 48], [0, 0.4, 17.0], 38, at="Rice", lag=-0.1, ease="lin"), cm(near('Rice', 0.7)[0], near('Rice')[1], 46, at="Rice", lag=0.42), cm(near('Rice', 0.5, 4.1)[0], near('Rice')[1], 46, at="Rogers", lag=-0.35, ease="lin"),
         cm(near('Rogers', 0.6)[0], near('Rogers')[1], 46, at="Rogers", lag=0.3), cm(near('Rogers', 0.3, 4.1)[0], near('Rogers')[1], 46, at="Haaland", lag=-0.35, ease="lin"), cm(near('Haaland', 0.4, 4.6)[0], near('Haaland')[1], 46, at="Haaland", lag=0.35), cm(near('Haaland', -0.3, 3.7)[0], near('Haaland')[1], 45, t=8.5, ease="lin")])})

# 6 re-hook: the league as a staircase. Haaland stands on 6th and hops up it with City's real path in the sim (6, 6, 4, 3, 2, 3, 3, 3, 2, 2, 1), one chip per game
SZ, SHH, SDD, NST = 26, 0.8, 1.75, 6
stp = lambda p: (0.0, (NST - p) * SHH + 0.35, SZ - (NST - p) * SDD)
HOPS = [("won nine", 0.25 + 0.21 * i, POS[i + 1]) for i in range(10)]; HOPS[-1] = ("Top of", 0.05, 1)
def climb():
    ks = [{"t": 0, "x": 0.0, "y": stp(6)[1], "z": stp(6)[2] + 0.1}]; lit = [{"t": 0, "v": 6}]; cur = 6
    for ph, lg, p in HOPS:
        if p == cur: continue
        a, b = stp(cur), stp(p)
        for u in (0, 0.25, 0.5, 0.75, 1): ks.append({"at": ph, "lag": round(lg - 0.17 + 0.17 * u, 3), "x": 0.0, "y": round(a[1] + (b[1] - a[1]) * u + 2.2 * u * (1 - u), 3), "z": round(a[2] + (b[2] - a[2]) * u + 0.1, 3), "ease": "lin"})
        lit.append({"at": ph, "lag": lg, "v": p, "ease": "step"}); cur = p
    return ks, lit
CK, CL = climb(); assert CL[-1]['v'] == 1
OPP = [{"Wolverhampton Wanderers": "WOL", "West Ham United": "WHU", "Hull City": "HUL", "Tottenham Hotspur": "TOT", "Liverpool": "LIV", "Leeds United": "LEE", "AFC Bournemouth": "BOU", "Chelsea": "CHE", "Nottingham Forest": "NFO", "Fulham": "FUL"}[L[m]['opp']] for m in range(27, 37)]
B.append({"kicker": "Matchdays 27 to 36", "headline": "Then it got [weird].", "scene": W3, "cut": True, "glitch": [{"t": 0.0, "dur": 0.4, "amount": 1.0}, {"at": "weird", "lag": 0.05, "dur": 0.45, "amount": 1.2}], "accent": SKYB,
  "card": [{"type": "form", "y": 1520, "w": 1000, "h": 220, "at": "won nine", "lag": -0.1, "startT": 0.2, "step": 0.21, "results": "".join(RUN), "opps": OPP, "title": "Man City · matchdays 27–36", "clear": False}, HUD("Premier League · one simulated season")],
  "world": stad(mood=[{"t": 0, "m": "night"}, {"at": "Top of", "lag": 0.5, "m": "nightgold", "dur": 0.5}], crowd=SK, shadow=9, jump=[{"at": "won nine", "v": 0.4}, {"at": "Top of", "lag": 0.3, "v": 1.9}], confettiAt="Top of", confettiLag=0.2, confettiZ=8, confettiC=[[0.35, 1.1, 2.0], [2, 2, 2], [2.2, 1.6, 0.3]], steps={"n": 6, "z": SZ, "lit": CL},
    actors=[pl('Haaland', LK['Haaland'], pos=CK, yaw=[{"t": 0, "v": 180}, {"at": "Top of", "lag": 0.15, "v": 180}, {"at": "Top of", "lag": 0.55, "v": 370}], dust=False, hop=True, acts=[{"at": "City were", "lag": 0.2, "a": "hips", "in": 0.3, "hold": 0.9}, {"at": "Top of", "lag": 0.5, "a": "arms", "in": 0.3}], tag=tg("Man City", at="City were", lag=-0.1))],
    cam=[cm([2.6, 1.5, 34.5], [0.1, 1.7, 25.5], 50), cm([2.3, 2.2, 33.6], [0, 1.9, 25.4], 48, at="won nine", lag=0.0, ease="lin"), cm([1.4, 5.0, 28.6], [0, 4.4, 18.5], 50, at="Two games", lag=0.2, ease="lin"), cm([-0.9, 5.7, 26.2], [0, 4.75, 17.3], 48, at="Top of", lag=0.6)])})

# 7 Brentford: four footballs smash the top step under him (1', 40', 70', 78') and he drops to second
G37 = [x['min'] for x in Q['shown'][3]['goals']]; assert G37 == [1, 40, 70, 78]
HB = [("Brentford", 0.2), ("beat", 0.12), ("four", -0.05), ("four", 0.25)]
def cannon(ph, lg, x, y, x0):
    p = stp(1); return [{"at": ph, "lag": lg - 0.34, "x": x0, "y": 2.0, "z": 31.0}, {"at": ph, "lag": lg - 0.17, "x": (x0 + x) / 2, "y": (2.0 + y) / 2 + 1.1, "z": 24.6, "ease": "lin"}, {"at": ph, "lag": lg, "x": x, "y": y, "z": p[2] + 0.95, "ease": "lin"}, {"at": ph, "lag": lg + 0.45, "x": x * 2.6 + 0.6, "y": 1.2, "z": p[2] + 4.0, "ease": "out"}, {"at": ph, "lag": lg + 0.8, "x": x * 3 + 0.9, "y": -0.6, "z": p[2] + 5.5, "ease": "in"}]
t2, t1 = stp(2), stp(1)
B.append({"kicker": "Matchday 37 · Brentford v Man City", "headline": "Then [Brentford].", "hold": 0.55, "scene": W3, "accent": RED,
  "card": [bug(BREB, MCI, [4, 0], "", y=1550, seq=[{"at": ph, "lag": lg, "score": [i + 1, 0], "min": f"{G37[i]}'"} for i, (ph, lg) in enumerate(HB)]), HUD("Matchday 37 · one simulated match")],
  "world": stad(mood=[{"t": 0, "m": "nightgold"}, {"at": "Brentford", "lag": 0.15, "m": "nightred", "dur": 0.4}], crowd=['#e30613', '#ffffff', '#e30613', '#15161c'], shadow=9, jump=1.4, steps={"n": 6, "z": SZ, "lit": [{"t": 0, "v": 1}, {"at": "four", "lag": 0.70, "v": 2, "ease": "step"}], "hits": [{"at": ph, "lag": lg} for ph, lg in HB[:3]], "smashAt": "four", "smashLag": 0.25},
    balls=[cannon(ph, lg, x, stp(1)[1] - 0.35, x0) for (ph, lg), x, x0 in zip(HB, (-0.9, 0.95, -0.3, 0.45), (2.6, -1.6, 2.2, 0.8))],
    actors=[pl('Haaland', LK['Haaland'], yaw=0, dust=False, hop=True, pos=[{"t": 0, "x": 0, "y": t1[1], "z": t1[2] + 0.1}, {"at": "four", "lag": 0.25, "x": 0, "y": t1[1], "z": t1[2] + 0.1}, {"at": "four", "lag": 0.43, "x": 0.05, "y": t1[1] + 0.45, "z": t1[2] + 0.8, "ease": "out"}, {"at": "four", "lag": 0.73, "x": 0.1, "y": t2[1], "z": t2[2] + 0.1, "ease": "in"}],
               pitch=[{"at": "four", "lag": 0.25, "v": 0}, {"at": "four", "lag": 0.50, "v": 26}, {"at": "four", "lag": 0.80, "v": 0}], acts=[{"at": "Brentford", "lag": 0.4, "a": "lookBack", "in": 0.2, "hold": 0.7}, {"at": "four", "lag": 0.25, "a": "flail", "in": 0.12, "hold": 0.35, "out": 0.2}, {"at": "four", "lag": 0.75, "a": "despair", "in": 0.3}], tag=tg("Man City", t=0))],
    shakes=[{"at": ph, "lag": lg, "amp": 0.1 + 0.08 * i, "dur": 0.4} for i, (ph, lg) in enumerate(HB)],
    cam=[cm([1.9, 5.0, 26.8], [0, 4.6, 17.4], 50), cm([1.5, 4.9, 26.2], [0, 4.45, 17.6], 50, t=4.0, ease="lin")])})

# 8 the final day, one long tracking shot along the halfway line: City (must win), Arsenal with the trophy (must lose), United on a cracking pitch (a win keeps them up)
ST = {'C': (-9.0, 22.0), 'A': (0.0, 21.0), 'U': (9.0, 22.0)}
side = lambda s, h=1.35, d=5.6, dx=0.0: ([ST[s][0] + dx, h, ST[s][1] + d], [ST[s][0] + dx * 0.3, 1.35, ST[s][1]])
B.append({"kicker": "The final day · matchday 38", "headline": "The [final day].", "scene": W3, "transition": "shatter", "accent": GOLD_,
  "card": [{"type": "receipt", "y": 1420, "at": "City must", "lag": -0.15, "title": "TO WIN THE LEAGUE", "sub": f"Arsenal {A37[2]} pts · City {C37[2]} pts", "totalAt": "to Man United", "lines": [["Man City", "WIN"], ["Arsenal", "LOSE"]], "total": ["ARSENAL PLAY", "MAN UTD"], "hideAt": "And United", "hideLag": -0.1, "clear": False}, HUD("Matchday 38 · one simulated match each")],
  "world": stad(mood="night", crowd={"left": SK, "right": RD}, shadow=13, jump=0.7, trophies=[{"glow": True, "keys": [{"t": 0, "x": 0, "y": 0, "z": 19.6, "s": 1.9, "spin": 0}, {"t": 10, "x": 0, "y": 0, "z": 19.6, "s": 1.9, "spin": 300, "ease": "lin"}]}],
    actors=[pl('Haaland', LK['Haaland'], x=ST['C'][0], z=ST['C'][1], yaw=[{"t": 0, "v": 40}, {"at": "City must", "lag": -0.1, "v": 40}, {"at": "City must", "lag": 0.4, "v": 4}], acts=[{"at": "City must", "lag": 0.1, "a": "fist", "in": 0.25}], tag=tg("City: must win", at="City must", lag=0.0)),
            pl('Rogers', LK['Rogers'], x=ST['C'][0] - 1.35, z=ST['C'][1] - 0.8, yaw=14, idle='hips', ph=2), pl('Bowen', LK['Bowen'], x=ST['C'][0] + 1.35, z=ST['C'][1] - 0.8, yaw=-6, idle='idle', ph=4),
            pl('ar1', ARL[0], x=ST['A'][0] - 1.15, z=ST['A'][1], yaw=10, idle="shrug", tag=tg("Arsenal: must lose", REDA, at="Arsenal must", lag=0.0, dx=95)), pl('ar2', ARL[1], x=ST['A'][0] + 1.2, z=ST['A'][1] - 0.1, yaw=-10, idle='hips', ph=3),
            pl('mu1', MUL[0], x=ST['U'][0], z=ST['U'][1], yaw=[{"t": 0, "v": -30}, {"at": "to Man United", "lag": 0.2, "v": 0}], idle='idle', acts=[{"at": "A win", "lag": 0.0, "a": "fist", "in": 0.3}], tag=tg("United: 17th", REDU, at="to Man United", lag=0.1)),
            pl('mu2', MUL[1], x=ST['U'][0] - 1.35, z=ST['U'][1] - 0.8, yaw=8, idle='hips', ph=1), pl('mu3', MUL[2], x=ST['U'][0] + 1.35, z=ST['U'][1] - 0.8, yaw=-8, idle='idle', ph=5)],
    cam=[cm([-6.5, 5.4, 38], [-1.2, 1.6, 20], 48), cm([-7.6, 3.2, 32], [-4.5, 1.4, 21], 47, at="City must", lag=-0.35, ease="lin"), cm(*side('C', d=5.4, dx=0.5), 46, at="City must", lag=0.35), cm(*side('C', d=5.0, dx=0.2), 46, at="And Arsenal", lag=-0.1, ease="lin"),
         cm(*side('A', d=5.8, dx=-0.3), 47, at="Arsenal must", lag=0.35), cm(*side('A', d=5.4, dx=0.3), 47, at="to Man United", lag=-0.15, ease="lin"), cm(*side('U', d=5.6, dx=-0.4), 46, at="to Man United", lag=0.55), cm(*side('U', d=4.5, dx=0.3), 45, t=9.6, ease="lin")])})

# 9 Arsenal 3-0 United: three finishes, the trophy, and then the pitch opens under United; Ipswich and Wolves go in after them
KA = [("Arsenal three", 0.12), ("three", 0.2), ("United nil", 0.05)]
SHA = [(-1.9, 13.6, 'L', [2.6, 1.9, -0.9]), (0.5, 12.0, 'R', [-2.7, 0.5, -1.0]), (2.5, 13.8, 'L', [-0.9, 2.05, -0.8])]
ACR = lambda n: [REDA, '#ffffff', '#ffd34d'][n % 3]
UZ = 20.0
B.append({"kicker": "Final day · Arsenal v Man United", "headline": "Arsenal [3–0] United.", "scene": W3, "transition": "whip", "accent": RED,
  "card": [bug(ARSB, MUN, [3, 0], "", y=1560, seq=[{"at": ph, "lag": lg + 0.4, "score": [i + 1, 0], "min": ""} for i, (ph, lg) in enumerate(KA)]), HUD("Matchday 38 · one simulated match")],
  "world": stad(mood="night", crowd=AR, shadow=15, shadowAt=[0, 0, 9], jump=1.7,
    actors=[striker(f'ar{i + 1}', ARL[i], x, z, f, ph, lg) for i, ((x, z, f, e), (ph, lg)) in enumerate(zip(SHA, KA))] + [keeper('mugk', GKO('#4bd07a'), *KA[0], -1), dfn('mu2', MUL[1], 1.2, 6.5, -0.6, 8.4, yaw=20), dfn('mu3', MUL[2], -3.2, 5.6, -2.7, 7.2, yaw=-10), dfn('mu4', MUL[3], 3.4, 5.0, 2.5, 7.4, yaw=5)],
    balls=[shot_ball(x, z, f, ph, lg, e, 0.4) for (x, z, f, e), (ph, lg) in zip(SHA, KA)], nets=[{"at": ph, "lag": lg + 0.39, "hit": [s[3][0], s[3][1]]} for s, (ph, lg) in zip(SHA, KA)], shakes=[{"at": ph, "lag": lg + 0.39, "amp": 0.12, "dur": 0.4} for ph, lg in KA],
    cam=[cm([4.9, 1.5, 21.5], [0.2, 1.4, 5], 50), cm([3.6, 1.7, 20.2], [0.0, 1.4, 4], 49, t=2.6, ease="lin")]),
  "shots": [{"at": "Arsenal are", "lag": -0.2, "transition": "sweep", "scene": W3, "headline": "Arsenal are [champions].", "accent": GOLD_, "card": [HUD("Premier League · final table")],
    "world": stad(mood="nightgold", crowd=AR, shadow=7, jump=2.0, confettiT=-0.4, confettiC=[[2.1, 0.1, 0.12], [2, 2, 2], [2.2, 1.6, 0.3]], trophies=[{"glow": True, "keys": [{"t": 0, "x": 0, "y": 1.3, "z": 14.35, "s": 0.8, "spin": 0}, {"at": "champions", "lag": -0.05, "x": 0, "y": 1.35, "z": 14.35, "s": 0.8, "spin": 10}, {"at": "champions", "lag": 0.25, "x": 0, "y": 2.02, "z": 14.1, "s": 0.8, "spin": 20, "ease": "out"}, {"t": 4, "x": 0, "y": 2.06, "z": 14.1, "s": 0.8, "spin": 60, "ease": "lin"}]}],
      actors=[pl('ar1', ARL[0], z=14, yaw=0, acts=[{"at": "champions", "lag": -0.05, "a": "lift", "in": 0.28}], idle='idle'), pl('ar2', ARL[1], x=-1.15, z=13.3, yaw=16, acts=[{"at": "champions", "lag": 0.05, "a": "arms", "in": 0.25}], ph=2), pl('ar3', ARL[2], x=1.15, z=13.3, yaw=-16, acts=[{"at": "champions", "lag": 0.15, "a": "fist", "in": 0.25}], ph=4)],
      cam=[cm([0.7, 0.9, 19.0], [0, 1.75, 14], 47), cm([-0.5, 0.95, 17.9], [0, 1.85, 14], 46, t=3.0, ease="lin")])},
   {"at": "And Man", "lag": -0.2, "cut": True, "scene": W3, "headline": "And [Man United]…", "accent": RED, "card": [stamp("RELEGATED", "relegated", sub="17th before kick-off, 18th after", y=1480, lag=0.2, plate=0.8, clear=False), HUD("Premier League · final table")],
    "world": stad(mood=[{"t": 0, "m": "nightred"}], crowd=RD, shadow=10, shadowAt=[0, 0, UZ], jump=[{"at": "are relegated", "v": 0.05}, {"at": "are relegated", "lag": 0.6, "v": 0.0}], fill=1.6,
      trapdoor={"x": 0, "z": UZ, "w": 4.6, "d": 6, "at": "relegated", "lag": 0.05, "wide": {"at": "With Ipswich", "lag": 0.12, "w": 6.8}}, shakes=[{"at": "are relegated", "lag": -0.45, "amp": 0.05, "dur": 0.9}, {"at": "relegated", "lag": 0.05, "amp": 0.32, "dur": 0.9}, {"at": "With Ipswich", "lag": 0.12, "amp": 0.2, "dur": 0.6}],
      actors=[pl(f'mu{i + 1}', MUL[i], x=x, z=UZ + z, yaw=y, idle=idl, ph=i * 2, dust=False, fall={"at": "relegated", "lag": 0.16 + 0.07 * i, "side": 1 if x > 0 else -1, "spin": 40 + 12 * i, "tip": -35 if i % 2 else 45}, acts=[{"at": "And Man", "lag": 0.3 + 0.1 * i, "a": "despair" if i != 1 else "slump", "in": 0.3}], **({"tag": tg("Man United", REDU, at="Man United", lag=0.0, untilAt="relegated", untilLag=0.4)} if i == 0 else {}))
              for i, (x, z, y, idl) in enumerate([(-0.55, 0.9, 6, 'idle'), (0.95, 0.3, -12, 'hips'), (-1.75, -0.7, 14, 'idle'), (1.9, -1.2, -10, 'idle')])]
             + [pl('ips', look('', 7, '#e6b793', '#6a4526', kit=K_IPS), x=-2.85, z=UZ + 0.9, yaw=24, dust=False, fall={"at": "With Ipswich", "lag": 0.24, "side": -1}, acts=[{"at": "relegated", "lag": 0.1, "a": "lookBack", "in": 0.2}], tag=tg("Ipswich", '#5b82ff', at="With Ipswich", lag=-0.25, untilAt="and Wolves", untilLag=0.7)),
                pl('wol', look('', 9, '#8a5a3c', '#141010', 'crop', kit=K_WOL), x=2.85, z=UZ + 0.9, yaw=-24, dust=False, fall={"at": "and Wolves", "lag": 0.12, "side": 1}, acts=[{"at": "relegated", "lag": 0.15, "a": "despair", "in": 0.2}], tag=tg("Wolves", '#fdb913', at="and Wolves", lag=-0.25, untilAt="and Wolves", untilLag=0.8))],
      cam=[cm([0.4, 1.6, 27.6], [0, 1.25, UZ], 46), cm([0.2, 1.7, 26.6], [0, 1.2, UZ], 46, at="relegated", lag=-0.15, ease="lin"), cm([0.0, 6.6, 32.0], [0, -0.3, UZ + 0.6], 47, at="relegated", lag=0.7), cm([0.0, 8.2, 31.2], [0, -0.9, UZ + 0.4], 47, t=5.6, ease="lin")])}]})

# 10 City 1-1 Brighton: second, and the Champions League; then the staircase is the divisions, and the camera falls from the top all the way down to League Two
BAD = {"ARS": {"colors": [REDA, "#ffffff", "#ffffff"], "text": "ARS"}, "MCI": {"colors": [SKYB, NAVY, "#ffffff"], "text": "MCI"}, "BRE": {"colors": ["#e30613", "#15161c", "#ffffff"], "text": "BRE"}, "LIV": {"colors": ["#c8102e", "#c8102e", "#f6eb61"], "text": "LIV"}}
T4 = E['table'][:4]; DIV = ["LEAGUE TWO", "LEAGUE ONE", "CHAMPIONSHIP", "PREMIER LEAGUE", "CHAMPIONS LEAGUE"]
stq = lambda p: (0.0, (5 - p) * SHH + 0.35, SZ - (5 - p) * SDD)
B.append({"kicker": "Final day · Man City v Brighton", "headline": "City only [drew].", "scene": W3, "cut": True, "accent": SKYB,
  "card": [bug(MCI, BHAB, [1, 1], "FT", y=500), {"type": "fates", "y": 1330, "title": "Into the Champions League", "delay": 0.0, "at": "Second", "lag": -0.1, "clear": False, "items": [{"name": n, "sub": f"{i + 1}{'st nd rd th'.split()[i]} · {T4[i][2]} pts", "badge": BAD[b], "fate": "win" if i == 0 else "up", "label": "CHAMPIONS" if i == 0 else "IN", "at": "the Champions", "lag": 0.08 * i - 0.1} for i, (n, b) in enumerate((("Arsenal", "ARS"), ("Man City", "MCI"), ("Brentford", "BRE"), ("Liverpool", "LIV")))]}, HUD("Premier League · final table")],
  "world": stad(mood="night", crowd=SK, shadow=8, jump=[{"at": "Second", "v": 0.2}, {"at": "the Champions", "lag": 0.1, "v": 1.8}],
    actors=[pl('Haaland', LK['Haaland'], z=14, yaw=0, acts=[{"t": -0.5, "a": "slump", "in": 0.1, "hold": 2.0, "out": 0.3}, {"at": "the Champions", "lag": 0.0, "a": "arms", "in": 0.3}]), pl('Rice', LK['Rice'], x=-1.15, z=13.2, yaw=14, ph=2, acts=[{"t": -0.5, "a": "despair", "in": 0.1, "hold": 2.0, "out": 0.3}, {"at": "the Champions", "lag": 0.12, "a": "fist", "in": 0.3}]), pl('Rogers', LK['Rogers'], x=1.15, z=13.2, yaw=-14, ph=4, idle='hips', acts=[{"at": "the Champions", "lag": 0.06, "a": "arms", "in": 0.3}])],
    cam=[cm([0.6, 1.9, 21.6], [0, 0.72, 14], 49), cm([-0.5, 1.8, 20.6], [0, 0.72, 14], 48, t=4.2, ease="lin")]),
  "shots": [{"at": "Four seasons", "lag": -0.25, "transition": "whip", "scene": W3, "headline": "From [League Two].", "accent": GOLD_, "card": [HUD("Five simulated seasons")],
    "world": stad(mood="nightgold", crowd=SK, shadow=10, jump=1.0, steps={"n": 5, "z": SZ, "labels": DIV, "lit": [{"t": 0, "v": 1}, {"at": "League Two", "lag": -0.1, "v": 5, "ease": "step"}]},
      actors=[pl('Haaland', LK['Haaland'], y=stq(1)[1], z=stq(1)[2] + 0.1, yaw=8, dust=False, acts=[{"t": 0, "a": "arms", "in": 0.1}])],
      cam=[cm([1.2, 5.2, 27.2], [0, 4.3, 18.8], 47), cm([1.0, 4.6, 28.6], [0, 3.9, 20.0], 47, at="seasons", lag=0.1, ease="lin"), cm([0.9, 2.1, 35.2], [0, 2.55, 23], 45, at="League Two", lag=0.15), cm([0.6, 2.0, 33.8], [0, 2.55, 23], 45, t=4.6, ease="lin")])}]})

# 11 the ending: the closing line-up with the same ratings; the three lowest (all 65) turn red, and beside each one stands the man who could replace him, from the three clubs that stopped City
LOW = {'Doyle': ('Gabriel', K_ARS, 6, '#8a5a3c', '#141010', dict(beard='#241812')), 'McCracken': ('Verbruggen', GKO('#ff8a3c')['kit'], 1, '#f1cdb4', '#d8b06a', {}), "O'Reilly": ('Lewis-Potter', K_BRE, 23, '#f0c8a8', '#4a3220', {})}
CUEP = {'Doyle': "Doyle,", 'McCracken': "McCracken,", "O'Reilly": "O'Reilly,"}; CLUB = {'Doyle': AFC, 'McCracken': 'Brighton', "O'Reilly": 'Brentford'}; CCOL = {'Doyle': REDA, 'McCracken': '#4f8dff', "O'Reilly": '#ff4b55'}
INP = {'Doyle': "Gabriel", 'McCracken': "Verbruggen", "O'Reilly": "Lewis-Potter"}
line = team(); 
for a in line:
    n = a['id']; r = a['tag']['rate']
    if n in LOW: r.update(color='#ff6b6b'); a['acts'] = [{"at": CUEP[n], "lag": 0.0, "a": "slump", "in": 0.3}]
def cand(n):
    nm, k, num, skin, hair, extra = LOW[n]; x, z = FORM[n]; dx = 1.55 if x <= 0 else -1.55
    return pl('c_' + nm, look(nm, num, skin, hair, 'crop' if nm == 'Gabriel' else 'short', kit=k, **extra), yaw=0, dust=False, fromAt=INP[n], fromLag=-0.42, pos=[{"at": INP[n], "lag": -0.42, "x": x + dx, "y": 0, "z": z - 2.6}, {"at": INP[n], "lag": 0.1, "x": x + dx, "y": 0, "z": z + 0.1, "ease": "out"}],
              acts=[{"at": INP[n], "lag": 0.05, "a": "shrug", "in": 0.3}], tag={"at": INP[n], "lag": -0.1, "rate": {"name": nm, "to": CR[nm], "delta": f"▲{CR[nm] - 65}", "t": -1, "color": CCOL[n], "sub": CLUB[n].upper(), "subColor": CCOL[n]}})
pair = lambda n, d=6.0, h=1.9, dx=0.0: ([FORM[n][0] + 0.78 + dx, h, FORM[n][1] + d], [FORM[n][0] + 0.78, 1.45, FORM[n][1]])
B.append({"kicker": "Summer window · you decide", "headline": "Who should City [replace]?", "scene": W3, "transition": "sweep", "hold": 0.6, "accent": GOLD_,
  "card": [HUD("Ratings from real stats, 30 Dec 2026"), stamp("VOTE IN THE POLL", "So who", color=GOLD_, y=1500, size=84, rot=-0.04, plate=0.85, lag=0.05, hideAt="Doyle,", hideLag=0.15, clear=False), {"type": "stamp", "text": "VOTE IN THE POLL", "at": "Lewis-Potter", "lag": 0.25, "clear": False, "color": GOLD_, "rot": -0.04, "size": 84, "y": 1500, "plate": 0.85}],
  "world": stad(mood="night", crowd=SK, shadow=21, shadowAt=[0, 0, 20], fill=1.6, blur=0.8, actors=line + [cand(n) for n in LOW],
    bars=[{"z": 28.7, "w": 9.5}], solo=SOLO({"at": "So who", "lag": -0.1, "who": list(LOW)}, *[{"at": CUEP[n], "lag": 0.0, "who": [n, LOW[n][0]]} for n in LOW]), rings=[{"x": FORM[n][0], "z": FORM[n][1], "r": 0.8, "color": '#ff4d5e', "at": "still on", "lag": 0.0} for n in LOW] + [{"x": FORM[n][0] + 1.55, "z": FORM[n][1] + 0.1, "r": 0.8, "color": GOLD_, "at": INP[n], "lag": 0.0} for n in LOW],
    cam=[cm([0, 17.5, 50], [0, 0.4, 17.4], 38), cm([0, 18.5, 48], [0, 0.4, 17.0], 38, at="So who", lag=0.1, ease="lin"), cm(*pair('Doyle', 6.4, dx=-2.6), 45, at="Doyle,", lag=0.2), cm(*pair('Doyle', 5.8, dx=-2.1), 45, at="McCracken,", lag=-0.35, ease="lin"), cm(*pair('McCracken', 6.3), 45, at="McCracken,", lag=0.3), cm(*pair('McCracken', 5.6, dx=-0.3), 45, at="O'Reilly,", lag=-0.4, ease="lin"),
         cm(*pair("O'Reilly", 6.3), 45, at="O'Reilly,", lag=0.35), cm(*pair("O'Reilly", 5.7, dx=0.3), 45, at="Lewis-Potter", lag=1.6, ease="lin"), cm(*pair("O'Reilly", 5.4, dx=0.45), 45, t=16, ease="lin")])})

save(V_, B, VO, "Man City in League Two, Part 10", accent=SKYB, hook="stakes", vote=True, new_build="3D league props: a trophy, the league as a staircase that players climb and that gets smashed, a trapdoor in the pitch, shirts that change in a spin, rating tags over a 3D line-up",
     music={"style": "chase", "levels": [3, 1, 3, 2, 2, 4, 3, 2, 4, 2, 2]}, outroDur=2.4)
