#!/usr/bin/env python3
"""What we have built and how often we use it (user, 9 Dec 2026: "more variation, building new animations, building on and on").

  python3 engine/catalog.py              usage of every graphic, transition, scene and effect across the finished videos, in publish order
  python3 engine/catalog.py --suggest    dusty graphics (built but not used in the last 10 videos) and overused ones, to pick from for the next video
  python3 engine/catalog.py --gallery    render a still of every graphic from its latest real use into videos/_gallery/ (contact sheets)

Publish order = the commit that first added each video's spec.json (a video not committed yet counts as the newest).
Folders starting with "_" are tests and mock-ups and are left out.
"""
import argparse
import collections
import glob
import json
import os
import re
import subprocess
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# small overlays that sit on top of a beat's real graphic: repeating them beat to beat is not a layout repeat
ACCENTS = {'stamp', 'flytext', 'pen', 'sound', 'simhud', 'scorebug', 'ball', 'ballpath', 'puff', 'shout', 'race'}
BEAT_FX = ['freezeAt', 'glitch', 'speedlines', 'letterbox', 'orbit', 'crackAt', 'punch', 'shake', 'confetti', 'flashes', 'camTrack', 'replayTag', 'split']
PLAYER_FX = ['vanishAt', 'appearAt', 'vanishDelay', 'appearDelay']


def defined_cards():
    src = ''.join((ROOT / 'engine' / f).read_text() for f in ('engine.js', 'fx.js', 'toy.js', 'world3d_sets.js', 'world3d_story.js') if (ROOT / 'engine' / f).exists())
    return sorted(set(re.findall(r'CARDS\.(\w+)\s*=\s*function', src)))


def publish_order():
    """[(slug, unix time)] oldest first."""
    first = {}
    try:
        log = subprocess.run(['git', 'log', '--diff-filter=A', '--name-only', '--format=@%at', '--', 'videos/*/spec.json'],
                             cwd=ROOT, capture_output=True, text=True, check=True).stdout
        t = None
        for line in log.splitlines():
            if line.startswith('@'):
                t = int(line[1:])
            elif line.strip():
                slug = line.split('/')[1]
                first[slug] = min(first.get(slug, t), t)       # git log is newest first; keep the earliest add
    except Exception:
        pass
    now = int(time.time())
    out = []
    for p in glob.glob(str(ROOT / 'videos' / '*' / 'spec.json')):
        slug = Path(p).parent.name
        if slug.startswith('_'):
            continue
        out.append((slug, first.get(slug, now)))
    return sorted(out, key=lambda x: (x[1], x[0]))


def cards_of(sb):
    c = sb.get('card')
    if c is None or c == 'same':
        return []
    cs = c if isinstance(c, list) else [c]
    return [x for x in cs if isinstance(x, dict) and x.get('type')]


def catalog_cards(b):
    c = b.get('card')
    cs = c if isinstance(c, list) else [c]
    return [x for x in cs if isinstance(x, dict)]


def analyse(spec):
    """Per top-level beat: the graphics (main and accents), card ids, transitions, scene per sub-beat and effects; plus the video's ending, hook and new build."""
    beats, scene = [], None
    for b in spec.get('beats', []):
        subs = [b] + list(b.get('shots', []))
        main, acc, ids, trans, scenes, fx = set(), set(), set(), [], [], set()
        for sb in subs:
            for c in cards_of(sb):
                (acc if c['type'] in ACCENTS else main).add(c['type'])
                if c['type'] not in ACCENTS:          # the same card carried on: same id, or a tracker with the same title updating (pentrack, board)
                    if c.get('id'):
                        ids.add((c['type'], c['id']))
                    if isinstance(c.get('title'), str) and c['title']:
                        ids.add((c['type'], 'title:' + c['title']))
            if sb.get('transition'):
                trans.append(sb['transition'])
            if isinstance(sb.get('scene'), dict):
                scene = sb['scene'].get('type') or scene
            scenes.append('split' if sb.get('split') else (scene or 'stadium'))
            fx |= {k for k in BEAT_FX if sb.get(k)}
            for p in sb.get('players') or []:
                if isinstance(p, dict):
                    fx |= {'pixels' for k in PLAYER_FX if p.get(k) is not None}
                    if p.get('action'):
                        fx.add('action:' + str(p['action']))
        beats.append({'main': main, 'acc': acc, 'ids': ids, 'trans': trans, 'scenes': scenes, 'fx': fx,
                      'headline': b.get('headline', ''), 'same': b.get('card') == 'same' or (isinstance(b.get('card'), list) and 'same' in b['card'])})
    end = beats[-1] if beats else {'main': set(), 'scenes': []}
    if 'split' in end['scenes']:
        ending = 'split'
    else:
        ending = next((k for k in ('poll', 'scales', 'comments', 'crown', 'gauge') if k in end['main']), '+'.join(sorted(end['main'])) or 'none')
    if spec.get('captions'):
        for b in beats:
            b['fx'].add('captions')
    return {'beats': beats, 'ending': spec.get('ending') or ending, 'hook': spec.get('hookPattern'), 'newBuild': spec.get('newBuild'), 'vote': spec.get('vote')}


