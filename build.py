#!/usr/bin/env python3
"""Builds a finished reel from a spec.

usage:
  python3 build.py videos/<name>/spec.json                 # preview with estimated timing + SFX
  python3 build.py videos/<name>/spec.json --vo vo.mp3     # sync beats to the voiceover and mix it in
  python3 build.py videos/<name>/spec.json --vo vo.mp3 --music none        # an original track (engine/music.py) is on by default; or --music track.mp3
  python3 build.py videos/<name>/spec.json --stills 1,5,9  # PNG frames only (quick look)
  python3 build.py videos/<name>/spec.json --vo out/vo.wav --mute-vo --draft   # fast draft (30fps, half size) + automatic check
  python3 build.py videos/<name>/spec.json --vo voice.mp3 --range 12,20       # one section only, with the real voice

The voiceover should have a clear pause (~0.6s+) between beats; each beat's on-screen
change is placed just before its line starts.
"""
import argparse
import copy
import hashlib
import json
import math
import re
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / 'engine'))
import cues  # noqa: E402
VO_DELAY = 0.08  # seconds of picture before the voice starts (the first word must land within ~0.1s: half of viewers swipe in the first second)
VO_LUFS = -16    # the voice is levelled to this before mixing
SFX_UNDER = 12   # effects sit this many dB below the voice (user: the voice was drowned out)
MUSIC_UNDER = 14   # background music sits this many dB below the voice, and dips further while the voice speaks (user, 31 Dec 2026: "a little background music")


def loudness(path):
    err = subprocess.run(['ffmpeg', '-i', str(path), '-af', 'loudnorm=I=-14:print_format=json', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    return float(json.loads(err[err.rindex('{'):err.rindex('}') + 1])['input_i'])


def run(cmd, **kw):
    print('$', ' '.join(str(c) for c in cmd))
    return subprocess.run(cmd, check=True, **kw)


def audio_duration(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(path)],
                         capture_output=True, text=True, check=True).stdout
    return float(out.strip())


def silences(path, noise_db=-35, min_len=0.3):
    err = subprocess.run(['ffmpeg', '-v', 'info', '-i', str(path), '-af', f'silencedetect=noise={noise_db}dB:d={min_len}',
                          '-f', 'null', '-'], capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', err)]
    ends = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', err)]
    return list(zip(starts, ends))


def join_clips(folder, gap=0.45, sr=48000):
    """A folder of per-line voice clips (01.mp3, 02.mp3, ...) -> one vo.wav plus exact line starts."""
    import numpy as np
    files = sorted((f for f in Path(folder).iterdir() if f.suffix.lower() in ('.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac')),
                   key=lambda f: [int(t) if t.isdigit() else t for t in re.split(r'(\d+)', f.name)])
    parts, starts, t = [], [], 0.0
    for f in files:
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-af',
                              'silenceremove=start_periods=1:start_threshold=-45dB,areverse,'
                              'silenceremove=start_periods=1:start_threshold=-45dB,areverse',
                              '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        a = np.frombuffer(raw, dtype=np.float32)
        starts.append(t)
        parts += [a, np.zeros(int(gap * sr), dtype=np.float32)]
        t += len(a) / sr + gap
        print(f'  {f.name}: {len(a) / sr:.2f}s')
    out = Path(folder) / 'vo_joined.wav'
    pcm = np.concatenate(parts[:-1])
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', str(out)],
                   input=pcm.tobytes(), check=True)
    Path(str(out) + '.beats.json').write_text(json.dumps({'starts': starts}))
    return out


def speed_up(vo, speed, outdir):
    """Tempo change without pitch change; carries line timings (.beats.json) across."""
    out = outdir / f'{vo.stem}_x{speed:g}.wav'
    run(['ffmpeg', '-y', '-v', 'error', '-i', str(vo), '-af', f'atempo={speed}', '-ar', '48000', str(out)])
    side = Path(str(vo) + '.beats.json')
    if side.exists():
        st = json.loads(side.read_text())['starts']
        Path(str(out) + '.beats.json').write_text(json.dumps({'starts': [x / speed for x in st]}))
    return out


def trim_lead(vo, outdir):
    """Cut the silence ElevenLabs leaves before the first word (keeps 30 ms), carrying line timings (.beats.json) across."""
    sil = silences(vo, -40, 0.05)
    lead = sil[0][1] if sil and sil[0][0] < 0.02 else 0.0
    cut = round(lead - 0.03, 3)
    if cut <= 0.02:
        return vo
    out = outdir / f'{Path(vo).stem}_trim.wav'
    run(['ffmpeg', '-y', '-v', 'error', '-ss', str(cut), '-i', str(vo), '-ar', '48000', str(out)])
    side = Path(str(vo) + '.beats.json')
    if side.exists():
        st = json.loads(side.read_text())['starts']
        Path(str(out) + '.beats.json').write_text(json.dumps({'starts': [0.0] + [max(0.0, x - cut) for x in st[1:]]}))
    print(f'trimmed {cut:.2f}s of silence before the first word')
    return out


MIN_SHOT = 2.0      # user rule: no hard cut under about 2 s (engine/check.py measures shots the same way)
MAX_PAD = 0.6       # the most silence fit_short_shots adds to one pause, so the read still sounds natural


def shot_spans(beats):
    """(start, end) of every shot on the timeline, hard cut to hard cut; a beat with "cut": false glides on and extends the shot before it."""
    shots, t = [], 0.0
    for b in beats:
        if shots and b.get('cut') is False:
            shots[-1][1] += b['duration']
        else:
            shots.append([t, t + b['duration']])
        t += b['duration']
    return shots


def pad_voice(vo, pads, outdir, sr=48000):
    """Insert silence into the voice at the given points [(seconds, length)], with 10 ms fades either side, carrying line timings across."""
    import numpy as np
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(vo), '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    a, parts, last, f = np.frombuffer(raw, dtype=np.float32).copy(), [], 0, int(0.01 * sr)
    for t, d in sorted(pads):
        i = int(t * sr)
        a[max(last, i - f):i] *= np.linspace(1, 0, i - max(last, i - f), dtype=np.float32)
        a[i:i + f] *= np.linspace(0, 1, len(a[i:i + f]), dtype=np.float32)
        parts += [a[last:i], np.zeros(int(d * sr), dtype=np.float32)]
        last = i
    parts.append(a[last:])
    out = outdir / f'{Path(vo).stem.removesuffix("_pad")}_pad.wav'
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', str(out)],
                   input=np.concatenate(parts).tobytes(), check=True)
    side = Path(str(vo) + '.beats.json')
    if side.exists():
        st = json.loads(side.read_text())['starts']
        Path(str(out) + '.beats.json').write_text(json.dumps({'starts': [x + sum(d for t, d in pads if t < x) for x in st]}))
    return out


