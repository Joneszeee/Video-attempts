# Man United relegation: the simulation plan (fixed before running, 3 Dec 2026)

**Question:** how often do Manchester United go down, and how many points do they need to stay up?

**Data (ESPN's public JSON, `data/fetch.py`):** every Premier League result of 2026/27 so far (`results.json`), every fixture still to play (`fixtures.json`, with dates),
and ESPN's table (`table.json`). The official run uses the results up to and including Tottenham v Fulham on 3 Dec 2026 (the last game of matchweek 13),
so every club has played 13 and 25 are left (250 fixtures).

**Model (season form only, the user's choice):**
- Each club gets an attack and a defence rating, fitted on this season's real results only (all 130 games weighted equally), with a home-advantage term:
  home goals ~ Poisson(exp(c + home + attack[home] − defence[away])), away goals ~ Poisson(exp(c + attack[away] − defence[home])).
  Fitted by maximum likelihood with a small ridge (λ = 2, as in the City series' `fit.py`) so a 13-game sample does not overreact.
- The model does not know about the new manager: Pochettino's three games are in the data like any others. Said on screen.
- No injuries, transfers, fatigue or form swings; the ratings stay fixed for the rest of the season.

**Simulation:** 10,000 seasons, **seed 1878** (Newton Heath's founding year), `data/sim.py` → `data/sim.json`. Each run plays all 250 remaining fixtures,
then sorts the table by points, goal difference, goals scored (Premier League rules), then at random. Relegated = 18th, 19th or 20th.

**Outputs:**
- P(United relegated) and United's finishing-position distribution (the Plinko bins).
- United's final points distribution, and the expected points from the 25 games left.
- The safety line: the median points total of the 17th-placed club across the runs, and the points United need from their 25 games to reach it.
- P(United stay up | they reach N points) for a few N, to say what "enough" means.
- The clubs most often relegated with them (for the description, not required on screen).
- P(United relegated) split by their simulated result in the next game (Man United v Coventry City, 5 Dec 2026): after a win, a draw and a defeat (added before the official run).

**Dev runs** (checking the code) use seed 7 only; the numbers in the video come from seed 1878.

**Update, 5 Dec 2026, 14:16 UTC (written before Man United v Coventry kicks off at 15:00 UTC):** the video's line 8 ("Win, and it falls to 59 percent. Lose, and it's 76.") is only true
before this game. If the video is posted after it, the run is repeated with that result added (131 results, 249 fixtures, 24 United games left), with the same model and the same
**seed 1878**, and line 8 reports the result and the new figure instead of the win/lose split. Every other line is re-checked against the new run before the final.

**Update, 8 Dec 2026 (before re-running):** United beat Coventry 3–1 on 5 Dec, and the other nine games of matchweek 14 have been played too, so the repeat run uses every result
up to 8 Dec (140 results, 240 fixtures, 24 United games left) rather than only United's game, so the table on screen is today's. Same model, same **seed 1878**. The script is rewritten
around the new numbers (the hook, the form, Pochettino's first win, the next game), and every line is asserted against the new run.
