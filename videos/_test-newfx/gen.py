"""Test spec for the Dec 2026 visuals: glass shatter, dive into a TV, plinko, route map, heat-map calendar, odometer."""
import json
PSG = {'shirt': '#0b1f4b', 'shorts': '#0b1f4b', 'socks': '#0b1f4b', 'text': '#fff'}
NASSR = {'shirt': '#f7d117', 'shorts': '#13306b', 'socks': '#f7d117', 'text': '#13306b'}
stad = lambda crowd, seed=3: {'type': 'stadium', 'crowd': crowd, 'seed': seed}
days = {'2026-01-10': 1, '2026-02-03': 2, '2026-03-14': 1, '2026-04-02': 3, '2026-05-20': 1, '2026-06-17': 1, '2026-08-21': 2, '2026-10-09': 1, '2026-11-24': 1}
beats = [
    {'kicker': 'test · fx', 'headline': 'Two [friends].', 'duration': 3.2, 'cut': True, 'scene': stad(['#0b1f4b', '#d6283b', '#fff']),
     'camFrom': {'pos': [0, 1.6, -6.5], 'tgt': [0, 1.2, 4]}, 'camera': {'pos': [0, 1.5, -5.2], 'tgt': [0, 1.2, 4]},
     'players': [{'name': 'Neymar', 'num': 10, 'x': -0.9, 'z': 0, 'front': True, 'pose': 'arms_up', 'kit': PSG, 'skin': '#b98463', 'hair': '#2a1a10'},
                 {'name': 'Mbappe', 'num': 7, 'x': 0.9, 'z': 0, 'front': True, 'pose': 'arms_up', 'kit': PSG, 'skin': '#6b4430', 'hair': '#140d08'}]},
    {'headline': 'Then it [broke].', 'duration': 4.5, 'transition': 'shatter', 'scene': {'type': 'studio'}, 'players': [],
     'card': {'type': 'plinko', 'y': 1150, 'positions': [10, 20], 'firstLabel': 'TOP 10', 'title': '10,000 seasons', 'each': '1 ball = 100 seasons',
              'dist': {'8': 2, '10': 3, '11': 4, '12': 6, '13': 8, '14': 10, '15': 12, '16': 14, '17': 13, '18': 12, '19': 9, '20': 7},
              'zone': {'from': 18, 'to': 20, 'label': 'relegated'}, 'count': {'label': 'go down'}, 'startT': 0.4, 'dur': 2.4, 'stamp': {'text': '28%', 'sub': 'RELEGATED'}, 'stampT': 3.7}},
    {'headline': 'On [TV].', 'duration': 4.0, 'transition': 'tv', 'scene': stad(['#0b1f4b', '#d6283b']), 'cut': True,
     'tv': {'diveT': 2.4, 'dur': 1.0, 'chyron': 'NEYMAR', 'sub': 'BRAZILIAN TV · 1 DEC 2026', 'bug': 'TV',
            'player': {'outfit': 'suit', 'suitColor': '#111318', 'tie': '#111318', 'skin': '#b98463', 'hair': '#2a1a10'}},
     'camera': {'pos': [0, 1.6, -6], 'tgt': [0, 1.2, 4]}, 'players': [{'name': 'Messi', 'num': 30, 'x': 0, 'z': 0, 'front': True, 'kit': PSG, 'skin': '#d9a77e', 'hair': '#3a2414'}]},
    {'headline': 'The [route].', 'duration': 6.5, 'cut': True, 'scene': {'type': 'studio'}, 'players': [],
     'card': {'type': 'route', 'y': 1120, 'title': 'Career goals', 'total': {'label': 'goals'},
              'stops': [{'name': 'Lisbon', 'sub': 'Sporting', 'lon': -9.14, 'lat': 38.72, 'value': 5, 't': 0.6},
                        {'name': 'Manchester', 'sub': 'Man United', 'lon': -2.24, 'lat': 53.48, 'value': 118, 't': 1.7},
                        {'name': 'Madrid', 'sub': 'Real Madrid', 'lon': -3.7, 'lat': 40.42, 'value': 450, 't': 2.8},
                        {'name': 'Turin', 'sub': 'Juventus', 'lon': 7.68, 'lat': 45.07, 'value': 101, 't': 3.9},
                        {'name': 'Riyadh', 'sub': 'Al Nassr', 'lon': 46.72, 'lat': 24.71, 'value': 140, 't': 5.0, 'dur': 1.0}]}},
    {'headline': 'Every [goal].', 'duration': 5.0, 'cut': True,
     'card': {'type': 'heatcal', 'y': 1150, 'title': '2026', 'days': days, 'played': ['2026-01-05', '2026-03-01'], 'sweepT': 0.5, 'sweep': 2.4,
              'counter': {'label': '{n} goals in 2026'}, 'mark': {'date': '2026-11-24', 'label': 'No. 987', 't': 3.4}}},
    {'headline': 'To [1,000].', 'duration': 5.5, 'cut': True, 'scene': stad(['#f7d117', '#13306b']),
     'camera': {'pos': [0, 3, -9], 'tgt': [0, 1.5, 6]}, 'players': [], 'lights': 0.6,
     'card': {'type': 'odometer', 'y': 1150, 'from': 987, 'to': 1000, 'target': 1000, 'rollT': 0.6, 'dur': 3.2, 'label': 'career goals', 'togo': '{n} TO GO'}},
]
spec = {'title': 'test new fx', 'brand': 'theo6k', 'accent': '#3FE0C5', 'voSpeed': 1.0, 'beats': beats}
json.dump(spec, open('spec.json', 'w'), indent=1)
