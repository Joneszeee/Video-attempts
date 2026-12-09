"""Neymar and Mbappé were best friends. Then Messi arrived. (standalone, Dec 2026)
Facts: data/summary_mhsc.json = ESPN's feed of PSG 5-2 Montpellier, 13 Aug 2022 (the two penalties); everything a match fact on screen says is asserted against it below.
Neymar's words come from his interview on Brazilian TV (Band, "Os Donos da Bola", aired 1 Dec 2026, reported by Yahoo Sports, ETV Bharat, Noticias Argentinas and others: "we grew apart",
"we argued over penalties", "My departure from PSG had a little to do with Mbappé, yes") and from Romário's podcast, January 2025 (ESPN, AFP, France 24: "when Messi arrived, I think he got
a little jealous"). Every claim of his is said as "Neymar says" / "he said". Left out on purpose: the reports that Mbappé did not celebrate the penalty (could not confirm it), the City
near-move and the Leonardo detail (user's choice). Transfers: Neymar €222m from Barcelona (Aug 2017, still the world record), Mbappé from Monaco (Aug 2017), Messi to PSG (Aug 2021),
Messi and Neymar left in 2023, Mbappé joined Real Madrid in 2024."""
import json
import sys
sys.path.insert(0, 'engine')
from lib import P, kit, stadium, start, save, bug, stamp, penalty, GK_YELLOW, TEAL, RED, GOLD  # noqa: E402

F, VO = start('videos/neymar-mbappe/')
D = F + 'data/'
SM = json.load(open(D + 'summary_mhsc.json'))

# ---- the match facts, asserted against ESPN's feed ----
comp = SM['header']['competitions'][0]
teams = {c['homeAway']: (c['team']['displayName'], c['score']) for c in comp['competitors']}
assert teams == {'home': ('Paris Saint-Germain', '5'), 'away': ('Montpellier', '2')}, teams
assert comp['date'].startswith('2022-08-13')                                                      # "August 2022"
KE = [(k.get('clock', {}).get('displayValue'), (k.get('type') or {}).get('text'), k.get('text') or '') for k in SM['keyEvents']]
key = lambda mn, typ: [t for m, ty, t in KE if m == mn and ty == typ]
assert key("23'", 'Penalty - Saved') and 'Kylian Mbappé' in key("23'", 'Penalty - Saved')[0]        # "Mbappé takes it… saved" (23')
assert 'bottom right corner' in key("23'", 'Penalty - Saved')[0]                                     # the keeper goes to the taker's right (screen-right behind him)
assert key("39'", 'Own Goal') and 'Paris Saint Germain 1, Montpellier 0' in key("39'", 'Own Goal')[0]  # 1-0 before the second penalty
P43 = key("43'", 'Penalty - Scored')
assert P43 and 'Neymar' in P43[0] and 'Paris Saint Germain 2, Montpellier 0' in P43[0]              # "Neymar takes it. Goal." 2-0 (43')
assert 'bottom left corner' in P43[0]                                                                  # low to the taker's left (screen-left)
assert 43 - 23 == 20                                                                                   # "Twenty minutes later"
CM = [(c.get('time', {}).get('displayValue'), c.get('text', '')) for c in SM['commentary']]
assert any(m == "22'" and 'VAR Decision: Penalty Paris Saint Germain' in t for m, t in CM)            # "PSG win a penalty"
assert any(m == "42'" and 'Penalty conceded by Falaye Sacko' in t for m, t in CM)                       # the second penalty
roster = [p['athlete']['displayName'] for r in SM['rosters'] if r['team']['displayName'] == 'Paris Saint-Germain' for p in r['roster'] if p.get('starter')]
assert {'Lionel Messi', 'Neymar', 'Kylian Mbappé'} <= set(roster), roster                              # all three started
assert len(VO) == 11 and VO[-1] == 'Follow for more.'