def things(a):
    """Everything a video uses, as tags: card:x, trans:x, scene:x, fx:x."""
    t = set()
    for b in a['beats']:
        t |= {'card:' + x for x in b['main'] | b['acc']}
        t |= {'trans:' + x for x in b['trans']}
        t |= {'scene:' + x for x in b['scenes']}
        t |= {'fx:' + x for x in b['fx']}
    return t


def load_all():
    vids = []
    for slug, ts in publish_order():
        try:
            spec = json.load(open(ROOT / 'videos' / slug / 'spec.json'))
        except Exception:
            continue
        vids.append({'slug': slug, 'ts': ts, 'a': analyse(spec)})
    return vids


def usage(vids):
    use = collections.defaultdict(lambda: {'beats': 0, 'videos': [], 'last': -1})
    for i, v in enumerate(vids):
        seen = set()
        for b in v['a']['beats']:
            for tag in ({'card:' + x for x in b['main'] | b['acc']} | {'trans:' + x for x in b['trans']} |
                        {'scene:' + x for x in b['scenes']} | {'fx:' + x for x in b['fx'] if not x.startswith('action:')}):
                use[tag]['beats'] += 1
                if tag not in seen:
                    use[tag]['videos'].append(v['slug']); use[tag]['last'] = i; seen.add(tag)
    return use


def dusty(vids, upto=None, window=10):
    """Built graphics not used in the `window` videos before index `upto` (default: all videos), fewest uses first."""
    upto = len(vids) if upto is None else upto
    recent = set()
    for v in vids[max(0, upto - window):upto]:
        for b in v['a']['beats']:
            recent |= b['main'] | b['acc']
    use = usage(vids[:upto])
    return sorted([c for c in defined_cards() if c not in recent and c not in ACCENTS and not c.startswith('toy')],   # toy style is unproven (39% stayed)
                  key=lambda c: (use['card:' + c]['beats'], c))


def report(vids):
    use = usage(vids)
    n = len(vids)
    lines = [f'{n} videos (oldest {vids[0]["slug"]}, newest {vids[-1]["slug"]})', '']
    for kind in ('card', 'trans', 'scene', 'fx'):
        rows = sorted([(k, u) for k, u in use.items() if k.startswith(kind + ':')], key=lambda x: -x[1]['beats'])
        lines.append({'card': 'GRAPHICS', 'trans': 'TRANSITIONS', 'scene': 'SCENES (sub-beats)', 'fx': 'EFFECTS'}[kind])
        for k, u in rows:
            ago = n - 1 - u['last']
            lines.append(f'  {k.split(":", 1)[1]:14s} beats {u["beats"]:4d}  videos {len(u["videos"]):3d}  last {vids[u["last"]]["slug"]} ({ago} videos ago)')
        lines.append('')
    never = [c for c in defined_cards() if 'card:' + c not in use]
    lines.append('BUILT, NEVER USED IN A VIDEO: ' + (', '.join(never) or 'none'))
    return '\n'.join(lines)


