#!/usr/bin/env python3
"""Soundtrack for "Lord Krishna's One Promise" -> assets/mix.wav (48 kHz stereo, film length, -14 LUFS).
Narration: voice/raw/<id>.wav (Kokoro am_michael), a touch of warm room. Score in D (Sa = D), Yaman-coloured:
a synthesised tanpura drone throughout; mysterious flute (hook); harp and soft flute (childhood, king); low cellos
(poverty); a walking harp (journey); an emotional string swell with chimes (meeting, feet); playful pizzicato and
glockenspiel (poha); a riser into chimes and sparkle with golden strings (the miracle); a peaceful flute solo (ending).
Effects: HyperFrames' bundled Pixabay set (sparkle, chime, whoosh) and synthesis (water, steps, crunch).
Samples: CC0 (FreePats; VS Chamber Orchestra: Community Edition, Versilian). Run: LIB=~/lemo-opuscar $LIB/.venv/bin/python mix.py"""
import os, sys, json
LIB = os.environ.get('LIB') or os.path.expanduser('~/lemo-opuscar'); sys.path.insert(0, LIB)
import numpy as np, soundfile as sf, soxr
from core.audio import sampler as S
from core.audio.sfx import SR, add, whoosh, noise, bp, hp, lp, t_, thump
HERE = os.path.dirname(os.path.abspath(__file__)); PIX = os.path.expanduser('~/.claude/skills/media-use/audio/assets/sfx')
TL = json.load(open(os.path.join(HERE, 'timeline.json'))); B = TL['beats']; DUR = TL['dur']; N = int(round(DUR * SR))
SH = {s['id']: s for s in TL['shots']}; LN = {l['id']: l for l in TL['lines']}
S.seed(12); rng = np.random.default_rng(8)
voice, fx, mus = (np.zeros((N, 2), np.float32) for _ in range(3))
def load(p):
    x, sr = sf.read(p, dtype='float32'); x = x.mean(1) if x.ndim > 1 else x
    return soxr.resample(x, sr, SR) if sr != SR else x
def put(buf, t, x, g=1.0, pan=0.0):
    if 0 <= t < DUR: add(buf, np.asarray(x, np.float32), t, g, pan)
pix = lambda n: load(os.path.join(PIX, n + '.mp3'))
def nt(t, inst, p, d, v, pan=0, g=1.0):
    if 0 <= t < DUR: add(mus, S.note(inst, p, d, v), t, g, pan)

# ───────── narration
for l in TL['lines']:
    x = hp(load(os.path.join(HERE, 'voice/raw', l['id'] + '.wav')), 70); x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * .1
    put(voice, l['start'], x)
voice = (voice * .9 + S.room(voice, size=.35, mix=.35) * .25).astype(np.float32)
vp = np.abs(voice[:, 0]); k = int(.3 * SR); vp = np.convolve(vp, np.ones(k) / k, 'same'); vp = np.clip(vp / (vp.max() + 1e-9) * 3, 0, 1)

# ───────── tanpura (synthesised): Pa · Sa' · Sa' · Sa, each string ringing with its buzzing overtones
def tstring(f, d=3.2):
    tt = t_(d); x = np.zeros_like(tt)
    for h in range(1, 14): x += np.sin(2 * np.pi * f * h * tt * (1 + .0007 * h)) * (1 / h ** .8) * (1 + .6 * np.sin(2 * np.pi * (.7 + h * .13) * tt)) * np.exp(-tt * (.5 + h * .07))
    return (x * np.minimum(1, tt / .02) * .05).astype(np.float32)
TP = [tstring(f) for f in (110.0, 146.83, 146.83, 73.42)]                        # A2, D3, D3, D2
t = .2
while t < DUR - 1.5:
    for i, x in enumerate(TP): put(mus, t + i * .62, x, .55 if i < 3 else .7, (-.3, .15, .3, -.1)[i])
    t += 2.9

# ───────── score by section
def phrase(t0, notes, inst='flute', v=.55, g=.7, pan=.1):
    t = t0
    for p, d in notes:
        if p: nt(t, inst, p, d * 1.08, v, pan, g)
        t += d
    return t