def fit_short_shots(spec, vo, outdir, tries=3):
    """ElevenLabs v4 ignores the <break> tags, so a fast read runs its lines together and a short line (or a sentence cut inside a line)
    can leave a shot under MIN_SHOT. Stretch the pause at the end of each such shot with just enough silence, then sync again.
    Only pauses already in the voice are stretched, never more than MAX_PAD each; anything left over shows up in the check."""
    for _ in range(tries):
        trial = copy.deepcopy(spec)
        speech = align(trial, str(vo))
        starts, t = [], 0.0
        for b in trial['beats']:
            starts.append(t)
            t += b['duration']
        cues.resolve(trial, starts, speech)
        sil, pads = cues.silences(vo), []
        for s0, s1 in shot_spans(trial['beats'])[:-1]:   # the last shot runs into the end screen
            if s1 - s0 >= MIN_SHOT:
                continue
            cut = s1 - VO_DELAY                            # the cut that ends this shot, in voice time
            near = [(p, q) for p, q in sil if p < cut < q + 0.35]
            if not near:
                print(f'  shot at {s0:.2f}s lasts {s1 - s0:.2f}s and has no pause to stretch')
                continue
            p, q = min(near, key=lambda pq: abs(pq[1] - cut))
            need = round(min(MAX_PAD, MIN_SHOT - (s1 - s0) + 0.05), 3)
            pads.append(((p + min(q, cut)) / 2, need))
            print(f'  shot at {s0:.2f}s lasts {s1 - s0:.2f}s: stretching the pause at {p:.2f}s by {need:.2f}s')
        if not pads:
            return vo
        vo = pad_voice(vo, pads, outdir)
    return vo


