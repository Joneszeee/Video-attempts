"""Part 10: the same real numbers as fetch_p9.py (every league game this season in the Premier League, Championship and League One), refreshed on the run date -> p10_games.json."""
import datetime
import json
from concurrent.futures import ThreadPoolExecutor

import fetch_p9 as F

if __name__ == '__main__':
    todo, clubs = [], {}
    old = {(g['lg'], g['id']): g for g in json.load(open('p9_games.json'))['games']}   # finished games do not change: only the new ones are fetched
    with ThreadPoolExecutor(3) as ex:
        for lg, (ids, ev) in zip(F.LEAGUES, ex.map(F.events, F.LEAGUES)):
            clubs[lg] = sorted(ids); todo += [(lg, e, d) for e, d in ev.items()]
            print(lg, len(ids), 'clubs,', len(ev), 'completed games')
    new = [t for t in todo if (t[0], t[1]) not in old]
    missing = [k for k in old if k not in {(t[0], t[1]) for t in todo}]
    with ThreadPoolExecutor(8) as ex:
        games = list(old.values()) + [g for g in ex.map(F.match, new) if g]
    games.sort(key=lambda g: (g['lg'], g['date'], g['id']))
    json.dump({'asof': datetime.date.today().isoformat(), 'clubs': clubs, 'games': games}, open('p10_games.json', 'w'), ensure_ascii=False)
    print('kept', len(old), 'new', len(new), 'old games ESPN no longer lists', missing[:5], '| games without line-ups', sum(not g['players'] for g in games), '| last', max(g['date'] for g in games))