# hook: a slow, mysterious flute line
phrase(.6, [('A4', 1.4), ('B4', .5), ('C#5', .9), ('B4', .5), ('A4', 1.3), (None, .3), ('F#4', .8), ('E4', .5), ('G#4', .5), ('A4', 2.2)], v=.5)
# childhood: harp and a happy flute answer
for i, p in enumerate(['D4', 'F#4', 'A4', 'D5', 'A4', 'F#4'] * 3): nt(SH['child']['start'] + i * .22, 'harp', p, 1.2, .45, -.2, .55)
phrase(SH['child']['start'] + .4, [('F#5', .4), ('E5', .3), ('D5', .4), ('E5', .4), ('F#5', 1.0), ('A5', 1.2)], v=.45, g=.55)
# the king: a held major chord in the low strings
for p in ('D3', 'A3', 'F#4'): nt(SH['king']['start'], 'cellos', p, 2.6, .4, 0, .45)
# poverty and the wife's request: low cellos turn minor
for p, dt in (('D2', 0), ('F3', 0), ('A3', 0), ('G2', 2.6), ('Bb3', 2.6)): nt(SH['pauper']['start'] + dt, 'cellos', p, 2.8, .45, 0, .5)
for p in ('D3', 'F3', 'A3'): nt(SH['wife']['start'], 'cellos', p, 3.6, .38, 0, .4)
nt(B['point'], 'harp', 'A4', 2, .5, .3, .5); nt(B['point'] + .25, 'harp', 'D5', 2, .5, .3, .5)
# journey: a walking harp ostinato, a hopeful flute
t0, t1 = SH['journey']['start'], SH['journey']['end']; i = 0
while t0 + i * .36 < t1: nt(t0 + i * .36, 'harp', ['D3', 'A3', 'D4', 'A3', 'E3', 'A3', 'C#4', 'A3'][i % 8], .9, .42, -.2, .5); i += 1
phrase(t0 + 1.2, [('A4', .7), ('B4', .4), ('D5', .9), ('C#5', .5), ('B4', .5), ('A4', 1.4)], v=.42, g=.5)
# meeting and feet: an emotional string swell (D – Bm – G – A – D)
tm = SH['meet']['start']
for k, ch in enumerate([('D3', 'F#4', 'A4'), ('B2', 'D4', 'F#4'), ('G2', 'B3', 'D4'), ('A2', 'C#4', 'E4'), ('D3', 'F#4', 'A4')]):
    for j, p in enumerate(ch): nt(tm + k * 1.45, 'cellos' if j == 0 else 'violins', p, 1.7, .4 + .05 * k, (-.3, 0, .3)[j], .55)
phrase(B['hug'] - .2, [('F#5', .6), ('A5', .9), ('G5', .4), ('F#5', .4), ('E5', .5), ('D5', 1.6)], v=.5, g=.6)
for i, p in enumerate(['D6', 'A5', 'F#5', 'D5']): nt(B['hug'] + i * .09, 'hand_chimes', p, 1.6, .4, .2, .4)
# poha and shyness: playful pizzicato and glockenspiel
tp = SH['poha']['start']
for i, p in enumerate(['D4', 'F#4', 'A4', 'F#4', 'E4', 'G#4', 'B4', 'G#4'] * 2): nt(tp + i * .3, 'violins_pizz', p, .3, .5, (-1) ** i * .3, .45)
for i, p in enumerate(['A5', 'B5', 'D6']): nt(B['eat'] + i * .15, 'glockenspiel', p, .8, .45, .3, .45)
for i, p in enumerate(['D5', 'E5', 'F#5', 'E5']): nt(SH['shy']['start'] + .3 + i * .55, 'glockenspiel', p, .7, .3, -.2, .35)
# the miracle: a held chord, chimes cascading, golden strings
th = SH['home']['start']
for p in ('D3', 'A3', 'D4'): nt(th, 'cellos', p, B['miracle'] - th, .35, 0, .4)
for i, p in enumerate(['D5', 'E5', 'F#5', 'G#5', 'A5', 'B5', 'C#6', 'D6', 'F#6', 'A6']): nt(B['miracle'] + i * .07, 'glockenspiel', p, 1.2, .5, -.4 + i * .08, .45)
for p in ('D3', 'A3', 'D4', 'F#4', 'A4'): nt(B['miracle'] + .1, 'violins' if p > 'D4' else 'cellos', p, 3.5, .5, 0, .5)
nt(B['miracle'], 'crash', 'C4', 3, .35, .2, .3)
# sunset and end: a peaceful flute solo over the drone, harp resolving
ts = SH['sunset']['start']
phrase(ts + .5, [('A4', 1.0), ('B4', .5), ('C#5', .5), ('D5', 1.2), ('C#5', .5), ('B4', .5), ('A4', 1.4), (None, .4), ('F#4', .7), ('A4', .7), ('B4', .5), ('D5', 1.8), (None, .4),
  ('E5', .6), ('D5', .5), ('C#5', .5), ('B4', .6), ('A4', 2.2), (None, .5), ('F#5', 1.0), ('E5', .5), ('D5', 3.0)], v=.48, g=.65)
