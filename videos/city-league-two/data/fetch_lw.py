"""Part 8 ending poll ("Who should City sign next?"): the model's weakest Premier League slot is left wing (squad8.json upgrade_to_premier_league_average: Moylan +0.127).
Every Premier League game this season (ESPN match reports, season=2026): who started on the left (LM / AM-L / LW / LF), with goals and assists in those reports -> left_wing.json."""
import json, urllib.request, collections
from concurrent.futures import ThreadPoolExecutor
def get(u):
    r = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'})
    for _ in range(3):
        try: return json.load(urllib.request.urlopen(r, timeout=40))
        except Exception as e: err = e
    return {}
B = 'https://site.api.espn.com/apis/site/v2/sports/soccer'
LEFT = {'LM', 'AM-L', 'LW', 'LF'}
teams = {t['team']['displayName']: t['team']['id'] for t in get(f'{B}/eng.1/teams')['sports'][0]['leagues'][0]['teams']}
assert len(teams) == 20, len(teams)
ev = {}
def sched(tid): return get(f'{B}/eng.1/teams/{tid}/schedule?season=2026').get('events', [])
with ThreadPoolExecutor(8) as ex:
    for evs in ex.map(sched, teams.values()):
        for e in evs:
            if e['competitions'][0]['status']['type'].get('completed'): ev[e['id']] = e['date'][:10]
def match(eid):
    out = []
    for t in get(f'{B}/eng.1/summary?event={eid}').get('rosters', []):
        for p in t['roster']:
            st = {x['name']: x['value'] for x in p.get('stats', [])}
            out.append((p['athlete']['id'], p['athlete']['displayName'], t['team']['displayName'], p.get('position', {}).get('abbreviation'), p.get('starter'), p.get('subbedIn'), st.get('totalGoals') or 0, st.get('goalAssists') or 0))
    return out
pl = collections.defaultdict(lambda: {'starts': 0, 'apps': 0, 'left': 0, 'g': 0, 'a': 0, 'lg': 0, 'la': 0})
with ThreadPoolExecutor(8) as ex:
    for m in ex.map(match, list(ev)):
        for pid, nm, club, pos, starter, sub, g, a in m:
            d = pl[(pid, nm, club)]
            if starter or sub: d['apps'] += 1; d['g'] += g; d['a'] += a
            if starter: d['starts'] += 1
            if pos in LEFT and starter: d['left'] += 1; d['lg'] += g; d['la'] += a
res = [{'id': k[0], 'name': k[1], 'club': k[2], **v} for k, v in pl.items() if v['left'] >= 5]
ages = {}
def roster(tid): return get(f'{B}/eng.1/teams/{tid}/roster').get('athletes', [])
with ThreadPoolExecutor(8) as ex:
    for ath in ex.map(roster, teams.values()):
        for a in ath: ages[a.get('id')] = a.get('age')
for p in res: p['age'] = ages.get(p['id'])
out = {'asof': max(ev.values()), 'games': len(ev), 'players': res}
json.dump(out, open('left_wing.json', 'w'), indent=1, ensure_ascii=False)
print(len(ev), 'matches, latest', out['asof'], '|', len(res), 'players with 5+ starts on the left')
for p in sorted(res, key=lambda p: -(p['g'] + p['a'])): print('  %-24s %-26s age %-3s left starts %2d of %2d (apps %2d) | G %2d A %2d' % (p['name'], p['club'], p['age'], p['left'], p['starts'], p['apps'], p['g'], p['a']))
