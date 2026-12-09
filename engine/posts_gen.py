#!/usr/bin/env python3
"""Write a video's posts from one short facts file, then check them (CLAUDE.md step 5).

  python3 engine/posts_gen.py videos/<slug>

Reads videos/<slug>/posts.json and writes youtube.md, social.md (with the TikTok poll, if any) and the video's section of SOCIAL.md
(replaced if it is already there), fills the YouTube tags to 490-500 by YouTube's count, then runs engine/posts.py.
Numbers belong in posts.json as plain text; a gen.py that computes them from data should assert them and write posts.json itself.

posts.json keys (strings unless noted):
  heading        the subject line used in the file headings, e.g. "Man City in League Two, Part 9"
  notes          [lines] sources and anything to know before posting (shown under the headings, not posted)
  titles         [3] YouTube titles, each <= 60 characters, hook and subject in the first 40
  description    [paragraphs] the first one opens with the hook sentence and the subject's name; end with the comment question
  hashtags       [2] the description's hashtags (club or player, second subject); #Shorts is added
  names          [tags] names first, with their common misspellings ("haaland", "halland", "haland")
  topics         [tags] topic phrases, in order of importance: added until the box holds 490-500
  pin            the pinned comment (a question that splits opinion)
  tiktok         the TikTok caption without hashtags (searchable phrase first, the hook, 1-2 facts, the question)
  tiktok_tags    [3-5] one broad (#football / #footballtiktok), the rest specific
  instagram      [paragraphs] hook and keywords in the first 125 characters, facts in sentences, the question
  send           the send prompt ("Send this to a City fan who ...")
  ig_tags        [3-5]
  poll           optional {"question": ..., "options": [...]}: the TikTok poll (only when the vote changes the story)
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'engine'))
from lib import tags_count  # noqa: E402

FOLLOW_YT = 'Follow for more football stories in under a minute.'
FOLLOW_IG = 'Follow @theo6k for more football stories in under a minute.'


def fill_tags(names, topics, lo=490, hi=500):
    """Names first (all of them), then topics in order while they fit; then the shortest leftovers to reach lo."""
    tags = []
    for t in names:
        t = t.strip().lower()
        if t and t not in tags and tags_count(tags + [t]) <= hi:
            tags.append(t)
    rest = []
    for t in topics:
        t = t.strip().lower()
        if not t or t in tags:
            continue
        if tags_count(tags + [t]) <= hi:
            tags.append(t)
        else:
            rest.append(t)
    for t in sorted(rest, key=len):
        if tags_count(tags) >= lo:
            break
        if tags_count(tags + [t]) <= hi:
            tags.append(t)
    return tags


def block(s):
    return f'```\n{s.strip()}\n```'


def main():
    folder = Path(sys.argv[1].rstrip('/'))
    slug = folder.name
    P = json.loads((folder / 'posts.json').read_text())
    head = P['heading']
    notes = '\n'.join(P.get('notes', []))
    assert len(P['titles']) == 3, 'three titles'
    assert len(P['hashtags']) == 2, 'two description hashtags (#Shorts is added)'
    tags = fill_tags(P['names'], P['topics'])
    n = tags_count(tags)
    desc = '\n\n'.join(P['description']) + f'\n\n{FOLLOW_YT}\n\n' + ' '.join(P['hashtags'] + ['#Shorts'])
    yt = (f'# {head}: YouTube Shorts post\n\n'
          f'Rules (CLAUDE.md step 5; check with `python3 engine/posts.py videos/{slug}`): titles under 60 characters with the hook and the subject in the first 40,\n'
          f'no hashtags in the title; 3 hashtags at the end of the description; tags lead with names and common misspellings.\n'
          f'Written by `engine/posts_gen.py` from `posts.json`.' + (f'\n{notes}' if notes else '') + '\n\n'
          '## Title (pick one; option 1 recommended)\n' + '\n'.join(block(t) for t in P['titles']) + '\n\n'
          '## Description\n' + block(desc) + '\n\n'
          f'## Tags\n{block(", ".join(tags))}\n\n'
          f'## Pinned comment\n{block(P["pin"])}\n')
    tk = P['tiktok'].strip() + ' ' + ' '.join(P['tiktok_tags'])
    ig = '\n\n'.join(P['instagram']) + '\n' + P['send'] + f'\n\n{FOLLOW_IG}\n\n' + ' '.join(P['ig_tags'])
    poll = P.get('poll')
    so_head = (f'# {head}: TikTok and Instagram\n\n'
               'Rules (CLAUDE.md step 5): TikTok opens with the searchable phrase, 3–5 hashtags; Instagram 5 hashtags at most (Instagram\'s cap since Dec 2025),\n'
               'hook + keywords in the first 125 characters, a question and a send prompt.'
               + (f'\nTikTok poll to attach: "{poll["question"]}" {" / ".join(poll["options"])}.' if poll else '') + '\n')
    so = so_head + f'\n## TikTok\n{block(tk)}\n\n## Instagram\n{block(ig)}\n'
    if poll:
        so += f'\n## Poll for TikTok (attach when posting)\n{block(poll["question"])}\n' + '\n'.join(block(o) for o in poll['options']) + '\n'
    (folder / 'youtube.md').write_text(yt)
    (folder / 'social.md').write_text(so)
    # SOCIAL.md: replace this video's section (same heading) or add it at the end
    sm = ROOT / 'SOCIAL.md'
    text = sm.read_text() if sm.exists() else '# Social captions\n'
    pat = re.compile(r'^# ' + re.escape(head) + r'(?: \([^\n]*\))?: TikTok and Instagram\n.*?(?=^# |\Z)', re.S | re.M)   # an older heading may carry a note in brackets
    text = pat.sub(lambda m: so + '\n', text, count=1) if pat.search(text) else text.rstrip('\n') + '\n\n' + so
    sm.write_text(text)
    print(f'wrote {folder / "youtube.md"}, {folder / "social.md"} and its SOCIAL.md section; tags {n} by YouTube\'s count ({len(tags)} tags)')
    if not 490 <= n <= 500:
        print(f'  add more "topics" to reach 490 (now {n})')
    return subprocess.run(['python3', str(ROOT / 'engine' / 'posts.py'), str(folder)]).returncode


if __name__ == '__main__':
    sys.exit(main())
