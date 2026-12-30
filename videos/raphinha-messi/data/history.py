"""Raphinha's earlier Barcelona league seasons, game by game (goals and shots), and the opponents' goals conceded this season -> history.json"""
import json
from concurrent.futures import ThreadPoolExecutor
from fetch import season, game
out = {}
for y in (2022, 2023, 2024, 2025):
    ev = [e for e in season(y) if e[2]]
    with ThreadPoolExecutor(6) as ex: g = list(ex.map(lambda e: game(e[1], 'Raphinha'), ev))
    a = [x for x in g if x['app'] and (x['app']['starter'] or x['app']['subbedIn'])]
    out[y] = {'games': len(g), 'apps': len(a), 'starts': sum(bool(x['app']['starter']) for x in a), 'goals': sum(len(x['goals']) for x in g), 'goals_roster': sum(x['app']['goals'] or 0 for x in a), 'shots': sum(x['app']['shots'] or 0 for x in a),
              'pens': sum('enalty' in q['type'] for x in g for q in x['goals'])}
    print(y, out[y])
json.dump(out, open('history.json', 'w'), indent=1)
R = json.load(open('raphinha.json')); M = json.load(open('messi.json'))
for n, g in (('Raphinha', R), ('Messi', M), ('Messi first 18', M[:18]), ('Messi last 20', M[18:])):
    a = [x for x in g if x['app'] and (x['app']['starter'] or x['app']['subbedIn'])]
    gl = sum(len(x['goals']) for x in g); sh = sum(x['app']['shots'] for x in a)
    print(n, 'apps', len(a), 'goals', gl, 'shots', sh, 'per goal %.2f' % (sh / gl), 'conv %.3f' % (gl / sh), 'shots/app %.2f' % (sh / len(a)), 'pens', sum('enalty' in q['type'] for x in g for q in x['goals']), 'hat-tricks', sum(len(x['goals']) >= 3 for x in g), 'blanks', sum(len(x['goals']) == 0 for x in a))
for r in json.load(open('fixtures.json')): print(r[0][:10], r[3])
print(sum(len(x['goals']) for x in M if x['date'] >= '2012-01-01'), 'Messi league goals from 1 Jan 2012')
