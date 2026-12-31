# Series idea: what if Man City were relegated to League Two?

City drop to League Two. They keep only Erling Haaland (he stays loyal) plus their academy players in the current first team and the under-21s.
Everyone else goes. They get a League Two budget and buy real League Two players. We follow their journey, one season per episode.

## Agreed with the user (19 Nov 2026)
- **Squad:** Haaland + current first-team academy graduates + the current under-21s (underdog story). Fact-check the exact list before building.
- **Simulation:** each season run 10,000 times for the odds (title, promotion, play-offs), then one "official" season played once and followed
  like a Football Manager save (form, injuries, play-offs). Ratings scaled to League Two with real data; keep the SIMULATION HUD on screen throughout.
- **Signings:** viewers vote. The pilot's opening signings are picked realistically by us (real League Two players, League Two budget);
  each episode ends with "Who should City sign?" and the comments decide the next window.
- **Length:** pilot first (episode 1 as a standalone video), then judge performance.
  **ASK THE USER AGAIN before making Part 2** (series length: stop at promotion to the Premier League, keep going, or end it). The user asked for this reminder.

## Notes
- Every episode opens with a 3-second recap for new viewers ("Season 2: City are in League One, Haaland's on 41 goals").
- Reuse the Bruno simulation kit (simhud, simrun, odds, glitch); build a small League Two ground (low stands, terraces) and the backlog's league-table climb.
- Hook angle candidates: the 115 charges link; "Haaland in League Two"; "City's kids v League Two".

## Episode 2 signing vote (from comments)
- Tim Iroegbunam: 4 votes (leading, per the user, 19 Nov 2026)
- Tom Fellows 1, James Gibbons 1, Dennis Seimen 1, Mo Salah 1 (joke)
- Before building ep. 2: check Iroegbunam's current club and realistic fee/wages v a League One budget (could be a plot point).
- Also fix: name label sat under the LEAGUE TWO stamp in ep. 1 frame 1 (keep labels clear of stamps in the engine).

## Episode 2 decisions (user, 19 Nov 2026)
- Series length: decide episode by episode (ask again after ep. 2).
- Signing: Tim Iroegbunam (won the comment vote). Ignore the budget: no fee shown, just signed.
- Show the voters' real usernames on screen; the user will send screenshots of all the Iroegbunam votes (YouTube + TikTok). Use exactly those names.
- Squad: same as ep. 1 + Iroegbunam; the kids improve a little (typical young-player development).
- Covers League One matchdays 1–23 and stops at the January window.
- Mid-season vote: the sim shows City's weak spot, and fans pick from 3 real shortlisted players aimed at fixing it (open suggestions also welcome).
- Hook: "You picked him": a shirt flips to IROEGBUNAM over the voters' comments.

## Part 2 (videos/city-league-one) done, 19 Nov 2026
- League One matchdays 1–23; City 12th at halfway; posts all say "Part 2" (user).
- Part 3 vote (January window): Kelland Watts, Omar Sowunmi or Dennis Seimen. Count the comments before building Part 3.
- Before Part 3: ask the user again how long the series should run (they chose "decide episode by episode").
- Sound: Freesound blocks requests from the cloud environment (403); the user may upload CC0 sounds instead (kick, net, whistle, roars, groans,
  ambience, terrace chant, slide skid) for the real-SFX upgrade.
- TikTok uses a poll for the Part 3 vote (user); combine poll + YouTube/Instagram comments into one tally.

## Part 3 decisions (user, 21 Nov 2026)
- Vote result: the TikTok poll ended **Watts 50%, Sowunmi 33%, Seimen 17%** (6 votes); the user called it: **Kelland Watts signs** in January.
- Series length: still **episode by episode** (asked again before Part 3, as requested).
- Scope: **finish the season**: League One matchdays 24–46, plus the play-offs if City get there; end on a summer-window vote.
- On screen: the poll result as bars (Watts 50 / Sowunmi 33 / Seimen 17), then his shirt flip. No usernames (the poll is anonymous).
- Model: Watts rated at Cambridge United's real League One level, replacing one of the League Two centre-backs; second half played from Part 2's
  exact matchday-23 table with a new seed fixed before running (`data/sim_l1b.py`, `data/ep3.json`).

## Part 3 (videos/city-part-3) done, 21 Nov 2026
- League One matchdays 24–46 + play-offs: City 12th → 4th, beat Stockport 4–0 on aggregate, lost the final 2–0 to Bradford at Wembley. **They stay in
  League One** (season 3 would be League One again). Haaland 29 league goals; City scored 93 (most), conceded 74.
- Next vote (summer window, a keeper): **José Sá (Wolves), Gavin Bazunu (Bolton, ex-City academy), Jon McCracken (Bradford)**. User wanted two
  well-known Championship names, "pretty decent, not too good". Count the TikTok poll + YouTube/Instagram comments before any Part 4.
- Series length: still episode by episode. Ask the user before starting Part 4.

## Keeper vote (summer window): comments seen so far (22 Nov 2026; the TikTok poll total itself is not visible to me)
Options: José Sá (Wolves), Gavin Bazunu (Bolton, ex-City academy), Jon McCracken (Bradford).
- Poll votes (shown by the "Voted" tag): Stan Cooper → McCracken; Keigan Thompson → Sá; Thatfootballfan → Sá, UNCONFIRMED (their comment "Sá as who is going to keep Bradford up?" suggests they think the vote is for Bradford; the user replied to clarify it is for who City sign; count it once they confirm).
- Comment votes: Will ("Super Jon") → McCracken; LD → "John McCracken"; Bwfcmurphy ("Gavin bazunu is sick") → Bazunu.
- Unknown: LS posted only a photo of Bradford's keeper; the "Voted" tag (if any) was hidden behind the reply bar. Not counted until seen.
- Count the poll + YouTube + Instagram comments together before any Part 4, and ask the user about the series length first.
- Rule: only count a vote when the "Voted" tag or the words are visible; never infer a vote from a photo.

