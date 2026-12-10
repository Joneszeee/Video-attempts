"""Pulls ESPN's feed for Arsenal 2-4 Real Madrid (Champions League league phase, matchday 6, 9 Dec 2026) into data/*.json.
gen.py asserts every minute, score and stat it uses against these files.
  python3 videos/real-arsenal/data/fetch.py"""
import json
import os
import urllib.request

D = os.path.dirname(os.path.abspath(__file__))
B = 'https://site.api.espn.com/apis'


def get(u):
    return json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=40))


for name, url in {
    'summary': f'{B}/site/v2/sports/soccer/uefa.champions/summary?event=401915367',
    'std_ucl': f'{B}/v2/sports/soccer/uefa.champions/standings',
    'std_pl': f'{B}/v2/sports/soccer/eng.1/standings',
    'sched_arsenal': f'{B}/site/v2/sports/soccer/all/teams/359/schedule?season=2026&fixture=false',
    'sched_real': f'{B}/site/v2/sports/soccer/all/teams/86/schedule?season=2026&fixture=false',
}.items():
    json.dump(get(url), open(os.path.join(D, name + '.json'), 'w'))
    print('ok', name)
