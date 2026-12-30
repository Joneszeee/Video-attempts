"""Raphinha v Messi's 50: every LaLiga game of Barcelona's 2026-27 and 2011-12 seasons from ESPN, with each man's goals per game.
Writes raphinha.json, messi.json, fixtures.json, standings.json."""
import json, urllib.request, datetime as dt
from concurrent.futures import ThreadPoolExecutor
B = 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1'
def get(u):
    r = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'})
    for _ in range(4):
        try: return json.load(urllib.request.urlopen(r, timeout=40))
        except Exception as e: err = e
    raise SystemExit(f'{u}: {err}')
def season(y):
    ev = get(f'{B}/teams/83/schedule?season={y}')['events']
    seen, out = set(), []
    for e in ev:
        if e['id'] in seen: continue
        seen.add(e['id']); out.append((e['date'], e['id'], e['competitions'][0]['status']['type'].get('completed'), e['name']))
    return sorted(out)
def game(eid, who):
    s = get(f'{B}/summary?event={eid}'); c = s['header']['competitions'][0]
    t = {x['homeAway']: x for x in c['competitors']}; barca = next(x for x in c['competitors'] if x['id'] == '83'); opp = next(x for x in c['competitors'] if x['id'] != '83')
    goals = []
    for k in s.get('keyEvents', []):
        if k.get('scoringPlay') and k.get('participants') and k['participants'][0]['athlete']['displayName'] == who and 'Own Goal' not in k['type']['text']:
            goals.append({'min': k['clock']['displayValue'], 'type': k['type']['text']})
    app = None
    for r in s.get('rosters', []):
        if r['team']['id'] == '83':
            for p in r.get('roster', []):
                if p['athlete']['displayName'] == who:
                    st = {x['name']: x.get('value') for x in p.get('stats', [])}
                    app = {'starter': p.get('starter'), 'subbedIn': bool(p.get('subbedIn')), 'goals': st.get('totalGoals'), 'shots': st.get('totalShots')}
    return {'id': eid, 'date': c['date'], 'opp': opp['team']['displayName'], 'home': barca['homeAway'] == 'home', 'gf': int(barca['score']), 'ga': int(opp['score']), 'goals': goals, 'app': app}
if __name__ == '__main__':
    for y, who, f in [(2026, 'Raphinha', 'raphinha.json'), (2011, 'Lionel Messi', 'messi.json')]:
        ev = season(y); done = [e for e in ev if e[2]]
        with ThreadPoolExecutor(6) as ex: g = list(ex.map(lambda e: game(e[1], who), done))
        g.sort(key=lambda x: x['date']); json.dump(g, open(f, 'w'), indent=1, ensure_ascii=False)
        cum = 0
        print('==', who, y, len(done), 'played of', len(ev))
        for i, x in enumerate(g, 1):
            cum += len(x['goals']); print(i, x['date'][:10], 'H' if x['home'] else 'A', x['opp'], f"{x['gf']}-{x['ga']}", len(x['goals']), 'cum', cum, x['app'], [q['min'] + ('p' if 'enalty' in q['type'] else '') for q in x['goals']])
    json.dump([e for e in season(2026) if not e[2]], open('fixtures.json', 'w'), indent=1)
    st = get('https://site.api.espn.com/apis/v2/sports/soccer/esp.1/standings')
    json.dump([{'team': e['team']['displayName'], **{s['name']: s.get('value') for s in e['stats']}} for e in st['children'][0]['standings']['entries']], open('standings.json', 'w'), indent=1)