# ---- looks ----
PSG = kit('#0b1f4b', '#0b1f4b', '#0b1f4b', band=['#d6283b', '#ffffff'])
NEY = dict(skin='#c48b64', hair='#2a1a10')
MBA = dict(skin='#8a5a3c', hair='#141010')
MES = dict(skin='#e9bd9a', hair='#5a3a22', foot='left')
CROWD = ['#0b1f4b', '#d6283b', '#ffffff']
PARC = stadium(CROWD, seed=21)
PSGB, MHSC = {'name': 'PSG', 'color': '#2a56c6'}, {'name': 'MHSC', 'color': '#f47b20'}
KICK = 'Neymar v Mbappé'
B = []

# 1 HOOK (pattern: person v person, a friendship that breaks). Frame 0: Neymar and Mbappé celebrating together in PSG's kit with their names up and every headline word readable;
# Messi walks in between them on "Messi" (speed lines, flashes), they stop, and the picture cracks on "arrived". Beat 2 breaks it into shards.
B.append({'kicker': KICK, 'headline': 'Neymar and Mbappé were [best friends]. Then [Messi] arrived.', 'hookWords': True, 'scene': PARC, 'accent': TEAL, 'lights': 0.95, 'flashes': 10, 'hype': False,
  'camFrom': {'pos': [0, 1.4, -3.5], 'tgt': [0, 1.3, 4]}, 'camera': {'pos': [0, 1.35, -2.9], 'tgt': [0, 1.3, 4]}, 'move': 3.6, 'moveEase': 'linear',
  'players': [P(name='NEYMAR JR', num=10, kit=PSG, x=-0.62, z=0, front=True, chest=True, actions=[{'loop': 'celebrate', 'delay': -0.3}, {'loop': 'idle', 'at': 'Messi', 'lag': 0.15}],
                label='NEYMAR', labelDelay=-0.45, **NEY),
              P(name='MBAPPÉ', num=7, kit=PSG, x=0.62, z=0, front=True, chest=True, actions=[{'loop': 'celebrate', 'delay': -0.65}, {'loop': 'idle', 'at': 'Messi', 'lag': 0.25}],
                label='MBAPPÉ', labelDelay=-0.25, **MBA),
              P(name='MESSI', num=30, kit=PSG, x=0, z=2.2, front=True, enter='walk', fromX=3.8, fromZ=3.2, walkDur=1.1, at='Messi', lag=-0.8, label='MESSI', labelAt='Messi', **MES)],
  'speedlines': [{'at': 'Messi', 'lag': -0.1, 'dur': 0.8, 'amount': 0.6}], 'punch': [{'at': 'Messi', 'amount': 0.12, 'dur': 1.2, 'y': 900}],
  'crackAt': 'arrived', 'crackLag': 0.15})

# 2 the news: the cracked picture shatters, behind it a living room with Neymar on Brazilian TV; on "the story" the camera dives through the screen into PSG's ground in 2017
B.append({'kicker': 'Last week · Brazilian TV', 'headline': 'Neymar [tells the story].', 'cut': True, 'transition': 'tv', 'shatter': True, 'shatterPoint': [540, 960],
  'tv': {'diveAt': 'the story', 'diveLag': -0.25, 'dur': 0.95, 'chyron': 'NEYMAR', 'sub': 'BRAZILIAN TV · DEC 2026', 'bug': 'TV',
         'player': {'outfit': 'suit', 'suitColor': '#15171c', 'tie': '#15171c', **NEY}},
  'scene': PARC, 'lights': 0.9, 'players': [], 'camFrom': {'pos': [0, 34, -46], 'tgt': [0, 0, 8]}, 'camera': {'pos': [0, 30, -40], 'tgt': [0, 0, 8]}, 'move': 4, 'moveEase': 'linear'})

