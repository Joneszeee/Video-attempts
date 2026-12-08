# Ronaldo is 12 goals from 1,000. We simulated when it happens: YouTube Shorts post

Rules (CLAUDE.md step 5; check with `python3 engine/posts.py videos/ronaldo-1000`): titles under 60 characters with the hook and "Ronaldo" in the first 40,
no hashtags in the title; 3 hashtags at the end of the description; tags lead with names and common misspellings.
Sources: ESPN's match data for every Al Nassr and Portugal game of 2026 and the 24 scheduled Al Nassr games (`data/fetch.py`: `games.json`, `fixtures.json`, the league tables);
the count of 988 is ESPN's goal tracker: 987 after the penalty v Al Sadd on 24 Nov 2026, then his goal v Al Qadsiah on 4 Dec, none at Al-Gharafa on 8 Dec (the Saudi Pro League's site had 985 after the Al Kholood hat-trick on 29 Oct, which matches);
the disputed goal (23 Oct 2026, Al Faisaly 1–3 Al Nassr, 49') is "Andrei Girotto (Al Faisaly) Own Goal" in ESPN's match data and Ronaldo's 982nd in the goal counts.
The simulation: `plan.md` (fixed before running), `data/sim.py`, 10,000 runs, seed 1000 → `data/sim.json`. Every number on screen is asserted in `gen.py`.
Re-check before posting: the count (did he score v Al Shabab on 12 Dec, or later?), and the fixture dates.

## Title (pick one; option 1 recommended)
```
Ronaldo's 1,000th Goal: We Simulated the Exact Game
```
```
Ronaldo Is 12 Goals From 1,000. When Does It Happen?
```
```
Ronaldo's 1,000 Goals: Is One of Them an Own Goal?
```

## Description
```
Ronaldo is 12 goals from 1,000. We simulated exactly when it happens 🐐 Cristiano Ronaldo has 988 career goals: Sporting 5, Manchester United 145, Real Madrid 450, Juventus 101, Al Nassr 141 and Portugal 146. In 2026, the year he turned 41, he scored 31.

We played Al Nassr's 24 scheduled games (20 Saudi Pro League, 3 AFC Champions League Elite, 1 King's Cup) 10,000 times, using his scoring rate this year, the chance he plays, and how many goals each opponent concedes. Knockout games that aren't drawn yet are left out.

But one goal is disputed: at Al Faisaly on 23 October, ESPN's match data calls it an own goal by Andrei Girotto. Without it he needs 13, and his chance of reaching 1,000 in those 24 games drops from 80% to 71%.

The most likely game in our simulation: 22 April 2027, at home to Al Faisaly. Yes, them again (about one in eleven). Just behind, by four runs in 10,000: Al Kholood away on 29 April, six months to the day after his hat-trick against them.

When does Ronaldo hit 1,000? Guess the game in the comments 👇

Follow for more football stories in under a minute.

#Ronaldo #AlNassr #Shorts
```

## Tags
```
ronaldo, cristiano ronaldo, cr7, ronaldo 1000 goals, ronaldo 1000, ronaldo 1000th goal, renaldo, ronoldo, cristiano, ronaldo goals, al nassr, al nasr, alnassr, ronaldo al nassr, ronaldo goal count, ronaldo 988 goals, ronaldo own goal, ronaldo disputed goal, al faisaly, al kholood, ronaldo hat trick, saudi pro league, ronaldo simulation, when will ronaldo score 1000, ronaldo record, ronaldo siu, ronaldo 41, ronaldo 2027, football simulation, ronaldo stats, cr7 goals, cr 7
```

## Pinned comment
```
Our simulation says 22 April v Al Faisaly, four runs ahead of Al Kholood away. Should the Al Faisaly own goal count, and which game do YOU think is goal 1,000? 👇
```