def hold_lines(spec, vo, outdir):
    """A beat with "hold": seconds keeps its last shot on screen that much longer after its line (a payoff that needs time to land),
    by lengthening the pause that is already in the voice before the next line (at most MAX_PAD)."""
    held = [(i, min(MAX_PAD, b['hold'])) for i, b in enumerate(spec['beats']) if b.get('hold')]
    side = Path(str(vo) + '.beats.json')
    if not held:
        return vo
    n = len(spec['beats']) + (1 if spec.get('outroVo') else 0)
    lines = json.loads(side.read_text())['starts'] if side.exists() else [0.0] + [s - VO_DELAY + 0.12 for s in pause_starts(vo, audio_duration(vo), n)[1:]]
    pads, sil = [], cues.silences(vo)
    for i, h in held:
        near = [(p, q) for p, q in sil if i + 1 < len(lines) and abs(q - lines[i + 1]) < 0.35]
        if not near:
            print(f'  line {i + 1}: no pause after it to hold')
            continue
        p, q = min(near, key=lambda pq: abs(pq[1] - lines[i + 1]))
        pads.append(((p + q) / 2, h))
        print(f'  line {i + 1}: holding the pause at {p:.2f}s for {h:.2f}s more')
    return pad_voice(vo, pads, outdir) if pads else vo


OUTRO_LEAD = 0.35   # the end screen starts this long before the "Follow for more." line, so the brand card lands on the words


def align(spec, vo_path):
    """Set each beat's duration so beat i starts just before VO line i.
    With spec "outroVo" (the user's standing rule: every video ends on "Follow for more." over the end screen) the voiceover has one more line than
    there are beats: the last beat ends just before that line and the end screen runs from there to the end of the voice."""
    nb = len(spec['beats'])
    n = nb + (1 if spec.get('outroVo') else 0)
    total = audio_duration(vo_path)
    side = Path(str(vo_path) + '.beats.json')  # written by engine/tts.py: exact line start times
    if side.exists():
        line_starts = json.loads(side.read_text())['starts']
        if len(line_starts) != n:
            sys.exit(f'{side} has {len(line_starts)} lines but the spec has {n} beats.')
        starts = [0.0] + [VO_DELAY + t - 0.12 for t in line_starts[1:]]
    else:
        starts = pause_starts(vo_path, total, n)
        line_starts = [0.0] + [s - VO_DELAY + 0.12 for s in starts[1:]]
    end = VO_DELAY + total + 0.6
    if spec.get('outroVo'):
        o0 = starts[nb] - OUTRO_LEAD
        starts = starts[:nb] + [o0]
        spec['outroDur'] = round(max(1.8, end - o0), 3)
        spec['tail'] = 0
    for i, b in enumerate(spec['beats']):
        b['duration'] = round((starts[i + 1] if i + 1 < len(starts) else end) - starts[i], 3)
    if not spec.get('outroVo'):
        spec['tail'] = 0.6
    print('beat starts (s):', ', '.join(f'{s:.2f}' for s in starts))
    # where each line is actually spoken, plus the pauses inside it (sentence breaks), for word-synced cues
    sil = cues.silences(vo_path)
    return [(VO_DELAY + a, VO_DELAY + e, [(VO_DELAY + p, VO_DELAY + q) for p, q in sil if a < p and q < e])
            for a, e in cues.line_spans(vo_path, line_starts, total)][:nb]