for i, p in enumerate(['D3', 'A3', 'D4', 'F#4', 'A4', 'D5']): nt(SH['end']['start'] + .1 + i * .18, 'harp', p, 4, .45, -.3 + i * .12, .55)
for p in ('D3', 'A3', 'F#4'): nt(SH['end']['start'] + .2, 'cellos', p, 5, .3, 0, .35)

# ───────── effects
for c in [s['start'] for s in TL['shots'][1:]]: put(fx, c - .1, whoosh(.35, .5) * .12, 1.0, 0)            # soft air on every cut
put(fx, .3, pix('sparkle'), .3)
for i in range(int((SH['journey']['end'] - SH['journey']['start']) / .43)): put(fx, SH['journey']['start'] + i * .43, lp(noise(.08), 900) * np.exp(-t_(.08) * 40) * .25, 1.0, .1)
for i in range(6): put(fx, B['run0'] + i * .2, lp(noise(.06), 1200) * np.exp(-t_(.06) * 50) * .3, 1.0, 0)
put(fx, B['hug'], pix('chime'), .3)
wd = SH['feet']['end'] - B['wash']; w = bp(noise(wd), 900, 5000) * (.5 + .5 * np.sin(2 * np.pi * 3 * t_(wd)) ** 2) * .06; put(fx, B['wash'], w * np.minimum(1, t_(wd) / .2) * np.minimum(1, (wd - t_(wd)) / .3))
for i in range(3): put(fx, B['eat'] + .35 + i * .22, bp(noise(.07), 2000, 7000) * np.exp(-t_(.07) * 40) * .3)
r = pix('riser'); put(fx, B['miracle'] - 2.0, r[-int(2.2 * SR):], .35)
put(fx, B['miracle'], pix('sparkle'), .6); put(fx, B['miracle'] + .3, pix('sparkle'), .4, .3)
put(fx, B['card2'], pix('chime'), .3)

# ───────── mix
mus = S.room(mus, size=.6, mix=.28)
duck = (1 - .6 * vp)[:, None]
fade = np.ones((N, 1), np.float32); m = int(1.8 * SR); fade[-m:, 0] = np.linspace(1, 0, m)
mix = (voice + fx * .5 + mus * 1.45 * duck) * fade
def lufs(x):
    from scipy.signal import lfilter
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585]
    b2, a2 = [1, -2, 1], [1, -1.99004745483398, .99007225036621]
    y = lfilter(b2, a2, lfilter(b1, a1, x, axis=0), axis=0); blk = int(.4 * SR); hop = int(.1 * SR)
    ms = np.array([np.mean(np.sum(y[i:i + blk] ** 2, 1)) for i in range(0, len(y) - blk, hop)])
    l = -.691 + 10 * np.log10(ms + 1e-12); ms = ms[l > -70]; l0 = -.691 + 10 * np.log10(ms.mean()) - 10
    ms = ms[-.691 + 10 * np.log10(ms + 1e-12) > l0]; return -.691 + 10 * np.log10(ms.mean())
def limit2(x, ceil, look=.004):
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    n = int(look * SR); mm = maximum_filter1d(np.abs(x).max(1), size=2 * n + 1)
    g = uniform_filter1d(np.minimum(1, ceil / np.maximum(mm, 1e-9)), size=n); return x * g[:, None]
for _ in range(5): mix *= 10 ** ((-14 - lufs(mix)) / 20); mix = limit2(mix, .85)
tp = 20 * np.log10(np.abs(soxr.resample(mix, SR, SR * 4)).max() + 1e-12)
if tp > -1.0: mix *= 10 ** ((-1.0 - tp) / 20)
mix = mix[:N].astype(np.float32); sf.write(os.path.join(HERE, 'assets/mix.wav'), mix, SR, subtype='PCM_16')
g0 = lufs(mix) - lufs(((voice + fx * .5 + mus * 1.45 * duck) * fade).astype(np.float64))
print(f'assets/mix.wav {DUR:.2f} s  {lufs(mix):.1f} LUFS')
print('stems:', {k: round(lufs(v.astype(np.float64)) + g0, 1) for k, v in {'voice': voice, 'fx': fx * .5, 'music': mus * 1.45 * duck}.items()})
print(S.credits(['flute', 'harp', 'cellos', 'violins', 'violins_pizz', 'glockenspiel', 'hand_chimes', 'crash']))
