#!/usr/bin/env python3
"""Writes an ORIGINAL background track for a video: every note is synthesised here (no samples, no loops), so nobody else owns it
and it can go on YouTube, TikTok and Instagram.

usage: python3 music.py out/resolved.json out/music.wav [--style chase|phonk|story] [--seed text] [--events out/events.json]

The track follows the story: each beat of the script has an energy level and the drums, bass and tune come in and out with it.
  0 = a held chord (the tense line before a turn)   1 = chord + pulse   2 = light drums   3 = full drums and bass   4 = everything + the tune
The tempo is nudged by a few percent so that the big changes land exactly on the picture's cuts.

spec: "music": {"style": "chase", "levels": [4, 2, 2, 3, ...one per beat], "seed": "raphinha-messi"}   (levels and seed are optional)
"""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt

SR = 48000
STYLES = {   # bpm range, root range (midi), what it is for
    'chase': dict(bpm=(136, 150), root=(45, 50)),    # cinematic trap: races, records, comebacks
    'phonk': dict(bpm=(126, 138), root=(41, 46)),    # cowbell and heavy bass: rivalries, goals, edits
    'story': dict(bpm=(84, 96), root=(45, 50)),      # piano and strings: history, heartbreak, farewells
}
MINOR = [0, 2, 3, 5, 7, 8, 10]
PROGS = {   # chord roots as scale degrees (natural minor), one per bar
    'chase': [[0, 5, 2, 6], [0, 0, 5, 6], [0, 3, 5, 4], [0, 5, 3, 6]],
    'phonk': [[0, 0, 5, 6], [0, 0, 3, 4], [0, 5, 0, 6], [0, 2, 5, 4]],
    'story': [[0, 5, 2, 6], [0, 3, 5, 6], [5, 6, 0, 0], [0, 2, 5, 3]],
}
_ = None
OST = [[0, _, 0, 1, _, 0, 2, _, 0, _, 0, 1, _, 3, 2, 1], [0, 0, _, 2, 0, 0, _, 1, 0, 0, _, 2, 3, _, 2, 1], [0, _, 1, _, 2, _, 1, 0, 0, _, 1, _, 3, _, 2, _], [0, 0, 1, 0, _, 0, 2, 0, 0, 0, 1, 0, _, 3, 2, _]]
RIFF = [[0, _, 0, _, 2, _, 0, 4, _, 0, _, 3, _, 2, 1, _], [0, _, _, 0, 4, _, 3, _, 2, _, _, 2, 1, _, 2, _], [4, _, 4, _, 3, _, 4, 2, _, 0, _, 2, _, 3, _, 1], [0, _, 2, _, _, 4, _, 2, 0, _, 2, _, 5, _, 4, _]]
TUNE = [[4, _, _, _, 5, _, 4, _, 2, _, _, _, _, _, _, _], [2, _, _, _, 4, _, _, _, 6, _, 5, _, 4, _, _, _], [4, _, _, 4, _, _, 5, _, 4, _, _, _, 2, _, _, _], [7, _, _, _, 6, _, _, _, 4, _, _, 5, _, _, 4, _]]


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def filt(x, kind, fc, order=2):
    return sosfilt(butter(order, np.asarray(fc) / (SR / 2), kind, output='sos'), x, axis=0)


def partials(f, dur, bright=1.0, d0=3.0, d1=0.9, odd=False, inharm=0.0, attack=0.004, n=28):
    """A plucked, struck or bowed-short note built from its harmonics: the high ones die first, so it darkens like a real string."""
    t = np.arange(int(dur * SR)) / SR; y = np.zeros(len(t))
    for k in range(1, n + 1):
        fk = f * k * np.sqrt(1 + inharm * k * k)
        if fk > 11000 or (odd and k % 2 == 0):
            continue
        y += np.sin(2 * np.pi * fk * t + k * 1.7) * k ** (-1.0 / max(.2, bright)) * np.exp(-t * (d0 + d1 * k))
    y *= np.minimum(1, t / attack); r = min(len(t), int(.03 * SR)); y[-r:] *= np.linspace(1, 0, r)
    return y / (np.abs(y).max() + 1e-9)


