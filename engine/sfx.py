#!/usr/bin/env python3
"""Synthesises the sound-effects track (whooshes, counter ticks, pops, crowd) from events.json.

usage: python3 sfx.py events.json out.wav
"""
import json
import sys
import wave

import numpy as np

SR = 48000
rng = np.random.default_rng(3)


def env(n, attack, release):
    a = max(1, int(attack * SR))
    e = np.ones(n)
    e[:a] = np.linspace(0, 1, a)
    e[a:] = np.exp(-np.linspace(0, 1, n - a) * (n - a) / (release * SR))
    return e


def lowpass(x, cutoff):
    # one-pole low-pass; cutoff may be an array (sweeps)
    cutoff = np.broadcast_to(cutoff, x.shape)
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a[i]) * x[i] + a[i] * acc
        y[i] = acc
    return y


def whoosh(dur=0.45, gain=0.5):
    n = int(dur * SR)
    noise = rng.standard_normal(n)
    sweep = np.concatenate([np.linspace(300, 4000, n // 2), np.linspace(4000, 500, n - n // 2)])
    x = lowpass(noise, sweep)
    shape = np.sin(np.linspace(0, np.pi, n)) ** 2
    return x * shape * gain / (np.abs(x).max() + 1e-9)


def tick(gain=0.12):
    n = int(0.012 * SR)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * 2600 * t) * np.exp(-t * 500) * gain


def pop(gain=0.3):
    n = int(0.09 * SR)
    t = np.arange(n) / SR
    f = np.linspace(500, 1100, n)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 45) * gain


def impact(gain=0.7):
    n = int(0.9 * SR)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * np.cumsum(np.linspace(90, 40, n)) / SR) * np.exp(-t * 5)
    click = lowpass(rng.standard_normal(n), 2500) * np.exp(-t * 60) * 3
    x = body + click
    return x / np.abs(x).max() * gain


def glitch(gain=0.22):
    # digital crackle: short bursts of bit-crushed noise and square-wave blips (a player being deleted, a simulation starting)
    r = np.random.default_rng(5)
    n = int(0.55 * SR); x = np.zeros(n)
    i = 0
    while i < n:
        L = int(r.uniform(0.012, 0.05) * SR)
        if r.random() < 0.55:
            f = r.uniform(300, 2400); tt = np.arange(min(L, n - i)) / SR
            x[i:i + len(tt)] = np.sign(np.sin(2 * np.pi * f * tt)) * r.uniform(0.3, 1)
        else:
            seg = r.uniform(-1, 1, min(L, n - i)); seg = np.round(seg * 4) / 4
            x[i:i + len(seg)] = seg * r.uniform(0.2, 0.8)
        i += L + int(r.uniform(0, 0.02) * SR)
    return x * np.linspace(1, 0.2, n) * gain


def whistle(gain=0.32):
    # a referee's pea whistle: a bright tone (about 2.9 kHz) with a fast warble from the pea, a breath of noise and a short fall-off
    n = int(0.62 * SR); t = np.arange(n) / SR
    warble = 1 + 0.55 * np.sin(2 * np.pi * 38 * t)
    f = 2900 + 90 * np.sin(2 * np.pi * 5 * t) - 120 * np.minimum(1, t / 0.5)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * warble
    air = lowpass(rng.standard_normal(n), 6500) * 0.18
    e = np.minimum(1, t / 0.015) * np.exp(-np.maximum(0, t - 0.42) * 14)
    x = (tone + air) * e
    return x / np.abs(x).max() * gain


def thud(gain=0.4):
    # turf thump: a short low body with a dull click
    n = int(0.35 * SR); t = np.arange(n) / SR
    body = np.sin(2 * np.pi * np.cumsum(np.linspace(120, 50, n)) / SR) * np.exp(-t * 14)
    click = lowpass(rng.standard_normal(n), 1800) * np.exp(-t * 55) * 1.5
    x = body + click
    return x / np.abs(x).max() * gain


