# Theo6k reels

This repo turns a football script into a finished 9:16 animated reel in the Story Gaffer style
(see FORMAT.md). Brand: **theo6k**, shown as a **blue shirt with yellow trim and a yellow 6** next to the name (user's choice; default
`brandStyle: "shirt"`, also on the end screen). Other styles exist (`classic`, `pill`, `ball`, `scoreboard`, `marker`; see `videos/_mock-brand`). Accent `#3FE0C5` (teal) for stadium videos, `#E9B949` (gold)
for theatre-stage videos (awards, "greatest ever", debates).

Two looks:
- **stadium**: 3D stadium with camera moves. Best for match and season stories. Demo: `videos/leicester`.
- **stage**: theatre with red curtains, gold balconies and a spotlight on each player. Best for awards, comparisons and "who's the best" stories. Demo: `videos/modric`.

## When the user asks for video ideas
Give **10 ideas: 7 from recent news and 3 evergreen** (user preference). For the 7, search widely first: this week's results, records,
awards, transfers, controversies and articles across the major leagues and international football. Pick the stories that are most video-worthy for
virality: surprise, conflict, a record, a big name, and a clear hook number. For each idea give the hook line, the story in one line, the
visuals (which tools or backlog items), and what still needs fact-checking. End with your top pick and why, and list the sources.