def saw(f, n, phase=0.0):
    dt = f / SR; p = (phase + dt * np.arange(n)) % 1.0; y = 2 * p - 1
    a = p < dt; q = p[a] / dt; y[a] -= q + q - q * q - 1
    b = p > 1 - dt; q = (p[b] - 1) / dt; y[b] -= q * q + q + q + 1
    return y


class Kit:
    """All the instruments, each note made once and reused."""
    def __init__(self, style, rng):
        self.style, self.rng, self.c = style, rng, {}

    def get(self, name, *a):
        k = (name, *a)
        if k not in self.c:
            y = getattr(self, name)(*a); r = min(len(y), int(.012 * SR)); f = np.linspace(1, 0, r); y = y.copy(); y[-r:] *= f if y.ndim == 1 else f[:, None]; self.c[k] = y   # no note ends on a click
        return self.c[k]

    def kick(self):
        t = np.arange(int(.42 * SR)) / SR; f = 46 + 130 * np.exp(-t * 34)
        y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8.5) + .25 * filt(self.rng.standard_normal(len(t)), 'low', 5000) * np.exp(-t * 260)
        return np.tanh(y * 1.9) * .9

    def heart(self):
        t = np.arange(int(.35 * SR)) / SR; f = 42 + 40 * np.exp(-t * 28)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 11) * np.minimum(1, t / .004) * .9

    def bass(self, m, dur, drive):
        """808: the drive adds the overtones a phone speaker can play."""
        t = np.arange(int(dur * SR)) / SR; f = hz(m) * (1 + .5 * np.exp(-t * 38))
        y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * (1.1 if dur > .7 else 2.2)); y = np.tanh(y * drive)
        r = int(.025 * SR); y[-r:] *= np.linspace(1, 0, r); return filt(y, 'low', 2600) * .8

    def clap(self):
        t = np.arange(int(.32 * SR)) / SR; x = filt(self.rng.standard_normal((len(t), 2)), 'band', [900, 5200]); e = np.zeros(len(t))
        for d in (0, .011, .022):
            i = int(d * SR); e[i:] += np.exp(-t[:len(t) - i] * 170) * .7
        i = int(.026 * SR); e[i:] += np.exp(-t[:len(t) - i] * 17); return x / np.abs(x).max() * e[:, None] * .75

    def snare(self):
        t = np.arange(int(.3 * SR)) / SR; n = filt(self.rng.standard_normal(len(t)), 'band', [1500, 8000]); n /= np.abs(n).max()
        return (np.sin(2 * np.pi * (185 + 60 * np.exp(-t * 60)) * t) * np.exp(-t * 26) * .6 + n * np.exp(-t * 19) * .6) * .9

    def rim(self):
        t = np.arange(int(.06 * SR)) / SR; return (np.sin(2 * np.pi * 820 * t) + .6 * np.sin(2 * np.pi * 1730 * t)) * np.exp(-t * 95) * .5

    def hat(self, open_, v):
        t = np.arange(int((.24 if open_ else .06) * SR)) / SR; x = filt(self.rng.standard_normal(len(t)), 'high', 7800, 4)
        return x / np.abs(x).max() * np.exp(-t * (15 if open_ else 75)) * .5

    def cowbell(self, m):
        t = np.arange(int(.34 * SR)) / SR; f = hz(m); y = np.zeros(len(t))
        for r, a in ((1.0, 1.0), (1.481, .75)):   # the two detuned squares of the classic drum machine
            for k in range(1, 15, 2):
                if f * r * k < 11000:
                    y += a / k * np.sin(2 * np.pi * f * r * k * t)
        y = filt(np.tanh(y * 1.6), 'band', [450, 5200]) * (np.exp(-t * 9) * .7 + np.exp(-t * 45) * .5); return y / np.abs(y).max()

    def stac(self, m):
        """Short bowed strings: a few players slightly out of tune with each other."""
        y = sum(partials(hz(m) * 2 ** (c / 1200), .3, 1.15, 7, .55, attack=.012, n=24) for c in (-9, 0, 8)); return y / np.abs(y).max()

    def pluck(self, m):
        return partials(hz(m), .55, .8, 5, 1.6, attack=.002, n=16)

    def bell(self, m):
        t = np.arange(int(1.5 * SR)) / SR; f = hz(m)
        y = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in ((1, 1, 2.6), (2.0, .5, 4), (3.01, .28, 6), (4.2, .16, 11), (5.4, .1, 16))); return y * np.minimum(1, t / .003) / 1.7

    def piano(self, m, dur):
        y = sum(partials(hz(m) * 2 ** (c / 1200), dur, .72, 1.1, .5, inharm=.00035, attack=.003, n=20) for c in (-3, 3))
        t = np.arange(len(y)) / SR; h = filt(self.rng.standard_normal(len(y)), 'band', [300, 2400]) * np.exp(-t * 90) * .12
        return y / np.abs(y).max() + h / 4

    def pad(self, notes, dur, bright):
        n = int(dur * SR); out = np.zeros((n, 2)); t = np.arange(n) / SR
        for j, m in enumerate(notes):
            for i, c in enumerate((-11, -5, 4, 12)):
                y = saw(hz(m) * 2 ** (c / 1200), n, (j * .37 + i * .21) % 1); p = .5 + (.42 if i % 2 else -.42) * (1 - .15 * j)
                out[:, 0] += y * (1 - p); out[:, 1] += y * p
        out = filt(filt(out, 'low', bright), 'high', 140) * (1 + .12 * np.sin(2 * np.pi * .23 * t))[:, None]; a, r = int(min(.35, dur / 3) * SR), int(min(.5, dur / 3) * SR)
        out[:a] *= np.linspace(0, 1, a)[:, None] ** .7; out[-r:] *= np.linspace(1, 0, r)[:, None]; return out / (np.abs(out).max() + 1e-9)

    def riser(self, dur, m):
        n = int(dur * SR); u = np.linspace(0, 1, n); x = self.rng.standard_normal((n, 2)); out = np.zeros((n, 2)); cs = [500, 1100, 2300, 4600, 8000]
        for i, c in enumerate(cs):   # noise opening up: five fixed bands cross-faded
            out += filt(x, 'band', [c * .7, min(c * 1.6, 15000)]) * np.maximum(0, 1 - np.abs(u * (len(cs) - 1) - i))[:, None]
        f = hz(m) * 2 ** (u * 1.0); s = np.sin(2 * np.pi * np.cumsum(f) / SR) + .5 * np.sin(4 * np.pi * np.cumsum(f) / SR)
        return (out / np.abs(out).max() * .8 + s[:, None] * .22) * (u ** 2.2)[:, None]

    def boom(self):
        t = np.arange(int(1.6 * SR)) / SR; s = np.sin(2 * np.pi * np.cumsum(34 + 60 * np.exp(-t * 9)) / SR) * np.exp(-t * 3)
        c = filt(self.rng.standard_normal((len(t), 2)), 'high', 3500); return np.tanh(s * 1.8)[:, None] * .8 + c / np.abs(c).max() * (np.exp(-t * 4.2) * .35)[:, None]