## Keeper vote result and Part 4 go-ahead (user, 23 Nov 2026)
- The TikTok poll (left open 7 days by accident; 645 votes after one day): **Jon McCracken 43%, José Sá 33%, Gavin Bazunu 24%**. The user called it:
  **City sign Bradford's keeper, Jon McCracken.** The academy players keep getting better. Part 4 = **the first half of the next League One season (matchdays 1–23)**.
- Series length: still episode by episode (the go-ahead for Part 4 is the answer to the reminder).
- Decisions I made (flag if wrong): the league changes as in the real EFL (3 up, 4 down in League One; 3 down from the Championship, 4 up from League Two),
  using today's real tables as the stand-ins (see research.md, episode 4); McCracken rated at Bradford's real League One level; the seed (2029) was fixed before running.
- January vote (Part 5): **a midfielder** (the model's weakest slot): Kalvin Phillips (Sheffield United), James Ward-Prowse (Southampton), Oliver Norwood (Stockport).
  Count the TikTok poll + YouTube/Instagram comments before building Part 5, and ask about the series length first.

## Part 4 (videos/city-part-4) built, 23 Nov 2026
- League One 2028/29, matchdays 1–23, McCracken in goal: City **4th at halfway** (38 pts, W10 D8 L5), **best defence (22 conceded) and best goal difference (+21)**, Haaland 13, 5 points off the top (MK Dons 43);
  the model expected 46 points. Pre-season odds with McCracken 94% promoted / 75% champions (86% / 60% without him); halfway 88% / 57%.
- Five key matches: Stevenage 0–1 (day one), Burnley 1–2 (Haaland twice), Luton 3–4 (seven goals), Stockport 3–1 (revenge for last year's 3–4), Derby 9–1.
- Preview (SFX only) and the ElevenLabs script were sent; the user's voice (P5.mp3, one file) was aligned and the **final was built and sent on 23 Nov 2026** (62.9 s, -14 LUFS, check clean);
  thumbnail and posts (`videos/city-part-4/thumbnail.jpg`, `youtube.md`, `social.md`; `posts.py` passes) were given with it.
- January vote (open): a midfielder: Kalvin Phillips (Sheffield United), James Ward-Prowse (Southampton), Oliver Norwood (Stockport). **Ask the user about the series length before Part 5**
  (the second half of season 3 + play-offs; replay the first half exactly from seed 2029, then fix a new seed).

## Squad update video (between Parts 4 and 5), 23 Nov 2026
- User idea (with the January poll still open for ~18 h): "go through the team with FIFA-style cards, show their rating and their stats since the beginning of the simulation and this season". Built as `videos/city-squad-update`
  (ratings from the model, stats allocated with a fixed seed; see research.md, "Squad update"). The ending was changed at the user's request: no poll on this video, it sends viewers to Part 4's poll. Preview, ElevenLabs script, thumbnail and posts delivered; the user's voice (Squad_.mp3) arrived on 24 Nov 2026 and the final (58.8 s) was built and sent.

## Part 5 (second half of season 3): seed fixed before running (24 Nov 2026)
- Second-half seed **2031** (Part 4's first half 2029, the squad stats 2030), written here before anything is run. `data/sim_l5.py` replays the first half and asserts the matchday-23 table against `ep4.json`,
  then plays matchdays 24–46 and the play-offs with the January signings: the poll winner in the second holding-midfield slot and the comment-vote loan player (6 months = the whole second half),
  each rated at his real club's level (`data/l5model.py`). Waiting for the user's poll result and the loan player's name.

## Part 5: what was run (25 Nov 2026)
- The poll ended: Ward-Prowse 47%, Norwood 30%, Phillips 23% (785 votes) → **Ward-Prowse** (Southampton) signs. The comment vote: "Make them sign Jack Moylan from Cardiff" reached 19 of the 30 likes, so **Moylan** (Cardiff City)
  comes on a **6-month loan** (left wing, replacing T. Samba). `data/p5_run.py` ran the second half with seed 2031 (fixed above, before running): City 1st, 82 points, 97 goals, 51 against, Haaland 35 league goals, promoted as champions
  (title clinched at matchday 45). Series length: decided episode by episode (user's answer, 25 Nov 2026); the ending lets the result decide: City went up, so the step-up vote is for the Championship (right wing is the weakest slot).
- Squad cards for the two signings: simulated stats since joining (matchdays 24–46) are shared out after the fact by `data/squad5.py` with seed **2032**, written here before running it.

## Part 5 addendum: who else went up (25 Nov 2026, after a viewer's comment)
- A viewer asked "who else went up?" Part 5 did not say. The official run (seed 2031) only played the play-offs when City were in 3rd–6th, so with City champions the other promotion places were never decided:
  MK Dons (2nd, 78 points) go up automatically; the third place goes to the play-offs among 3rd–6th (Stockport 77, Luton 76, Reading 74, Stevenage 74).
- The play-offs among those four are played now with seed **2033**, written here before anything is run (`data/p5_promotion.py`: same two-leg semi-finals (3rd v 6th, 4th v 5th) and one-match final as `sim_l5.py`).
  The bottom four (Huddersfield, Walsall, Exeter, Wimbledon) go down. This result is now part of the series (it feeds Part 6's league membership).
- **Standing rule (user, 25 Nov 2026): a season-ending episode always says and shows who else went up (and who went down)**, the play-off winner included, so every season sim must play the play-offs for the other clubs too.
- **Result (seed 2033):** semi-finals Stockport 4–2 Stevenage on aggregate (2–1 home, 2–1 away) and Reading 4–2 Luton (Luton 1–0 at home, Reading 4–1 at home); final Stockport 2–1 Reading.
  **Promoted: Manchester City (champions, 82), MK Dons (2nd, 78, automatic) and Stockport County (play-off winners).** Relegated: Huddersfield Town (21st), Walsall (22nd), Exeter City (23rd), Wimbledon (24th). `data/ep5_promotion.json`.

## Part 5 comments and the right-wing poll (26 Nov 2026, 10 h after posting)
- TikTok: 2,414 views, 101 likes, 30 comments. The right-wing poll (Bowen / Cozier-Duberry / Tanner) was open with 14 h left: 354 votes, Cozier-Duberry 42%, Tanner 6% (Bowen's bar was cut off in the screenshot, so about 52% if there
  are only three options; **ask for the closing screenshot**).
- Comments worth acting on: "keep moylan" (a vote to keep him), "tyler dibling" (a write-in: ESPN has him at **Everton, Premier League**, age 20, 4 appearances (3 as a sub), 0 goals and 0 assists, so he is not in the Championship / League One
  pool the candidates come from), "what game is this" (new viewers think it is a video game: for Part 6 consider a "football simulation" tag in the opening kicker; not applied yet, ask the user).

## Right-wing poll closed (26 Nov 2026, the user's closing screenshot)
- "Who should we sign next!": **Bowen 54%, Cozier-Duberry 41%, Tanner 5%, 616 votes, poll ended** (TikTok, about a day after Part 5). **Jarrod Bowen (West Ham United) signs for the Championship season (Part 6).**
  Real numbers to refresh before use (ESPN, last fetched 25 Nov 2026, `right_wing.json` / `p5_real.json`): 17 starts, 7 goals, 7 assists.
- Still open for Part 6: whether City keep Moylan (his six-month loan ends with the season; the comments said "keep moylan"), how much of season 4 the episode covers (the user decides episode by episode), and the
  "football simulation" tag for the opening kicker (new viewers ask "what game is this").

## Part 6 (season 4, Championship 2029/30: the summer and the first five matchdays): decisions and seeds, fixed before running (27 Nov 2026)
- User's answers: **just the summer and the first few games** (a short opener: Bowen arrives, the new league, then a cliffhanger); **Moylan is kept on a permanent deal** (left wing; Samba stays on the bench); the opening kicker says
  **"a football simulation"** (new viewers keep asking "what game is this").
- The league (stand-ins are today's real tables, Part 4's convention; `data/c6model.py` -> `citymodel_c6.json`): the real Championship positions 4-21 stay (Birmingham, West Brom, Southampton, QPR, Swansea, Sheffield United, Portsmouth, Norwich, Blackburn,
  West Ham, Wrexham, Charlton, Bristol City, Cardiff, Millwall, Bolton, Watford, Lincoln); the real top three (Middlesbrough, Stoke, Wolves) are the clubs that went up to the Premier League; the real bottom three (Preston, Burnley, Derby) are already in League One (Part 4);
  **the real Premier League bottom three today come down: Sunderland, Manchester United (19th), Crystal Palace**; Man City, MK Dons and Stockport County come up from League One (Part 5 + the play-offs, seed 2033). 18 + 3 + 3 = 24.
  Ratings: Championship clubs from the Championship's real results (as in Part 4); the three relegated clubs from the Premier League's real results (`fetch_pl.py`, `espn_pl.json`, this season 1.0 / last season 0.5) moved onto the Championship scale with the 295 real
  Premier League v Championship cup ties (`gap_pl.py`); MK Dons and Stockport from their League One ratings with Part 4's Championship v League One bridge. City's own PL-level tier comes from City's 19 real cup ties v Championship clubs blended with the PL average (the same blend as l1model.py).
- City's XI = Part 5's second half with the fans' picks: **Jarrod Bowen on the right wing (West Ham's Championship level)** and **Jack Moylan on the left (Cardiff's Championship level, permanent)**, Ward-Prowse at Southampton's level; the kids' third year of growth (0.20 compounds to 0.488).
  Real numbers (ESPN, 27 Nov 2026, `p6_real.json`): Bowen age 29, 17 starts, 7 goals, 7 assists; Moylan 17 starts, 10 goals, 3 assists; Ward-Prowse 15 apps, 1 goal, 1 assist.
- Odds: 10,000 seasons from the empty table, four versions of the XI on the same seeds (neither fan pick / Moylan only / Bowen only / both), seed 7 as in Part 4. Promotion = top two or the play-off winner (3rd-6th).
- **Official run: seed 2034** (the fixture list is `fixtures(2034)`: the club order is shuffled with 2034 + 1 = 2035, as sim_l4.py does), **matchdays 1-5 only**, played once (N = 5 fixed before looking at any result). Haaland and Foden are available 90% / 85% of games, Haaland takes 38% of City's goals when he plays (as in every season).
- **Scorers: seed 2036** (written here before running; 2035 is already the fixture shuffle): each City goal in the five games goes to a slot in proportion to the model's attack weights (Haaland's own goals are the sim's), 67% of goals carry an assist, exactly as `squad5.py` did it; no score changes. Fix the names only after this is run.


## Part 6: what was run (27 Nov 2026)
- `data/sim_c6.py` (odds: 10,000 seasons from the empty table, seed 7, four versions of City's XI on the same seeds; official run seed **2034**, matchdays 1-5 only) wrote `ep6.json`. **Odds before a ball is kicked:** promotion 32% with neither fan pick, 39% Moylan only, 47% Bowen only,
  **55% with both** (+23); title 1% / 2% / 3% / 5%. Title odds with both: **Man United 86%**, Sunderland 6%, Man City 5%, Crystal Palace 2%; promotion: United 99%, Sunderland 58%, City 55%, Palace 37%, Southampton 24%, West Ham 15%.
- **Official run, matchdays 1-5:** City 1-0 Cardiff (H), Norwich 0-2 City, Portsmouth 1-1 City, City 1-0 Southampton, City 2-0 Birmingham: **W W D W W, 13 points, 7 scored, 1 against (the fewest), 4 clean sheets, 2nd** (8th, 3rd, 3rd, 3rd, 2nd after each matchday), Haaland 3 goals.
  After five games: West Brom 1st (13, GD +12), City 2nd (13, +6), **Man United 3rd (12, 18 scored the most, 5 against; W W W W L, their first defeat at Portsmouth)**, Sunderland 4th (10). Odds after five games: promotion 68% (title 8%, automatic places 52%).
- **Next fixture (the cliffhanger): matchday 7 at Old Trafford, Man United v Man City** (matchday 6 is QPR v City); the return is matchday 30 at the Etihad. Matchdays 6 onwards have not been run; seed 2034 continues from the same stream when they are.
- **Scorers, seed 2036** (`data/squad6.py`, run once): Haaland 3 (MD1, MD2, MD5), Bowen 2 (MD4 Southampton, MD5 Birmingham) with 2 assists (both goals at Norwich), Moylan 1 (MD2 Norwich), Ward-Prowse 1 (MD3 Portsmouth); Foden 1 assist, O'Reilly 1 assist.
  Ratings on the Championship scale (60 = an average Championship player in the slot): Haaland 87, Foden 79, Lewis 76, O'Reilly 76, Bowen 72, Iroegbunam 71, Ward-Prowse 65, Moylan 65, McCracken 63, Watts 55, Scarr 54. **Weakest slots: the centre-backs** (an average Premier League player would add
  +0.18 / +0.16 goals a game of goal difference at CB2 / CB1, then Moylan's wing +0.13): the next vote (Part 7) would be a centre-back.
- Built `videos/city-part-6` (11 beats, about 62 s; the new `divisions` card shows who came down and who went up). Man United's relegation is the series' stand-in rule (today's real bottom three) and is said so on screen. **Ask the user the length of Part 7 before building it.**
- **Part 6 final built (27 Nov 2026):** the user's ElevenLabs read (`P6.mp3`, one file, 61.7 s) was aligned against the Kokoro reference (`align_vo.py`: all 11 lines found at the pauses) and mixed with the SFX: 60.2 s, 60 fps, -14.1 LUFS, check clean (0 layout issues, 0 shots under 2 s, 0 still moments).
  Re-checked the same day before the final: the real Premier League bottom three (Sunderland 18th, Man United 19th, Crystal Palace 20th) and Bowen's (17 starts, 7 goals, 7 assists) and Moylan's (17 starts, 10 goals, 3 assists) numbers were unchanged. Posts: `youtube.md`, `social.md` (also in `SOCIAL.md`); `posts.py` says all rules met.

## Part 7 (season 4: matchdays 6-23, the Old Trafford derby and the run to halfway): decisions and seeds, fixed before running (30 Nov 2026)
- User's answers: **the derby + the run to Christmas = matchday 23 (halfway, then the January window, as Part 4)**; about **60-70 s**; the hook is **the derby poll that tied**: "What will the result be! (Man United vs Man City)"
  ended **City win 48%, draw 4%, City lose 48%, 29 votes** (TikTok, the user's screenshot, 30 Nov 2026).
- The ending: a **centre-back poll** (the model's weakest slots, Part 6: +0.18 / +0.16 at CB2 / CB1) for the January window, plus a **like-pledge for a keeper** from a viewer comment the user shared, credited with its public handle (user said yes):
  @PAFCTom: "we need a better keeper than McCracken but he's been carrying us, if we wanna get promoted we have to get a new keeper, keep McCracken for cup games, we could sign someone like pierce Charles (if he is still at the club), we just need a young GK like him".
  Pierce Charles is at QPR in ESPN's cached roster (age 21, 16 appearances); refresh before use. McCracken would stay for cup games (no effect on the league sim).
- **Official run: the same seed-2034 stream continues.** `data/sim_c7.py` replays matchdays 1-5 exactly as `sim_c6.py` drew them and asserts every result, the log and the MD5 table against `ep6.json`, then plays matchdays 6-23 (N = 23 fixed here). Same XI as Part 6 (no signings before January),
  same model (`citymodel_c6.json`, not refitted: the league is fixed for the season). Snapshots after every matchday for the `climb` card.
- **Scorers, minutes and assists: seed 2037** (`data/squad7.py`; 2035 = the fixture shuffle, 2036 = Part 6's scorers). City's goals in matchdays 6-23: the same method as `squad6.py` (Haaland's goals are the sim's own; the rest by the model's attack weights; 67% carry an assist).
  The derby alone also gets minutes: each goal (both sides) a minute drawn uniformly from 1-90 on the same stream, sorted, and which side scored each goal in that order shuffled; United's goals (if any) go to United's real Premier League scorers this season in proportion to their real league goals (ESPN), on the same stream.
  All of it is said on screen as simulated.
- **Odds after matchday 23: seed 9** (Part 6's after-odds seed), 10,000 runs of matchdays 24-46 + the play-offs (promotion = top two or the play-off winner), City with: the current XI; each centre-back candidate at CB2 (Scarr's slot) at his real club's Championship level; Pierce Charles in goal at QPR's level; and each candidate + Charles.
  The play-offs for the other clubs are already played in every run (the standing rule matters at the season's end, not here).
- (30 Nov 2026, after `sim_c7.py`, before `squad7.py`) Draw order on seed 2037, so the stream is fully defined: City's goals matchday by matchday (6-23) exactly as `squad6.py` does it; then the derby's minutes (one uniform 1-90 per goal, sorted);
  then the side order (shuffled); then United's scorers, one draw per United goal, weighted by ESPN's real Premier League goals this season (`p7_real.json`: Fernandes 4, Mbeumo 4, Dorgu, Tielemans, Cunha, Zirkzee, Šeško 1 each).
  The derby result itself (sim_c7.py, seed 2034): **Man United 2-0 Man City, Haaland and Foden both unavailable** (the sim's own availability draws).

## Part 7: what was run (30 Nov 2026)
- `data/sim_c7.py` (seed 2034 stream; matchdays 1-5 reproduce `ep6.json` exactly) -> `ep7.json`: MD6 QPR 1-1 (no Haaland), **MD7 Man United 2-0 Man City (Haaland and Foden both out)**, MD8 Swansea 3-0, MD9 Palace 1-1, MD10 Watford 1-3 L, MD11 Lincoln 5-1 (Haaland 4),
  MD12 MK Dons 1-3 L, MD13 West Ham 2-1, MD14 Stockport 0-0, MD15 Sunderland 2-1, MD16 West Brom 0-0, MD17 Millwall 1-0, MD18 Bristol City 3-0, MD19 Wrexham 3-0, MD20 Sheffield United 2-1, MD21 Blackburn 2-0, MD22 Bolton 1-1, MD23 Charlton 3-1.
  **Halfway: Man United 1st 49, Man City 2nd 48 (W14 D6 L3, 38-17, 11 clean sheets, unbeaten in 11), Portsmouth 3rd 45.** Haaland 14 league goals in 18 games.
- `data/squad7.py` (seed 2037): derby goals **Zirkzee 76', Zirkzee 76'** (two uniform minute draws landed on the same minute; kept). Season totals MD1-23: Haaland 14 G 4 A, Bowen 6 G 7 A, O'Reilly 5 G, Foden 4 G 5 A, Moylan 3, Ward-Prowse 3.
- `data/odds_c7.py` (seed 9) -> `odds7.json`: from the MD23 table **City 90% promoted, 10% champions (United 90%)**; with a centre-back at CB2: Mavropanos 93.2% (title 13%), Doyle 93.1% (13%), Stephens 94.4% (15%). Pierce Charles at QPR's level: 89.4% (a slight downgrade: McCracken is rated at Bradford's level).
- User (30 Nov 2026): **drop the keeper this time** (no pledge; @PAFCTom's comment is not used in Part 7). **Centre-back poll: Mavropanos, Doyle, Stephens.**
- Real numbers (ESPN, 30 Nov 2026, `p7_real.json` + rosters): **Konstantinos Mavropanos** (West Ham, 28) 16 starts, **7 league goals** (6 headers; ESPN key events; FotMob's 5 was a 7 Nov snapshot, before his goals on 21 and 28 Nov); **Callum Doyle** (Wrexham, 23) 17 starts, 2 goals,
  came through Man City's academy, sold to Wrexham in Aug 2025 (ESPN: about £7.5m, with a buyback option for City); **Jack Stephens** (Southampton, 29) 12 starts at centre-back, 9 goals conceded in those games (the fewest per game of the shortlist), the model's best pick.
- (2 Dec 2026, after the preview) User: "the Doyle bit is so rushed, the Mavropanos is slightly too long (celebrating)". Doyle gets his own line with a second fact, **"And City kept a buyback clause."** (ESPN, Aug 2025: about £7.5m to Wrexham with a buyback option for City
  and a sell-on share), and Stephens moves to his own line; the Mavropanos header now lands on his name and cuts on "seven league goals" to his card and the count. 14 lines.
- **Part 7 final built (2 Dec 2026):** the user's ElevenLabs read (one file, 63.6 s) aligned against the Kokoro reference (all 14 lines found), sped up 1.08x: 61.9 s, 60 fps, -14.1 LUFS, check clean. The real numbers were re-fetched before the final (no new Championship games since 29 Nov; the three
  centre-backs unchanged). To fit the faster read, the weak-spot board holds into "So you pick one for January" and whips to the Mavropanos header on his name. **Next: get the centre-back poll result; ask the length of Part 8 first.**

## Part 8 (season 4: matchdays 24-46, the January signings, the Etihad derby, the finish): decisions and seeds, fixed before running (8 Dec 2026)
- The centre-back poll ended **Mavropanos 50%, Callum Doyle 50%, Jack Stephens 0%, 6 votes** (a 3-3 tie; the user's screenshot, 8 Dec 2026). User's answers: **sign both**; Part 8 = **the rest of the season, matchdays 24-46, about 75-90 s**:
  the January signings, the return derby at the Etihad (matchday 30), the run-in, the final table, and **who else went up and down** (the standing rule: the play-offs are always played and shown, with the `fates` tiles).
- City's XI from matchday 24 (January): **Mavropanos at CB2 (Scarr's slot) at West Ham's Championship level, Doyle at CB1 (Watts's slot) at Wrexham's level** (odds_c7.py's rule: each at his real club's level); everything else as Part 7
  (Scarr and Watts to the bench; no league effect). Same model (`citymodel_c6.json`, not refitted mid-season).
- **Official run: the same seed-2034 stream continues.** `data/sim_c8.py` replays matchdays 1-23 exactly as `sim_c7.py` drew them and asserts every result, the log and the MD23 table against `ep7.json`, then plays matchdays 24-46 (N = 46: the whole season)
  with the new XI, then **the play-offs on the same stream straight after matchday 46**, with Part 5's rules (`p5_promotion.py`): two-leg semi-finals 3rd v 6th and 4th v 5th (first leg at the higher-placed club, as in the model's `finish()`),
  level on aggregate = a coin flip (shown as "on penalties"), then a one-match final (`play(w1, w2)`). City play in them if they finish 3rd-6th. Promoted: 1st, 2nd and the play-off winner; relegated: 22nd-24th. Snapshots after every matchday for the `climb` card.
- **Odds: seed 9, 10,000 runs** (Part 7's after-odds seed): from the MD23 table with both centre-backs (what the model gave City the moment they signed), and from the table after matchday 30 (after the derby), both by `odds_c8.py`, run after `sim_c8.py`.
- **Scorers, minutes and assists: seed 2038** (`data/squad8.py`; 2034 = the season, 2035 = the fixture shuffle, 2036/2037 = Parts 6/7's scorers). Draw order: City's goals matchday by matchday (24-46), the same method as `squad7.py` (Haaland's goals are the sim's own; the rest by the
  model's attack weights, 67% carry an assist), with Doyle and Mavropanos in the CB slots from matchday 24; then the Etihad derby's minutes (one uniform 1-90 per goal, sorted), the side order (shuffled) and United's scorers (one draw per United goal, weighted by
  their real Premier League goals this season, refreshed from ESPN on the run date by `data/fetch_p8.py` -> `p8_real.json`). Ratings for the new XI by `squad6.py`'s rule (60 + 80 x goals per game added v an average Championship player in the slot).
- If the video needs any other detail that is not in the sim (for example a minute in another game), it gets **seed 2039**, written here before it is drawn. Everything simulated is said on screen as simulated.

## Part 8: what was run (8 Dec 2026)
- `data/sim_c8.py` (seed 2034 stream; matchdays 1-23 reproduce `ep7.json` exactly) -> `ep8.json`. City's model from matchday 24 with both centre-backs: 2.285 for, 1.050 against per game v an average Championship side (2.244 / 1.161 before).
  MD24 Cardiff 6-1 (A), MD25 Norwich 2-0, MD26 Portsmouth 5-0, MD27 Southampton 2-2 (A), MD28 Birmingham 3-1 (A), MD29 QPR 2-2, **MD30 Man City 3-2 Man United (Etihad): City go top**, MD31 Swansea 5-1 (A), MD32 Palace 2-0 (A, no Haaland),
  MD33 Watford 3-2, MD34 Lincoln 6-1, MD35 MK Dons 2-1 (A), MD36 West Ham 1-4 L (A, no Foden), MD37 Stockport 4-0, MD38 Sunderland 3-2, MD39 West Brom 1-2 L (A), MD40 Millwall 1-0 (A), MD41 Bristol City 1-2 L, MD42 Wrexham 3-0,
  MD43 Sheffield United 2-1 (A), MD44 Blackburn 0-0 (A), **MD45 Bolton 4-1: champions with a game to spare** (99 v United's 94), MD46 Charlton 3-0.
  **Final table: Man City 1st, 102 points (W31 D9 L6, 102-42); Man United 2nd 97 (121 scored); Sunderland 3rd 87, Southampton 4th 83, Portsmouth 5th 76, West Ham 6th 75.** City 1st from matchday 30 to 46. Haaland 31 league goals, 19 clean sheets.
  **Play-offs (same stream): West Ham beat Sunderland 6-1 on aggregate (3-1, 3-0), Southampton beat Portsmouth 2-1 on aggregate; final West Ham 2-2 Southampton, West Ham on penalties (the coin flip).**
  **Promoted: Man City, Man United, West Ham. Relegated: Bolton, Charlton, Lincoln.**
- `data/odds_c8.py` (seed 9): from the MD23 table with both centre-backs **City 95.0% promoted, 15.49% champions (United 84.2%)** (Part 7's 90.2% / 10.2% without them reproduced); after matchday 30 **City 98.4% promoted, title City 31.9%, United 67.9%**.
- `data/squad8.py` (seed 2038; real United scorers refreshed by `fetch_p8.py` -> `p8_real.json`, 8 Dec 2026): **Doyle scored twice on his debut (MD24 at Cardiff)**; the Etihad derby **Haaland 1', Haaland 3', Dorgu 42', Foden 75', Fernandes 79'**;
  Mavropanos scored in the title-clinching 4-1 v Bolton. Since joining (23 games): Doyle 2 G 4 A, Mavropanos 2 G 1 A, 8 clean sheets. Ratings: Mavropanos 61, Doyle 61 (Watts 55, Scarr 54). Season: Haaland 31 G 8 A, Bowen 16 G 15 A, Moylan 11, Foden 11.
  Real numbers (ESPN, 8 Dec 2026): Mavropanos 17 starts, 7 league goals; Doyle 18 starts, 2 goals; United's Premier League scorers Fernandes 5, Mbeumo 4, Cunha 3, Shaw, Dorgu, Tielemans, Zirkzee, Šeško 1 each.
- Built `videos/city-part-8` (15 lines, about 80 s; hook = "Man United were 84% favourites. Man City won the league": two clashing numbers, a different framing from Part 7's tied poll). The season-ending rule is met: the `fates` tiles for who went up
  (City, United, West Ham) and the `trapdoor` for who went down. **City are in the Premier League for season 5. Before Part 9: ask the user the length and whether the series goes on.**
- **The ending (user, 8 Dec 2026): a "who should City sign next" poll.** The model's biggest gap for the Premier League is Moylan's left-wing slot (`squad8.json` `upgrade_to_premier_league_average`), so the last beat rings his disc on the team sheet,
  then shows three real Premier League left wingers (ESPN, 8 Dec 2026, `data/fetch_lw.py` -> `left_wing.json`; asserted in `gen.py`): **Harvey Barnes (Newcastle, 6 G 2 A, 14 of 14 starts on the left), Morgan Rogers (Chelsea, ex-City academy, 5 G 2 A),
  Bradley Barcola (Liverpool, 1 G 4 A)**. Grealish was left out (on loan from City). The voice ends on "Follow for more." over the end screen (the new standing rule).
- **Ratings: fixed from Part 9 (user's choice, 8 Dec 2026).** Viewers may say Mavropanos and Doyle (61) look low. Part 8 keeps the 61s: both were rated on their *club's* team strength (West Ham's defence is 23rd of 30 in the model), not their own numbers,
  although Doyle concedes 1.17 per start (24th of 62 Championship centre-backs, average 1.38) and Mavropanos has 7 league goals (the most of any Championship centre-back; next best 3). **Part 9 rates every player on his own numbers**
  (a centre-back's goals and the goals conceded with him on the pitch, per start, against his league's average) and opens a beat explaining it ("rated on their clubs, not themselves"; only the user raised it, so no "you said").

## Part 9 (season 5: Premier League 2030/31, matchdays 1-19): decisions and seeds, fixed before running (10 Dec 2026)
- The left-winger poll closed **Rogers 68%, Barnes 17%, Barcola 15%, 89 votes** (the user's screenshot, 10 Dec 2026): **Morgan Rogers (Chelsea) signs** in the summer and plays left wing from matchday 1; Moylan goes to the bench.
  User's answers (10 Dec 2026): **the series goes on; Part 9 = the first half of the season, matchdays 1-19 (to Christmas), 65-80 s.**
- **The league** (`data/p9model.py` -> `citymodel_p9.json`; stand-ins are today's real tables, the series' convention): City, Manchester United and West Ham (up in Part 8); the 16 clubs in today's real Premier League
  other than the two Manchester clubs, Sunderland and Crystal Palace (all four are in our sim's Championship); and **Wolves**, one of the three clubs our sim sent up a year earlier (Part 6's stand-ins) and the real
  Championship leaders today, as the one that stayed up (Middlesbrough and Stoke went back down: a stand-in choice, not simulated). Ratings: the Premier League's real results (this season 1.0 from `p9_games.json`, last season 0.5
  from `espn_pl.json`; the same ridge Poisson fit) for the 16 and United; West Ham and Wolves from the Championship's real results (refitted the same way) moved onto the Premier League scale with the Premier League v Championship cup ties (`gap_pl.json`, Part 6's bridge).
- **Ratings on each player's own numbers (the user's fix from Part 8, 8 Dec 2026).** Real numbers: every league game this season in the Premier League, Championship and League One (`data/fetch_p9.py` -> `p9_games.json`, ESPN, 10 Dec 2026).
  Attack = his goals + assists per start against the league average for the positions he actually started in; defence = the goals his team let in per game when he started, against his league's average per team-game.
  Both are his counts plus **5 starts' worth of his club's level** (the old rule), so a small sample (Lewis 1 start, Iroegbunam 4) mostly keeps the old rating. Then moved onto the Premier League scale with the bridges used since Part 4
  (League One -> Championship `gap_ch.json`, Championship -> Premier League `gap_pl.json`). Team strength from the XI by the same slot weights as every part (`l4model.team`); the kids who stand in for Haaland and Foden are in their fifth year (growth 0.20 a year -> 0.672).
  Cards: 60 + 80 x goals per game added against an average player in the slot, on the Premier League scale (60 = an average Premier League player), and like for like with Part 8 on the Championship scale (60 = an average Championship player).
- **Official run: seed 2040** (`season.py` / `parts.py` PARTS[9]; the fixture list is drawn from seed 2041 as always), **matchdays 1-19**, City's model `rogers` (`citymodel_p9.json` models) from matchday 1; Haaland and Foden available in 90% / 85% of games and Haaland's
  share of City's goals 0.38 when he plays (unchanged since Part 4). No play-offs; the top 4 = the Champions League places; the bottom 3 go down.
- **Odds: 10,000 runs each.** Pre-season (from matchday 1) on **seed 7** (Part 6's pre-season seed), with Rogers and with Moylan instead (what the fans' pick changes); after matchday 19 on **seed 9** (the after-odds seed since Part 7).
- **Scorers, assists and minutes: seed 2042** (`data/squad9.py`; same method as squad7/8: Haaland's goals are the sim's own, the rest by the model's attack weights, 67% carry an assist). Then, if a Manchester derby falls in matchdays 1-19,
  its minutes (one uniform 1-90 per goal, sorted), the side order (shuffled) and United's scorers (one draw per United goal, weighted by their real Premier League goals this season from `p9_games.json`).
- Any other detail the video needs that is not in the sim gets **seed 2043**, written here before it is drawn. Everything simulated is said on screen as simulated.
- **Fix before anything was shown (10 Dec 2026): the position groups.** ESPN names formation slots, and in a 4-2-3-1 its "LM"/"RM" are the two central midfielders (Rice, Tonali, Kamara and Tyler Adams are all listed there),
  with the wide attackers as "AM-L"/"AM-R". The first run grouped every LM/RM as a wide player, so Ward-Prowse (LM/RM at Southampton) was judged against wingers' goal output and the winger averages were diluted.
  Now a team's LM/RM count as central midfielders when the same team starts an AM-L or AM-R, and as wide players otherwise. The model was rebuilt and **the season re-run on the same seed (2040)**, with the same odds and scorer seeds.
  For the record, the first run (discarded): City lost at Old Trafford on matchday 1, were 20th after matchday 3, 1st after matchday 11 and 5th on 32 points after matchday 19; pre-season top four 28.9% with Rogers, 32.8% with Moylan.

### Part 9 result (official run, seed 2040; built 10 Dec 2026)
- Matchday 1: United 1–0 City at Old Trafford (Haaland out; Matheus Cunha 46', squad9 seed 2042). Matchday 2: City 1–6 Arsenal. **20th after matchday 3**, 13th after matchday 1.
- Matchdays 4–11: W6 D2 L0; **4th after matchday 11** (City 1–0 Spurs, Haaland). Matchdays 12–19: defeats to Liverpool, Bournemouth, Chelsea and Brentford.
- **Halfway: 6th on 30 (W9 D3 L7, 32–26)**; Bournemouth 38, Arsenal 37, Liverpool 34, Brentford 34, Everton 31. Man United 18th on 16; Leeds 19th, Ipswich 20th.
- Odds (10,000 runs): pre-season top four 25% with Rogers, 30% with Moylan (seed 7); after matchday 19 City top four 22%, United relegated 28% (seed 9).
- City's scorers: Haaland 12 goals + 3 assists, Bowen 5 + 3, Rogers 4 + 7, Foden 4 + 3, Mavropanos 2 + 1.
- The model's weakest slot after matchday 19 is Ward-Prowse's (central midfield); the January poll is the model's top three for it from the real Premier League (8+ starts, not at the real Man City; `facts9.json`):
  Pascal Gross (Brighton), Declan Rice (Arsenal), Dominik Szoboszlai (Liverpool). **Part 10 = matchdays 20–38: ask the user the length first, then continue seed 2040.**

## Part 10 (season 5: Premier League 2030/31, matchdays 20-38): decisions and seeds, fixed before running (31 Dec 2026)
- The January midfield poll closed **Rice 46%, Szoboszlai 35%, Gross 19%, 46 votes** (the user's screenshot, 31 Dec 2026): **Declan Rice (Arsenal) signs** and plays in Ward-Prowse's slot from matchday 20; Ward-Prowse goes to the bench.
  User's words: "Make part 10 with new style optimise rendering times": the real 3D look of `videos/raphinha-messi`. Length asked twice; the user sent the poll without one, so it is the 60-70 s suggested to them.
- **Known before the run from the fixture list alone** (the second half mirrors the first): matchday 20 is Man City v Man United at the Etihad, matchday 21 is Arsenal v Man City at Arsenal's ground (Rice's old club).
- **City's players are re-rated on their own real numbers up to the run date** (`data/fetch_p10.py` -> `p10_games.json`, ESPN; `data/p10model.py` -> `citymodel_p10.json`), exactly Part 9's rule (`p9model.py`: goals + assists and goals conceded per start
  against the league's average for the position, plus 5 starts' worth of the club's level), kept on Part 9's scales (the league averages and bridges of `citymodel_p9.json`), so the board is like for like with Part 9's.
  Rice is rated by the same rule. The other 19 clubs keep their season-5 ratings (`citymodel_p9.json`), as in Parts 7 and 8: clubs do not move mid-season.
- **Official run: seed 2040 continued** (`parts.py` PARTS[10]; matchdays 1-19 are replayed and asserted against `ep9.json`), City's model `rice` from matchday 20. Availability and Haaland's share unchanged (90% / 85% / 0.38). Top 4 = the Champions League, bottom 3 go down, no play-offs.
- **Odds: 10,000 runs, seed 9** from the matchday-19 table, City with Rice and, for what the fans' pick changes, with Ward-Prowse kept (both with the refreshed numbers); any later odds in the video also use seed 9.
- **Scorers, assists and the minutes: seed 2044** (`data/squad10.py`, squad9.py's method, matchdays 20-38): first the season's scorers and assists, then the minutes of the derby (matchday 20) and of any other City game the video shows, in matchday order;
  United's scorers weighted by their real Premier League goals this season from `p10_games.json`, any other club's scorers are not named. Matchdays 1-19 keep squad9's scorers (seed 2042).
- Any other detail the video needs that is not in the sim gets **seed 2045**, written here before it is drawn. Everything simulated is said on screen as simulated.

### Part 10 results (run 31 Dec 2026; `season.py verify` still replays Parts 6-9 exactly)
- **Final table:** Arsenal 73 (champions), **City 69 (2nd, 71-46)**, Brentford 69, Liverpool 67 (the Champions League places), Brighton 67 ... Forest 43 (17th), **Man United 41 (18th), Ipswich 37, Wolves 32 relegated**.
- **City, matchdays 20-38:** United H 3-0 (Rice's debut; Rogers 35', Doyle 39', Iroegbunam 46'), Arsenal A 1-1 (Rogers 57', Arsenal 82'), Newcastle A 1-0, Everton H 2-0, Ipswich A 0-0, Coventry H 2-3, Villa A 0-1 (6th), then nine wins in ten
  (Wolves 5-0, West Ham 4-1, Hull 1-0, Spurs 1-0, Liverpool 1-3, Leeds 5-1, Bournemouth 3-2, Chelsea 4-1, Forest 3-1, Fulham 2-1: **1st after matchday 36**), Brentford A **0-4** (no Foden; 1', 40', 70', 78'), Brighton H 1-1.
- **Before the last day:** Arsenal 70 (+41), City 68 (+25), Brentford 68 (+14); United 17th on 41. City needed a win and an Arsenal defeat at home to United; a United win kept them up for certain. Arsenal 3-0 United, City 1-1 Brighton.
- **Odds (seed 9):** after matchday 19 the top four 51% with Rice, 25% with Ward-Prowse kept; the title 3.7% v 0.9%; after matchday 36 City 36%, Arsenal 60%; after matchday 37 City 4.5%.
- **Season numbers:** Haaland 24 goals + 6 assists, Rogers 11 + 11, Bowen 11 + 6, Rice 4 + 1 in 19 games, 13 clean sheets.
- **Ratings (Part 8's scale, cap 99), Part 9 -> 10:** McCracken 65-65, Lewis 75-75, Doyle 64-65, Mavropanos 70-73, O'Reilly 67-65, Iroegbunam 78-78, Rice NEW 90, Bowen 90-93, Foden 92-95, Rogers 85-93, Haaland 99-99 (121 uncapped); bench Ward-Prowse 61-56, Moylan 94-99 (106 uncapped).
- **The summer poll (`data/facts10.py` -> `facts10.json`):** City's three weakest places are all on 65, and for each the model's best real Premier League player (10+ starts in that position, not at the real Man City): Doyle -> Gabriel Magalhaes (Arsenal, 80),
  McCracken -> Bart Verbruggen (Brighton, 74), O'Reilly -> Keane Lewis-Potter (Brentford, 87). They play for the three clubs that stopped City. **Part 11 (if the user wants it): ask the length first.**
