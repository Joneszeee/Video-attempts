# The two Man United first-team games around JJ Gabriel's exit, from ESPN's feed -> data/matches.json (run from the repo root)
import json
import pathlib
import urllib.request

G = {'ucl_sabah': ('uefa.champions', 401915442), 'cup_brighton': ('eng.league_cup', 401914261)}
out = {'source': 'ESPN match feeds', 'fetched': '2027-01-01'}
for k, (lg, i) in G.items():
    d = json.load(urllib.request.urlopen(f'https://site.api.espn.com/apis/site/v2/sports/soccer/{lg}/summary?event={i}', timeout=20)); c = d['header']['competitions'][0]
    T = {t['team']['displayName']: int(t['score']) for t in c['competitors']}; squad = [p['athlete']['displayName'] for r in d.get('rosters', []) if r['team']['displayName'] == 'Manchester United' for p in r.get('roster', [])]
    out[k] = {'date': c['date'][:10], 'score': T, 'united_squad_size': len(squad), 'gabriel_in_squad': any('Gabriel' in n for n in squad)}
pathlib.Path('videos/jj-gabriel/data/matches.json').write_text(json.dumps(out, indent=1)); print(json.dumps(out))
