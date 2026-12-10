# Research: Arsenal 2–4 Real Madrid (Champions League league phase, matchday 6, Emirates Stadium, 9 Dec 2026)

**Sources**
- ESPN's match feed (`data/fetch.py`): `summary.json` (key events, play-by-play commentary with a minute on every shot and corner, boxscore, rosters, the recap article),
  `std_ucl.json` and `std_pl.json` (both tables after the game), `sched_arsenal.json` (Arsenal's results). `gen.py` asserts every minute, score, stat and table position it uses.
- Henry's goal at the Bernabéu: UEFA's match report "Sublime Henry silences Madrid" (uefa.com, match 1102845), ESPN's match page (gameId 192141: Henry 47'),
  arsenal.com ("Arsenal beat Madrid at the Bernabéu": the first English club to win there). 21 Feb 2006, Real Madrid 0–1 Arsenal, round of 16 first leg, a solo run.
  The 2005-06 away shirt (yellow) as the one worn that night: a classicfootballshirts.co.uk listing (one source; a kit detail, not a stat).

**Facts used (all asserted in `gen.py`)**
- 2' Mbappé, right foot from the left side of the box into the top right corner (assist Diomande). ESPN recap: "after just 83 seconds".
- 4' Diomande, right foot from the centre of the box into the bottom right corner. Recap: "two minutes and 34 seconds later" (so 3:57 on the timeline).
- 13' Ødegaard, left foot from the centre of the box into the centre of the goal.
- 18' Arsenal corner; recap: "It came from a short Arsenal corner. Real won the ball back and Valverde went long in search of Mbappe."
- 19' Mbappé, left foot from the centre of the box into the bottom left corner (assist Valverde, fast break). Recap: "two sublime touches to break into the Arsenal penalty area,
  before checking back on his right foot - leaving Konsa sliding on his knees - and coolly converting with his left". Recap's first line: "one of the great Champions League goals".
- 38' Gyökeres, header from the right side of the six-yard box (Rice, cross from a corner). 45'+3' Bellingham, left foot from very close range.
- Boxscore: Arsenal 17 shots, 3 on target; Real Madrid 6 on target.
- Champions League table: Real Madrid 1st, 6 wins from 6, 18 points (recap: "secure a spot in the Round of 16", "sixth win in six"). Arsenal 9th.
- Premier League: Arsenal 1st, 31 points. Recap: "extends their winless streak to six matches"; the schedule: Newcastle 2–2, Dortmund 1–1, Man City 2–2, Brentford 1–1, Spurs 1–1, Real 2–4
  (the last win: Hull 1–0, 7 Nov).
- The Henry comparison is the recap's own ("had shades of both Thierry Henry's famous goal at the Bernabeu in 2006, and Gareth Bale's swerving sprint").

**Drawn, not exact**
- The tactics board (the short corner and the counter) is drawn from the recap's words: positions approximate (said on the board).
- The goal animations follow the commentary's zones and feet; player positions are ours.
- Mbappé's arms-folded pose is his known celebration, drawn as character; we don't claim he did it after this goal.

**Left out**
- The shot map: ESPN's play-by-play lists only 16 of Arsenal's 17 shots and 10 of Real's 11, so a map would show the wrong count.
- Konsa and Lewis-Skelly not coming out for the second half (true per the recap, but no room in 55 s).