def story_beats(spec):
    """Script beats (their shots merged) with start times, the end screen's start and the total length."""
    t, out = 0.0, []
    for b in spec['beats']:
        if b.get('vo') or not out:
            out.append(t)
        t += b['duration']
    return out, t, t + spec.get('outroDur', 0) + spec.get('tail', 0)


def auto_levels(n):
    """No levels in the spec: open on the drop, fall back, build, breathe before the middle turn, peak, then settle for the question."""
    turn = max(2, round(n * .5)); lv = []
    for i in range(n):
        lv.append(4 if i == 0 else 0 if i == turn - 1 else 4 if i == turn else 2 if i in (1, turn + 1) else 3 if i != n - 1 else 2)
    return lv


def tempo_map(starts, lv, end, bpm):
    """Beat times: the changes of level (and the end screen) become anchors that sit exactly on a beat; the tempo between two anchors bends to fit."""
    lo, hi = bpm; cand = [s for i, s in enumerate(starts) if i and abs(lv[i] - lv[i - 1]) >= 1] + [end]
    best = None
    for b in np.arange(lo, hi + .1, .5):
        beat = 60 / b; anchors, counts, cost, prev = [0.0], [], 0, 0.0
        for a in cand:
            if a - prev < 5.0 and a is not cand[-1]:
                k = round((a - prev) / beat); off = abs((a - prev) / beat - k)
                if off > .12:      # too close to bend the tempo for and off the beat: leave this change to fall on the nearest beat
                    cost += off * .3; continue
            k = max(1, round((a - prev) / beat)); s = (a - prev) / k / beat - 1; cost += (s * 22) ** 2 + max(0, abs(s) - .035) * 60
            anchors.append(a); counts.append(k); prev = a
        if best is None or cost < best[0]:
            best = (cost, b, anchors, counts)
    _c, b, anchors, counts = best; times = []
    for a0, a1, k in zip(anchors, anchors[1:], counts):
        times += [a0 + (a1 - a0) * i / k for i in range(k)]
    times.append(anchors[-1]); step = 60 / b
    while times[-1] < end + 6:
        times.append(times[-1] + step)
    return b, np.array(times), anchors


