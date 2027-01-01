# Theo6k reels

This repo turns a football script into a finished 9:16 animated reel in the Story Gaffer style
(see FORMAT.md). Brand: **theo6k**, shown as a **blue shirt with yellow trim and a yellow 6** next to the name (user's choice; default
`brandStyle: "shirt"`, also on the end screen). Other styles exist (`classic`, `pill`, `ball`, `scoreboard`, `marker`; see `videos/_mock-brand`). Accent `#3FE0C5` (teal) for stadium videos, `#E9B949` (gold)
for theatre-stage videos (awards, "greatest ever", debates).

Two looks:
- **stadium**: 3D stadium with camera moves. Best for match and season stories. Demo: `videos/leicester`.
- **stage**: theatre with red curtains, gold balconies and a spotlight on each player. Best for awards, comparisons and "who's the best" stories. Demo: `videos/modric`.

**Where things are (split on 9 Dec 2026 when the user asked to streamline; every rule was kept, only moved):**
- `CLAUDE.md` (this file): the workflow and every standing rule.
- `TOOLBOX.md`: how to build each animation: every card type and its keys, the animation techniques, the spec format and the idea backlog. **Read the parts you need before writing a `gen.py`.**
- `SERIES.md`: the Man City in League Two series, part by part (seeds, scripts, results). **Read it before any series work.**
- `ANALYTICS.csv`: the channel's numbers per video, from the user's YouTube Studio screenshots (add a row whenever they send new ones).
- `python3 engine/catalog.py` shows how often each graphic, transition and scene has been used (`--suggest` lists the dusty ones); `videos/_gallery/` has a picture of each graphic.

## When the user asks for video ideas
Give **10 ideas: 7 from recent news and 3 evergreen** (user preference). For the 7, search widely first: this week's results, records,
awards, transfers, controversies and articles across the major leagues and international football. Pick the stories that are most video-worthy for
virality: surprise, conflict, a record, a big name, and a clear hook number. For each idea give the hook line, the story in one line, the
visuals (which tools or backlog items), and what still needs fact-checking. End with your top pick and why, and list the sources.

