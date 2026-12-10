"""Part 9: real numbers from ESPN as of the run date -> p9_games.json.
Every completed league game this season (season=2026) in the Premier League (eng.1), the Championship (eng.2) and League One (eng.3), from ESPN's match reports:
the score, and for every player who appeared: club, position, starter or sub, goals and assists. Part 9 rates each player in City's XI on his own numbers from this
(goals, assists and the goals his team scored and let in when he started, against his league's average for his position), and refits the Premier League and the
Championship on their real results (this season's from here; last season's from espn_pl.json / espn_ch.json)."""
import json, urllib.request, datetime
from concurrent.futures import ThreadPoolExecutor


def get(u):
    r = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'})
    for _ in range(4):
        try:
            return json.load(urllib.request.urlopen(r, timeout=40))
        except Exception:
            pass
    return {}


B = 'https://site.api.espn.com/apis/site/v2/sports/soccer'
LEAGUES = ('eng.1', 'eng.2', 'eng.3')


def events(lg):
    teams = get(f'{B}/{lg}/teams').get('sports', [{}])[0].get('leagues', [{}])[0].get('teams', [])
    ids = {t['team']['displayName']: t['team']['id'] for t in teams}
    ev = {}
    with ThreadPoolExecutor(8) as ex:
        for evs in ex.map(lambda tid: get(f'{B}/{lg}/teams/{tid}/schedule?season=2026').get('events', []), ids.values()):
            for e in evs:
                c = e['competitions'][0]
                if c['status']['type'].get('completed') and (c.get('league', {}) or {}).get('slug', lg) in (lg, None):
                    ev[e['id']] = e['date'][:10]
    return ids, ev


def match(args):
    lg, eid, date = args
    s = get(f'{B}/{lg}/summary?event={eid}')
    comp = s.get('header', {}).get('competitions', [{}])[0]
    cs = comp.get('competitors', [])
    if len(cs) != 2:
        return None
    h = next(t for t in cs if t.get('homeAway') == 'home'); a = next(t for t in cs if t.get('homeAway') == 'away')
    g = {'id': eid, 'lg': lg, 'date': date, 'home': h['team']['displayName'], 'away': a['team']['displayName'], 'hs': int(h.get('score') or 0), 'as': int(a.get('score') or 0), 'players': []}
    for t in s.get('rosters', []):
        for p in t.get('roster', []):
            if not (p.get('starter') or p.get('subbedIn')):
                continue
            st = {x['name']: x['value'] for x in p.get('stats', [])}
            g['players'].append([p['athlete']['displayName'], t['team']['displayName'], (p.get('position') or {}).get('abbreviation'), bool(p.get('starter')),
                                 int(st.get('totalGoals') or 0), int(st.get('goalAssists') or 0), int(st.get('saves') or 0)])
    return g


if __name__ == '__main__':
    todo, clubs = [], {}
    for lg in LEAGUES:
        ids, ev = events(lg)
        clubs[lg] = sorted(ids)
        todo += [(lg, e, d) for e, d in ev.items()]
        print(lg, len(ids), 'clubs,', len(ev), 'completed games')
    with ThreadPoolExecutor(8) as ex:
        games = [g for g in ex.map(match, todo) if g]
    games.sort(key=lambda g: (g['lg'], g['date'], g['id']))
    bad = [g['id'] for g in games if not g['players']]
    out = {'asof': datetime.date.today().isoformat(), 'clubs': clubs, 'games': games}
    json.dump(out, open('p9_games.json', 'w'), ensure_ascii=False)
    for lg in LEAGUES:
        gl = [g for g in games if g['lg'] == lg]
        print(lg, len(gl), 'games', gl[0]['date'], '->', gl[-1]['date'], '| goals per team-game %.3f' % (sum(g['hs'] + g['as'] for g in gl) / (2 * len(gl))))
    print('games without line-ups:', len(bad), bad[:10])
