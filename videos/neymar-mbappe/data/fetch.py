"""Pulls the match facts for the Neymar / Mbappé video from ESPN's public JSON (run from the repo root).
summary_mhsc.json = PSG 5-2 Montpellier, 13 Aug 2022 (Mbappé's penalty saved at 23', Neymar's penalty at 43'); gen.py asserts every fact it uses against it."""
import json
import urllib.request

URL = 'https://site.api.espn.com/apis/site/v2/sports/soccer/fra.1/summary?event=639622'
req = urllib.request.Request(URL, headers={'User-Agent': 'Mozilla/5.0'})
json.dump(json.load(urllib.request.urlopen(req, timeout=30)), open('videos/neymar-mbappe/data/summary_mhsc.json', 'w'))
print('ok')