# 3 2017: the route map. Barcelona -> Paris (Neymar, €222m, the world record), then Monaco -> Paris (Mbappé): two arcs meet in Paris
BCN, PAR, MON = (2.17, 41.39), (2.35, 48.86), (7.42, 43.74)
B.append({'kicker': 'Summer 2017', 'headline': '[€222m] for Neymar. Then Mbappé.', 'focus': 0.55, 'lights': 0.8,
  'camera': {'pos': [-8, 20, -28], 'tgt': [0, 0, 8]}, 'move': 9, 'moveEase': 'linear',
  'card': [{'type': 'route', 'y': 1130, 'w': 1000, 'h': 880, 'title': 'Two transfers, one club', 'view': [-3.5, 39.2, 11.5, 50.6], 'delay': 0,
            'stops': [{'name': 'Barcelona', 'sub': 'Neymar', 'lon': BCN[0], 'lat': BCN[1], 'from': False, 'at': '2017', 'lag': 0.1, 'dy': 70, 'color': '#a50044'},
                      {'name': 'Paris', 'lon': PAR[0], 'lat': PAR[1], 'from': 0, 'at': '222 million', 'lag': 0.2, 'dur': 2.3, 'value': 222, 'prefix': '€', 'suffix': 'M',
                       'color': '#d6283b', 'dy': -72},
                      {'name': 'Monaco', 'sub': 'Mbappé', 'lon': MON[0], 'lat': MON[1], 'from': False, 'at': 'Then Mbappé', 'lag': 0.0, 'dy': 70, 'color': '#e3263b', 'dx': 30},
                      {'name': 'Paris', 'lon': PAR[0], 'lat': PAR[1], 'from': 2, 'pin': False, 'at': 'from Monaco', 'lag': 0.9, 'dur': 1.6, 'line': '#3FE0C5'}]},
           stamp('WORLD RECORD', 'world-record', y=1680, size=84, color=GOLD, lag=0.1)]})

# 4 2021: Messi joins (he walks out between them, a crown drops on his head); on "grew apart" Neymar and Mbappé drift away from each other
B.append({'kicker': 'August 2021', 'headline': 'Messi joins. They [grow apart].', 'cut': True, 'transition': 'whip', 'scene': PARC, 'lights': 0.9, 'flashes': 12, 'focus': 0, 'hype': False,
  'camFrom': {'pos': [0, 1.5, -4.0], 'tgt': [0, 1.3, 4]}, 'camera': {'pos': [0, 1.45, -3.4], 'tgt': [0, 1.3, 4]}, 'move': 6, 'moveEase': 'linear',
  'players': [P(name='MESSI', num=30, kit=PSG, x=0, z=0, front=True, enter='walk', fromZ=7, walkDur=1.4, at='Messi joins', lag=-0.6, label='MESSI', labelAt='Messi joins', **MES),
              P(name='NEYMAR JR', num=10, kit=PSG, x=-0.85, z=1.6, front=True, path=[[-0.85, 1.6], [-1.95, 1.4]], pathT=[0, 1.6], pathAt='grew apart', pathLag=-0.35,
                label='NEYMAR', labelDelay=0.2, **NEY),
              P(name='MBAPPÉ', num=7, kit=PSG, x=0.85, z=1.6, front=True, path=[[0.85, 1.6], [1.95, 1.4]], pathT=[0, 1.6], pathAt='grew apart', pathLag=-0.35,
                label='MBAPPÉ', labelDelay=0.35, **MBA)],
  'card': [{'type': 'crown', 'on': 0, 'at': 'Messi joins', 'lag': 0.5}]})

# 5 13 Aug 2022, PSG v Montpellier, 23': Mbappé's penalty is saved (ESPN: saved in the bottom right corner: the keeper dives to the taker's right)
pl, cards, camk = penalty('saved', PSG, GK_YELLOW, outcome='saved', save='dive', save_dir=1, lag=-0.1, label='Mbappé', kicker=MBA)
B.append({'kicker': 'PSG v Montpellier · Aug 2022', 'headline': "23': Mbappé's penalty… [saved].", 'cut': True, 'transition': 'whip', 'whipDir': -1, 'scene': PARC, 'accent': RED, 'lights': 0.95, **camk, 'players': pl,
  'card': cards + [bug(PSGB, MHSC, [0, 0], "23'"), {'type': 'sound', 'name': 'whistle', 'at': 'win a penalty', 'lag': -0.05},
                   {'type': 'pentrack', 'y': 1625, 'delay': 0.0, 'title': 'Penalties', 'h': 340, 'clear': False,
                    'items': [{'who': 'Mbappé', 'min': "23'", 'state': 'miss', 'result': 'SAVED', 'at': 'saved', 'lag': -0.05}, {'who': '', 'min': '', 'state': 'empty', 'result': ''}]},
                   stamp('SAVED', 'saved', color=RED, y=800, size=104, lag=-0.02)]})

