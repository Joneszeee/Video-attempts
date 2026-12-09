#!/usr/bin/env python3
"""Render a video's thumbnail and TikTok cover in one go, and check the cover against TikTok's profile grid.

  python3 engine/thumbs.py videos/<slug>

Runs videos/<slug>/thumb/gen.py (which calls lib.thumbs()), renders thumb/spec.json and thumb/tiktok/spec.json at their
"thumbAt" second, saves thumbnail.jpg and thumbnail_tiktok.jpg, and lists any text on the TikTok cover outside the grid's
safe zone (y ~330-1580: the grid shows a centred ~3:4 crop with the view count bottom-left). Also writes
thumb/out/compare.jpg: both covers side by side, with the grid crop and the safe zone marked.
"""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CROP = (0, 240, 1080, 1680)          # what the TikTok grid shows of a 1080x1920 cover


def render(spec_path):
    spec = json.loads(Path(spec_path).read_text())
    t = spec.get('thumbAt', 2.0)
    r = subprocess.run(['python3', 'build.py', str(spec_path), '--stills', f'{t}'], cwd=ROOT, capture_output=True, text=True)
    png = Path(spec_path).parent / 'out' / 'stills' / f't{t:.2f}.png'
    if not png.exists():
        sys.exit(f'no still for {spec_path}:\n{r.stdout[-800:]}{r.stderr[-800:]}')
    return png, t, spec


def safe_issues(spec_path, t):
    """Layout audit of the cover at its second: text outside the safe zone, text cut off or overlapping."""
    res = Path(spec_path).parent / 'out' / 'resolved.json'
    aud = Path(spec_path).parent / 'out' / 'audit.json'
    subprocess.run(['node', str(ROOT / 'engine' / 'render.js'), str(res), str(aud), '--audit', '0.5'], check=True, capture_output=True)
    samples = json.loads(aud.read_text())['samples']
    s = min(samples, key=lambda x: abs(x['t'] - t))
    return s['issues']


def main():
    folder = Path(sys.argv[1].rstrip('/'))
    gen = folder / 'thumb' / 'gen.py'
    if gen.exists():
        subprocess.run(['python3', str(gen)], cwd=ROOT, check=True)
    from PIL import Image, ImageDraw
    yt_spec, tt_spec = folder / 'thumb' / 'spec.json', folder / 'thumb' / 'tiktok' / 'spec.json'
    yt_png, _, _ = render(yt_spec)
    Image.open(yt_png).convert('RGB').save(folder / 'thumbnail.jpg', quality=92)
    print('wrote', folder / 'thumbnail.jpg')
    if not tt_spec.exists():
        print('no thumb/tiktok/spec.json: make thumb/gen.py call lib.thumbs(..., tiktok=dict(...))')
        return 1
    tt_png, t, spec = render(tt_spec)
    Image.open(tt_png).convert('RGB').save(folder / 'thumbnail_tiktok.jpg', quality=92)
    print('wrote', folder / 'thumbnail_tiktok.jpg')
    zone = spec.get('safeZone') or [16, 330, 1064, 1580]
    issues = safe_issues(tt_spec, t)
    # side by side: the YouTube thumbnail, the TikTok cover with the grid crop and the safe zone, and the crop as the grid shows it
    a, b = Image.open(yt_png).convert('RGB'), Image.open(tt_png).convert('RGB')
    marked = b.copy()
    d = ImageDraw.Draw(marked)
    d.rectangle(CROP, outline=(255, 70, 70), width=6)
    d.rectangle(zone, outline=(80, 230, 120), width=4)
    d.rectangle((CROP[0], CROP[3] - 110, 330, CROP[3]), outline=(255, 70, 70), width=4)      # where the view count sits
    crop = b.crop(CROP).resize((540, 720))
    w = 540
    sheet = Image.new('RGB', (w * 3 + 40, 960), (20, 20, 24))
    sheet.paste(a.resize((w, 960)), (0, 0))
    sheet.paste(marked.resize((w, 960)), (w + 20, 0))
    sheet.paste(crop, (2 * w + 40, 120))
    out = folder / 'thumb' / 'out'
    out.mkdir(parents=True, exist_ok=True)
    sheet.save(out / 'compare.jpg', quality=85)
    print('wrote', out / 'compare.jpg', '(YouTube | TikTok cover: red = what the grid shows, green = safe zone | the grid tile)')
    print(f'TIKTOK COVER: {len(issues)} issue(s)')
    for i in issues:
        print(f'  {i["kind"]:18s} {i["owner"]}: "{i["text"]}"' + (f' (by {i["by"]} px)' if i.get('by') else ''))
    return 1 if issues else 0


if __name__ == '__main__':
    sys.exit(main())