def pause_starts(vo_path, total, n):
    """Beat starts from the n-1 longest pauses in a voiceover recorded elsewhere."""
    sil = [(s, e) for s, e in silences(vo_path) if s > 0.15 and e < total - 0.15]
    if len(sil) < n - 1:
        sil = [(s, e) for s, e in silences(vo_path, -30, 0.2) if s > 0.15 and e < total - 0.15]
    if len(sil) < n - 1:
        sys.exit(f'Found only {len(sil)} pauses in the voiceover but need {n - 1} (one between each beat). '
                 'Regenerate it with a longer pause between beats, or add "timings" to the spec.')
    picked = sorted(sorted(sil, key=lambda p: p[1] - p[0], reverse=True)[: n - 1])
    return [0.0] + [VO_DELAY + e - 0.12 for _, e in picked]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('spec')
    ap.add_argument('--vo')
    ap.add_argument('--music', help="'none', or a track of your own (default: the original track engine/music.py writes for this video; \"music\": false in the spec turns it off)")
    ap.add_argument('--music-style', help='chase, phonk or story (default: the spec\'s "music": {"style": ...}, else chase)')
    ap.add_argument('--mute-vo', action='store_true', help='use the voice only for timing; mix SFX only (previews)')
    ap.add_argument('--vo-speed', type=float, default=1.0, help='speed up an uploaded voiceover without changing pitch, e.g. 1.08')
    ap.add_argument('--music-under', type=float, default=MUSIC_UNDER, help='how many dB the music sits below the voice')
    ap.add_argument('--stills')
    ap.add_argument('--out')
    ap.add_argument('--audio-only', action='store_true', help='reuse the last render (silent.mp4, sfx.wav) and only redo the audio mix')
    ap.add_argument('--draft', action='store_true', help='fast draft: 30fps, half size (about 6x faster than a full preview); runs the automatic check')
    ap.add_argument('--range', help='a,b seconds: render only that section (e.g. to show a fix with the real voice)')
    ap.add_argument('--jobs', type=int, default=0, help='render this many chunks in parallel (default 2, or 4 for 3D world videos: measured fastest on 4 cores)')
    ap.add_argument('--fps', type=int, default=0, help='override the frame rate (e.g. 30 for a 3D preview)')
    ap.add_argument('--no-check', action='store_true', help='skip the automatic check after a draft')
    a = ap.parse_args()

    spec_path = Path(a.spec)
    spec = json.loads(spec_path.read_text())
    outdir = spec_path.parent / 'out'
    outdir.mkdir(exist_ok=True)
    speech = None
    if spec.get('timings'):
        for b, d in zip(spec['beats'], spec['timings']):
            b['duration'] = d
    elif a.vo:
        if Path(a.vo).is_dir():  # one clip per beat, e.g. from ElevenLabs
            a.vo = str(join_clips(a.vo))
        if a.vo_speed == 1.0 and spec.get('voSpeed') and not a.mute_vo:
            a.vo_speed = spec['voSpeed']
        if a.vo_speed != 1.0:
            a.vo = str(speed_up(Path(a.vo), a.vo_speed, outdir))
        a.vo = str(trim_lead(Path(a.vo), outdir))
        a.vo = str(hold_lines(spec, Path(a.vo), outdir))
        a.vo = str(fit_short_shots(spec, Path(a.vo), outdir))
        speech = align(spec, a.vo)
    for b in spec['beats']:  # no voiceover yet: estimate from the words
        b.setdefault('duration', round(max(2.4, len(b.get('vo', '').split()) / 2.7 + 0.7), 3))
    if spec.get('outroVo') and speech is None and not spec.get('timings'):
        spec.setdefault('outroDur', round(max(1.8, len(spec['outroVo'].split()) / 2.7 + 1.0), 3))
        spec.setdefault('tail', 0.4)
    t, starts = 0.0, []
    for b in spec['beats']:
        starts.append(t)
        t += b['duration']
    if speech is None:
        speech = [(s + 0.15, s + b['duration'] - 0.45) for s, b in zip(starts, spec['beats'])]
    cues.resolve(spec, starts, speech)
    resolved = outdir / 'resolved.json'
    resolved.write_text(json.dumps(spec, indent=1))

    render = ['node', ROOT / 'engine' / 'render.js', resolved]
    if a.stills:
        run(render + [outdir / 'stills', '--stills', a.stills])
        return

    silent, events, sfx = outdir / 'silent.mp4', outdir / 'events.json', outdir / 'sfx.wav'
    w3d = any(b.get('scene', {}).get('type') == 'world3d' for b in spec['beats'])   # real 3D: every frame is software-rendered, so drafts use half the frames and a smaller 3D picture
    fps, scale = (15 if w3d else 30, 0.5) if a.draft else (spec.get('fps', 60), 1)
    fps, a.jobs = a.fps or fps, a.jobs or (4 if w3d else 2)
    rng = [float(x) for x in a.range.split(',')] if a.range else None
    if rng:   # a section never overwrites the full render's files
        silent, events, sfx = outdir / 'silent_section.mp4', outdir / 'events_section.json', outdir / 'sfx_section.wav'
    if not (a.audio_only and silent.exists() and sfx.exists()):
        render_video(render, silent, events, fps, scale, rng, a.jobs, ['--w3scale', '0.35'] if w3d and a.draft else [])
        run([sys.executable, ROOT / 'engine' / 'sfx.py', events, sfx])

    final = Path(a.out) if a.out else outdir / (spec_path.parent.name + ('_draft' if a.draft else '' if a.vo else '_preview') + ('_section' if rng else '') + '.mp4')
    inputs = ['-i', silent, '-i', sfx]
    with_vo = a.vo and not a.mute_vo
    if with_vo:
        # Voice first: level it to VO_LUFS, keep the effects SFX_UNDER dB below it, and duck them further while the voice speaks.
        vo_gain = VO_LUFS - loudness(a.vo)
        sfx_gain = VO_LUFS - SFX_UNDER - loudness(sfx)
        inputs += ['-i', a.vo]
        d = int(VO_DELAY * 1000)
        mix = [f'[1:a]volume={sfx_gain:.2f}dB[s0]',
               f'[2:a]adelay={d}|{d},volume={vo_gain:.2f}dB,aformat=channel_layouts=stereo,apad,asplit=2[v][key]',   # apad: keep going after the voice ends so the end screen keeps its audio and isn't cut
               '[s0][key]sidechaincompress=threshold=0.02:ratio=6:attack=15:release=350[s]']
        print(f'voice {vo_gain:+.1f} dB, sfx {sfx_gain:+.1f} dB (+ ducking)')
        labels = ['[s]', '[v]']
    else:
        mix = ['[1:a]volume=0.55[s]']
        labels = ['[s]']
    dry = (list(inputs), list(mix), list(labels))   # the same mix without music
    if a.music != 'none' and (a.music or spec.get('music') is not False):
        track = a.music
        if not track:
            track = outdir / 'music.wav'
            run([sys.executable, ROOT / 'engine' / 'music.py', resolved, track, '--seed', spec_path.resolve().parent.name] + (['--style', a.music_style] if a.music_style else []))
        gain_m = (VO_LUFS if with_vo else -20) - (a.music_under if with_vo else 4) - loudness(track)
        inputs += ['-stream_loop', '-1', '-i', track]
        i = 3 if with_vo else 2
        if with_vo:   # dips about 4 dB while the voice speaks and comes back up in the gaps
            mix[1] = mix[1].replace('asplit=2[v][key]', 'asplit=3[v][key][key2]')
            mix += [f'[{i}:a]volume={gain_m:.2f}dB,aformat=channel_layouts=stereo[m0]', '[m0][key2]sidechaincompress=threshold=0.06:ratio=2:attack=40:release=420[m]']
        else:
            mix.append(f'[{i}:a]volume={gain_m:.2f}dB[m]')
        labels = labels + ['[m]']
        print(f'music {gain_m:+.1f} dB')
        if with_vo and not a.draft and not rng:   # TikTok: the same video with no music, so a trending sound can be added in the app
            finish(silent, outdir / 'mix_nomusic.wav', *dry, None, final.with_name(final.stem + '_nomusic.mp4'))
    finish(silent, outdir / 'mix.wav', inputs, mix, labels, rng, final)
    print('done ->', final)
    if a.draft and not a.no_check and not rng:
        run([sys.executable, ROOT / 'engine' / 'check.py', spec_path.parent, '--video', final])