## Series in progress
- **Man City in League Two** (`videos/city-league-two/plan.md`): Parts 1–5 are built (`videos/city-league-two` = the pilot, `city-league-one` = Part 2, `city-part-3`, `city-part-4`, `city-part-5`, plus the squad update `city-squad-update`).
  The user decides the length **episode by episode: ask again before every new part** (they asked for this reminder). Part 5 = the second half of season 3 (matchdays 24–46) with the poll winner
  (Ward-Prowse) and the comment-vote loan (Moylan, 6 months, left wing for Samba): City finished 1st on 82 points and went up as champions (no play-offs). The season-3 sim is `data/sim_l4.py` (first half, seed 2029)
  and `data/sim_l5.py` + `data/p5_run.py` (second half, seed 2031; it replays the first half and asserts the matchday-23 table against `ep4.json`); the new signings' ratings and simulated stats since joining are
  `data/squad5.py` (seed 2032). **Part 6 = season 4 in the Championship, the summer and the first five matchdays (built 27 Nov 2026, `videos/city-part-6`)**: the user's answers: just the summer and the first few games (a short opener), Moylan kept on a permanent deal (left wing), and
  "a football simulation" in the opening kicker. The right-wing poll closed on 26 Nov 2026 (Bowen 54%, Cozier-Duberry 41%, Tanner 5%, 616 votes), so **Jarrod Bowen (West Ham) signs**. League for 2029/30 = `data/c6model.py` (`citymodel_c6.json`): the real Championship
  positions 4–21 stay, the real Premier League bottom three today come down (**Sunderland, Man United (19th), Crystal Palace**: stand-ins, said on screen), City, MK Dons and Stockport come up; the relegated clubs are rated from the Premier League's real results (`fetch_pl.py`, `espn_pl.json`)
  and moved onto the Championship scale with 295 real Premier League v Championship cup ties (`gap_pl.py`); Bowen and Moylan are rated at West Ham's and Cardiff's Championship level. `data/sim_c6.py` (odds from four XIs, seed 7; official run **seed 2034, matchdays 1–5 only**, fixed in plan.md
  before running) and `data/squad6.py` (scorers **seed 2036**, ratings, the weak-spot analysis) wrote `ep6.json` and `squad6.json`. Result: City W W D W W, 2nd on 13 points (Haaland 3, Bowen 2 goals + 2 assists), United 3rd on 12 with 18 goals; promotion odds 32% with neither fan pick, 55% with both;
  title odds United 86%, City 5%. The cliffhanger is **matchday 7 at Old Trafford** (the fixture list is `fixtures(2034)`; the return is matchday 30). **Part 7 (if the user wants it): ask the length first**; the model's weakest slots are the centre-backs (Scarr 54, Watts 55), so the next vote would be a centre-back (squad6.json `upgrade_to_premier_league_average`).
  **Part 7 = matchdays 6–23 (the Old Trafford derby and the run to halfway; built 30 Nov 2026, `videos/city-part-7`)**: user's answers: derby + run to Christmas = matchday 23, ~60–70 s, the hook is their derby poll that tied (City win 48%, draw 4%, City lose 48%, 29 votes).
  `data/sim_c7.py` continues seed 2034 (replays MD1–5 and asserts them against `ep6.json`) → `ep7.json`; `data/squad7.py` (seed 2037: scorers, the derby's minutes, United's scorers by their real PL goals) → `squad7.json`; `data/odds_c7.py` (seed 9) → `odds7.json`; real numbers `data/fetch_p7.py` → `p7_real.json`.
  Result: QPR 1–1 (no Haaland, City top), **United 2–0 City (Haaland and Foden out; Zirkzee 76', 76')**, City drop to 6th after MD12, then 11 unbeaten: **halfway 2nd on 48, United 49**; City 90% promoted, United 90% title. The ending is a **centre-back poll for January: Mavropanos (West Ham), Callum Doyle (Wrexham, ex-City academy), Jack Stephens (Southampton, the model's pick)**.
  The user dropped the keeper idea this time (a viewer, @PAFCTom, asked for Pierce Charles of QPR; the model rates him slightly below McCracken: 89.4% v 90.2%). **Part 8 = matchdays 24–46, the rest of season 4 (built 8 Dec 2026, `videos/city-part-8`)**: the centre-back poll tied (Mavropanos 50%, Doyle 50%, Stephens 0%, 6 votes) and the user chose **sign both**
  (Doyle and Mavropanos replace Scarr and Watts), ~75–90 s. `data/sim_c8.py` (continues seed 2034, asserts MD1–23 against `ep7.json`, plays the play-offs) → `ep8.json`; `data/odds_c8.py` (seed 9) → `odds8.json`;
  `data/squad8.py` (seed 2038) → `squad8.json`; real numbers `data/fetch_p8.py` → `p8_real.json`. Result: **City champions on 102 (W31 D9 L6), clinched at home to Bolton on matchday 45 (4–1)**, City 3–2 United at the Etihad on MD30
  (City top from then on; the model still gave United 68%), Haaland 31 league goals; **United 2nd on 97; West Ham up through the play-offs (2–2 v Southampton, won on penalties); Bolton, Charlton and Lincoln down.**
  **City are in the Premier League for season 5. Before Part 9: ask the user the length and whether the series goes on.**
  Part 8 ends on a **left-winger poll: Harvey Barnes (Newcastle), Morgan Rogers (Chelsea, ex-City academy), Bradley Barcola (Liverpool)** (Moylan's slot is the model's biggest gap; real numbers `data/fetch_lw.py` → `left_wing.json`).
  **Part 9 rates players on their own numbers** (user, 8 Dec 2026: Mavropanos and Doyle at 61 looked low; Part 8 rated them on their club's strength): a centre-back's goals and goals conceded with him per start against his league's average, and a beat shows the re-rated cards answering the comments.
  Real right-sided players were found from ESPN match reports (`data/fetch_wing.py`, `right_wing.json`); `data/fetch_p6.py` refreshes the real numbers (`p6_real.json`).
  **Standing rule (user, 25 Nov 2026, after a viewer's comment "who else went up?"): every season-ending episode says and shows who else went up (and who went down)**: the automatic places and the play-off winner,
  even when City win the title, so the sim must always play the play-offs for the other clubs (Part 5's official run did not; they were played afterwards with seed 2033, `data/p5_promotion.py`: MK Dons 2nd and Stockport
  County through the play-offs went up with City; Huddersfield, Walsall, Exeter and Wimbledon went down). Show it with the `fates` tiles (PROMOTED / RELEGATED flipping on each name).

## When the user sends a script (or a story)
1. Create `videos/<slug>/spec.json` (format below) and `videos/<slug>/vo.txt`.
   - One beat per sentence or short pair of sentences in the script. A good target is around 60–70s (about 11 beats, about 130 words of VO).
     The user found a 1:46 cut dragged, so keep every beat earning its place. Let the story set the exact length.
   - Varying scenes keeps it interesting (the user didn't want one look for the whole video). Move between stadium, stage and studio as the
     story moves, using `"cut": true` and new `players` on a scene change. Example: `videos/messi-91`.
   - If they sent a story rather than a script, write the script first using PROMPT.md's rules.
   - Never invent stats. List anything you are not certain of and ask before rendering.
2. Render a preview with `python3 build.py videos/<slug>/spec.json --stills 1,5,9,...`, look at the stills, and fix layout problems
   (cards covering players, text overflow). Then run the full preview with `python3 build.py videos/<slug>/spec.json`.
   **Faster workflow (user asked for the most efficient process, Nov 2026):**
   - **Drafts:** `python3 build.py videos/<slug>/spec.json --vo videos/<slug>/out/vo.wav --mute-vo --draft` renders at 30fps, half size, in 2 parallel
     chunks (a 65 s video in about 1.5 min instead of 10–15), then runs **`engine/check.py` automatically**. Iterate on drafts; only the version you
     send the user is a full render (60fps, also split into 2 parallel chunks: about 2x faster than before; `--jobs` changes the split).
   - **The check** (`python3 engine/check.py videos/<slug> --video <mp4>`) writes `out/check.txt` and `out/check_sheet.jpg` (a frame every 2 s):
     text cut off at an edge (on the stage, behind the drapes), text overlapping (stamp v label, label v label, or piled up inside one card), any card within 10 px of the headline,
     shots under 2 s, and still moments. Issues must last 1 s to count. Fix everything it lists before sending a preview; then look at the sheet once.
   - **One section only:** `--range a,b` re-renders just that stretch (with the real voice, when the user wants to see a fix first).
   - **Shared building blocks:** new videos' `gen.py` use `engine/lib.py` (`P`, `kit`, `stadium`/`small`, `goal()` shooter clip, `clean_tackle()`,
     `bug()`, `hud()`, `stamp()`, `big()`, `start()`/`save()`, `tags_count()`, `freekick()` wall + curling ball, `foul_from_behind()` chase-and-slide). Fix a building block there, not per video.
   **Same-day match video (a game that just finished; example `videos/pochettino-debut`, built in one session):**
   - **Data first, from ESPN's JSON** (reachable from the container; Sky, Yahoo, NBC and most news sites are not): `site.api.espn.com/apis/site/v2/sports/soccer/<league>/summary?event=<id>`
     (keyEvents, play-by-play `commentary` with a minute on every shot, `boxscore`, `rosters`, the recap `article` with context and the managers' names),
     `/teams/<id>/schedule?season=2026` and `apis/v2/sports/soccer/<league>/standings`. Write `videos/<slug>/data/fetch.py` to pull them, and make `gen.py`
     **assert every minute, score and stat it uses**, so a wrong number stops the build. The user's screenshots (xG, momentum) are extra sources: name them in research.md.
   - Check names against the feed (Liverpool's manager was Iraola, not Slot). Never use a claim only one search snippet makes (an Opta "first" could not be confirmed, so it stayed out).
   - **Referee decisions (user: "facts with attribution"; example `videos/united-sporting`):** say only what ESPN's recap article and play-by-play say, as "ESPN says" or "per ESPN match report" on screen; never name the referee ("the referee");
     never give our own verdict (the viewers decide, in the poll at the end); assert the recap's and the commentary's phrases in `gen.py` (`art('blown his whistle early', ...)`, `has("82'", 'VAR Decision: No Goal')`). The article is `summary.json` → `article.story`.
     A contested claim is credited aloud, not only on screen ("ESPN says Suárez nudged him", "ESPN says too early"); a ruling is worded as a ruling ("VAR rules it out for a foul by Dorgu", never "Dorgu fouled him").
   - **Table claims ("dropped two places", "climbed to 4th"):** when a matchday is spread over several days, rebuild the table at kick-off (reverse the matchday's results, then put the earlier days' games back) before saying a place was gained or lost
     in this game: Man United were already 19th at kick-off (Tuesday's results), so "took a point and dropped two places" was wrong and the line became "took a point. Nineteenth". `gen.py` asserts the rank at the start of the matchday, at kick-off and now.
   - Order of work: facts and asserts → 3 hooks → script (vo.txt + vo_elevenlabs.md) → Kokoro reference → draft + check (fix, repeat) → stills of the key frames at full size → full preview.
     While the 60fps preview renders, write the thumbnail and the three posts (`engine/posts.py` must pass), so the final is one command once the voice arrives.
3. Voiceover: either the user uploads their own (e.g. ElevenLabs, best quality), or generate it here with Kokoro
   (local, free; default voice `bm_george`, British male):
   ```
   pip install kokoro-onnx soundfile        # once per session; the user approved this
   # model files (about 350 MB) from github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0 into $KOKORO_DIR:
   #   kokoro-v1.0.onnx, voices-v1.0.bin
   python3 engine/tts.py videos/<slug>/vo.txt videos/<slug>/out/vo.wav
   ```
   `tts.py` turns years into words, fixes names via its `PRONOUNCE` table (add any name the voice gets wrong), puts a short gap
   between beats (`--gap 0.45`) and writes `vo.wav.beats.json` with exact line starts, which `build.py` uses for the sync.
   Other voices: `--voice bm_fable|am_michael|am_fenrir`, or blends like `bm_george:0.7+bm_fable:0.3`.
   **The user records on Eleven v4.** v4 audio tags: one emotion tag per sentence or segment (not "[proud, building]"), optional delivery tags
   such as `[slowly]` mid-line, and punctuation for pacing (… to hang, full stops for beats). ElevenLabs has no separate field for delivery notes,
   so build the notes into the text itself and keep the words identical to `vo.txt` so the sync still works.
   **Kokoro sounds flat and robotic (user feedback), so use it only for previews.** For finals, prefer ElevenLabs (v4 now): write
   `videos/<slug>/vo_elevenlabs.md` with an [emotion] tag and a delivery note per line (example: `videos/messi-91/vo_elevenlabs.md`).
   The user uploads one clip per line (`01.mp3` …), and `build.py --vo <folder>` trims and joins them and syncs exactly.
   **If they upload one single file** (ElevenLabs pauses inside lines too, so pause detection is unreliable), align it against the
   Kokoro read of the same script: `python3 engine/tts.py vo.txt out/vo.wav` (reference), then
   `python3 engine/align_vo.py <their file> out/vo.wav`. This writes `<their file>.beats.json` (MFCC + DTW, snapped to pauses),
   which `build.py --vo <their file>` uses automatically.
   **Never send the user a video with an AI voice of ours (user instruction).** They voice every script themselves in ElevenLabs.
   Deliver `vo_elevenlabs.md` plus a preview with **SFX only**: `build.py --vo out/vo.wav --mute-vo` uses the Kokoro read just for
   timing (and as the alignment reference later) and leaves it out of the mix.
4. When their voiceover arrives, run `python3 build.py videos/<slug>/spec.json --vo <voice file> --out videos/<slug>/out/<slug>_final.mp4`
   to sync the beats to the voice, mix it with the SFX (normalised to -14 LUFS for Instagram) and send the final MP4.
   **The voice must sit clearly on top (user: SFX drowned it out).** `build.py` levels the voice to -16 LUFS, puts the SFX 12 dB under it
   (`SFX_UNDER`) and ducks them further while the voice speaks. To fix only the mix without re-rendering, add `--audio-only`.

5. **With every final, give the YouTube post** (also saved as `videos/<slug>/youtube.md`) **and the TikTok + Instagram captions** (`videos/<slug>/social.md`,
   added to `SOCIAL.md`), every piece in its own code block so it can be copied in one tap. Re-check any fact that may have changed (a table, a
   player's stats) before the final, then run **`python3 engine/posts.py videos/<slug>`**: it checks every rule below and must say "all rules met".
   **Platform rules (researched Nov 2026, user: "we want these viral"; re-check when a platform changes its limits):**
   - **Same words everywhere.** The platforms' search reads the caption, the on-screen text and the spoken words, so the caption's first line
     uses the same names and phrase as the hook headline and the first VO line ("Man City", "Haaland", "League One"). The searchable subject comes first.
   - **YouTube title:** 3 options, each under 60 characters with the hook and the subject in the first 40 (the feed cuts long titles). No hashtags
     in the title (#Shorts goes in the description; YouTube spots Shorts by their format). Curiosity or conflict, never a misleading promise.
   - **YouTube description:** opens with the hook sentence and the subject's name, then the key facts, then the comment question, then
     "Follow for more football stories in under a minute.", then **exactly 3 hashtags** (YouTube shows up to 3 above the title): the club or player,
     the second subject, and #Shorts.
   - **YouTube tags:** fill the 500-character box (490–500 by YouTube's count: each tag's length, +2 for a tag with a space, +1 per comma; user asked),
     but YouTube says tags mostly help with misspellings, so lead with the names and their common misspellings ("halland", "haland"), then the topic phrases.
   - **YouTube pinned comment:** the question that splits opinion. Reply to every comment in the first hour.
   - **TikTok:** the searchable phrase first ("Man City in League Two, Part 3: …"), the hook, 1–2 facts, the question (or "vote in the poll" when the
     user runs one), 100–300 characters before the hashtags, then **3–5 hashtags** (one broad: #football / #footballtiktok; the rest specific).
   - **Instagram:** **5 hashtags at most** (Instagram's cap since Dec 2025; more get blocked), at the end. The hook and the keywords in the first
     125 characters (shown before "more"). Facts in natural sentences (Instagram search reads captions). The question, then a **send prompt**
     ("Send this to a City fan who…": DM shares are Instagram's strongest signal for reaching new people), then "Follow @theo6k for more football
     stories in under a minute."
   - **Series videos:** "Part N" in the first line on every platform, and a pointer to the earlier parts.
   Sources: YouTube Help (tags, hashtags), Instagram's Dec 2025 hashtag cap (Social Media Today, Business Today), TikTok SEO guides (Metricool, Toptal), Instagram ranking signals (Mosseri via Hootsuite / Sprout).
6. **Changes after a preview:** fix the issue everywhere in the engine (never just in one video), re-render only the changed section as a short
   clip with the user's voice when the user asks to see it first, then re-render the full final once they approve. Commit and push after each change.

`vo.txt` = the beat lines separated by `<break time="0.8s" />`. For a voiceover recorded elsewhere, the sync step finds those pauses,
so there must be exactly one clear pause between beats (the build fails with a clear message otherwise;
fallback: put `"timings": [secs per beat]` in the spec).

## Hook and end screen: required on every video
**Viral hook (beat 1, first 1–3 seconds).** It decides whether people keep watching. Checklist:
- **Open on the conflict, the shock or the payoff question.** Never open on scene-setting ("Seville, December 2012…" goes in beat 2).
  Good shapes include:
  - Two numbers that clash: "Messi's record: 91. Zambia say 107."
  - A claim that sounds wrong: "Haaland only scores against bad teams."
  - A stakes question: "Was the greatest season ever a fake?"
  - A "you've been lied to" angle: "Even Messi's number is wrong."
- **The VO's first words are the hook.** No intro and no "today we're looking at".
- **Frame 1 is the thumbnail.** The engine shows beat 1's headline and cards fully from frame 1. For boards or counters, set the card's `delay`
  to about -1.1 so the values are already readable on frame 1. Motion still comes from the zoom and highlight. The same goes for players'
  gold number tags and name pills in beat 1: `tagDelay`/`labelDelay` about -0.45 (one of them -0.25 so it is still landing on frame 0).
  Gold tags have a dark outline and their `tagLabel` sits on a dark pill, so they read on the bright stage too.
- **Keep the hook to one or two lines.** It should create an open loop that the last beat pays off (end on the question or the answer).
- Write 2–3 hook options and pick the strongest before building.

**Virality skill** (`.claude/skills/virality/SKILL.md`, from the user; built from 262 real posts). Read it before writing any hook or script.
Football version of its rules:
- **The 8-point hook checklist applies to every video.** Frame 0 is already moving (no fade-in, no static card). It shows something instantly
  recognisable: a famous player in his real kit, the real trophy, a club's colours. The biggest element fills 40%+ of the frame and moves from frame 1.
  **Something extraordinary happens before 3s**: a shot hits the net, a number races and locks, a stamp slams, a trophy shatters, a shirt rips.
  The claim lands at about 1.2–1.6s, word by word, big and high contrast. The first spoken word comes within 0.5s and it's the subject ("Mbappé…",
  "Harry Kane…"). It works on mute. It's about the viewer's world: their club, their rivalry, their opinion.
- **The hook headline is fully readable on frame 0** (channel data: ~50% of viewers swipe in the first second, mostly on mute). With beat 1
  `"hookWords": true` every word is already there and each one punches up and flashes in the accent colour in turn, roughly with the voice.
  The engine also opens every video mid-move: a zoom-out burst and speed lines on frame 0 (`"hookZoom": false` in the spec turns both off).
- **The first spoken word lands within ~0.1s.** `build.py` trims the silence ElevenLabs leaves before the first word and starts the voice 0.08s in.
- **Write 3 hooks** with a 0.0 / 0.5 / 1.2 / 3.0s frame plan each, run the checklist, and pick one, naming the winning pattern.
- **Motion check before every preview:** render stills every 0.5s and compare frames 1s apart (mean pixel difference). Anything under about 3
  (out of 255) is a static moment: add a camera push, a slower count or more action there. A replay shot can start part-way through the
  action with `"timeShift": <seconds>` (shot cards marked `noShift` keep their word timing).
- **Every line is shown, never just said** (already our narration-sync rule). If two frames a second apart look the same, add motion.
- **Comment trigger:** end on a question that splits opinion (we have no DM product, so no keyword-for-a-link). Ask it in the pinned comment as well.
- **Rotate the angle** from video to video: result first, contrarian ("Mbappé can't beat a teenager"), stakes or pain ("City could be relegated"),
  something breaks (a trophy cracks, a record board shatters). Never use the same hook framing twice in a row.

**End screen.** It's automatic: about 1.8s after the last line, the final shot softly blurs and darkens and a small brand card fades in
("theo6k · follow for more football stories"). Keep it subtle and short. Optional spec keys: `"outroText"`, `"outroDur"`, `"outro": false`.
**The voice says "Follow for more." on the end screen (user, 8 Dec 2026: every video from now on).** Put `Follow for more.` as the last line of `vo.txt` (one line more than
there are beats) and in `vo_elevenlabs.md` (`[warm] Follow for more.`). `lib.save()` turns it into the spec's `"outroVo"`; `build.py` then ends the last beat 0.35 s before that line
and runs the end screen until the voice ends, so the brand card lands on the words, and a "+ FOLLOW" button pops up and gets tapped ("✓ FOLLOWING"). First used in `videos/ronaldo-1000` and `videos/city-part-8`.

## What the channel's analytics say (Nov 2026; re-check as data comes in)
- Every Short stalls at 1–2.5k views because **only ~50% of viewers stay past the swipe** (Shorts need roughly 60–70%+ to get pushed).
  Once people stay they watch: 55–67% average viewed, even on a 1:16 video. So the work is the **first second**, not the length.
- Best: person-v-person conflict on big clubs ("Cunha won it… then Carrick sent him off": 2.5k, 67% viewed; "Mbappé has NEVER beaten Yamal").
  Controversy gets the comments ("City… guilty on 114 charges": 9). Pure stat/record stories without a villain sit around 1k.
- The hybrid Como video was the weakest (39% stayed, 42% viewed). Treat toy/hybrid as unproven; default to the normal style.
- So: pick stories with a named conflict or a "you're wrong" claim on a big club; put that conflict in the frame-0 headline in plain words;
  open mid-action (a shot already flying, a stamp slamming); add a **re-hook around the middle** ("But here's where it gets weird…") with a
  pattern break on screen (cut, freeze, VHS, flytext); end on a question that splits fans, and reply to every comment in the first hour.

## Narration-synced animation: required on every video (viewer feedback)
A viewer said a video felt like "listening instead of watching": the picture sat on one shot while the narrator talked about something
else (e.g. Ronaldo and Klose on screen while he talked about Gerd Müller). So:
- **The picture follows the words.** When the narrator names a player, number, date, club or event, something on screen reacts at that
  moment: the player appears, the number pops or flips, the highlight moves, the pen circles it, the stamp slams down. Never show something
  before it's said, and never leave something unshown while it's being talked about.
- **Pin visuals to phrases with `"at"`** (handled by `engine/cues.py`, from the real voice timing):
  `card.at`, pen `stroke.at`, player `at` (entrance) and `tagAt` (number pop), board `focusPath[].at`, `captionAt`/`swapAt` as a phrase,
  receipt `totalAt`. Use them in place of hand-tuned `delay` and `t` values. Inside a line, each sentence break (. ? ! … ; :) is pinned to the
  real pause the voice leaves there, so cues on a second or third sentence land on the word (they used to run up to 0.7s early).
- **Several shots per line.** A long line gets `"shots": [{"at": "phrase", ...}]` to cut or move the camera, swap players or bring in a new card
  mid-sentence. Inside a shot, plain numbers (`delay`, `actionDelay`, punch `t`) count from the shot's start. Aim for **a visible change every 2–3 seconds** at most.
  A shot also takes `"lag"` to nudge its cut earlier or later. But **no hard cut shorter than about 2 seconds** (user: the Bayern beat "switches way too quickly"). When a line packs in several facts,
  stay on one shot and layer the cards and effects onto it (pop-ins, fly-in words, rising trophies, confetti) instead of cutting away for each one.
- **Motion matches the emotion** of each line (see the [tag] in `vo_elevenlabs.md`): excited or triumphant means fast moves, pops, confetti and slams.
  Tense means a slow push-in, darker lights and a held highlight. Sombre means low `lights`, slow drift and fewer elements. Dry or deadpan means a hard cut
  and a single clean graphic.
- **Voice speed:** the user's ElevenLabs narrator reads slightly too slowly. Set `"voSpeed": 1.08` in every spec; `build.py` speeds up the
  uploaded voice (pitch unchanged) before syncing. The user doesn't need to change ElevenLabs settings.

## Animate, don't slideshow (user direction)
The user wants videos that look like a cartoon match, not numbers on a grey background. Show the story happening:
- **Players act.** Give players an `action`: `"kick"` (run-up, plant, wind-up, strike, follow-through; contact at 42% of `actionDur`),
  `"dive"` (keeper; `"dir": 1|-1`, `"before": "ready"`), `"celebrate"` and `"run"` (loops), plus `"idle"`. Use `actionDelay`, or `actionAt` + `actionLag`
  to land the strike on a word, and `"after": "celebrate"` for what follows. A player walking in (`enter: "walk"`) runs with arms pumping.
  A `celebrate` loop waits for `actionDelay` / `actionAt` (idle until then), so a hero can stand still on frame 0 and erupt on the word (Part 5's hook: "Now they're champions").
- **The camera reacts.** Use beat `"punch": [{"at": "...", "amount": 0.3, "dur": 1.5, "anchor": 0}]` for a quick zoom on the moment of action,
  and `"shake": [{"at": "...", "amount": 20}]` on impacts.
- **The ball is real.** A `ball` card (`point`, `until`) rests on the pitch, and `ballpath` with `world: true` is the shot. Both are depth-sorted
  with the players, so they pass behind or in front correctly. A goal (`flash` on) bulges the net where it hits and makes the crowd jump.
- **Real saves (user: the keeper "doesn't actually save shots"):** give the `ballpath` `"saveBy": <keeper index>` and `"flash": false`. The ball then
  ends in the keeper's gloves at the moment of contact, worked out from his dive pose, and stays held as he falls. Time his `actionDelay` so contact
  (about 45% through the dive) matches the ball's arrival, and film it from in front of the goal, never from behind the net.
- **Run cycle:** rigged players with `action: "run"` (or walking in) use an athletic run: knee drive, bob, and, seen from behind, the arms swinging
  **in front of the body** (only the back arm shows at his side). The user found the old one goofy and wanted the arms in front.
- **Running for real (user: Messi "keeps running on the spot"):** give a player `"path": [[x,z], ...]` + `"pathDur"` and he runs along it at a steady pace,
  with the ball following his heading when he's dribbling. Keep the camera slower than him (or still) so he visibly covers ground. To beat a defender,
  put a `front` defender beside the path with a short `dive` (lunge) timed just before Messi reaches him. Example: `videos/_test-save`.
- **Slide tackle:** `action: "slide"` (with `dir: 1` when he slides right-to-left on screen, `-1` the other way) on a player moving along a short `path`
  across the runner's line: drop, lean back, leading leg out, skid. The runner jumps it with `"hops": [{"t", "dur", "height"}]`. Example: `videos/_test-save`.
- **Smooth moves:** actions now blend in over 0.12s and into their `after` loop over 0.2s, so nothing snaps. When tracking a runner,
  use beat `"moveEase": "linear"` so the camera keeps a constant pace with him (easing makes him look like he's running on the spot).
- **Drone replay (user idea):** copy the action beat, add `"cut": true`, `"letterbox": true`, `"replayTag": "REPLAY"` and a high sweeping camera
  (`camFrom` high and wide to one side, `camera` lower on the other side, `move` = beat length). The same action plays again from above with cinema bars.
  A runner can finish with a shot: `action: "kick"` timed to the end of his `path`, a `ball` at his feet until contact, then the `ballpath` past a wrong-way keeper.
- **Always put a keeper in the goal** a player is running or shooting towards (`front`, `before: "ready"`).
- **Shots are full of life (user: "more excited and more animated"). Built in as the engine's automatic hype pass:** every goal-bound world
  `ballpath` in a stadium beat automatically gets a run-up (the kicker runs ~3m into the strike; `runup: false` / `runup` metres / `runupDur`
  per player), a punch-in zoom and speed lines at contact, a camera that swings after the ball and creeps toward the net (beat `follow`,
  default 0.6, lower it when the shooter is close to the camera), a shake when it hits the net and phone flashes in the stands.
  Turn off with beat or spec `"hype": false`. Saves (`saveBy`) and `flash: false` shots are left alone.
- **Defenders in every goal clip (user):** put one or two defenders around every shot unless the story says there were none: one closing
  the shooter down and lunging (`dive`, short `actionDur`) as he strikes, one covering near goal. Keep them beside the ball's line, never on it
  (helper `defenders()` in `videos/city-seven/gen.py`).
- **Saves are auto-timed:** with `saveBy`, the engine sets the keeper's `actionDelay` so the catch lands at full stretch (70% of the dive) and he falls holding it.
- **Strong foot:** `"foot": "left"` mirrors the kick and keeps the dribbled ball on his left (Messi is left-footed; check this for every named player).
- **Dribbling:** a player with `"dribble": true` runs with the ball at his feet, pushed ahead on every other stride and depth-sorted with the players.
  `dribbleFrom` / `dribbleUntil` (seconds after his path starts) give him the ball only for part of his run. **Clean tackle (user: the tackle looked like a foul and
  the ball vanished):** the runner has `dribbleUntil` = the moment he reaches the tackler, hurdles the leg with a `hop` and keeps running (never `fall` unless it's a foul);
  the tackler jogs in on a `path` and `slide`s with contact on the word; a `ballpath` (`flash: false`) pokes the ball from the runner's feet into a team-mate's stride,
  and the team-mate takes over with `dribbleFrom`. Film it side-on from 8–10 m. Example: `videos/city-league-one` beat 2.
  Use it whenever a player runs in a scene (the user asked for it).
- **Shots must read correctly.** A goal must clearly beat the keeper (send him the wrong way, or past his fingertips); a save puts the ball into
  his gloves (`flash: false`). The ball must never pass "through" a player.
- **Prefer scenes over plain graphics.** Show events happening in the stadium, booth or another place, and use cards to support the action rather than replace it.
  Avoid beats that are only a graphic on the grey studio background.
- Example: `videos/_test-action` (strike, punch-in, wrong-way dive, net bulge, crowd jump, celebration).
- **Keepers and choreographed goals (user, Nov 2026: Part 5's keeper "has his arms around his back and moves like a robot", and goals were "defenders standing still, Haaland standing
  still, moves his leg, shoots, the keeper dives: lifeless").** Built in `engine/engine.js` + `engine/lib.py`; test spec `videos/_test-goals` (`gen.py`):
  - **Keeper rig:** any player with `pose: "keeper"` now uses the jointed rig (the old static pose crossed the arms in front). He stands in a bent-arm ready stance with a slow shuffle
    (`ready`), takes short quick steps when he is on a route (`shuffle`), and has the actions `dive` (stretches flat, holds where he lands), `lunge` (a quick reaching step, then back up)
    and `getup`. **`actions: [{action, dir, delay | at + lag, dur}, ...]** chains several on one player (a keeper lunging at every shot of a barrage, diving at the last, getting up);
    `{loop: "celebrate", delay}` switches him into a looping pose from that moment. Between actions he blends back to his stance; a dive holds, a get-up leaves him standing where he got up.
  - **Smooth motion:** keyframes are joined by a monotone cubic spline (no more stop-start at every key), mirroring (`dir: -1`, `foot: "left"`) also mirrors the lean.
  - **Timed routes:** `pathT: [s0, s1, ...]` = the second he reaches each `path` point (two equal points = he stops there to strike, then runs on); `frontT` (seconds after his path
    starts) = he turns to face the camera (`turnAt` + `turnLag` on a word); `labelUntil` / `labelUntilAt` takes his name pill away (e.g. when the goal goes in). A dribbler's ball is
    exactly 0.45 m ahead at `dribbleUntil`, so a resting `ball` card can take over from `lib.dribble_ball(x, z, hx, hz, foot)`.
  - **Chase camera:** beat/shot key `camTrack: {player, off: [dx, y, dz] (camera relative to him), tgt: [dx, y, dz], look: [x, y, z] + lookW (aim drifts toward the goal), smooth}` follows a
    runner at his own pace and stops when he stops. Shots inherit `players`, so a cut to a second camera continues the same choreography seamlessly.
  - **`lib.goal_dribble(word, scorer_kit, keeper_kit, def_kit, mate_kit, foot, ...)`** (dribble and finish) and **`lib.goal_curler(...)`** (long-range curler) return
    `(players, cards, camera keys, cut2)`: the scorer dribbles in, a defender slides and he hops it (or one closes him down and lunges), another chases, a covering defender shuffles, a decoy
    runs into the box, the keeper comes off his line or dives at full stretch, the ball hits the net on `word`, then `cut2` (put it in the beat's `"shots"`) cuts to a low camera ahead of
    the scorer as he runs at it with his arms up, the team-mates chase him and the beaten defender lies on the grass. Everything is in seconds relative to `word` (`lib.When`), `foot="left"`
    mirrors it, `lag` shifts it, `cut_lag` (default 0.25 s) sets when the camera cuts (use 0.55+ when the beat is short so shot 1 stays over 2 s). They start mid-run, so a clip is usable
    when its word comes only ~1.5 s into the beat. `goal()` is still there for the simple version.
  - **Portrait framing:** the frame is only ~5 m wide at 5 m, so stage the action in depth (a chase camera behind the runner, defenders coming at the camera) and keep every other player
    away from the camera's path (a chaser or a beaten defender beside the camera turns into a giant blob). Seen from behind the net, world +x is **screen-left**: a keeper's `dir` is screen-side.

## Visual richness: required on every video
- **Every video must be visually rich.** Every beat shows its information through an animated data graphic, effect or transition
  (counters, boards, tables, rulers, trophies, ball-numbers, strikes and corrections, camera moves, depth and lighting changes).
  Never a headline over a static background.
- **The user's references are examples, not a complete list.** Reuse the techniques below freely, but also **invent new, fitting
  graphics and transitions** in the same style when a story calls for them. Build them into the engine as new card types or effects and document them here.
  Aim for each video to bring at least one fresh idea, so the channel doesn't feel repetitive.
- A new screen recording or note from the user adds to this pool of ideas. It doesn't become a rigid rule. Pick what suits each story.

## Toolbox so far (reuse, combine, extend)
- **Constant small motion:** camera moves and zooms (`move`, `zoom`), built-in sway, counting numbers, scrambling flaps.
- **Depth:** blur and darken behind a card with `focus`, and add blurred foreground fans on stadium shots with `fans`.
- **Mood lighting:** `lights` below 1 for sombre or dramatic moments.
- **Meaningful accent colour:** a per-beat `accent`, e.g. red for "wrong" or "myth", gold for the answer.
- **Animated corrections:** `board` rows with `from` (red strike, then flip).
- **Guided attention:** `focusPath` walks a highlight down a list in time with the VO.
- **Continuity:** a card with the same `id` carries across beats instead of re-entering.
- **Scene variety:** stadium, stage and studio, with crowd colours per club.
- **Commentary booth scene:** `{"type": "booth", "crowd": [...], "screenLeft": ["BRA 0–2 GER", "23'"], "screenRight": [...]}`. Blurred stadium through the
  window, desk, monitors, ON AIR light. Players stand behind the desk (`sx`, `scale`, `"headset": true`). Good for pundits, managers, reactions.
- **Goalkeeper:** a player with `"front": true, "pose": "keeper", "gloves": "#fff"` (faces the camera, arms out).
- **Use the theatre stage sparingly** (user: it felt overused). Prefer stadiums, booth and studio; at most 1–2 stage beats per video.
- **TV analysis pen** (`pen` card): circles, arrows and handwritten notes that draw themselves over the original players. Example: `videos/klose-16`.
- **60fps** is the default render.
- **Card sounds never outlast their shot** (user: the dot-grid pops ran on into the next scene). The engine drops any card sound that falls after the card leaves the screen, and a long row of dots/tickets is a short roll of pops (max ~1.4s). Pre-filled dots are silent.

Built so far from the idea list (reuse them):
- **Polaroid flashback:** set `"transition": "polaroid", "polaroidLabel": "Germany 2006"` on a beat. The scene starts as a sepia instant photo and grows to full frame.
- **Newspaper spin-in:** the `newspaper` card. `headline`, `sub` ("\n" for lines), `dateline`, `color`, `masthead`. Keep the masthead **fictional**.
  `spin` (seconds, default 1.4; the user found 0.9 too quick), `turns`, `scale`. Give it time on screen: bring it in early and keep it
  across a shot with the same `id` (any non-board card with the same `id` simply stays as it was).
- **Slow-motion ball path:** the `ballpath` card. `points` (3: start, control, end), `dur`, `r`/`rEnd`. The ball slows near the end, leaves a trail and the net flashes.

- **Literal metaphors (from the reference creator, see FORMAT.md Reference 5):** when the script uses an image ("parks the bus", "minnows",
  "sham sponsor"), show it literally in the stadium. Example: `videos/city-114` beat 3, where a SPONSOR van drives on and gets stamped SHAM.
- **Vehicle:** the `vehicle` card. `kind: bus|van`, `from`/`to` pitch points `[x,0,z]`, `dur`, `color`, `stripe`, `label`, `labelColor`, `length`.
  It drives in with speed lines and spinning wheels, brakes with a small rock, and is depth-sorted with the players.
- **Rain-in counter:** the `rain` card. `groups: [{n, color, at|t, dur}]` rain into a grid (`cols`, `cell`) while a big counter below counts what has
  landed. `icon: ball|doc|dot`, `empty` (outlined slots) + `emptyAt` + `emptyLabel` (pulse a missing one), `label`, `suffix`.
- **Fly-through word:** the `flytext` card. A giant word whips across with a motion trail and settles (`endScale`, `dir: -1|1`, `color`, `size`),
  or `settle: false` to pass straight through, or `mode: "through"` to zoom past the camera (a transition).
- **Speed lines:** beat `"speedlines": [{"at": "...", "dur": 1.2}]`: radial streaks for a hero intro or a big moment.
- **Freeze frame:** beat or shot `"freezeAt": "guilty"` (+ `freezeLag`). The frozen frame slowly pushes in (5%/s) so it never reads as static. The scene stops, the colour drains to grey and there's a white flash with an impact, while cards
  (a stamp, a number) keep animating on top. Good for "and then it all stopped" turns.
- **Suit for ceremonies:** a player with `"outfit": "suit"` (+ `suitColor`) wears a dinner suit with a white shirt and bow tie, and no number. Add `"tie": "#7a1420"` for a regular business suit with a long tie (managers on the touchline; user: Carrick in a regular suit, not a tuxedo). Use it for award nights,
  managers and presidents. Combine with `front: true` on the stage. Example: `videos/kane-ballon` beats 1 and 9.
- **Cinematic celebration** (user loved it, so use it for big goal or celebration moments; example: `videos/kane-ballon` beat 8): a low-angle tracking shot as the player runs at the camera (`front`, `enter: "walk"`
  with `fromZ` behind him, `pose: "wings"` = aeroplane arms), then a cut to a circling camera (`"orbit": {center, r, from, to, h, h2, dur}` in degrees,
  0 = in front) with `pose: "fists"`, confetti, a light `punch`, and `"flashes": 16` (phone and camera flashes popping in the stands).
- **Hero close-up:** a player with `"front": true, "chest": true` shows name and big number on the chest. Use a camera about 4m in front at chest height.

- **Trophy-cabinet shelf:** the `shelf` card. A lit glass cabinet: `items: [{kind: ball|cup|worldcup|boot, label, sub, at}]` drop onto the shelf with a spotlight
  as each one is named. `slots` (total; extras stay as dashed empty slots), `title`, `instant: true` (already full, for a follow-up beat),
  `emptyAt` + `emptyLabel` (a red "?" pulses in the next empty slot: "25 years of nothing"). Example: `videos/kane-ballon` beats 4 and 5.
  Each item can carry `badge: {colors: [c1, c2, c3], text: "LFC", style: band|stripes|diamond}`: a club shield that pops in above it.
  **Badges are stylised shields in club colours with initials, never real crests** (trademarks). `drawBadge()` can be reused anywhere.
- **Knockout tally** (idea list's penalty dots, built): the `tally` card. `n` circles with `labels` ("EURO\n2024"), `done` already filled, the next fills with a slam at
  `newAt`; `mark: x|check`, `title`, `score` ("defeats: {n}"). Repeat it each beat with `done` one higher to build a run of results. Example: `videos/yamal-mbappe`.
  A resting `ball` can now vanish on a word with `untilAt` (+ `untilLag`), so the kick and the shot both sync to the voice.
- **Chalkboard tally:** the `chalk` card. A wooden-framed blackboard; tally marks (gates of five) scratch in one by one (`step` seconds apart from `start`,
  or `done` + `newAt`), `title` and `score` in chalk handwriting. User liked it.
- **Matchday tickets** (idea list, built): the `tickets` card. A fanned stack of paper tickets `[{comp, teams, score, date, color}]`, each stamped (`stamp: "LOST"`)
  as it lands (`done` + `newAt`), or all at once; `count` caption underneath. User liked it.
- **Face-off:** two `front` players side by side under low lights with a giant `vs` number card between them (e.g. 6–0). User liked it.
- **Match clock** (idea list, built): the `clock` card races `from` → `to` minutes over `dur` with a `phase` pill ("EXTRA TIME") and `events: [{min, text}]` popping above.
- **VHS rewind** (idea list, built): beat `"transition": "vhs", "vhsLabel": "AGAIN", "vhsDur": 2`: tearing, colour split, scanlines and a blinking ◀◀ label.
- **Goal barrage:** several `ballpath`s from a camera behind the net (camera at z≈59 looking back up the pitch), one every ~0.75s, each bulging the net.
- **Aerial goal map:** `shotmap` from a very high camera with `scale: 4.5`; per-shot `color` for each team, `goal: true` in gold for a named player's goals.
- **Variety rule (user):** across a video, no two consecutive beats may share the same layout or graphic. Each game or fact gets its own scene idea
  (barrage, clock, aerial map, rewind, celebration, chalkboard...). Repeating a "standing players + graphic" frame beat after beat reads as samey.
- **Ripping photo:** the `photo` card. A polaroid that spins in (`scene: "bath"` draws a young player over a baby in a tub, `player` = his look, `caption`),
  then rips in half with an impact at `ripAt` (the halves fly apart). Use it for "something breaks" hooks. Example: `videos/messi-last`.
- **Goodbye letter:** the `letter` card. A sheet with a `date` whose handwriting lines write themselves over `write` seconds. The lines are illegible
  scribbles, so we never put words in a real person's mouth.
- **Any card can vanish on a word** with `hideAt` (+ `hideLag`).
- **Cards clear the headline automatically** (user: the date and points cards overlapped a two-line headline). The engine measures each card's real top
  edge and pushes it down to leave a gap under the headline. Opt out per card with `"clear": false`. Still give stat cards time to be read:
  bring a comparison in on the line *before* its payoff word (e.g. the points tape on "The final day", not on "level on points").
- **Red card:** the `redcard` card. A referee's arm swings up from the bottom holding a glowing red card, with a shake (`dx` = sideways offset, default 180;
  `label` sits above the card, e.g. "55' Barton"). Put the sent-off player on the other side of the frame. Example: `videos/aguero-9320` beat 4.
- **Shout text (viral thumbnail style):** the `shout` card. Heavy slanted caps, yellow gradient, fat black outline, white glow, tilted, pops in with a shake.
  `text` ("\n" for lines, each auto-fitted to `w`, default 1000), `size` (max), `color`/`color2`, `stroke`, `rot`, `skew`, `glow`. Use it on thumbnails
  ("AGÜEROOOO!!!", `videos/aguero-9320/thumb`) or for a big shouted moment in a video.
- **Pass web:** the `passweb` card (stadium). The ball pings from player to player on the real pitch, each pass leaving a glowing line on the grass
  (drawn under the players), with a pop per pass. `nodes: [[x, z], ...]` (put the players there), `pass` (s per pass), `trail`, `color`, `seed`, `passFor`;
  the counter (`from`, `to`, `dur`, `label`, `y`) races and goes gold, or `counter: false` for lines only. Example: `videos/spurs-759` (hook, 10 v 10 web, City 902).
- **Pass web "play" mode** (user: make it a real move, not a ball pinging around): `passweb` with `"play": true`. A forward-biased build-up that recycles
  to the back, each receiver carries the ball a few metres (`carry`, `carryFrac`), bent pass lines draw behind the ball with arrowheads (last `trail` only),
  carries dotted, the shape pushes up (`push`, `pushMax`), numbered discs in bird's-eye (`numbers`), and in 3D the nearest defender slides into a tackle
  now and then (`tackleEvery`, `tackles: false` to turn off). Slower `pass` (0.6–1.0s) reads as tactical.
- **Pre-match handshake line:** players with `"pose": "shake"` (+ `shakeSide`): home team in a line on halfway, away team walking along it on a `path`.
- **Dark analytics board** (from the user's thefinalthird.pro reference, `videos/united-roma`): the `tactic` card with `"theme": "dark"`. Numbered discs on a dark
  olive half pitch, `kind: "shot"` moves become dashed red lines with an arrowhead (`ball: false` to hide the ball), player `ring` highlights an unmarked man,
  `tags: [{at, x, y, text, color}]` pop event labels ("LOST IT", "11' · 0–1"), `showBall: false`, `awayText`. Boards and newspapers now slowly push in by themselves.
- **Board geometry (user: shot lines must end in the goal, a penalty is taken from the spot):** on the `tactic` board aim shots at
  `"to": "goal-left" | "goal" | "goal-right"` (inside the posts, never a hand-picked `[x, y]`), and a penalty starts `"from": "spot"` (drawn on the board)
  with the taker's disc just behind it (about x 0.47, y 0.17). Goal line y≈0.03, box edge y≈0.22, goal mouth x 0.44–0.56. Keep tags in open grass, off the lines and discs.
- **Split screen** (built for `videos/messi-ronaldo-bye`): beat `"split": {scene, players, camera, camFrom, move, lights, at}`. The beat's own scene
  fills the left half and `split` the right, each with its own stadium, crowd colours, camera and lighting, divided by a glowing diagonal. Each half is
  centred on its camera's target, so put each subject at x=0. `at` slides the right half in on a word. Great for contrasts and "X or Y?" endings; cards
  sit on top (`dx` ±270 puts a stamp in one half).
- **Whip-pan transition** (backlog item, built): beat `"transition": "whip"` (+ `"whipDir": -1`): the new scene whips in sideways with a motion smear.
- **Cross-off calendar** (backlog item, built): the `crossoff` card. A wall-calendar month whose days get crossed off in red one by one:
  `title`, `days`, `cols`, `crossAt`|`crossT`, `dur`, `caption` ("{n} days"). For bans, suspensions, waits. (`calendar` is the older tear-off date card.)
- **Phone video** (built): the `phone` card. A smartphone slides up showing a video post with the player drawn inside, a blinking record dot, a running timer,
  a progress bar and hearts floating up: `player`, `caption` ("\n" for lines; a plain fact, never invented words), `tag`, `w`, `h`, `bg`. For announcements made online.
- **Name labels in the normal style:** a player with `label` (+ `labelAt`/`labelDelay`) gets a white name pill above his head (above the gold `tag` if he has one).
- **Tinted rain balls:** a `rain` group's `color` now tints its footballs, so two teams' goals can rain into one counter.
- **Team sheet** (backlog formation item, built for `videos/kane-snub`): the `lineup` card. A pitch card where players pop into formation:
  `items: [{name, x, y, color, at}]` (x, y 0–1, attack at the top; an item with `at` pops on its word with a gold ring), `title`, `w`, `instant: true`
  (all there at once), `empty: {x, y, label, at|t}` = a pulsing red dashed "?" slot for the man left out.
- **Ballot box** (built): the `ballot` card. Voting slips fly in and drop through the slot while the box bounces: `title`, `sub`, `color`, `n`, `dur`, `w`,
  `shiftX` (two side by side for "who voted for what"), `drop` (how far above the box the slips start, default 520 px; when set they also fade in, so they can start below a headline: used in `videos/city-part-6`).
- **Photo finish** (built): the `photofinish` card. Two bars race to a chequered line while the numbers count; the loser stops short and a red badge
  calls out the gap: `rows: [{name, value, color}]`, `floor` (exaggerates a small gap), `dur`, `gap: "0.8%"`, `gapAt`, `suffix`, `decimals`.
- **Faster switches (user):** cut or whip-pan about every 2–3s (never under 2s), and give long lines a second shot. Alternate transition types.
- **Career path** (built for `videos/poch-united`): the `career` card. A road of club stops; a gold marker travels to each stop on its word and a
  result chip pops beside it (red, or green with `good: true`): `title`, `items: [{name, sub, color, result, good, at}]` (no `at` = already reached,
  `t: 99` = not yet). Repeat it across beats with more stops reached for a manager's or player's CV.
- **Leaky bucket** (built): the `leak` card. Footballs pour out of holes in a club-coloured bucket while a red counter races: `value`, `dur`, `sub`
  (name on the bucket), `label`, `color`. For goals conceded.
- **Verdict gauge** (built): the `gauge` card. A half-dial with labelled `zones: [{label, color}]`; the needle swings wildly then settles at `value` (0–1)
  on `settleAt`, and a `verdict` plate pops. For "the verdict" beats in opinion videos; back the verdict with facts shown earlier.
- **Dog** (built for `videos/major-dog`): the `dog` card, a big St Bernard side on. `mode: "trot"` runs `from` → `to` (px) over `dur` (add `sitAfter`),
  `mode: "sit"` sits and wags; `box: true` = collection box on his collar, `coins: true` (+ `coinN`, `coinStep`) drops coins into it; `scale`, `label`, `dir`.
- **Debt ledger** (built): the `ledger` card. An old paper page: `rows: [[label, value]]` write themselves in ink, then `total: {label, value}` counts up in
  red and gets underlined. For debts, fines and old money stories.
- **Shirt flip** (backlog shirt morph, built): the `shirtflip` card. A big shirt spins and comes back as another kit with the name changing underneath:
  `from`/`to: {color, color2, name}`, `flipAt`. For renamed clubs, transfers and rebrands.
- **Fate tiles** (built for `videos/united-omen`): the `fates` card. A row of club tiles (stylised shield, season, name) that flip to red RELEGATED or green
  STAYED UP on their word: `title`, `items: [{name, sub, badge, fate: "down"|"up", at|t}]` (no `t` = already flipped, `t: 99` = still "?"),
  `count: "relegated"` adds a big running count underneath. For "what happened to the last five teams who…" stats.
- **Trapdoor** (built): the `trapdoor` card. Club shields stand on a stage floor; on its word the doors under one swing open and it drops out of
  sight with a RELEGATED tag (`stay: true` = the doors rattle but hold, green glow, STAYED UP). `items: [{name, badge, at|t, stay, tag, tagColor}]` (`tag` replaces the RELEGATED label, e.g. "2ND PLACE"), `scale`.
- **Coin flip** (built): the `coin` card. A gold coin spins up and lands on `text` ("42%") at `landAt`, with `sub` on the coin and a `label` pill. For near 50/50 odds.
- **Stopwatch** (backlog item, built for `videos/fastest-sackings`): the `stopwatch` card. A chrome stopwatch whose hand races round and locks with a jolt
  while the readout counts: `value`, `max` (dial, default 60), `unit` ("MIN"), `prefix` ("<", shown once locked), `lockAt`|`lockT`, `label`, `color`, `r`.
- **Countdown rank banner** (built): the `rank` card. A giant "#5" slams in and the name and club slide out beside it: `n`, `name`, `sub`, `gold: true` for number one.
  For top-five countdowns; give every entry its own scene and graphic under the banner.
- **Shattering streak** (built for `videos/england-spain`): the `streak` card. A grid of green ticks counts up to `n`; on `breakAt` a red X slams into the next slot
  and every tick drops away while the counter turns to `broken` ("OVER"): `cols`, `cell`, `fill` (seconds), `title`, `label`, `brokenLabel`. A "something breaks" hook for ended runs.
- **TV score bug** (built): the `scorebug` card. `home`/`away: {name, color}`, `score: [h, a]`, `from` + `goalAt` (the changed number pops gold on the word), `min` ("63'"),
  `red: "home"|"away"` (red-card square). Put one on every beat of a match story so the score and minute are always on screen.
- **Fouled player:** `action: "fall"` (pitches forward and stays down), timed with `actionAt`. Pair it with a defender's `slide` for a foul. Example: `videos/england-spain` beat 5.
- **Draw pot** (built for `videos/england-next`): the `drawpot` card. Lottery balls tumble in a glass bowl; on `pickAt` one rises out, grows and shows its name
  (or `pickText: "?"`) with a `pickLabel` pill: `balls: [{text: "BEL", color, color2}]`, `pick` (index), `title`, `r`, `ballR`. For cup draws and "who's next" stories.
- **League lift** (built for `videos/city-part-6`, "who is in the new league"): the `divisions` card. Three division bands stacked top to bottom (`tiers`, highest first; `focus` = the band the clubs land in, with a glowing border and dashed waiting slots); club shields fall (red arrow) or rise
  (green arrow) into it, each on its word, with a trail, a landing ring and a bounce: `moves: [{name, badge, from, to (band indexes), col, at|t, dur}]`, `cols`, `note` ("+ 18 clubs stay"), `w`, `bandH`, `shield`. Shields are stylised, never real crests. Test spec `videos/_test-divisions`.
  A long kicker label now shrinks to fit the headline's width (it was cut off at the edge).
- **Fate tiles with custom labels:** a `fates` item takes `label` ("CAN'T", "POSSIBLE", "RUNNER-UP") with `fate: "down"|"up"`, so the same tiles work for draw rules.
- **Ticket stub text always fits** (user: the date ran past the ticket's edges). The engine shrinks the stub date to the ticket's height; still keep it short ("Wembley · Sept 2026").
- **`tickets` card keys** (it crashed once on the wrong ones): the list is `tickets: [...]` (not `items`), with `done` = how many are already shown and `newT`/`newAt` for the next. Each ticket can carry its own
  `stamp` and `stampColor` (red LOST, green WON); `stampDx` (default 40; 120 on a short ticket) moves the stamp so a short word clears the team names. Two tickets in one fan overlap: use two cards.
- **Goal ladder** (built for `videos/ronaldo-146`): the `ladder` card. Columns race up towards a glowing record line and stop short, with a red "53 short" chip in the gap:
  `max`, `maxLabel`, `items: [{name, value, color, at|t, note, done: true (retired, grey)}]`, `w`, `h`. Repeat it across beats with more columns revealed (`t: 0, dur: 0.01` = already there).
- **Match timeline** (built for `videos/italy-collapse`): the `timeline` card. A 0–90 minute bar; goal pins drop on their words and a pulsing red `bracket: {from, to, label, at}`
  marks a spell ("11 MIN"): `events: [{pos: 0–1, label, color, at|t}]`, `title`. If the exact minutes aren't known, say "not to scale" in the title.
- **Table without points:** a `table` row with `pts: ""` shows positions only (use it when the points aren't confirmed).
- **Only goalkeepers dive (user: "why is the defender going to save the ball?").** An outfield player's `action: "dive"` is now drawn as a standing block with a leg stuck out
  (`block`); the keeper is whoever has `pose: "keeper"` or `gloves`. Nothing to change in specs.
- **The shooter is on screen for the whole run-up and strike (user: "the player takes the shot off screen. Why?").** Behind-the-shooter camera: `camFrom` about
  `[x ± 3.0, 2.2, z − 9]`, `camera` about `[x ± 2.4, 1.9, z − 6.3]`, target `[0.4x, 1, 52]`, and `runup: 1.6`. Check stills at the start of the run-up, not just after the goal.
- **Celebrations fit the player (user: Ronaldo "jumping up and down like a goofball").** Named stars score first, then celebrate in character. `action: "siu"`
  (+ `actionDelay`/`actionAt`) = jump, then land legs wide with both arms thrown down and out, and hold. Use the generic `celebrate` loop only for unnamed players.
- **Everything stays on the page (user).** Before every final, look at stills of each beat for cards cut off at an edge, text hidden behind another card, and stacked
  numbers drifting behind a table. `stack` history rises about 400px above its `y`, so keep that space clear. `scales` names now shrink to fit the plate, and
  `left`/`right` take `sub` (the line under the name; without it the card prints "N PTS") and `text` must be a colour.
- **Sinking shield** (built for `videos/germany-five`): the `sinking` card. A team's shield floats on water and sinks one notch per goal against it, with bubbles and a
  red counter: `badge`, `steps: [{t|at}]`, `from` (notches already sunk), `label`, `w`, `h`, `badgeH`. For heavy defeats and collapses.
- **History stories:** check the club's own site and at least one other source; drop quotes and details only one retelling has; say "the story goes"
  for parts that are legend.
- **"What if" simulation kit** (built for `videos/bruno-whatif`):
  - **Player deleted into pixels:** a player with `vanishAt` (+ `vanishLag`, `vanishDur` default 1.3s) glitches (torn slices, colour split), then breaks into
    blocks that drift up and fade in the accent colour (`pixelColor`); `appearAt`/`appearDelay` plays it backwards (he builds back up). Feet go first, the head last (`pixelFrom: "top"` reverses it; `noGlitch` skips the torn-slice phase, for thumbnails). Comes with a glitch sound.
  - **Screen glitch:** beat `"glitch": [{"at"|"t", "dur", "amount"}]`, a short digital tear over the whole frame (a pattern break or a "simulation" cut).
  - **Simulation HUD:** the `simhud` card. Corner brackets under the headline, a blinking "● SIM" tag bottom-left with `sub`, and a run counter + bar bottom-right
    (`runs`, `countT|countAt` + `dur`; `dur: 0` = already finished). Put it on every simulated beat so the viewer always knows what's real.
    For a single simulated match (the "official" season is one run, not 10,000) use `counter: false` (lib: `hud(sub, counter=False)`): just the
    SIM tag with its line beside it, low in the corner, so stamps and counters above it stay clear. Keep stamps at about y ≤ 1560 on SIM beats.
  - **Live finishing-position chart:** the `simrun` card. Bars build up with noise that settles while the run counter spins: `dist: {position: percent}`,
    `positions: [from, to]`, `real` (white pin), `zone: {from, to, label, color}` (e.g. the Champions League places or relegation), `peakColor`,
    `stamp: {text, sub, color, pos}` + `stampAt` (a big % pops over the zone or over bar `pos`), `title`, `w`, `h`.
  - **Odds grid:** the `odds` card. 100 squares tile in; on `litAt` the first `lit` (scattered) glow green one by one and the rest go dull red; `label` ("{n} in 100", or "{n}%").
    `litStep` (seconds per square, default 0.14; use 0.016 for 90+ so they light in about 1.5 s) and `extra: {n, color, at, label}` (on its word the last `n` lit squares turn gold one by one and a pill says
    what they are: "your keeper adds 8", built for `videos/city-part-4`, where 94 squares light and 8 of them are McCracken's).
  - **Substitution board:** the `subboard` card. The fourth official's LED board rises: red `out: {num, name}`, then green `in: {num, name}` lights on `swapAt`.
  - `tape` now takes `decimals` (for rates like 0.78 per 90).
- **League Two ground** (built for `videos/city-league-two`): scene `"ground": "small"` on a stadium. Four separate low stands with roofs on posts, an open
  terrace with crush barriers behind the far goal, gaps at the corners, four corner floodlight pylons, advertising boards (`boards: [colours]`), and a ring of
  terraced houses with chimneys and lit windows behind (small-town skyline). `density` (crowd fill, default 0.62). Use it for lower-league clubs and to show a
  big club's fall. Test spec: `videos/_test-ground`.
- **Crown** (built for `videos/yamal-messi-19`): the `crown` card. A gold crown drops onto a player's head (`on`: index in `players`, timed with `at`) with a bounce,
  sparkles and a landing thud; `items: [{to: index, at}]` flies it to another player, `{to: "both", at}` makes it hover and swing between players 0 and 1
  (the debate is open). It sits above his name label or number, never on them. Best on the stage for "who's better" stories.
- **League-table climb** (backlog item, built for `videos/city-part-3`): the `climb` card. A table window (`show` rows) whose rows re-order step by step:
  `steps: [{at|t, rows: [[pos, name, pts], ...], label}]` (the first step is the starting table; `label` pops in a pill, e.g. "MD27 · W 4–2 Doncaster"),
  `focus` (club name: its row is gold and slides, with a ▲/▼ chip for places gained since the first step), `zones: [{from, to, color}]` (promotion,
  play-offs), `colors: {name: colour}`, `title`, `stepDur`, `labelColor`. Other clubs that swap places ghost as they cross, so the focus row stays clear.
  Build the rows from the sim's per-matchday snapshots (never by hand). Also works for a drop (MD45 → MD46, 3rd → 4th).
- **Shot timeline** (built for `videos/pochettino-debut`): the `shotline` card. Every shot of a match on a minute track with a sweeping playhead: home shots stack above
  the axis, away below; filled = on target, ring = off target, small ring = blocked, gold ball = goal; goal-scorer pills, a red-card marker, live shot counters, half-time line.
  `shots: [{min, side: home|away, kind: goal|saved|missed|blocked, who}]`, `events: [{min, side, kind: "red", label}]`, `total` (minutes incl. stoppage, 94), `ht`, `dur`
  (playhead seconds), `home`/`away: {name, color}`, `title`, `w`, `h`. Build `shots` from ESPN's play-by-play (`data/shots.json`; the counts match ESPN's totals).
- **Form strip** (built for `videos/pochettino-debut`): the `form` card. A run of results as W/D/L chips with the opponent under each; the last win rings in gold with a label
  (`winAt`, `winLabel`) and a bracket underlines the winless run (`bracket: {from, to, label}`, `bracketAt`). `results: "LWDLDDDLLDL"`, `opps: [...]`, `title`, `step`.
- **Free-kick scene:** `lib.freekick(word, x, z, shooter_kit, wall_kit, keeper_kit, end, keeper_dir, side, lag, label, **shooter)`: a wall that jumps on the strike, the ball over it
  into the corner, a late keeper. The camera sits to one side, aimed midway between the kicker and the goal, so his body never hides the ball (a camera straight behind the
  kicker does, and the hype zoom then pushes onto his back). Use `lag` about -1.15 so the ball (1 s of flight) arrives on the word.
- **Foul from behind:** `lib.foul_from_behind(word, victim_kit, fouler_kit, victim=, fouler=, ...)`: the runner dribbles, the defender chases and slides, contact on the word
  (both start `lead` seconds earlier, so they are mid-run on frame 0), a tracking side camera 6 m away. Add `freezeAt` + a `redcard` for a sending-off.
- **Penalty, bundle, divot, cross and whistle-first scenes** (built for `videos/united-sporting`: the user asked for these four fresh animations; builders in `engine/lib.py`, test spec `videos/_test-united`; cameras placed with `engine/proj.py`):
  - `lib.penalty(word, kicker_kit, keeper_kit, outcome="scored"|"saved", corner=-1|1, foot, flight, lag, label, kicker, save="lunge"|"dive", save_dir, side, ref=True, keeper_label, keeper_label_at)`: a three-quarter view from behind and above
    (3.5 m high, 33 m out, a punch-in aimed at the goal on the strike) so the taker's body never hides the ball or the dive and his feet clear a tracker card; he stands back, runs in (about 2.8 s of run-up: put the word at least 1.5 s into the beat) and strikes,
    the keeper sways on his line, and the referee (`ref`) walks out of shot in the first 2 s so the wait is never a statue. `keeper_label` + `keeper_label_at` (a phrase) names the keeper on the word (also on `bundle` and `goal_cross`). `scored` = low into the corner (`corner` =
    screen side) with the keeper going the other way, then the taker turns and celebrates; `saved` = a weak shot the keeper stops and holds (the engine's `saveBy`; `save="lunge"` for a shot down the middle, `"dive"` for a full dive). `side=1` mirrors the camera.
  - `lib.bundle(word, victim_kit, keeper_kit, ...)`: the striker chases a loose ball, the keeper charges off his line and dives at his feet, contact on the word, the striker falls and stays down (pair it with a yellow `redcard`, `dx` 260, `y` 1450).
  - `lib.goal_divot(word, shooter_kit, keeper_kit, def_kit, foot, t1, t2, cut_lag, ...)` returns `(players, cards, camera keys, cut2)`: shot 1 is behind the shooter, `cut2` (add it to the beat's `shots`) is a low camera at the turf where the ball skids
    onto the scuffed patch and kicks up over the keeper. The **`puff` card** draws the divot: `{type: "puff", point: [x, 0, z], label: "DIVOT", size, labelDx, labelDy}` = a patch that stays on the grass (under the players), flying dust, a spreading ring and a pill with a leader line (and a `thud`).
  - `lib.goal_cross(word, scorer_kit, keeper_kit, def_kit, own_goal=False, mirror=False)`: a high ball drops in, the keeper jumps with the striker on him and lands flat, the striker finishes with a leap. `own_goal=True`: the striker is a defender who only leans on the keeper, who flaps it in.
    `mirror=True` puts the camera on the right. A portrait frame cannot show a whole cross (the ball is on screen only for its last second), so draw the cross with a `pen` arrow and a "CROSS" note on the phrase.
  - `lib.disallowed(word, scorer_kit, keeper_kit, def_kit, whistle=True)`: through ball, shot, bar, rebound header: a goal that looks real (net bulge, crowd); the whistle blows after the bar. With `whistle=False` the caller reveals it afterwards with the **`varcheck` card**.
  - **`varcheck` card** (VAR or referee-decision replay): `{type: "varcheck", title: "VAR · 40'", steps: [{text, at, kind: "ball"|"whistle"|"goal"|"var"|"foul"|"card", tag, tagColor}], verdict: {text: "NO GOAL", sub, color, at, size}, source: "per ESPN match report",
    y, rowH, verdictH, w, at, hideAt}`: a TV monitor lists what happened, one row per word; a `whistle` row blows (sound, glow, spreading waves) and its `tag` ("TOO EARLY") pops; the verdict slams. Facts only, with the source in `source`.
  - **`pentrack` card** (penalty tracker): `{type: "pentrack", title, y, items: [{who, min, state: "hit"|"miss"|"empty", result: "SAVED", at}]}`: a row of slots, each ticks green or crosses red on its word; an item with no `at` is already there (repeat the card on later beats with
    the earlier ones instant); pending slots show "?". Keep it at about y 1620 so it clears the taker's feet.
  - **`sound` card**: `{type: "sound", name: "whistle"|"thud"|"impact"|"pop"|"crowd", at}`, a sound with no picture. New sfx `whistle` and `thud`.
  - Also new: `climb` takes `from` (the first position shown: a window of a long table, e.g. 17 of 36); `form` takes a "?" in `results` (a dashed chip for the next match; `nextAt` pulses it gold on a word, `nextLabel` "NEXT · SAT"); spec `"ballScale": 1.8` draws the world ball (resting, shots, dribbled) bigger so it can be followed in a portrait frame;
    a ghost player's name pill stays opaque; `shotline` keeps a late red-card label inside the card.
  - **`engine/proj.py`** says where a world point lands on screen for a given camera. Place cameras and every player's start position with it: the portrait frame is only about 25 degrees either side of the aim, so a player beside the camera becomes a giant blob, and one more than 25 degrees
    off the aim is out of shot (his label is cut off). Keep stamps and cards on the empty grass below the play (y 1450 and down), not over the goal.
- **Player labels are timed from the beat start, not from the player's own start** (`labelDelay`); a player who starts before the word needs a numeric `labelDelay`.
- **Points pace** (built for `videos/city-part-4`): the `pace` card. A line chart of a team's points after each matchday against what the model expected: both lines draw across, pins mark chosen matchdays
  (a dot on the actual line and a small label; `dy` moves a label above or below), and on `gapAt` a red bracket pops with the gap ("−8"). `expected`, `actual` (cumulative points per matchday),
  `pins: [{i, label, color, dy, at|t}]` (a pin with `at` pops on its word, otherwise as the line reaches it), `startT`, `dur`, `linear` (draw at a constant pace), `gapLabel`, `names`, `title`, `w`, `h`.
  Part 5 used it as a title race: `expected` = the best of the rest's points after each matchday (`names: {expected: "best of the rest", actual: "Man City"}`), cut at the matchday where the lines meet. Expected points come from `data/extra4.py` (the model's own expectation for each fixture, including the chance
  Haaland and Foden miss it). Use it for "the table says X, the model says Y" re-hooks.
- **Like pledge** (built for `videos/city-part-5`): the `pledge` card. "If this comment gets 30 likes we sign him": the comment as written (`handle`, `text`), a heart counter that counts up to `likes` against a bar of `goal` segments
  (`likeAt` starts the count, `dur`), a red "N SHORT" pill on `shortAt`, then a stamp with the outcome (`result`, `resultAt`, `resultColor`): `title`, `neededLabel`, `w`. Show a real viewer comment only as it was written
  (the user's own screenshot) and credit only a public handle the user has shared; `CREDIT = None` in the video's `gen.py` hides it.
- **League membership for a new season** (`videos/city-league-two/data/l4model.py`): last season's simulated league minus the promoted and relegated clubs, plus the clubs that come in. Clubs from the
  Championship are rated by fitting that league's real results (`fetch_ch.py`, ESPN's scoreboard one day at a time: date ranges give a 400) and moving them onto the League One scale with the real
  Championship v League One cup ties (`gap_ch.py`); clubs from League Two move across with the League Two bridge. Stand-ins are today's real tables (Part 2's convention).
- **Pass-through words are exempt from the edge check:** a `flytext` with `settle: false` or `mode: "through"` is meant to cross the frame edges.
- **Seesaw scoreline** (built for `videos/yamal-messi-19`): the `seesaw` card. A back-and-forth match told goal by goal: chips pop on each team's side
  (`left`/`right: {name, color, text}`) with minute, scorer and the new score, joined by a dashed zig-zag. `items: [{side, min, who, score, at}]`, `title`, `w`, `rowH`.
  Use it when goals are minutes apart (a `timeline` can't separate them).
- **xG spheres:** the `xg` card. Glossy spheres sized by expected goals with the value counting above: `items: [{label, value, from, color, at}]`, `max`, `title`.
- **Half-time swing:** the `swing` card. Rows `[{label, from, to, at, decimals, good}]`: 1st-half number on the left, an arrow draws, the 2nd-half number counts and glows
  green (`good`) or red. Great for "what changed" tactics stories.
- **Drawn player card** (backlog item, built): the `pcard` card. A gold-framed trading card with the player drawn chest-up and a tag strip ("MALEN · 17' PEN");
  `player`, `tag`, `side`, `shiftX`, `w`, `h`. We never use real photos in the video.
  `stats: [[value, label], ...]` adds mini stat chips over his head (user: lesser-known players need a quick "who is he"; real, current stats only:
  defenders clean sheets + goals/assists, strikers goals + assists, keepers clean sheets + saves per game), `statsNote` ("14 starts · League One") under the card.
- **Squad card** (built for `videos/city-squad-update`, user idea: "FIFA-style cards"; never say FIFA on screen): the `scard` card. A collectible-style walkout: a rarity-coloured light burst, the card enters, the rating counts up,
  stat rows pop in, a shine sweeps across, sparkles on gold and elite. `name`, `pos`, `ovr`, `rarity` (`bronze` under 65, `silver` 65–74, `gold` 75–84, `elite` 85+), `player` (our drawn figure, as on `pcard`), `badge` (stylised shield),
  `ribbon` ("FAN PICK"), `rows: [{label, cells: [[value, label], ...]}]` (one row centres itself), `foot` ("sim rating · sim stats": always say they are simulated), `entry` (`flip|drop|left|right|zoom`), `scale`, `tilt`, `dx`,
  `snap: true` (final numbers at once: use it with `delay: -1.25` on frame 0 so the hook is readable and still shining), `mini: true` (a legend chip: just the `ovr` text and the `pos` text). Pairs at `scale` 0.8, `dx` ±235 fit the frame;
  two cards in a fan need `dx` ±220 or more or their stats overlap. The `lineup` card's discs can carry a rating (`ovr`, `color`, `ink`) and a red dashed ring on a word (`warnAt`).
- **Ratings and stats for a squad video** (`videos/city-league-two/data/squad.py`, never invent them): rating = 60 + 80 × the goals per game a player adds to City's goal difference v an average League One player in his slot, from the
  model (60 = average). The sim only records scores, Haaland's and Foden's availability and Haaland's goals; every other goal and assist is shared out after the fact with a seed fixed before running (2030), by the model's attack weights
  (67% of goals carry an assist, the real League One share), with no score changed and Haaland's totals untouched. Say "simulated" on every card and in the description.
- **Yellow card:** the `redcard` card with `"color": "#f7d117"` (then `hideAt` and a red one for a second yellow).
- **Kit clash check:** when two teams' kits are close (United red v Roma maroon), use the away kit they actually wore (Roma played in black).
- **Hooped kits:** `kit.hoops: [c1, c2]` gives horizontal bands (QPR, Celtic).
- **Headers:** `hops` take `at`/`lag` like everything else and now work on any player (no `action` needed). For a header, time the cross `ballpath`
  to end on the word, a hop peaking there and the header `ballpath` starting from the head. Film it side-on or 3/4 so the ball isn't hidden by the scorer.
- **Shots must be visible:** never film a goal straight from behind the shooter along the ball's line (the body hides the ball). Offset the camera a few metres sideways.
- **Booth push-in:** the booth scene now slowly zooms 1 → 1.15 over each beat (linear, so it never stalls) (`zoomFrom`/`zoom` override), so it's never static.
- **Scales:** the `scales` card. A golden balance with two name plates (`left`/`right: {name, value, color, text}`); the beam wobbles and settles toward the
  bigger value (`tilt` exaggerates a small gap, `arm` sets the width). Good for "did X deserve it over Y" endings. Example: `videos/kane-ballon` beat 10.
- **Poll sticker** (`poll`: `question`, `options: [{label, color, fill, pct}]`, tapping finger) and **comment bubbles** (`comments`: `items: [{text, x, y, color}]`,
  float up like a live chat) are comment-bait endings. Bubbles are example opinions we wrote, never presented as real viewer comments. Mock-ups: `videos/_mock-ending`.
- **Tale of the tape:** the `tape` card. Two names (`left`/`right: {name, color}`), and for each of `rows: [{label, left, right, at, floor}]` bars slide out
  from the middle while the numbers count; the bigger side turns gold. `caption` + `captionAt` adds a pill underneath. Use `floor` to exaggerate small gaps.

- **Dec 2026 visuals** (user picked them; `engine/fx.js`, loaded after engine.js; test spec `videos/_test-newfx`; first used in `videos/neymar-mbappe`):
  - **Glass shatter transition:** beat `"transition": "shatter"` (+ `shatterPoint: [x, y]`, `shatterSeed`), or `"shatter": true` next to another transition (e.g. `tv`). The previous beat's
    last clean frame cracks from the point, then breaks into shards that fly out and fall, revealing the new beat; `glass` sfx. **`crackAt`** (+ `crackLag`) on the beat *before* cracks the
    picture on a word (from the next beat's `shatterPoint`), so the shatter breaks a pane that is already cracked (the Neymar hook: the picture cracks on "arrived"). A thumbnail can use `crackT`.
  - **Dive into a TV:** beat `"transition": "tv", "tv": {diveAt|diveT (+ diveLag), dur (1.0), chyron, sub, bug, player (the guest's look, drawn chest-up; `outfit: "suit"`), studio: [c1, c2], show: "talk"|"scene"}`:
    a dark living room (lamp, sideboard, plant, two viewers' heads), the TV shows a drawn interview, the room pushes in, and on the word the camera flies through the screen into the beat's own scene.
    Give that beat no cards (they would sit over the room) and let the next beat carry on in the same scene.
  - **Plinko of simulated seasons:** the `plinko` card. Balls drop through a peg board into finishing-position bins: `dist: {pos: pct}`, `positions: [lo, hi]`, `n` (100), `each` ("1 ball = 100 seasons"),
    `startAt`, `dur`, `zone: {from, to, label, color}` (balls landing there turn red), `count: {label}` (live % in the zone), `stamp: {text, sub, color}` + `stampAt`, `firstLabel`, `title`.
  - **Route map:** the `route` card. A dot-matrix world map (`engine/worldmap.js`, Natural Earth land, rebuilt by `engine/make_worldmap.py`); gold arcs fly from stop to stop with a ball at the head,
    pins pop with chips: `stops: [{name, sub, lon, lat, value, prefix, suffix, badge, color, at, dur, dx, dy, bend, from (index of the stop the arc starts from; false = a pin with no arc), pin: false (arc only), line}]`,
    `view: [lon0, lat0, lon1, lat1]`, `total: {label, prefix, suffix}`, `labelScale` (1.25), `title`. Two transfers into one city = two pins with `from: false` and two arcs into the same place.
  - **Heat-map calendar:** the `heatcal` card. Months of day squares light up by goals per day as a sweep passes: `from: "2026-01"`, `months`, `days: {date: n}`, `played`, `sweepAt`, `counter: {label: "{n} goals in 2026"}`, `mark: {date, label, at}`, `ghost`.
  - **Odometer:** the `odometer` card. Mechanical digit wheels roll with a real carry from `from` to `to` (`rollAt`, `dur`, or `steps: [{value, at}]`), `target` (gold housing, confetti and a flash when it lands), `togo: "{n} TO GO"`, `label`.
  - Also: `kit.band: [colour, edge]` = a PSG-style centre band; players take **`pathAt`** (+ `pathLag`): he stands at his route's first point and sets off on the word (`pathT` counts from that word);
    split-screen players take `labelUntilAt`; the check now places split-screen labels in their own half; the new cards resolve every `...At` phrase and every `at` inside their lists by themselves (`cues.py` GENERIC).
  - Built for `videos/ronaldo-1000`: `tape` rows take `suffix` ("%"); `varcheck` takes `badge` (default "VAR"; "DATA" for a dispute that is not a referee's decision, e.g. a goal the match data gives as an own goal);
    `tickets` take `stampDy` (55 = over the score row) and `stampScale` so a long stamp ("MOST LIKELY") clears the team names; the odometer's `label` now sits on a pill under the housing.
    A `photofinish` race is a good way to show two chances side by side ("80% counted, 72% not"): `floor` about 60 leaves room for the gap pill, keep `gap` short ("−8").
  - Built for `videos/united-relegation`: rig action **`despair`** (both hands go to his head, knees soften, and he holds it: a defeat; use it in a split screen, where `fall` drops him out of the frame);
    `swing` takes `leftHead`/`rightHead` (column heads on dark pills, e.g. "so far" / "needed") and per-row `toAt` (the second number shows "?" until it counts on that word);
    `trapdoor` items take `rattle` (seconds a `stay` item keeps shaking: "will it hold?") and `glow: false`; the plinko's bin labels now clear its live % counter.
    **A plinko or odds grid must show the same % the voice says:** pass whole balls per place, with the relegation bins summing to the rounded % (`balls()` in `videos/united-relegation/gen.py`, largest remainder).

From statbolthq (FORMAT.md Reference 6; demo `videos/_test-statbolt`). Tips, not rules: mix them with the Story Gaffer look.
- **Word-by-word captions:** spec-level `"captions": true` swaps the headline for live captions of the VO, word by word from the real voice
  timing, showing the current phrase only (`captionMax` words, default 5). Names and numbers get a blue selection box automatically;
  add `"keys": ["word", ...]` on a beat to box more. Options: `captionY`, `captionSize`, `captionBox` (colour). Frame 1 shows the opening
  phrase whole, so it still works as a thumbnail. Best for fast play-by-play or breakdown videos; keep headlines for stat-led videos.
  Alternate between the two so the channel doesn't feel samey.
- **Tactics board:** the `tactic` card. A whiteboard half pitch "drawn from match reports". `players: [{n, x, y, team: home|away, name, label: "left", nameAt}]`
  (x, y are 0–1 on the board, goal at the top), `home`/`away` colours, `ball` (starting player index), `moves: [{from, to, at, dur, kind: pass|run|shot, curve}]`
  (from and to are player indexes or `[x, y]`; marker lines draw with the ball, X at each pass start, names appear as players get involved),
  `cam: [{at, s, x, y}]` to zoom and follow the move (each move starts on its word), `note`. It's clipped below the captions. This is the backlog's pitch map, built.
- **Stacked counter:** the `stack` card. `items: [{value, label, at, color, gold, prefix, suffix, decimals}]`. Each new stat counts up big and pushes the older ones up, smaller and dimmer.
- **Shot map on the pitch:** the `shotmap` card (stadium). `shots: [{x, z, blocked, goal, at}]` in metres, `step`, `blockedAt` (blocked shots turn red with an X), `color`.
  Use a high camera looking down at the box.

**Idea backlog: don't forget it (user asked).** Every video should use at least one backlog item, or invent a new one, and build it into the engine:
- A calendar or season heatmap of goals.
- A world map with a route line, for transfers or tournaments.
- A whip-pan or zoom-through-the-number transition between scenes.
- A dive-into-a-screen transition: the next scene starts on a tablet or phone lying on a stadium seat, and the camera flies into it (statbolthq).
- A drawn player card (polaroid with a caption line) that slides in beside a graphic when a player is named.
- A shirt-number morph: one shirt number flips into another (for heirs to a number, e.g. 7s and 10s).
- Formation chalk-lines: a 4-4-2 drawn on the pitch that rearranges into a new shape.
- A stopwatch or speed-gun readout for fastest goals or sprints.
- ~~A league-table climb~~ (built: the `climb` card).
- A tilted full-pitch tactics board in the Half Space style (FORMAT.md Reference 7): 3D pucks with the position on them, unit lines, a shaded block, a red trigger ring, a gold "chapter" tag, yellow highlighter captions.

## spec.json
```jsonc
{
  "brand": "theo6k", "accent": "#3FE0C5",
  "beats": [{
    "kicker": "Premier League 2015/16 · The odds",   // small caps label; inherited by later beats until changed
    "headline": "August 2015. Leicester at [5000-1].", // [brackets] = accent colour; <= ~9 words, ends with a full stop
    "vo": "Spoken line for this beat",                // drives estimated timing before the real VO exists
    "scene": { "type": "stadium", "crowd": ["#1d4fb8", "#ffffff"], "seed": 4 }, // or {"type":"stage"} / {"type":"studio"}; inherited
    "zoom": 1.1, "zoomFrom": 1.0,                     // stage only: camera push-in (instead of "camera")
    "camera": "aerial|high|stand|pitch|player|side" or { "pos": [x,y,z], "tgt": [x,y,z] },
    "camFrom": "...",   // starting camera for beat 1 or for a cut
    "cut": true,        // hard cut instead of a camera glide from the previous beat
    "move": 3,          // seconds for the camera move (default min(2.4, 80% of the beat))
    "players": [{ "name": "Vardy", "num": 9, "x": 0, "z": 0, "enter": "walk|fade", "fromZ": -4,
                  "pose": "arms_up", "trophy": true,
                  "sx": 0.5, "sy": 1610, "scale": 1,          // stage placement (fraction of width, feet y px)
                  "ghost": true,                               // translucent "past player"
                  "tag": 61, "tagLabel": "Goals", "tagDelay": 0.4, // gold number above the head
                  "kit": { "shirt": "#1b4fb5", "shorts": "#fff", "socks": "#1b4fb5", "text": "#fff",
                           "stripes": ["#a50044", "#004d98"] /* or "checks": [c1, c2] */ },
                  "skin": "#e7b593", "hair": "#4a3324" }],   // omitted = inherited, [] = none
    "confetti": true,   // + "confettiAt": "phrase" to start it on a word
    "focus": 0.5,       // 0–1: blur + darken the scene behind the cards (eases between beats)
    "lights": 0.5,      // 0–1: scene lighting; < 1 = darker, hazy, moody
    "fans": true,       // stadium: blurred foreground crowd silhouettes
    "accent": "#FF4D5E",// headline accent colour for this beat only
    "sway": 1,          // camera handheld sway amount (0 = locked off)
    "card": { ... } or "same" or [ "same", { ... } ]   // omitted = no card; arrays stack cards
  }]
}
```
World units are metres. The pitch is 68×105 and centred on the origin, the camera looks toward +z, and players face away from the camera.
Use the `player` camera for one hero player at (0,0). Cards then go at `"pos": "low"` so they sit below the player's feet.

Card types (`pos`: top | mid | center | low, or `y` in px):
- `big`: `value`, `prefix`/`suffix`/`decimals`/`comma`, `label`, `size`, `style: "accent"` (default is gold)
- `flip`: `groups: [{label, value, digits}]`, optional `side: {top, big, bottom}` (date box), `label`
- `table`: `rows: [{pos, name, color, color2, pts, highlight}]`, `pill: "+7"`, `label`
- `dots`: `n` (+`filled`) or `states: ["hit","miss",...]`, `label`, `caption`, `step`
- `vs`: `items: [{label, value, accent}]`, `label`
- `bars`: `rows: [{name, value, accent, color}]`, `max`, `label`
- `orb`: percent fill ball (Ballon d'Or style), `value`, `label`
- `ballnumber`: a number built from footballs that fly in, then scatter on exit. `text`, `size`, `label` (with `{n}` counting to `count`)
- `balls`: a row of ball icons popping in. `n`, `label`
- `ruler`: an age or year line. `min`, `max`, `step`, `left`/`right` end labels,
  `markers: [{value, label, accent, side: "above"|"below", len}]`, `bracket: {from, to, label, y}`, `style: "dots"` for a dotted timeline
- `trophies`: pedestals rising from the floor. `items: [{kind: cup|worldcup|ball|ballondor|boot, sx, h, size, label, text}]`, `floor`.
  `ballondor` is the realistic trophy (seamed gold ball on a tapered gold pedestal); use it for any Ballon d'Or, and plain `ball` for a generic gold ball.
  Use `h: 0` for a floating prop (e.g. a gold ball above a player's head)
  `stagger` (seconds between items, default 0.5) and `rise` (default 0.9): use `stagger: 0, rise: 0.55` when a line ends soon after the trophies are named.
- `board`: split-flap departure board, the star graphic of the free-kick reel. `rows: [{name, value, prefix, from, strike}]`, `label`,
  `focus` (row index, gold highlight) or `focusPath: [{t, row}]` (the highlight walks in time), `caption` + `captionAt` (pill underneath),
  `swapAt` (when corrections flip), `cols`/`vcols` (name and value widths). A row with `from` shows `from` first, then a red strike,
  then flips to `value`. Give it an `id` to carry it across beats: changed cells flip, the highlight slides and nothing re-enters.
- `pen`: TV-analysis marker drawn live over the shot (the user liked this look). `strokes: [{kind: ellipse|arrow|line|x|text, t, dur, color, width, ...}]`
  in screen px. Ellipse: `cx, cy, rx, ry`. Arrow and line: `points` (3 points make a curve). X: `cx, cy, r`. Text: `text, x, y, size, rot` (Permanent Marker font).
  `dashed: true` gives a run line. With the `player` camera the hero stands at x≈540 with feet at y≈1325 and head at y≈860.
- `pen` with `"anchor": 0` pins the strokes to a player (index in `players`). Coordinates are then in player-heights from the feet
  (`cx: 0, cy: 0` = feet, `cy: -1` = top of head, `rx: 0.36` ≈ shoulder width). Use this so marks follow the player and always fit.
- `pen` strokes with `"layer": "under"` are drawn on the pitch **behind players and cards** (user wants circles and rings under the player's
  feet or behind his body, not on top of him). Use `under` for rings and circles around players. Text, arrows and Xs stay on top.
- `ballpath` with `"world": true` takes points in pitch metres `[x, y, z]` (stadium scenes) and projects them through the live camera.
  `flash: false` = saved or not a goal (the ball disappears at the end); `slowmo: false` gives constant speed. Chain several for save → rebound → goal.
- `receipt`: a thermal receipt that prints line by line (money stories). `title`, `sub`, `lines: [[label, value, accent?]]`, `total: [label, value]`, `step`.
- `stamp`: a rubber stamp that slams down with a shake ("GUILTY", "APPEALED"). `text`, `sub`, `rot`, `size`, `color`, `dx`.
  Stamps are solid and clean on a dark backing plate (the sub line gets its own dark pill). **Never add grunge/ink-speckle textures to any graphic**
  (user: the speckled stamps looked "mouldy", you couldn't read them). Never use `destination-out` on the main canvas either: it erases the frame
  behind the card and shows up as black holes.
- `vs` also takes `size` (number size) and `colW` (column width) so wide values like "80/80" don't collide.
- `meter`: a vertical tube filling with balls. `value`, `max`, `markers: [{label, value}]`, `icon: {kind, label, dx}`

## Files
- `engine/engine.js`: the canvas renderer (scenes, players, cards, text, timeline, SFX cue list)
- `engine/render.js`: Playwright frame capture to ffmpeg
- `engine/sfx.py`: synthesises the whoosh/tick/pop/impact/crowd track
- `build.py`: VO alignment, render, SFX and final mux. Outputs go to `videos/<slug>/out/` (gitignored).
- `engine/posts.py`: checks a video's `youtube.md` and `social.md` against the platform rules in step 5.
- `videos/<slug>/data/fetch.py` (match videos): pulls ESPN's feed into `data/*.json`; `gen.py` asserts on it.
- **TikTok cover (user, 8 Dec 2026: "make sure this fits as a TikTok thumbnail"):** TikTok's profile grid shows only a centred ~3:4 crop of the 9:16 cover (y 240–1680 of 1920) with a view count
  bottom-left (most guides; TikTok publishes no number, some say a centred square). So every video also gets `thumbnail_tiktok.jpg`: the same picture with everything that matters between y ~330 and ~1580
  and nothing important bottom-left (`thumb/gen.py` writes `thumb/tiktok/spec.json` too; examples `videos/ronaldo-1000`, `videos/city-part-8`). A stamp over a busy crowd takes `plate: 0.85` (its dark backing, default 0.55).