## Series in progress
- **Man City in League Two** (everything part by part, with seeds, scripts and results: `SERIES.md`; plans and seeds: `videos/city-league-two/plan.md`). Parts 1–10 are built;
  City won the Championship in Part 8 (102 points) and are in the Premier League for season 5.
  - **Ask the user the length before every new part** (they asked for this reminder). The series goes on (user, 10 Dec 2026).
  - **Every season-ending episode says and shows who else went up and who went down** (user, 25 Nov 2026, after a viewer asked "who else went up?"), even when City win the title,
    so the sim always plays the play-offs for the other clubs. Show it with the `fates` tiles.
  - Seeds and plans are fixed in `plan.md` before anything runs; each new part replays the earlier ones and asserts them.
  - **One season engine from Part 9 on:** `videos/city-league-two/data/season.py` (the sim) + `parts.py` (a config per part: season, seed, matchdays, City's model by matchday, signings).
    `python3 season.py verify` replays Parts 6–8 and every saved odds number exactly; a new part is a `PARTS` entry (and a `SEASONS` entry for a new league), never a new copy of the loop. A league with no play-offs (the Premier League) is `playoffs=False, auto=4`.
  - **Every part shows the whole team's ratings** (user, 10 Dec 2026: "keeps the viewer updated on who's in the team and what rating they are"): a `rerate` beat with every player's
    last-part rating → this part's (▲/▼, new signings NEW, the bench under a divider), narrated ("The whole team… Haaland: ninety-nine. Bowen: up eighteen."), and the closing line-up shows the
    same ratings. **Scale: Part 8's (Championship) scale, capped at 99** (the user's choice; Haaland is 109 uncapped), said on the card. A full preview always comes before the final.
  - **Players are rated on their own numbers from Part 9 on** (user, 8 Dec 2026; `p9model.py`, `p10model.py`). Part 10 (matchdays 20–38, Rice signed) finished season 5: **City 2nd, Arsenal champions, Man United relegated**; it ends on a summer poll
    (Doyle → Gabriel, McCracken → Verbruggen, or O'Reilly → Lewis-Potter). **Part 11 = season 6, City in the Champions League**, with the poll's winner.
  - **Part 10 is in real 3D** (user, 31 Dec 2026: "make part 10 with new style"; carry on in 3D unless the user says otherwise): scene `world3d`, `set: "stadium"`, with the 3D league props (staircase, trapdoor, trophy, rating tags) in `TOOLBOX.md`.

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
     **Rendering is done in pieces that are kept (31 Dec 2026, user: "optimise rendering times"):** after a fix, the same command only renders the beats that changed and their neighbours (`out/_pieces`), so re-run the whole draft or preview freely. 3D videos: a 1-minute draft takes about a minute.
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
   **Eleven v4 ignores the `<break>` tags** and runs lines together (about 0.3 s apart), so a short line can leave a shot under 2 s. `build.py` fixes this itself
   (`fit_short_shots`, first used on `videos/real-arsenal`): it stretches only the pause at the end of each short shot with just enough silence (at most 0.6 s), then syncs again.

   **Background music is on by default (user, 31 Dec 2026: "a little background music… in your stage of creation").** `engine/music.py` writes an original track for every video (all synthesised, no samples,
   so there is nothing to claim) and `build.py` mixes it 14 dB under the voice, dipping while the voice speaks. Give each spec `lib.save(..., music={"style": "chase", "levels": [one 0–4 per beat]})`: see `TOOLBOX.md`, "Background music".
   **One final only, with the music in it** (user, 1 Jan 2027: "In future just one with music please"): `<slug>_final.mp4` goes on YouTube, Instagram and TikTok. Never make or send a music-free copy unless they ask
   (`--music none` makes one). **Never a TikTok download on another platform**
   (it carries the watermark, and TikTok's sounds are licensed for TikTok), and never put a copyrighted song in the video ourselves. Previews carry the music too, so the user can judge it.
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

## What the channel's analytics say (updated 9 Dec 2026 from the user's YouTube Studio screenshots; the numbers are in `ANALYTICS.csv`)
- **Stayed-to-watch is up from ~50% (Nov) to 57–64%; the target is 60–70%+** (roughly what a Short needs to be pushed wider; Parts 6 and 8 are the first above 60%). Best: City Part 8 (63.8%, two clashing numbers: "United were 84% favourites. City won the league") and Part 6
  (61.2%, a rivalry in an impossible place). Worst: the United relegation sim (49.1%), with a sharp swipe-away in the first 9 s: beat 1 stacked four cards (trapdoor, odds grid,
  stamp, HUD) and beat 2 was a list of stats. **So: one big moving element on frame 0, and beat 2 must move the story on, not list numbers.**
- **Views stall at about 1–1.3k after the first day** unless the subject is a global name with a "final" claim: Ronaldo's 146 (4.7k views, 77 likes, +6 subscribers) and Kane left
  out of the World XI (2.6k, still rising weeks later). Both were 54 s long.
- **Shorter holds better:** Ronaldo 1,000 (56 s) had 85% average viewed; Studio flagged Part 8's 82 s. Aim for 50–65 s and go longer only when the story needs it.
- **Two audiences:** the City series is young and British (13–17, UK 43%, a quarter of viewers returning); the big-name stories are 35–44 and global (India, UK, US; 98% new). Write each hook for its audience.
- **Subscribers are low everywhere (0–6 per video).** The spoken "Follow for more." on the end screen started on 8 Dec: compare it over the next batch.
- Search brings about 3–4% of views (37–45 a video); the Shorts feed brings almost all the rest.
- From November: person-v-person conflict on big clubs does best ("Cunha won it… then Carrick sent him off"; "Mbappé has NEVER beaten Yamal"); controversy gets the comments;
  pure record stories without a villain sit around 1k; the hybrid toy style was the weakest (39% stayed), so treat toy as unproven and default to the normal style.
- So: a named conflict or a "you're wrong / it's over" claim on a big name, in plain words on frame 0; open mid-action; one big moving element; a **re-hook around the middle**
  ("But here's where it gets weird…") with a pattern break on screen (cut, freeze, VHS, flytext); end on a question that splits fans; reply to every comment in the first hour.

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

## Animate, don't slideshow (user direction): the rules (how to build each one: `TOOLBOX.md`, "Animation techniques")
The user wants videos that look like a cartoon match, not numbers on a grey background. Show the story happening:
- **Players act** on the word (kick, dive, celebrate, run, slide, fall, despair, siu); **the camera reacts** (punch-ins, shakes); **the ball is real** (resting, shots, dribbles, depth-sorted with the players).
- **Running is real** (user: Messi "keeps running on the spot"): players run along paths and cover ground, arms swing in front of the body (the old run looked goofy), dribblers keep the
  ball at their feet, and the camera tracking a runner moves at a constant (linear) pace.
- **Saves are real** (user: the keeper "doesn't actually save shots"): the ball ends in the keeper's gloves; film saves from in front of the goal. **Only goalkeepers dive**
  (user: "why is the defender going to save the ball?"); an outfield "dive" is a block.
- **Every goal clip has a keeper in the goal and one or two defenders** (one closing the shooter down, one covering), never standing still; the shot clearly beats the keeper and
  the ball never passes through a player.
- **The shooter is on screen for the whole run-up and strike** (user: "the player takes the shot off screen. Why?"), and never filmed straight from behind along the ball's line.
  Check stills at the start of the run-up, not just after the goal.
- **Strong foot** is checked for every named player; **celebrations fit the player** (user: Ronaldo "jumping up and down like a goofball": use `siu`; the generic loop only for unnamed players).
- **Clean tackles look clean** (user: the tackle looked like a foul and the ball vanished): the runner hurdles, the ball goes on to a team-mate; `fall` only for a foul.
- **Goals are choreographed, never lifeless** (user, Nov 2026: "defenders standing still, Haaland standing still… lifeless"; the keeper "moves like a robot"): use the goal, penalty,
  cross, divot and free-kick builders in `engine/lib.py`; keepers use the jointed rig.
- **Shots are full of life** (user: "more excited and more animated"): the automatic hype pass (run-up, punch-in, swing, shake, flashes) stays on unless there is a reason.
- **Drone replays, cinematic celebrations and hero close-ups** are user favourites for big moments.
- **Portrait framing:** stage the action in depth, keep other players away from the camera's path, and place cameras with `engine/proj.py`.
- **Prefer scenes over plain graphics**: show events happening in the stadium, booth or another place; cards support the action rather than replace it.

## Visual richness: required on every video
- **Every video must be visually rich.** Every beat shows its information through an animated data graphic, effect or transition
  (counters, boards, tables, rulers, trophies, ball-numbers, strikes and corrections, camera moves, depth and lighting changes).
  Never a headline over a static background.
- **The user's references are examples, not a complete list.** Reuse the techniques below freely, but also **invent new, fitting
  graphics and transitions** in the same style when a story calls for them. Build them into the engine as new card types or effects and document them in `TOOLBOX.md`.
  Aim for each video to bring at least one fresh idea, so the channel doesn't feel repetitive.
- A new screen recording or note from the user adds to this pool of ideas. It doesn't become a rigid rule. Pick what suits each story.

- **Variety is checked, not remembered** (9 Dec 2026, user: "more variation… building on and on"; an audit of 46 videos found stamps in 37, a poll ending in 10 of the last 12,
  the whip in 240 of 298 transitions, the stadium in ~90% of beats, and 1 beat in 5 repeating the graphic before it). `engine/variety.py` runs inside the check (or alone:
  `python3 engine/variety.py videos/<slug>`):
  - **Fails** when two beats in a row share the same main graphic (accents such as stamps, fly-in words, pens, HUDs, score bugs and balls don't count, nor does a card carried on with the same `id`).
  - **Warns** when one transition type is more than half of the transitions, the stadium is more than 75% of the beats, the ending type or the hook pattern repeats the previous video's,
    or the video misses its **novelty budget: one new build** (a graphic, transition, scene or effect no earlier video has: say what it is in the spec's `"newBuild"`) **and two dusty graphics**
    (not used in the last 10 videos: `python3 engine/catalog.py --suggest`).
  - The spec names its hook in `"hookPattern"` (clash, wrong, stakes, lied, result, breaks, countdown, rivalry, question) and `lib.save()` takes `hook=`, `new_build=`.
  - **Endings rotate.** A poll only when the vote changes the story (the City signings); otherwise a split-screen X-or-Y, a scales verdict, "guess the score/game", comment bubbles or a cliffhanger.

## Standing rules that live with the tools (each is also in `TOOLBOX.md` next to its tool)
- **Use the theatre stage sparingly** (user: it felt overused): at most 1–2 stage beats per video; prefer stadium, booth and studio.
- **Variety rule (user):** no two consecutive beats share the same layout or graphic. **Faster switches (user):** cut or whip about every 2–3 s, never a hard cut under about 2 s.
- **Badges are stylised shields in club colours with initials, never real crests** (trademarks). Newspaper mastheads are fictional. **We never use real photos** (drawn players only).
  Never say "FIFA" on squad cards.
- **Never put words in a real person's mouth:** goodbye letters are illegible scribbles, phone captions are plain facts, comment bubbles are example opinions we wrote and never shown
  as real viewer comments. A real viewer comment is shown only as written (from the user's screenshot), crediting only a public handle the user has shared.
- **Never add grunge or ink-speckle textures to any graphic** (user: the speckled stamps looked "mouldy"), and never use `destination-out` on the main canvas (it punches black holes).
- **Everything stays on the page (user):** no card cut off at an edge, no text hidden behind another card; cards clear the headline automatically (user: cards overlapped a two-line headline).
- **Card sounds never outlast their shot** (user: the dot-grid pops ran on into the next scene).
- **Simulated numbers are always labelled:** the SIM HUD on every simulated beat (stamps at y ≤ 1560 there), "simulated" on squad cards and in the description; a plinko or odds grid shows the same % the voice says.
- **Kit clash check:** when two teams' kits are close, use the away kit they actually wore.
- **History stories:** check the club's own site and at least one other source; drop details only one retelling has; say "the story goes" for legend.
- **Never invent stats**; `gen.py` asserts every number it uses.
- **Viral quotes are checked before they go in** (1 Jan 2027, `videos/jj-gabriel`: "his dad asked United to retire the shirt" had 3 million views and came from a satire account). Look for the reader note on the post, the account's own bio and a real
  outlet reporting it. If it is made up, tell the user, and use it only as the "here's where it gets weird" twist, stamped as what it is.
- **Keep the ending on the story's own people** (user: "Why the end does it talk about Pogba and Odegaard?"): no closing comparison with players the story isn't about. Tell the whole story, with the people in it.

## Tool index (keys, examples and test specs in `TOOLBOX.md`; a picture of each graphic in `videos/_gallery/`)
- **Scenes:** stadium (big ground; `ground: "small"` = lower-league ground), stage, booth, studio, split screen, toy (unproven), **world3d** (real 3D: a mountain climb or a night stadium with physics, crowds, smoke and motion blur; first used in `videos/raphinha-messi`; transfer and story props, including a dressing room, in `videos/jj-gabriel`).
- **Transitions and effects:** whip, vhs, polaroid, shatter (+ `crackAt`), tv dive, flytext `through`, sweep (golden light wipe); freeze frame, glitch, speed lines, letterbox drone replay, orbit, punch, shake, confetti, flashes, pixel vanish/appear, captions.
- **Numbers:** dial (guess wheel), big, flip, stack, odometer, ballnumber, claynum, balls, rain, meter, orb, stopwatch, clock, coin.
- **Comparisons:** tape, scales, photofinish, vs, bars, swing, xg, ladder, gauge, crown, ruler.
- **Tables and seasons:** table, climb, lift, rerate, board, form, pace, fates, trapdoor, divisions, sinking, streak, tally, chalk, tickets, heatcal, calendar, crossoff, timeline, seesaw, shotline, race (accent: a two-runner progress bar).
- **Simulation:** simhud, simrun, plinko, odds.
- **Match:** scorebug, ballpath, ball, shotmap, passweb, tactic, whiteboard, lineup, varcheck, varlines, pentrack, puff, redcard, subboard, pen.
- **People and props:** pcard, scard, photo, phone, letter, newspaper, shelf, trophies, shirtflip, career, route, ledger, receipt, leak, vehicle, dog, ballot, pledge, drawpot, rank, poll, comments, stamp, shout, sound.
- **Toy style (unproven):** toyresults, toytable, toydoors, toyquote.
- **Builders in `engine/lib.py`:** `goal`, `goal_dribble`, `goal_checkback`, `goal_curler`, `goal_divot`, `goal_cross` (`header=True`), `penalty`, `freekick`, `bundle`, `disallowed`, `clean_tackle`, `foul_from_behind`, `dribble_ball`,
  `hud`, `bug`, `stamp`, `big`, `start`/`save`, `tags_count`, `thumbs`.

## Files
- `engine/engine.js`: the canvas renderer (scenes, players, cards, text, timeline, SFX cue list)
- `engine/render.js`: Playwright frame capture to ffmpeg
- `engine/world3d.js`, `engine/world3d_sets.js`, `engine/world3d_league.js` (trophy, staircase, trapdoor, rating tags), `engine/world3d_story.js` (dressing room, cloth shirts, tunnel, big screen, coin tower, present, honey jars, bees), `engine/vendor/`: the real 3D scenes (three.js + cannon-es, bundled; loaded only when a beat uses `world3d`)
- `engine/sfx.py`: synthesises the whoosh/tick/pop/impact/crowd track
- `engine/music.py`: writes the original background track from the spec's beats (styles chase, phonk, story)
- `build.py`: VO alignment, render, SFX and final mux. Outputs go to `videos/<slug>/out/` (gitignored).
- `engine/posts.py`: checks a video's `youtube.md` and `social.md` against the platform rules in step 5.
- `videos/<slug>/data/fetch.py` (match videos): pulls ESPN's feed into `data/*.json`; `gen.py` asserts on it.
- **TikTok cover (user, 8 Dec 2026: "make sure this fits as a TikTok thumbnail"):** TikTok's profile grid shows only a centred ~3:4 crop of the 9:16 cover (y 240–1680 of 1920) with a view count
  bottom-left (most guides; TikTok publishes no number, some say a centred square). So every video also gets `thumbnail_tiktok.jpg`: the same picture with everything that matters between y ~330 and ~1580
  and nothing important bottom-left (`thumb/gen.py` writes `thumb/tiktok/spec.json` too; examples `videos/ronaldo-1000`, `videos/city-part-8`). A stamp over a busy crowd takes `plate: 0.85` (its dark backing, default 0.55).
- `engine/catalog.py`: usage of every graphic, transition and scene across the videos in publish order (`--suggest` = dusty picks, `--gallery` = render `videos/_gallery/`).
- `engine/variety.py`: the variety check (runs inside `engine/check.py`).
- `engine/thumbs.py videos/<slug>`: renders the thumbnail and the TikTok cover from `thumb/gen.py` (built with `lib.thumbs()`), saves `thumbnail.jpg` and `thumbnail_tiktok.jpg`,
  and checks that every piece of text on the TikTok cover sits inside the grid's safe zone.
- `engine/posts_gen.py videos/<slug>`: writes `youtube.md`, `social.md` (with the TikTok poll) and the video's section of `SOCIAL.md` from a short `posts.json`, fills the tags to 490–500, then runs `posts.py`.
