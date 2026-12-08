# Ronaldo's 1,000th goal: the simulation plan (fixed before running, 3 Dec 2026)

**Question:** in which of Al Nassr's scheduled games does Cristiano Ronaldo score his 1,000th career goal, and how likely is each?

**Count now (3 Dec 2026):** 987 (ESPN's goal tracker, after the penalty v Al Sadd on 24 Nov; the Saudi Pro League's site said 985 after the Al Kholood hat-trick on 29 Oct;
no goal at Al Hazem on 28 Nov per ESPN's feed). One of them is disputed: on 23 Oct at Al Faisaly, ESPN's match data gives the goal to Andrei Girotto as an own goal,
while the Saudi league's count includes it as Ronaldo's 982nd. So there are two targets: **13 more goals (987 count)** and **14 more (986 without it)**.

**Games:** the 26 Al Nassr games ESPN has scheduled (`data/fixtures.json`): 21 Saudi Pro League (4 Dec 2026 to 28 May 2027), 4 AFC Champions League Elite league-stage games,
1 King's Cup round of 16. Knockout games that are not scheduled yet (Champions League, King's Cup quarter-finals on) and Portugal games (none scheduled) are left out, and the video says so.

**Model (all inputs from ESPN, `data/games.json`, `ksa_table.json`, `acl_table.json`):**
- Ronaldo's scoring rate = his club goals per appearance in calendar 2026 (Saudi league, Champions League Two, Champions League Elite, King's Cup), the disputed goal excluded.
- Opponent factor = the opponent's goals conceded per game this season, shrunk toward the competition's average with 5 games of the average, divided by that average
  (Saudi league table for league and King's Cup games; the Champions League Elite table for Champions League games).
- Chance he plays = his appearances / the team's games in that competition since his first game of 2026/27 (21 Aug), with a +1/+2 (Laplace) prior; the King's Cup uses the Champions League rate.
- Goals in a game he plays ~ Poisson(rate x opponent factor). No home factor, no fatigue, no injuries beyond what the chance-to-play already holds.

**Runs:** 10,000 simulated runs through the 26 games in date order, **seed 1000** (numpy default_rng). Both targets read from the same runs.
**Output (`data/sim.json`):** for each game the chance the 1,000th goal comes in it, the chance it comes within the 26 games, the most likely game and its chance, the median game,
and the same for the 986 count (how far the date moves).

**Update, 8 Dec 2026 (written before re-running):** Ronaldo scored against Al Qadsiah on 4 Dec (1–0, 61', ESPN's feed), so the count is **988** and the video was not yet posted.
The run is repeated on ESPN's data as of 8 Dec: the same model, the same **seed 1000**, the games still scheduled (25 if nothing else changed), and the targets become
**12 more goals (988 count)** and **13 more (987 without the disputed goal)**. Every line of the script is re-checked against the new run.

**Update, 8 Dec 2026, 18:10 UTC (written before re-running):** Al-Gharafa 1–3 Al Nassr (AFC Champions League Elite, 8 Dec): Ronaldo started and did not score (ESPN's feed: own goal, Félix, Al Ghamdi).
The count stays **988**. The run is repeated on ESPN's data as of this evening: the same model, the same **seed 1000**, the games still scheduled (24 if nothing else changed: 20 Saudi league,
3 Champions League Elite, 1 King's Cup), the same targets (**12 more goals, 988 count; 13 more, 987 count**). His scoring rate and chance to play now include the Al-Gharafa game. Every line of the script is re-checked against the new run.

**What the 8 Dec run says (seed 1000, 24 games, `data/sim.json`):** 988 count: 80% (0.7985) within the 24 games; the most likely game is **22 Apr 2027, Al Nassr v Al Faisaly (909 runs in 10,000)**,
then 29 Apr at Al Kholood (905: four runs behind, so the two are level within the noise; the video says "just behind, by four runs in 10,000"), then 6 May v Al Hazem (740).
987 count (without the disputed goal): 71% (0.7094), most likely 29 Apr at Al Kholood (876). Scoring rate 0.69 club goals a game in 2026 (27 in 39), chance of playing a league game 93%.
**Changed in the script:** the leakiest defence is now **Al Riyadh** (32 conceded in 13, 2.46 a game; Al Kholood 2.07 is second), so the Al Kholood line no longer says "leakiest";
the stack in beat 5 names Al Riyadh. 2026 goals: 31 (the disputed one included). The video holds until **Al Nassr v Al Shabab on 12 Dec**: post before then, or re-run after it.
