"""Man United relegation sim: every Premier League result of 2026/27 so far, every fixture still to play, and the table, from ESPN's public JSON.
Writes results.json ([[id, date, home, away, hg, ag], ...]), fixtures.json ([[id, date, home, away], ...]) and table.json (ESPN standings).
Run from this folder: python3 fetch.py"""
import json, urllib.request, datetime, collections
from concurrent.futures import ThreadPoolExecutor
def get(u):
    r = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'})
    for _ in range(3):
        try: return json.load(urllib.request.urlopen(r, timeout=40))
        except Exception: pass
    return {}
d0, d1 = datetime.date(2026, 8, 1), datetime.date(2027, 6, 1)
days = [d0 + datetime.timedelta(days=i) for i in range((d1 - d0).days + 1)]
def day(d):
    out = []
    for ev in get(f'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard?dates={d:%Y%m%d}').get('events', []):
        c = ev['competitions'][0]
        h = next(t for t in c['competitors'] if t['homeAway'] == 'home'); a = next(t for t in c['competitors'] if t['homeAway'] == 'away')
        st = c['status']['type']
        out.append({'id': ev['id'], 'date': ev['date'], 'home': h['team']['displayName'], 'away': a['team']['displayName'], 'done': bool(st.get('completed')),
                    'state': st.get('name'), 'hg': int(h['score']) if st.get('completed') else None, 'ag': int(a['score']) if st.get('completed') else None})
    return out
with ThreadPoolExecutor(8) as ex: res = list(ex.map(day, days))
evs = {e['id']: e for lst in res for e in lst}
done = sorted([[e['id'], e['date'], e['home'], e['away'], e['hg'], e['ag']] for e in evs.values() if e['done']], key=lambda r: r[1])
todo = sorted([[e['id'], e['date'], e['home'], e['away']] for e in evs.values() if not e['done']], key=lambda r: r[1])
other = [e for e in evs.values() if not e['done'] and e['state'] not in ('STATUS_SCHEDULED',)]
json.dump(done, open('results.json', 'w'), indent=0)
json.dump(todo, open('fixtures.json', 'w'), indent=0)
json.dump(get('https://site.api.espn.com/apis/v2/sports/soccer/eng.1/standings'), open('table.json', 'w'))
print(len(done), 'results', done[0][1][:10], done[-1][1][:10], '|', len(todo), 'fixtures', todo[0][1][:10] if todo else '', todo[-1][1][:10] if todo else '')
print('not scheduled/completed:', [(e['date'][:10], e['home'], e['away'], e['state']) for e in other])
print(sorted(collections.Counter(r[1][:7] for r in done).items()))