def rumble(dur=2.2, gain=0.55):
    # falling rock: a low rolling body with stone knocks thinning out
    n = int(dur * SR); t = np.arange(n) / SR
    x = lowpass(rng.standard_normal(n), 110) * 9 * np.minimum(1, t * 18) * np.exp(-t * 1.5)
    for _ in range(26):
        k = int(min(0.92, rng.exponential(0.28)) * n); m = min(n - k, int(0.12 * SR)); u = np.arange(m) / SR
        x[k:k + m] += np.sin(2 * np.pi * rng.uniform(130, 420) * u) * np.exp(-u * 48) * rng.uniform(0.4, 1.6)
    return x / np.abs(x).max() * gain


def glass(gain=0.5):
    # a pane breaking: a sharp crack, a bright shatter of noise and a scatter of high tinkles as the shards land
    r = np.random.default_rng(8)
    n = int(1.3 * SR); t = np.arange(n) / SR
    crack = lowpass(r.standard_normal(n), 9000) * np.exp(-t * 40) * 1.6
    hiss = (r.standard_normal(n) - lowpass(r.standard_normal(n), 2500)) * np.exp(-t * 7) * 0.5
    x = crack + hiss
    for _ in range(26):
        t0 = r.uniform(0.05, 1.0); f = r.uniform(3000, 7500); i0 = int(t0 * SR); L = int(0.09 * SR)
        if i0 + L < n:
            tt = np.arange(L) / SR
            x[i0:i0 + L] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 60) * r.uniform(0.15, 0.45) * (1 - t0)
    return x / np.abs(x).max() * gain


def ding(gain=0.3):
    # a lift's arrival bell: two bright partials (E6 + a slightly sharp octave), soft strike, long ring
    n = int(1.1 * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * 1319 * t) + 0.45 * np.sin(2 * np.pi * 2645 * t) + 0.18 * np.sin(2 * np.pi * 3960 * t) * np.exp(-t * 9)
    e = np.minimum(1, t / 0.004) * np.exp(-t * 3.2)
    x = x * e
    return x / np.abs(x).max() * gain


def crowd(dur=4.0, gain=0.35):
    n = int(dur * SR)
    x = lowpass(rng.standard_normal(n), 1400)
    x = x - lowpass(x, 150)
    swell = env(n, 0.6, 1.6)
    return x / (np.abs(x).max() + 1e-9) * swell * gain


def bed(n, gain=0.012):
    # very quiet low rumble only; higher cutoffs read as hiss/static
    x = lowpass(lowpass(rng.standard_normal(n), 220), 220)
    return x / (np.abs(x).max() + 1e-9) * gain


def main():
    data = json.load(open(sys.argv[1]))
    n = int((data['duration'] + 0.5) * SR)
    out = np.zeros((n, 2))
    mono = bed(n)
    out[:, 0] += mono
    out[:, 1] += mono
    cache = {}
    makers = {
        'whoosh': lambda: whoosh(0.5, 0.55),
        'swish': lambda: whoosh(0.32, 0.25),
        'swipe': lambda: whoosh(0.25, 0.18),
        'tick': tick,
        'pop': pop,
        'impact': impact,
        'crowd': crowd,
        'glitch': glitch,
        'whistle': whistle,
        'thud': thud,
        'rumble': rumble,
        'glass': glass,
        'ding': ding,
    }
    for e in data['events']:
        if e['type'] not in cache:
            cache[e['type']] = makers[e['type']]()
        s = cache[e['type']]
        i = int(e['t'] * SR)
        j = min(n, i + len(s))
        if i >= n or i < 0:  # cues before frame 1 (cards already on screen in the hook) are skipped
            continue
        pan = 0.5 if e['type'] != 'tick' else 0.5 + rng.uniform(-0.15, 0.15)
        out[i:j, 0] += s[: j - i] * (1 - pan) * 2 * 0.7
        out[i:j, 1] += s[: j - i] * pan * 2 * 0.7
    peak = np.abs(out).max()
    if peak > 0.95:
        out *= 0.95 / peak
    pcm = (out * 32767).astype('<i2')
    with wave.open(sys.argv[2], 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


if __name__ == '__main__':
    main()
