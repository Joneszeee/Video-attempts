"""Part 8: real numbers from ESPN (same as fetch_p7.py), as of the run date -> p8_real.json.
- Every completed Championship league game this season (ESPN match reports): each starter's position, goals and assists, and his team's goals against, so centre-backs (CD-L / CD-R / CB / SW)
  can be ranked by starts at centre-back and clean sheets in those starts (the January centre-back shortlist), and keepers by clean sheets and saves (Pierce Charles).
- Manchester United's real Premier League scorers this season (ESPN roster) for the derby's simulated United goals (plan.md, seed 2037)."""
import json, urllib.request, datetime, collections
from concurrent.futures import ThreadPoolExecutor
def get(u):
    r = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'})
    for _ in range(3):
        try: return json.load(urllib.request.urlopen(r, timeout=40))
        except Exception: pass
    return {}
B = 'https://site.api.espn.com/apis/site/v2/sports/soccer'
CB = {'CD-L', 'CD-R', 'CB', 'SW', 'CD'}
ids = json.load(open('ch_team_ids.json')); ev = {}
with ThreadPoolExecutor(8) as ex:
    for evs in ex.map(lambda tid: get(f'{B}/eng.2/teams/{tid}/schedule?season=2026').get('events', []), ids.values()):
        for e in evs:
            c = e['competitions'][0]
            if c['status']['type'].get('completed'): ev[e['id']] = e['date'][:10]
def match(eid):
    s = get(f'{B}/eng.2/summary?event={eid}'); out = []
    comp = s.get('header', {}).get('competitions', [{}])[0]
    score = {t['team']['displayName']: int(t.get('score') or 0) for t in comp.get('competitors', [])}
    if len(score) != 2: return eid, []
    for t in s.get('rosters', []):
        me = t['team']['displayName']; opp = [k for k in score if k != me][0]
        for p in t['roster']:
            st = {x['name']: x['value'] for x in p.get('stats', [])}
            out.append({'id': p['athlete']['id'], 'name': p['athlete']['displayName'], 'club': me, 'pos': p.get('position', {}).get('abbreviation'), 'starter': bool(p.get('starter')),
                        'sub_on': bool(p.get('subbedIn')), 'g': st.get('totalGoals') or 0, 'a': st.get('goalAssists') or 0, 'saves': st.get('saves') or 0, 'against': score[opp], 'date': ev[eid]})
    return eid, out
rows = {}
with ThreadPoolExecutor(8) as ex:
    for eid, out in ex.map(match, list(ev)): rows[eid] = out
pl = collections.defaultdict(lambda: {'club': None, 'starts': 0, 'cb_starts': 0, 'cb_cs': 0, 'cb_against': 0, 'g': 0, 'a': 0, 'gk_starts': 0, 'gk_cs': 0, 'saves': 0, 'gk_against': 0, 'last': ''})
for eid, out in rows.items():
    for p in out:
        r = pl[p['name']]
        if p['date'] >= r['last']: r['club'] = p['club']; r['last'] = p['date']
        r['g'] += p['g']; r['a'] += p['a']
        if not p['starter']: continue
        r['starts'] += 1
        if p['pos'] in CB: r['cb_starts'] += 1; r['cb_cs'] += p['against'] == 0; r['cb_against'] += p['against']
        if p['pos'] == 'G': r['gk_starts'] += 1; r['gk_cs'] += p['against'] == 0; r['gk_against'] += p['against']; r['saves'] += p['saves']
# ages from the rosters
age = {}
with ThreadPoolExecutor(8) as ex:
    for ros in ex.map(lambda tid: get(f'{B}/eng.2/teams/{tid}/roster').get('athletes', []), ids.values()):
        for a in ros: age[a.get('displayName')] = a.get('age')
for n, r in pl.items(): r['age'] = age.get(n)
# Manchester United's real Premier League scorers
mu = {}
teams = get(f'{B}/eng.1/teams').get('sports', [{}])[0].get('leagues', [{}])[0].get('teams', [])
mid = next(t['team']['id'] for t in teams if t['team']['displayName'] == 'Manchester United')
for a in get(f'{B}/eng.1/teams/{mid}/roster').get('athletes', []):
    st = {}
    for cat in a.get('statistics', {}).get('splits', {}).get('categories', []):
        for s in cat.get('stats', []): st[s['name']] = s.get('value')
    if st.get('totalGoals'): mu[a['displayName']] = {'goals': int(st['totalGoals']), 'own_goals': st.get('ownGoals'), 'pos': (a.get('position') or {}).get('abbreviation')}
out = {'asof': datetime.date.today().isoformat(), 'games': len(rows), 'players': dict(pl), 'man_united_pl_scorers': mu}
json.dump(out, open('p8_real.json', 'w'), indent=1)
if __name__ == '__main__':
    print('Championship games', len(rows), '| latest', max(ev.values()))
    print('Pierce Charles', pl.get('Pierce Charles'))
    print('Man United PL scorers', sorted(mu.items(), key=lambda kv: -kv[1]['goals']))
    print('Centre-backs by starts at CB (>=12):')
    for n, r in sorted(pl.items(), key=lambda kv: (-kv[1]['cb_starts'], -kv[1]['cb_cs'])):
        if r['cb_starts'] >= 12: print('  %-26s %-24s age %-4s CB starts %2d  CS %2d  against %2d  G %d A %d' % (n, r['club'], r['age'], r['cb_starts'], r['cb_cs'], r['cb_against'], r['g'], r['a']))
    print('Keepers (>=8 starts):')
    for n, r in sorted(pl.items(), key=lambda kv: -kv[1]['gk_starts']):
        if r['gk_starts'] >= 8: print('  %-26s %-24s age %-4s starts %2d CS %2d against %2d saves %d' % (n, r['club'], r['age'], r['gk_starts'], r['gk_cs'], r['gk_against'], r['saves']))
