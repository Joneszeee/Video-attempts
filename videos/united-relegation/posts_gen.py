"""Writes youtube.md and social.md from the official run (data/sim.json), so every number in the posts is the one in the video.
python3 videos/united-relegation/posts_gen.py  (then: python3 engine/posts.py videos/united-relegation)"""
import json
import os
import sys

F = 'videos/united-relegation/'
SIMF = F + 'data/sim.json'
if not os.path.exists(SIMF):
    print('WARNING: dev run (seed 7): NOT FOR POSTING'); SIMF = F + 'data/sim_dev.json'
S = json.load(open(SIMF)); UT, SA, NX = S['united'], S['safety'], S['next']
p = UT['p_down']; PCT = round(p * 100)
assert 0.645 <= p < 0.69, p                                  # the hook says "two of every three" (gen.py asserts the same)
LINE, EXP, PTS = SA['median_17th'], round(UT['exp_final_pts']), UT['pts_now']
PPG, NEED = round(PTS / 13, 2), round((LINE - PTS) / 25, 2)
WIN, DRAW, LOSS = (round(NX['p_down_if_' + k] * 100) for k in ('win', 'draw', 'loss'))
dw = [t for t in S['down_with'] if t != 'Manchester United']
top = dw[0]; TOPP = round(S['down_with'][top] * 100)
NAME = {'Crystal Palace': 'Crystal Palace', 'Ipswich Town': 'Ipswich', 'Sunderland': 'Sunderland', 'Coventry City': 'Coventry', 'Fulham': 'Fulham'}
others = ', '.join(f"{NAME.get(t, t)} {round(S['down_with'][t] * 100)}%" for t in dw[:4])

yt = f"""# Man United go down in 2 of 3 seasons we simulated: YouTube Shorts post

Rules (CLAUDE.md step 5; check with `python3 engine/posts.py videos/united-relegation`): titles under 60 characters with the hook and "Man United" in the first 40,
no hashtags in the title; 3 hashtags at the end of the description; tags lead with names and common misspellings.
Written by `posts_gen.py` from `data/sim.json` (the official run: plan.md, seed {S['seed']}, {S['runs']:,} runs, {S['results']} results, {S['fixtures_left']} fixtures left).
Sources: ESPN's results, fixtures and table (`data/fetch.py`); the Chapman record is ESPN's match report of Newcastle 2–1 Man United; Carrick's sacking (12 Nov 2026): Al Jazeera, The National, Sky.
Re-check before posting: has United's next game (Coventry, Sat 5 Dec) been played? If so, the "Saturday" line is out of date.

## Title (pick one; option 1 recommended)
```
Man United Go Down in 2 of 3 Seasons We Simulated
```
```
Are Man United Going Down? We Simulated It 10,000x
```
```
Man United: 19th, 8 Points. What Keeps Them Up?
```

## Description
```
Man United go down in two of every three seasons we simulated ({PCT}% of 10,000). Manchester United are 19th on {PTS} points after 13 games: one win, and none in the last eleven. Carrick was sacked in November and Pochettino has lost all three games since; ESPN says the last United manager to start like that was John Chapman, in 1921.

Our model only knows this season's results (every Premier League game of 2026/27, all weighted the same). It doesn't know about the new manager. We played the 25 games left 10,000 times. Their most likely finish: 19th. The safety line is about {LINE} points (17th place in the middle run); the model expects {EXP}. So far they've taken {PPG:.2f} points a game; to reach {LINE} they need {NEED:.2f}.

Saturday, Coventry at home: win and it falls to {WIN}%, draw and it's {DRAW}%, lose and it's {LOSS}%. Most often down with them: {others}.

Are Manchester United going down? Yes or no in the comments 👇

Follow for more football stories in under a minute.

#ManUnited #Pochettino #Shorts
```

## Tags
```
man united, manchester united, man utd, man u, manchester untied, man unted, manchster united, pochettino, pocchetino, pochetino, mauricio pochettino, man united relegation, man united relegated, are man united going down, man united going down, premier league relegation, relegation battle, premier league table, man united 19th, carrick sacked, john chapman 1921, coventry, man united vs coventry, old trafford, premier league simulation, football simulation, relegation odds
```

## Pinned comment
```
{PCT}% in our simulation, but the model doesn't know about Pochettino. Are United going down? Yes or no 👇
```
"""

tk = f"""Man United go down in 2 of 3 seasons we simulated 😳 19th on {PTS} points, one win in 13. We played the 25 games left 10,000 times: they need about {LINE} points, the model expects {EXP}. Are United going down? Yes or no 👇 #manutd #manchesterunited #premierleague #pochettino #footballtiktok"""

ig = f"""Man United go down in 2 of 3 seasons we simulated. Manchester United's relegation odds: {PCT}% 😳

Manchester United are 19th on {PTS} points after 13 games, with one win and none in the last eleven. Pochettino has lost all three games since Carrick was sacked in November; ESPN says the last United manager to start like that was John Chapman, in 1921. We played the 25 games left 10,000 times on this season's form (the model doesn't know about the new manager). Most likely finish: 19th. They need about {LINE} points to stay up, and the model expects {EXP}. Saturday's game against Coventry matters: win and it falls to {WIN}%, lose and it's {LOSS}%.

Are Manchester United going down? Yes or no in the comments 👇
Send this to a United fan who still thinks they're fine 🔴

Follow @theo6k for more football stories in under a minute.

#manutd #manchesterunited #premierleague #pochettino #football"""

so = f"""# Man United go down in 2 of 3 seasons we simulated: TikTok and Instagram

Rules (CLAUDE.md step 5): TikTok opens with the searchable phrase, 3–5 hashtags; Instagram 5 hashtags at most (Instagram's cap since Dec 2025),
hook + keywords in the first 125 characters, a question and a send prompt. Sources as in youtube.md. Written by `posts_gen.py` from `data/sim.json`.

## TikTok
```
{tk}
```

## Instagram
```
{ig}
```
"""
open(F + 'youtube.md', 'w').write(yt); open(F + 'social.md', 'w').write(so)
print('wrote youtube.md and social.md from', SIMF)
