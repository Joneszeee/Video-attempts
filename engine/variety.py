#!/usr/bin/env python3
"""The variety check (user, 9 Dec 2026: "more variation"). Runs inside engine/check.py, or alone:

  python3 engine/variety.py videos/<slug>

FAIL  two beats in a row share the same main graphic (accents such as stamps, fly-in words, pens, HUDs, score bugs
      and balls don't count, nor does a card carried on with the same "id", "same", or a tracker with the same "title" updating).
WARN  one transition type is more than half of the transitions; the stadium is more than 75% of the beats;
      the ending type or the hook pattern repeats the previous video's (a poll that changes the story: "vote": true);
      no "hookPattern" in the spec; the novelty budget is missed: one new build (a graphic, transition, scene or effect
      no earlier video has, or the spec's "newBuild") and two dusty graphics (not used in the last 10 videos).
"""
import collections
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import catalog  # noqa: E402

HOOKS = ['clash', 'wrong', 'stakes', 'lied', 'result', 'breaks', 'countdown', 'rivalry', 'question']
STADIUM_MAX = 0.75
TRANSITION_MAX = 0.5


def check(folder):
    """[(level, message)] for videos/<slug>."""
    folder = Path(folder)
    slug = folder.name
    spec = json.load(open(folder / 'spec.json'))
    a = catalog.analyse(spec)
    vids = [v for v in catalog.load_all()]
    idx = next((i for i, v in enumerate(vids) if v['slug'] == slug), len(vids))
    earlier = vids[:idx]
    prev = earlier[-1] if earlier else None
    out = []

    # FAIL: the same main graphic two beats running
    bs = a['beats']
    for i in range(1, len(bs)):
        shared = bs[i - 1]['main'] & bs[i]['main']
        carried = {t for t, _id in bs[i - 1]['ids'] & bs[i]['ids']}
        shared -= carried
        if shared and not bs[i]['same']:
            out.append(('FAIL', f'beats {i} and {i + 1} both use {", ".join(sorted(shared))} (pick a different graphic for one of them)'))

    # WARN: one transition dominates
    tr = collections.Counter(t for b in bs for t in b['trans'])
    n_tr = sum(tr.values())
    if n_tr >= 4:
        t, k = tr.most_common(1)[0]
        if k / n_tr > TRANSITION_MAX:
            out.append(('WARN', f'transition "{t}" is {k} of {n_tr} ({k / n_tr:.0%}); mix in others ({", ".join(x for x in ("vhs", "polaroid", "shatter", "tv", "through") if x != t)})'))

    # WARN: the stadium everywhere (a beat counts as stadium when all its shots are)
    st = sum(1 for b in bs if b['scenes'] and all(s == 'stadium' for s in b['scenes']))
    if bs and st / len(bs) > STADIUM_MAX:
        out.append(('WARN', f'stadium in {st} of {len(bs)} beats ({st / len(bs):.0%}); move a beat or two to the booth, studio, stage or a split screen'))

    # WARN: the ending and the hook repeat the previous video's
    if prev:
        if a['ending'] == prev['a']['ending'] and not a['vote']:
            out.append(('WARN', f'ending "{a["ending"]}" is the same as the previous video\'s ({prev["slug"]}); rotate (split X-or-Y, scales, guess the score, comments, cliffhanger) or set "vote": true if the vote changes the story'))
        if a['hook'] and a['hook'] == prev['a']['hook']:
            out.append(('WARN', f'hook pattern "{a["hook"]}" is the same as the previous video\'s ({prev["slug"]})'))
    if not a['hook']:
        out.append(('WARN', f'no "hookPattern" in the spec (lib.save(..., hook=...): one of {", ".join(HOOKS)})'))
    elif a['hook'] not in HOOKS:
        out.append(('WARN', f'hookPattern "{a["hook"]}" is not one of {", ".join(HOOKS)}'))

    # WARN: the novelty budget
    seen = set()
    for v in earlier:
        seen |= catalog.things(v['a'])
    fresh = sorted(catalog.things(a) - seen)
    if not fresh and not a['newBuild']:
        out.append(('WARN', 'no new build: add a graphic, transition, scene or effect no earlier video has, and name it in "newBuild"'))
    recent = set()
    for v in earlier[-10:]:
        for b in v['a']['beats']:
            recent |= b['main'] | b['acc']
    used = set().union(*[b['main'] for b in bs]) if bs else set()
    dusty_used = sorted(c for c in used if c not in recent and 'card:' + c in seen)
    if len(dusty_used) < 2:
        pick = ', '.join(catalog.dusty(vids, idx)[:8])
        out.append(('WARN', f'{len(dusty_used)} dusty graphic(s) ({", ".join(dusty_used) or "none"}); use two not seen in the last 10 videos, e.g. {pick}'))
    info = [f'new: {", ".join(fresh) or "none"}' + (f' (newBuild: {a["newBuild"]})' if a['newBuild'] else ''),
            f'dusty used: {", ".join(dusty_used) or "none"}', f'ending: {a["ending"]}', f'hook: {a["hook"] or "?"}',
            f'transitions: {", ".join(f"{k} {v}" for k, v in tr.most_common()) or "none"}', f'stadium beats: {st}/{len(bs)}']
    return out, info


def lines(folder):
    issues, info = check(folder)
    fails = sum(1 for lv, _ in issues if lv == 'FAIL')
    warns = len(issues) - fails
    ls = [f'VARIETY: {fails} fail(s), {warns} warning(s)']
    ls += [f'  {lv}  {m}' for lv, m in issues]
    ls += [f'  ({x})' for x in info]
    return ls, fails


if __name__ == '__main__':
    ls, fails = lines(sys.argv[1].rstrip('/'))
    print('\n'.join(ls))
    sys.exit(1 if fails else 0)