# 6 twenty minutes later: the match clock races 23' -> 43' (39' own goal 1-0, 42' another penalty), then Neymar takes it: low to the left, keeper the other way, 2-0 (camera on the other side)
pl, cards, camk = penalty('Goal', PSG, GK_YELLOW, outcome='scored', corner=-1, side=1, lag=-0.05, label='Neymar', kicker=NEY)
B.append({'kicker': 'PSG v Montpellier · Aug 2022', 'headline': "43': [Neymar] takes it. Goal.", 'cut': True, 'transition': 'whip', 'scene': PARC, 'accent': TEAL, 'lights': 0.95, **camk, 'players': pl,
  'card': cards + [bug(PSGB, MHSC, [2, 0], "43'", frm=[1, 0], goalAt='Goal', lag=0.15),
                   {'type': 'clock', 'from': 23, 'to': 43, 'dur': 1.3, 'y': 1010, 'delay': 0.0, 'scale': 0.8, 'hideAt': 'This time', 'hideLag': 0.1,
                    'events': [{'min': 39, 'text': "39' own goal · 1–0"}, {'min': 42, 'text': "42' another penalty"}]},
                   {'type': 'pentrack', 'y': 1625, 'delay': 0.0, 'title': 'Penalties', 'h': 340, 'clear': False,
                    'items': [{'who': 'Mbappé', 'min': "23'", 'state': 'miss', 'result': 'SAVED'}, {'who': 'Neymar', 'min': "43'", 'state': 'hit', 'result': 'GOAL', 'at': 'Goal', 'lag': 0.0}]}],
  'confetti': True, 'confettiAt': 'Goal'})

# 7 what Neymar says now: split screen (Neymar left, Mbappé right, a glowing diagonal between them), a ball between them on "argued over penalties"; his own words on a spinning newspaper
B.append({'kicker': 'Neymar · Brazilian TV, Dec 2026', 'headline': 'They argued over [penalties].', 'cut': True, 'transition': 'whip', 'whipDir': -1, 'scene': PARC, 'accent': RED, 'lights': 0.7, 'hype': False,
  'camFrom': {'pos': [0, 1.4, -2.9], 'tgt': [0, 1.3, 4]}, 'camera': {'pos': [0, 1.4, -2.4], 'tgt': [0, 1.3, 4]}, 'move': 6.5, 'moveEase': 'linear',
  'players': [P(name='NEYMAR JR', num=10, kit=PSG, x=0, z=0, front=True, chest=True, label='NEYMAR', labelDelay=0.1, labelUntilAt='leaving PSG', labelUntilLag=-0.3, **NEY)],
  'split': {'scene': stadium(CROWD, seed=33), 'lights': 0.7, 'camFrom': {'pos': [0, 1.4, -2.9], 'tgt': [0, 1.3, 4]}, 'camera': {'pos': [0, 1.4, -2.4], 'tgt': [0, 1.3, 4]},
            'players': [P(name='MBAPPÉ', num=7, kit=PSG, x=0, z=0, front=True, chest=True, label='MBAPPÉ', labelDelay=0.25, labelUntilAt='leaving PSG', labelUntilLag=-0.3, **MBA)]},
  'focus': 0.35,
  'card': [{'type': 'flytext', 'text': 'PENALTIES', 'at': 'penalties', 'lag': -0.25, 'y': 1560, 'size': 120, 'color': RED, 'endScale': 0.9},
           {'type': 'newspaper', 'at': 'leaving PSG', 'lag': -0.3, 'y': 1150, 'spin': 1.3, 'scale': 0.92, 'masthead': 'THE MATCHDAY POST', 'dateline': 'DECEMBER 2026',
            'headline': '“My departure from PSG\nhad a little to do\nwith Mbappé, yes”', 'sub': 'Neymar on Brazilian TV (translated)', 'color': '#d6283b'}]})