def suggest(vids):
    n = len(vids)
    recent = vids[-10:]
    cnt = collections.Counter()
    for v in recent:
        cnt.update({x for b in v['a']['beats'] for x in b['main'] | b['acc']})
    over = [f'{c} ({k} of the last {len(recent)})' for c, k in cnt.most_common() if k >= max(4, len(recent) // 2)]
    ends = collections.Counter(v['a']['ending'] for v in recent)
    tr = collections.Counter(t for v in recent for b in v['a']['beats'] for t in b['trans'])
    sc = collections.Counter(s for v in recent for b in v['a']['beats'] for s in b['scenes'])
    use = usage(vids)
    out = ['DUSTY (built, not used in the last 10 videos; fewest uses first):']
    for c in dusty(vids):
        u = use.get('card:' + c)
        out.append(f'  {c:14s} ' + (f'used in {len(u["videos"])} video(s), last {vids[u["last"]]["slug"]} ({n - 1 - u["last"]} videos ago)' if u else 'never used in a video'))
    out += ['', 'OVERUSED in the last 10: ' + (', '.join(over) or 'none'),
            'Endings of the last 10: ' + ', '.join(f'{k} {v}' for k, v in ends.most_common()),
            'Transitions of the last 10: ' + ', '.join(f'{k} {v}' for k, v in tr.most_common()),
            'Scenes of the last 10 (sub-beats): ' + ', '.join(f'{k} {v}' for k, v in sc.most_common())]
    return '\n'.join(out)


# ---------------------------------------------------------------- gallery
def gallery(vids, out_dir=ROOT / 'videos' / '_gallery', per_page=20, cols=5):
    """A still of every graphic from its latest real use: one build per source video (estimated timing), stills at 70% of the sub-beat that holds the card."""
    from PIL import Image, ImageDraw, ImageFont
    use = usage(vids)
    want = {}                                              # card type -> (slug, top-level beat index)
    for i, v in enumerate(vids):
        for bi, b in enumerate(v['a']['beats']):
            for c in b['main'] | b['acc']:
                want[c] = (v['slug'], bi)
    by_video = collections.defaultdict(list)
    for c, (slug, bi) in want.items():
        by_video[slug].append((c, bi))
    out_dir.mkdir(parents=True, exist_ok=True)
    work = out_dir / '_work'                               # a copy of each spec, so a video's own out/ files are never touched
    shots = {}
    for slug, items in sorted(by_video.items()):
        wd = work / slug
        wd.mkdir(parents=True, exist_ok=True)
        (wd / 'spec.json').write_text((ROOT / 'videos' / slug / 'spec.json').read_text())
        subprocess.run(['python3', 'build.py', str(wd / 'spec.json'), '--stills', '0'], cwd=ROOT, capture_output=True)
        try:
            rb = json.load(open(wd / 'out' / 'resolved.json'))['beats']
        except Exception:
            print('  skip', slug, '(no resolved.json)'); continue
        top, t0, subs = -1, 0.0, []                       # shots are expanded after their beat with no line of their own
        for b in rb:
            if b.get('vo') or top < 0:
                top += 1
            subs.append((top, t0, b['duration'], b))
            t0 += b['duration']
        times = {}
        for c, bi in items:
            hit = [(s, d) for k, s, d, b in subs if k == bi and any(x.get('type') == c for x in catalog_cards(b))]
            if not hit:
                hit = [(s, d) for k, s, d, b in subs if k == bi][:1]
            if hit:
                s0, d0 = hit[-1]
                times[c] = round(s0 + 0.7 * d0, 2)
        if not times:
            continue
        stills = ','.join(f'{t:.2f}' for t in sorted(set(times.values())))
        subprocess.run(['python3', 'build.py', str(wd / 'spec.json'), '--stills', stills], cwd=ROOT, capture_output=True)
        for c, t in times.items():
            f = wd / 'out' / 'stills' / f't{t:.2f}.png'
            if f.exists():
                shots[c] = (f, slug)
        print(f'  {slug}: {", ".join(sorted(times))}', flush=True)
    names = sorted(shots, key=lambda c: (-len(use['card:' + c]['videos']), c))
    w, h, cap = 216, 384, 44
    try:
        font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
        small = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 12)
    except Exception:
        font = small = ImageFont.load_default()
    pages = []
    for p in range(0, len(names), per_page):
        chunk = names[p:p + per_page]
        rows = (len(chunk) + cols - 1) // cols
        img = Image.new('RGB', (cols * w, rows * (h + cap)), (18, 18, 22))
        d = ImageDraw.Draw(img)
        for k, c in enumerate(chunk):
            f, slug = shots[c]
            x, y = (k % cols) * w, (k // cols) * (h + cap)
            img.paste(Image.open(f).convert('RGB').resize((w, h)), (x, y + cap))
            u = use['card:' + c]
            d.text((x + 6, y + 4), c, fill=(255, 214, 90), font=font)
            d.text((x + 6, y + 24), f'{len(u["videos"])} videos · last {slug}', fill=(210, 210, 210), font=small)
        fp = out_dir / f'gallery_{len(pages) + 1}.jpg'
        img.save(fp, quality=82)
        pages.append(fp)
    (out_dir / 'README.md').write_text('# Gallery\n\nA still of every graphic from its latest real use, most used first. Rebuild with `python3 engine/catalog.py --gallery`.\n\n'
                                       + '\n'.join(f'- `{c}`: {len(use["card:" + c]["videos"])} videos, last `{shots[c][1]}`' for c in names) + '\n')
    return pages


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--suggest', action='store_true')
    ap.add_argument('--gallery', action='store_true')
    a = ap.parse_args()
    vids = load_all()
    if a.gallery:
        for p in gallery(vids):
            print('wrote', p.relative_to(ROOT))
    elif a.suggest:
        print(suggest(vids))
    else:
        print(report(vids))


if __name__ == '__main__':
    main()
