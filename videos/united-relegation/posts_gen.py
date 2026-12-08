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
assert 0.5 < p < 0.6 and PCT == 56, p                         # the hook says "56 percent" (gen.py asserts it against vo.txt)
LINE, EXP, PTS, LEFT = SA['median_17th'], round(UT['exp_final_pts']), UT['pts_now'], UT['games_left']
PPG, NEED = round(PTS / 14, 2), round((LINE - PTS) / LEFT, 2)
WIN, DRAW, LOSS = (round(NX['p_down_if_' + k] * 100) for k in ('win', 'draw', 'loss'))
assert NX['opp'] == 'Crystal Palace' and not NX['at_home']
dw = [t for t in S['down_with'] if t != 'Manchester United']
NAME = {'Crystal Palace': 'Crystal Palace', 'Ipswich Town': 'Ipswich', 'Sunderland': 'Sunderland', 'Coventry City': 'Coventry', 'Fulham': 'Fulham'}
others = ', '.join(f"{NAME.get(t, t)} {round(S['down_with'][t] * 100)}%" for t in dw[:4])

yt = f"""# Man United finally won. They still go down in 56% of seasons we simulated: YouTube Shorts post

Rules (CLAUDE.md step 5; check with `python3 engine/posts.py videos/united-relegation`): titles under 60 characters with the hook and "Man United" in the first 40,
no hashtags in the title; 3 hashtags at the end of the description; tags lead with names and common misspellings.
Written by `posts_gen.py` from `data/sim.json` (plan.md, seed {S['seed']}, {S['runs']:,} runs, {S['results']} results, {S['fixtures_left']} fixtures left; re-run 8 Dec after the 3–1 win over Coventry).
Sources: ESPN's results, fixtures and table (`data/fetch.py`); the Chapman record is ESPN's match report of Newcastle 2–1 Man United; Carrick's sacking (12 Nov 2026): Al Jazeera, The National, Sky.
Post before Saturday 12 Dec (the next Premier League games) and certainly before Crystal Palace v Man United on Sunday 13 Dec.

## Title (pick one; option 1 recommended)
```
Man United Finally Won. They Still Go Down 56% of the Time
```
```
Man United Beat Coventry. Our Sim Still Says Relegated
```
```
Are Man United Going Down? We Simulated It 10,000x
```

## Description
```
Man United finally won, and they still go down in {PCT}% of the 10,000 seasons we simulated. Manchester United are 19th on {PTS} points after 14 games: two wins, with eleven winless games in between. Carrick was sacked in November and Pochettino lost his first three; ESPN says the last United manager to start like that was John Chapman, in 1921. Then they beat Coventry 3–1.

Our model only knows this season's results (every Premier League game of 2026/27, all weighted the same). It doesn't know about the new manager. We played the {LEFT} games left 10,000 times. Their most likely finish: still 19th. The safety line is about {LINE} points (17th place in the middle run); the model expects {EXP}. So far they've taken {PPG:.2f} points a game; to reach {LINE} they need {NEED:.2f}.

Next: Crystal Palace away, bottom of the league. Win and it falls to {WIN}%, draw and it's {DRAW}%, lose and it's {LOSS}%. Most often down with them: {others}.

Are Manchester United going down? Yes or no in the comments 👇

Follow for more football stories in under a minute.

#ManUnited #Pochettino #Shorts
```

## Tags
```
man united, manchester united, man utd, man u, manchester untied, man unted, manchster united, pochettino, pocchetino, pochetino, mauricio pochettino, man united relegation, man united relegated, are man united going down, man united going down, premier league relegation, relegation battle, premier league table, man united 19th, man united vs coventry, palace vs man united, john chapman 1921, old trafford, premier league simulation, football simulation, relegation odds
```

## Pinned comment
```
{PCT}% in our simulation, even after the Coventry win, but the model doesn't know about Pochettino. Are United going down? Yes or no 👇
```
"""

tk = f"""Man United finally won, and they still go down in {PCT}% of the seasons we simulated 😳 19th on {PTS} points after 14 games. We played the {LEFT} games left 10,000 times: they need about {LINE} points, the model expects {EXP}. Are United going down? Yes or no 👇 #manutd #manchesterunited #premierleague #pochettino #footballtiktok"""

ig = f"""Man United finally won. They still go down in {PCT}% of the seasons we simulated 😳

Manchester United beat Coventry 3–1, their first win in twelve, but they are still 19th on {PTS} points after 14 games. Pochettino lost his first three after Carrick was sacked in November; ESPN says the last United manager to start like that was John Chapman, in 1921. We played the {LEFT} games left 10,000 times on this season's form (the model doesn't know about the new manager). Most likely finish: still 19th. They need about {LINE} points to stay up, and the model expects {EXP}. Next is Crystal Palace away, bottom of the league: win and it falls to {WIN}%, lose and it's {LOSS}%.

Are Manchester United going down? Yes or no in the comments 👇
Send this to a United fan who thinks one win fixes everything 🔴

Follow @theo6k for more football stories in under a minute.

#manutd #manchesterunited #premierleague #pochettino #football"""

so = f"""# Man United finally won. They still go down in 56% of seasons we simulated: TikTok and Instagram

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
