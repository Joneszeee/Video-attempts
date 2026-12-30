# Research: Raphinha v Messi's 50-goal league season (as of 30 Dec 2026)

**Sources**
- ESPN's match feed, La Liga (`data/fetch.py`): every Barcelona league game of 2026-27 so far (18) and of 2011-12 (38), with each goal's minute and each player's shots
  (`raphinha.json`, `messi.json`), the table (`standings.json`); Raphinha's four earlier league seasons (`data/history.py` → `history.json`).
- The simulation is ours (`data/sim.py`, 10,000 runs, seed 5026 → `odds.json`). `gen.py` asserts every number the voice says against these files.

**Facts used**
- Raphinha 2026-27: 24 goals after Barcelona's first 18 league games (he played 17), 57 shots: 2.4 shots per goal.
- Messi 2011-12: 19 goals after 18 games, 50 after 38 (31 in the last 20), 194 shots: 3.9 per goal.
- Messi went from 46 to 50 with four against Espanyol in game 37.
- 51 breaks the record, so Raphinha needs 27 more, with 20 games left.
- Next game: Espanyol away, Saturday 2 January 2027, 20:00 UTC.
- "Nobody in Spain has scored more since": the most in a La Liga season is still Messi's 50. Guinness World Records and The Analyst give 50 as the record; the closest since is Cristiano Ronaldo's 48 in 2014-15;
  Mbappé won the 2025-26 Pichichi with 25 (realmadrid.com, 23 May 2026).

**The simulation (always labelled "simulated" on screen)**
- For each of the 20 games left: he plays with this season's chance (17 of 18); his shots are random around this season's rate, more against teams who concede more; each shot goes in at one fixed rate.
- A, this season's finishing (24 of 57): beats 50 in 50.9%; the middle 90% of runs finish on 42–60.
- B, Messi's finishing in 2011-12 (50 of 194): 1.3%.
- C, his own previous four seasons (44 of 310): none of 10,000; the best run reached 46.
- Not in the model: injuries beyond the games he already missed, penalties as a separate thing, a change of role, tiredness.

**Drawn, not exact**
- The mountain: one step is one goal; the pace between games is smoothed, the totals after each game are real.
- The goal at the stadium and the four goals against Espanyol are drawn; the feed gives the count, not the pictures.

**Goes stale** after Espanyol v Barcelona (2 Jan 2027): re-run `data/fetch.py` and `data/sim.py`, and the asserts will show every line that has to change.