def compose(spec, style, seed):
    P = STYLES[style]; rng = np.random.default_rng(int(hashlib.sha256(f'{seed}-{style}'.encode()).hexdigest()[:8], 16))
    starts, end, total = story_beats(spec); cfg = spec.get('music') if isinstance(spec.get('music'), dict) else {}
    lv = list(cfg.get('levels') or auto_levels(len(starts))); assert len(lv) == len(starts), f'music levels: {len(lv)} for {len(starts)} beats'
    bpm, bt, anchors = tempo_map(starts, lv, end, P['bpm']); beat = 60 / bpm
    root = int(rng.integers(P['root'][0], P['root'][1] + 1)); prog = PROGS[style][rng.integers(4)]; ost, riff, tune = OST[rng.integers(4)], RIFF[rng.integers(4)], TUNE[rng.integers(4)]
    n = int((total + .5) * SR); kit = Kit(style, rng)
    bus = {k: np.zeros((n, 2)) for k in ('drums', 'bass', 'keys', 'pad', 'fx', 'send')}

    def put(name, s, t, g, pan=.5, send=0.0):
        i = int(round(t * SR))
        if i >= n or i < 0:
            return
        s = s[:n - i]; st = s if s.ndim == 2 else np.stack([s * np.sqrt(1 - pan), s * np.sqrt(pan)], 1) * 1.414
        bus[name][i:i + len(s)] += st * g
        if send:
            bus['send'][i:i + len(s)] += st * g * send

    sec = [int(np.argmin(np.abs(bt - s))) for s in starts] + [int(np.argmin(np.abs(bt - end)))]   # each section starts on a grid beat
    scale = lambda d, base: base + 12 * (d // 7) + MINOR[d % 7]
    chord = lambda d, base: [scale(d, base), scale(d + 2, base), scale(d + 4, base), scale(d, base) + 12]
    kicks = []; bar = 0
    pos = lambda b, frac: bt[b] + (bt[b + 1] - bt[b]) * frac
    swing = {'chase': 0, 'phonk': 0, 'story': .04}[style]
    for si in range(len(starts)):
        a, z, L = sec[si], sec[si + 1], lv[si]; nxt = lv[si + 1] if si + 1 < len(lv) else 1; prev = lv[si - 1] if si else 0
        if si == 0 or L - prev >= 2:
            bar = 0                                                   # a drop starts the tune again from its first chord
            put('fx', kit.get('boom'), bt[a], .62 if si else .5, send=.25)
        rise = nxt - L >= 2
        if rise:
            d = min(bt[z] - bt[a], 4 * beat); put('fx', kit.riser(d, root + 12), bt[z] - d, .5, send=.2)
        for b in range(a, z):
            q = (b - a) % 4
            if q == 0:
                deg = prog[bar % 4]; bar += 1; ln = min(4, z - b); dur = bt[b + ln] - bt[b]; ch = chord(deg, root + 12)
                put('pad', kit.pad(ch[:3] + ([ch[3]] if L >= 3 else []), dur + .35, 700 + 380 * L), bt[b], .30 if L <= 1 else .24, send=.35)
                if style == 'story':
                    put('keys', kit.get('piano', scale(deg, root - 12), 2.2), bt[b], .5, .42, .3)
                    if L == 0:
                        put('keys', kit.get('piano', ch[2], 2.4), bt[b], .34, .6, .5)
            quiet = rise and b >= z - 1                              # one beat of air before the drop
            if L == 0:
                if q in (0, 2):
                    put('drums', kit.get('heart'), bt[b], .75); put('drums', kit.get('heart'), pos(b, .33), .45)
            for s in range(4):                                       # sixteenths
                t = pos(b, s / 4 + (swing if s % 2 else 0)); i = q * 4 + s; hum = float(rng.uniform(.82, 1.0))
                if style == 'chase':
                    if L >= 1 and ost[i] is not None:
                        put('keys', kit.get('stac', ch[ost[i]]), t, (.24 if L == 1 else .34) * hum * (1.15 if s == 0 else 1), .38, .22)
                    if L >= 4 and tune[i] is not None:
                        put('keys', kit.get('bell', scale(tune[i], root + 24)), t, .26, .6, .5)
                    if quiet:
                        continue
                    if L >= 2 and s % 2 == 0:
                        put('drums', kit.get('hat', False, 0), t, .30 * hum, .62)
                    if L >= 3:
                        if s % 2:
                            put('drums', kit.get('hat', False, 0), t, .17 * hum, .62)
                        if i in (13, 14, 15) and (b - a) // 4 % 2:   # a hat roll at the end of every other bar
                            for r in range(3):
                                put('drums', kit.get('hat', False, 0), t + r * beat / 12, .2 + .05 * r, .4 + .1 * r)
                        if i in (0, 7, 10):
                            kicks.append(t); put('drums', kit.get('kick'), t, .95)
                        if i == 8:
                            put('drums', kit.get('snare'), t, .62, send=.22); put('drums', kit.get('clap'), t, .5, send=.25)
                        if i in (0, 7, 10):
                            put('bass', kit.get('bass', scale(deg, root - 12) - (12 if scale(deg, root - 12) > 43 else 0), round(beat * (1.6 if i == 0 else .7), 2), 2.4), t, .62)
                    elif L == 2:
                        if i in (0, 10):
                            kicks.append(t); put('drums', kit.get('kick'), t, .7)
                        if i == 8:
                            put('drums', kit.get('rim'), t, .5, .45, .3)
                        if i == 0:
                            put('bass', kit.get('bass', scale(deg, root - 12) - (12 if scale(deg, root - 12) > 43 else 0), round(beat * 2.6, 2), 1.7), t, .45)
                elif style == 'phonk':
                    if L >= 2 and riff[i] is not None:
                        put('keys', kit.get('cowbell', scale(deg + riff[i] if L >= 4 else riff[i], root + 24)), t, (.27 if L >= 3 else .17) * hum, .44, .18)
                    if L == 1 and i % 4 == 0:
                        put('keys', kit.get('cowbell', scale(0, root + 24)), t, .12, .44, .5)
                    if quiet:
                        continue
                    if L >= 2 and s == 2:
                        put('drums', kit.get('hat', True, 0), t, .22 * hum, .58)
                    if L >= 3 and s in (1, 3):
                        put('drums', kit.get('hat', False, 0), t, .2 * hum, .36)
                    if L >= 2 and s == 0:
                        kicks.append(t); put('drums', kit.get('kick'), t, .95 if L >= 3 else .65)
                    if L >= 3 and i in (4, 12):
                        put('drums', kit.get('clap'), t, .6, send=.2)
                    if L >= 2 and s in ((0, 2, 3) if L >= 3 else (2,)):
                        put('bass', kit.get('bass', scale(deg, root - 12) - (12 if scale(deg, root - 12) > 41 else 0), round(beat * .45, 2), 4.0 if L >= 3 else 2.4), t, .5)
                else:
                    if L >= 1 and i % 2 == 0:
                        put('keys', kit.get('piano', ch[[0, 1, 2, 1, 3, 2, 1, 2][i // 2]] , 1.4), t, (.26 if L < 3 else .32) * hum, .56, .32)
                    if L >= 3 and tune[i] is not None:
                        put('keys', kit.get('piano', scale(tune[i], root + 24), 1.8), t, .34, .46, .45)
                    if quiet:
                        continue
                    if L >= 2 and i in (0, 10):
                        kicks.append(t); put('drums', kit.get('heart'), t, .9)
                    if L >= 3 and i in (4, 12):
                        put('drums', kit.get('rim'), t, .4, .45, .4)
                    if L >= 2 and i == 0:
                        put('bass', kit.get('bass', scale(deg, root - 12), round(beat * 3.4, 2), 1.4), t, .42)
                    if L >= 4 and s % 2 == 0:
                        put('drums', kit.get('hat', False, 0), t, .16 * hum, .6)
    # The end screen: one last hit that rings out
    e = bt[sec[-1]]; put('fx', kit.get('boom'), e, .5, send=.3); ch = chord(0, root + 12); put('pad', kit.pad(ch, max(.8, total - e + .4), 1100), e, .32, send=.4)
    for j, m in enumerate(ch):
        put('keys', kit.get('bell' if style != 'story' else 'piano', *((m + 12,) if style != 'story' else (m, 2.2))), e + j * beat / 4, .26, .4 + .07 * j, .5)

    pump = np.ones(n); d = int(.26 * SR); dip = 1 - .55 * (1 - np.linspace(0, 1, d)) ** 1.6    # the kick makes room for itself
    for k in kicks:
        i = int(k * SR); m = min(d, n - i)
        if m > 0:
            pump[i:i + m] = np.minimum(pump[i:i + m], dip[:m])
    rl = int((1.5 if style != 'story' else 2.2) * SR); tt = np.arange(rl) / SR; ir = rng.standard_normal((rl, 2)) * np.exp(-tt * (4.2 if style != 'story' else 2.9))[:, None]
    ir = filt(filt(ir, 'low', 5200), 'high', 260); ir[:int(.012 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0)).max()
    wet = np.stack([fftconvolve(bus['send'][:, c], ir[:, c])[:n] for c in (0, 1)], 1)
    # Most people hear this on a phone, which plays almost nothing under 250 Hz: the tune and chords carry the track, the bass only supports it.
    gd, gb, gp, gk = {'chase': (.62, .30, 1.9, 1.75), 'phonk': (.52, .26, 2.0, 1.9), 'story': (.7, .34, 1.35, 1.5)}[style]
    drums = bus['drums'] - .45 * filt(bus['drums'], 'low', 170)
    x = drums * gd + bus['fx'] * .8 + (bus['bass'] * gb + bus['pad'] * gp + bus['keys'] * gk + wet * .9) * pump[:, None]
    x = filt(x, 'high', 32)
    x -= .35 * filt(x, 'band', [1300, 3600], 1)                        # a gentle dip where a voice has its consonants
    x = np.tanh(x * 1.15 / (np.percentile(np.abs(x), 99.7) + 1e-9)) * .84
    f = int(min(1.1, max(.3, total - e)) * SR); m = int(total * SR); x[m - f:m] *= (np.linspace(1, 0, f) ** 1.3)[:, None]; x[m:] = 0
    info = dict(style=style, bpm=float(bpm), key='C C# D D# E F F# G G# A A# B'.split()[root % 12] + ' minor', levels=lv, anchors=[round(a, 2) for a in anchors],
                sections=[round(float(bt[i]), 3) for i in sec], offsets_ms=[round((float(bt[i]) - s) * 1000) for i, s in zip(sec, starts + [end])],
                stretch=[round(float((bt[i + 1] - bt[i]) / beat - 1) * 100, 1) for i in sec[:-1]])
    return x, info


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('resolved'); ap.add_argument('out'); ap.add_argument('--style'); ap.add_argument('--seed'); a = ap.parse_args()
    spec = json.loads(Path(a.resolved).read_text()); cfg = spec.get('music') if isinstance(spec.get('music'), dict) else {}
    x, info = compose(spec, a.style or cfg.get('style', 'chase'), a.seed or cfg.get('seed') or Path(a.resolved).resolve().parent.parent.name)
    wavfile.write(a.out, SR, (x * 32767).astype('<i2')); Path(str(a.out) + '.json').write_text(json.dumps(info, indent=1))
    print(f"music: {info['style']}, {info['bpm']:g} bpm, {info['key']}, section starts off the cut by {info['offsets_ms']} ms")


if __name__ == '__main__':
    main()
