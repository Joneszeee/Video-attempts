"""Ronaldo's road to 1,000: pulls ESPN's public JSON (run from the repo root; about a minute).
games.json    = every Al Nassr and Portugal game of 2026 (and 2026/27 so far) with Ronaldo's goals per game, from each match summary (keyEvents + rosters)
fixtures.json = Al Nassr's scheduled games still to play (Saudi Pro League, AFC Champions League Elite, King's Cup)
ksa_table.json, acl_table.json = the league tables now (goals for/against per club, for the opponent model)"""
import json
import urllib.request
from concurrent.futures import ThreadPoolExecutor

B = 'https://site.api.espn.com/apis/site/v2/sports/soccer'
S = 'https://site.api.espn.com/apis/v2/sports/soccer'
D = 'videos/ronaldo-1000/data/'


def get(u):
    return json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=40))


SCHED = [('ksa.1', 817, 2025), ('ksa.1', 817, 2026), ('afc.cup', 817, 2025), ('afc.champions', 817, 2026), ('ksa.kings.cup', 817, 2025), ('ksa.kings.cup', 817, 2026),
         ('fifa.friendly', 482, 2026), ('fifa.world', 482, 2026), ('uefa.nations', 482, 2026)]
events = {}
for lg, team, season in SCHED:
    for e in get(f'{B}/{lg}/teams/{team}/schedule?season={season}').get('events', []):
        c = e['competitions'][0]
        if not c['status']['type'].get('completed'):
            continue
        events[e['id']] = {'id': e['id'], 'lg': lg, 'team': team, 'date': e['date'][:10], 'name': e['name'], 'stage': (e.get('seasonType') or {}).get('name')}

# ESPN's team schedules can lag behind the match itself: a fixture whose kick-off has passed counts as played when its own match summary says it is completed
import datetime
NOW_UTC = datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M')
for lg in ('ksa.1', 'afc.champions', 'ksa.kings.cup'):
    for e in get(f'{B}/{lg}/teams/817/schedule?fixture=true').get('events', []):
        if e['id'] in events or e['date'][:16] > NOW_UTC:
            continue
        st = get(f"{B}/{lg}/summary?event={e['id']}")['header']['competitions'][0]['status']['type']
        if st.get('completed'):
            events[e['id']] = {'id': e['id'], 'lg': lg, 'team': 817, 'date': e['date'][:10], 'name': e['name'], 'stage': (e.get('seasonType') or {}).get('name')}


def ronaldo(ev):
    s = get(f"{B}/{ev['lg']}/summary?event={ev['id']}")
    comp = s['header']['competitions'][0]
    t = {c['homeAway']: (c['team']['displayName'], c['score']) for c in comp['competitors']}
    goals, owngoals = [], []
    for k in s.get('keyEvents', []):
        if not k.get('scoringPlay'):
            continue
        who = [p['athlete']['displayName'] for p in k.get('participants', [])]
        typ = (k.get('type') or {}).get('text', '')
        if who and who[0] == 'Cristiano Ronaldo' and 'Own Goal' not in typ:
            goals.append({'min': k.get('clock', {}).get('displayValue'), 'type': typ, 'text': k.get('text')})
        elif 'Own Goal' in typ:
            owngoals.append({'min': k.get('clock', {}).get('displayValue'), 'text': k.get('text')})
    played = None
    for r in s.get('rosters', []):
        for p in r.get('roster', []):
            if p['athlete']['displayName'] == 'Cristiano Ronaldo':
                played = 'start' if p.get('starter') else ('sub' if p.get('subbedIn') else 'bench')
    return dict(ev, home=t['home'][0], hs=t['home'][1], away=t['away'][0], as_=t['away'][1], goals=goals, own_goals=owngoals, played=played)


with ThreadPoolExecutor(8) as ex:
    games = sorted(ex.map(ronaldo, events.values()), key=lambda g: g['date'])
json.dump(games, open(D + 'games.json', 'w'), indent=1, ensure_ascii=False)

fx = []
for lg in ('ksa.1', 'afc.champions', 'ksa.kings.cup'):
    for e in get(f'{B}/{lg}/teams/817/schedule?fixture=true').get('events', []):
        c = e['competitions'][0]
        t = {x['homeAway']: x['team']['displayName'] for x in c['competitors']}
        if e['id'] in events:   # already played (see above)
            continue
        fx.append({'id': e['id'], 'lg': lg, 'date': e['date'][:16], 'home': t['home'], 'away': t['away'], 'stage': (e.get('seasonType') or {}).get('name')})
json.dump(sorted(fx, key=lambda f: f['date']), open(D + 'fixtures.json', 'w'), indent=1, ensure_ascii=False)

for lg, name in (('ksa.1', 'ksa_table'), ('afc.champions', 'acl_table')):
    st = get(f'{S}/{lg}/standings')
    rows = []
    for ch in st.get('children', [st]):
        for en in (ch.get('standings') or {}).get('entries', []):
            v = {x['name']: x.get('value') for x in en['stats']}
            rows.append({'team': en['team']['displayName'], 'gp': v.get('gamesPlayed'), 'gf': v.get('pointsFor'), 'ga': v.get('pointsAgainst'), 'pts': v.get('points'), 'group': ch.get('name')})
    json.dump(rows, open(D + name + '.json', 'w'), indent=1, ensure_ascii=False)
print(len(games), 'games,', len(fx), 'fixtures')
