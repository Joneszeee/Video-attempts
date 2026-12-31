# Research: Man City in League Two, Part 10 (built 31 Dec 2026)

**Everything about the season is simulated** (`videos/city-league-two/data/`): the results, tables and positions are `ep10.json` (seed 2040 continued from Part 9, fixed in `plan.md` before running), scorers and minutes `squad10.json` (seed 2044),
odds `odds10.json` (seed 9, 10,000 runs). `gen.py` asserts every number the voice says. The SIM tag is on every shot.

**Real facts used**
- The January poll: Rice 46%, Szoboszlai 35%, Gross 19%, 46 votes (the user's screenshot, 31 Dec 2026).
- The ratings come from each player's own real numbers this season (ESPN to 30 Dec 2026, `fetch_p10.py` → `p10_games.json`), by Part 9's rule, on Part 8's (Championship) scale, capped at 99.
- The candidates (`facts10.py`): Gabriel Magalhães (Arsenal, 18 starts, 80), Bart Verbruggen (Brighton, 18 starts, 74), Keane Lewis-Potter (Brentford, 18 starts, 87).
- "Four seasons ago, they were in League Two": season 1 of the series was League Two (Part 1), this is season 5.

**What the final day needed** (before kick-off: Arsenal 70, +41; City 68, +25; Brentford 68, +14; United 17th on 41): a City win makes 71, so Arsenal had to lose (a draw also gives 71, with a far better goal difference). A United win makes 44, which nobody below could reach.

**Drawn, not simulated:** how each goal looked, who scored Arsenal's and Brentford's goals (never named), the players' reactions. The trophy is our own plain cup, not the real one.

**Hooks written** (picked the first): "Man City can win the Premier League today. But they need Man United to win." / "Man United are down. And Man City nearly won the league." / "You signed Rice from Arsenal. Arsenal beat you to the title."