# 8 RE-HOOK (pattern break: VHS rewind to January 2025): he had hinted at it before, on a podcast: "When Messi arrived, I think he got a little jealous." The word JEALOUS flies in
B.append({'kicker': 'January 2025 · a podcast', 'headline': '“When Messi arrived, I think he got a little [jealous].”', 'cut': True, 'transition': 'vhs', 'vhsLabel': '2025', 'vhsDur': 1.3, 'accent': '#7ee081',
  'scene': {'type': 'booth', 'crowd': CROWD, 'screenLeft': ['PODCAST', 'JAN 2025'], 'screenRight': ['NEYMAR', 'ON MBAPPÉ']},
  'players': [P(name='', kit=kit('#1d1f26', '#1d1f26', '#1d1f26'), sx=0.5, scale=0.95, headset=True, label='NEYMAR', labelDelay=0.4, **NEY)],
  'card': [{'type': 'flytext', 'text': 'JEALOUS', 'at': 'jealous', 'lag': -0.15, 'y': 1640, 'size': 150, 'color': '#7ee081', 'endScale': 0.85}]})

# 9 how it ended: Messi and Neymar walk away (2023), Mbappé stands alone, then he walks too (Madrid, 2024)
B.append({'kicker': 'How it ended', 'headline': 'Messi, Neymar: [2023]. Mbappé: [2024].', 'cut': True, 'transition': 'whip', 'scene': PARC, 'accent': TEAL, 'lights': 0.65, 'hype': False,
  'camFrom': {'pos': [0, 2.1, -3.8], 'tgt': [0, 1.2, 8]}, 'camera': {'pos': [0, 2.4, -3.1], 'tgt': [0, 1.2, 8]}, 'move': 6, 'moveEase': 'linear',
  'players': [P(name='MESSI', num=30, kit=PSG, x=-0.9, z=1.5, path=[[-0.9, 1.5], [-5.5, 13]], pathT=[0, 4.5], pathAt='Messi and Neymar', pathLag=0.3,
                label='MESSI · 2023', labelAt='Messi and Neymar', **MES),
              P(name='NEYMAR JR', num=10, kit=PSG, x=0.9, z=1.5, path=[[0.9, 1.5], [5.5, 13]], pathT=[0, 4.5], pathAt='Messi and Neymar', pathLag=0.45,
                label='NEYMAR · 2023', labelAt='Neymar left', **NEY),
              P(name='MBAPPÉ', num=7, kit=PSG, x=0, z=0.2, path=[[0, 0.2], [0.4, 12]], pathT=[0, 4.0], pathAt='Mbappé went', pathLag=0.2,
                label='MBAPPÉ · 2024 · MADRID', labelAt='Mbappé went', **MBA)]})

# 10 the question (comment trigger): Neymar and Mbappé face the camera under the spotlights, Messi between them a step back; the poll sticker
B.append({'kicker': 'You decide', 'headline': 'Who was [wrong]?', 'cut': True, 'transition': 'shatter', 'shatterPoint': [540, 1000], 'scene': {'type': 'stage'}, 'accent': GOLD, 'zoomFrom': 1.0, 'zoom': 1.07,
  'players': [P(name='NEYMAR JR', num=10, kit=PSG, front=True, sx=0.25, sy=1270, scale=0.95, label='NEYMAR', labelAt='Neymar', **NEY),
              P(name='MESSI', num=30, kit=PSG, front=True, sx=0.5, sy=1200, scale=0.9, label='MESSI', labelAt="Messi's arrival", **MES),
              P(name='MBAPPÉ', num=7, kit=PSG, front=True, sx=0.75, sy=1270, scale=0.95, label='MBAPPÉ', labelAt='Mbappé', **MBA)],
  'card': [{'type': 'poll', 'y': 1530, 'w': 720, 'at': 'who was wrong', 'lag': -0.1, 'question': 'Who was wrong?',
            'options': [{'label': 'Neymar', 'color': '#2a56c6', 'fill': 0.02}, {'label': 'Mbappé', 'color': '#d6283b', 'fill': 0.02}, {'label': "Messi's arrival", 'color': '#f1c453', 'fill': 0.02}]}]})

save(F, B, VO, 'Neymar v Mbappé: then Messi arrived', accent=TEAL, hook='rivalry')
