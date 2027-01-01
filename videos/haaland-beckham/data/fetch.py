# Haaland's goals against Man United for Man City, match by match, from ESPN's feed -> data/derbies.json (run from the repo root; the events run in parallel)
import json
import pathlib
import urllib.request
from concurrent.futures import ThreadPoolExecutor

IDS = [637903, 638015, 668583, 671128, 671292, 702151, 702836, 704434, 704581, 740630, 740811, 401879278]
LEAGUES = ['eng.1', 'eng.fa', 'eng.charity', 'eng.league_cup']


def one(i):
    for lg in LEAGUES:
        try:
            d = json.load(urllib.request.urlopen(f'https://site.api.espn.com/apis/site/v2/sports/soccer/{lg}/summary?event={i}', timeout=20))
        except Exception:
            continue
        c = d['header']['competitions'][0]; T = {t['team']['id']: t for t in c['competitors']}
        if not {'382', '360'} <= set(T): continue
        in_squad = [p for r in d.get('rosters', []) for p in r.get('roster', []) if 'Haaland' in p['athlete']['displayName']]
        played = bool(in_squad) and (in_squad[0].get('starter') or in_squad[0].get('subbedIn') in (True,) or (isinstance(in_squad[0].get('subbedIn'), dict) and in_squad[0]['subbedIn'].get('didSub')))
        goals = [k['clock']['displayValue'] for k in d.get('keyEvents', []) if k.get('scoringPlay') and not k.get('shootout') and 'own goal' not in k['type']['text'].lower() and k.get('participants') and 'Haaland' in k['participants'][0]['athlete']['displayName']]
        return {'id': i, 'date': c['date'][:10], 'competition': d['header']['league']['name'], 'city': int(T['382'].get('score', 0)), 'united': int(T['360'].get('score', 0)), 'played': bool(played), 'goals': goals}
    return {'id': i, 'error': True}


if __name__ == '__main__':
    with ThreadPoolExecutor(6) as ex:
        rows = sorted(ex.map(one, IDS), key=lambda r: r.get('date', ''))
    p = pathlib.Path('videos/haaland-beckham/data/derbies.json'); p.write_text(json.dumps({'source': 'ESPN match feeds', 'fetched': '2027-01-01', 'matches': rows}, indent=1))
    for r in rows: print(r)
    print('played', sum(r.get('played', False) for r in rows), 'goals', sum(len(r.get('goals', [])) for r in rows))