def finish(silent, mixed, inputs, mix, labels, rng, final):
    """Mix the tracks, bring the result to -14 LUFS and put it on the picture."""
    mix = mix + [''.join(labels) + f'amix=inputs={len(labels)}:normalize=0:duration=first[a]']
    run(['ffmpeg', '-y', '-v', 'error', *inputs, '-filter_complex', ';'.join(mix), '-map', '[a]', '-ar', '48000', mixed])
    # One fixed gain to reach -14 LUFS (Instagram). Dynamic loudnorm pumped the background noise up in pauses.
    if rng:   # a section: cut the full mix to the same stretch as the picture
        cut = mixed.with_name('mix_section.wav')
        run(['ffmpeg', '-y', '-v', 'error', '-ss', str(rng[0]), '-t', str(rng[1] - rng[0]), '-i', mixed, cut])
        mixed = cut
    measured = loudness(mixed)
    gain = -14 - measured
    print(f'loudness {measured:.1f} LUFS, gain {gain:+.1f} dB')
    run(['ffmpeg', '-y', '-v', 'error', '-i', silent, '-i', mixed, '-filter_complex',
         f'[1:a]volume={gain:.2f}dB,alimiter=limit=0.89:level=false[a]', '-map', '0:v', '-map', '[a]',
         '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', final])


def render_video(render, out, events, fps, scale, rng, jobs, more=()):
    """Render the silent video. It is cut into short pieces (never across two beats) that `jobs` renderers take from one shared list, so no core waits at the end;
    finished pieces are kept in out/_pieces under a fingerprint of everything they show, so after a fix only the changed scenes render again."""
    extra = ['--fps', str(fps), '--scale', str(scale), *more]
    probe = out.parent / '_probe.json'; run(render + [out.parent / '_probe', '--probe', probe, '--events', events])
    P = json.loads(probe.read_text()); n = round(P['duration'] * fps); f0, f1 = (round(rng[0] * fps), min(n, round(rng[1] * fps))) if rng else (0, n)
    cache = out.parent / '_pieces'; cache.mkdir(exist_ok=True); size = max(2, round(fps * 1.6)); order = []
    B = P['beats']; first = [0] + [max(0, min(n, math.ceil(b['start'] * fps - 1e-6))) for b in B[1:]] + [n]
    for i, b in enumerate(B):
        a, z = first[i], first[i + 1]; k = max(1, round((z - a) / size)); cuts = [a + (z - a) * j // k for j in range(k + 1)]
        for x, y in zip(cuts, cuts[1:]):
            x, y = max(x, f0), min(y, f1)
            if y > x: order.append(dict(f0=x, f1=y, out=str((cache / (hashlib.sha256(f"{b['key']}|{b['start']:.6f}|{x}|{y}|{extra}".encode()).hexdigest()[:24] + '.mp4')).resolve())))
    for f in cache.glob('*'):   # leftovers of a render that was stopped
        if f.name.endswith(('.lock', '.part.mp4')): f.unlink()
    todo = [p for p in order if not Path(p['out']).exists()]; have = sum(p['f1'] - p['f0'] for p in order) - sum(p['f1'] - p['f0'] for p in todo)
    print(f"  {len(order)} pieces, {len(order) - len(todo)} unchanged since an earlier render ({have} of {f1 - f0} frames)", flush=True)
    if todo:
        plan = out.parent / '_plan.json'; plan.write_text(json.dumps(todo)); t0 = time.time()
        procs = [subprocess.Popen(render + ['-', '--pieces', plan] + extra) for _ in range(max(1, min(jobs, len(todo))))]
        if any([p.wait() for p in procs]): sys.exit('a render job failed')
        nf = sum(p['f1'] - p['f0'] for p in todo); print(f'  {nf} frames in {time.time() - t0:.0f} s ({(time.time() - t0) / nf:.3f} s a frame, {len(procs)} jobs)', flush=True)
    lst = out.parent / '_parts.txt'; lst.write_text(''.join(f"file '{p['out']}'\n" for p in order))
    run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', out])
    got = int(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', out], capture_output=True, text=True).stdout.strip().strip(',') or 0)
    if got != f1 - f0: sys.exit(f'the joined video has {got} frames, expected {f1 - f0}')
    for f in cache.glob('*.lock'): f.unlink()
    keep = {p['out'] for p in order}; old = sorted((f for f in cache.glob('*.mp4') if str(f.resolve()) not in keep), key=lambda f: -f.stat().st_mtime)   # keep the current pieces and the newest 250 others
    for f in old[250:]: f.unlink()
    for f in (lst, probe): f.unlink(missing_ok=True)


if __name__ == '__main__':
    main()
