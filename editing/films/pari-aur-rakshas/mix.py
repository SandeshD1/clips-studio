#!/usr/bin/env python3
"""Score, foley and dialogue for "परी और राक्षस" -> out/mix.wav (48 kHz stereo, film length, -14 LUFS).
Music: an original West-Coast cool-jazz trio in F at 96 bpm swing.
- Street: vibraphone comping on 2 and 4, pizzicato walking bass and brushes.
- Hall: adds a flute line and a party murmur.
- Balcony: drops to a solo vibraphone, with celesta-like chimes as Meera's thought bubbles pop and a held chord on "लोग ग़लत हैं".
- Door: double-time brushes for Tanya's rush.
- Auto stand: the trio again, the auto's horn and engine, and a vibraphone glissando into the iris.
Dialogue: vo/<id>.wav (Kokoro hf_alpha / hf_beta, Piper pratham), compressed, with music ducked about 8 dB under it.
Samples: CC0 (VS Chamber Orchestra: Community Edition; Versilian Community Sample Library; FreePats). Run: LIB=~/lemo-opuscar ~/lemo-opuscar/.venv/bin/python mix.py"""
import os, sys, json
LIB = os.environ.get('LIB') or os.path.expanduser('~/lemo-opuscar'); sys.path.insert(0, LIB)
import numpy as np, soundfile as sf, soxr
from core.audio import sampler as S
from core.audio.sfx import SR, add, whoosh, noise, bp, hp, lp, t_, pop, ding, step, compress, brown
HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, 'timeline.json'))); B = TL['beats']; DUR = TL['dur']; N = int(round(DUR * SR))
SH = {s['id']: s for s in TL['shots']}; LN = {l['id']: l for l in TL['lines']}
SC = {}
for s in TL['shots']: SC.setdefault(s['scene'], [s['t0'], s['t1']]); SC[s['scene']][1] = s['t1']
S.seed(9)
voice, fx, mus, amb = (np.zeros((N, 2), np.float32) for _ in range(4))
def load(p):
    x, sr = sf.read(p, dtype='float32'); x = x.mean(1) if x.ndim > 1 else x
    return soxr.resample(x, sr, SR) if sr != SR else x
def put(buf, t, x, g=1.0, pan=0.0):
    if 0 <= t < DUR: add(buf, np.asarray(x, np.float32), t, g, pan)
def nt(t, inst, p, d, v, pan=0, g=1.0, buf=None):
    if 0 <= t < DUR: add(mus if buf is None else buf, S.note(inst, p, d, v), t, g, pan)
def hit(t, inst, v, g=1.0, pan=0):
    if 0 <= t < DUR: add(mus, S.hit(inst, None, v), t, g, pan)
def env(d, a=.3, r=.5):
    tt = t_(d); return np.minimum(1, tt / max(a, 1e-3)) * np.minimum(1, np.maximum(0, d - tt) / max(r, 1e-3))

# ───────── dialogue
for l in TL['lines']:
    x = hp(load(os.path.join(HERE, 'vo', l['id'] + '.wav')), 80); x = compress(x / (np.abs(x).max() + 1e-9) * .9, .3, 3.0)
    x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * .1
    put(voice, l['t0'], x, 1.0, {'meera': -.12, 'tanya': .15, 'kabir': .12}[l['who']])
vp = np.zeros(N, np.float32)
for l in TL['lines']: vp[int((l['t0'] - .15) * SR):int((l['t1'] + .2) * SR)] = 1
k = int(.25 * SR); vp = np.convolve(vp, np.ones(k) / k, 'same')

# ───────── the trio: a swing grid at 96 bpm, chords in F
BEAT = 60 / 96; SW = BEAT * 2 / 3          # swung eighth: the off-beat lands two-thirds through the beat
CH = [('F3', 'A3', 'C4', 'E4'), ('D3', 'F3', 'A3', 'C4'), ('G3', 'Bb3', 'D4', 'F4'), ('C3', 'E3', 'G3', 'Bb3')]   # Fmaj7 Dm7 Gm7 C7
WALK = [['F2', 'A2', 'C3', 'E3'], ['D2', 'F2', 'A2', 'C3'], ['G2', 'Bb2', 'D3', 'F3'], ['C2', 'E2', 'G2', 'Bb2']]
def brush(t, v=.5, pan=0):                 # a brush sweep (noise) + a soft tap
    d = .18; tt = t_(d); x = bp(noise(d), 1500, 7000) * np.exp(-tt * 18) * v * .12; put(mus, t, x, 1.0, pan)
def trio(t0, t1, vib=True, bass=True, drums=True, dbl=False, flute=None, g=1.0):
    bar, t = 0, t0
    while t < t1 - .1:
        c, w = CH[bar % 4], WALK[bar % 4]
        for b in range(4):
            tb = t + b * BEAT
            if tb >= t1: break
            if bass: nt(tb, 'contrabass_pizz', w[b], BEAT * .9, .55, -.05, .45 * g)
            if drums:
                brush(tb, .5 if b % 2 else .35, .25); brush(tb + SW, .3, .25)
                if dbl: brush(tb + BEAT / 2, .35, -.2)
                if b % 2: hit(tb, 'hihat', .18, .1 * g, .3)
            if vib and b in (1, 3) and (bar + b) % 3 != 2:
                for j, p in enumerate(c): nt(tb + j * .01, 'vibraphone', p, BEAT * 1.4, .32, -.2 + j * .12, .26 * g)
        if flute and bar % 2 == 0:
            for (off, p, d) in flute[(bar // 2) % len(flute)]: nt(t + off * BEAT, 'flute', p, d * BEAT, .38, .2, .28 * g)
        t += 4 * BEAT; bar += 1
FL = [[(0, 'C5', 1.5), (1.5 + 2 / 3, 'A4', .8), (2.5, 'F4', 1.2)], [(0, 'D5', 1), (1, 'C5', .66), (1.66, 'A4', 1.3), (3.2, 'G4', .7)]]
st, ha, ba, do, au = SC['street'], SC['hall'], SC['balcony'], SC['door'], SC['auto']
trio(.3, st[1], flute=None)
trio(ha[0] + .4, ha[1], flute=FL)
# balcony: a solo vibraphone, slow chords every two bars, then chimes for her list and a held chord on the turn
t = ba[0] + .2; k2 = 0
while t < LN['s3g']['t1'] - .2:
    for j, p in enumerate(CH[k2 % 4]): nt(t + j * .06, 'vibraphone', p, 4 * BEAT, .3, -.25 + j * .15, .3)
    nt(t, 'contrabass', WALK[k2 % 4][0], 4 * BEAT, .3, 0, .2); t += 4 * BEAT; k2 += 1
for b, ps in zip(('b1', 'b2', 'b3', 'b4'), (['C6', 'F6'], ['D6', 'A6'], ['E6', 'C7'], ['F6', 'A6', 'C7', 'F7'])):
    for j, p in enumerate(ps): nt(B[b] + j * .09, 'glockenspiel', p, 1.2, .3, .3, .2)
    put(fx, B[b], pop(.8), .5, .3)
tw = LN['s3g']['t1']
for j, p in enumerate(('F3', 'A3', 'C4', 'E4', 'G4', 'A4')): nt(tw + .1 + j * .05, 'vibraphone', p, 3.2, .38, -.3 + j * .12, .34)
for i in range(5): nt(tw + .6 + i * .12, 'glockenspiel', ['A5', 'C6', 'E6', 'G6', 'A6'][i], 1.4, .28, -.2 + i * .1, .18)
nt(tw + .1, 'contrabass', 'F2', 3.4, .35, 0, .25)
# door: double-time brushes and walking bass for the rush
trio(do[0] + .1, do[1], vib=True, dbl=True, g=1.05)
# auto stand: the trio, then a vibraphone glissando into the iris and a last chord
trio(au[0] + .3, B['iris'] - .3, flute=[FL[1]])
for i, p in enumerate(['F4', 'G4', 'A4', 'Bb4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'C6']): nt(B['iris'] - .5 + i * .07, 'vibraphone', p, 1.0, .32, -.3 + i * .06, .24)
for j, p in enumerate(('F3', 'C4', 'E4', 'A4', 'D5')): nt(B['iris'] + .4 + j * .03, 'vibraphone', p, 3.4, .36, -.2 + j * .1, .34)
nt(B['iris'] + .4, 'contrabass', 'F2', 3.0, .38, 0, .3); nt(B['iris'] + 1.6, 'flute', 'C6', 2.2, .3, .2, .24)

# ───────── ambience and foley
def murmur(d):                              # a party murmur: band-passed babble that swells
    x = bp(noise(d), 300, 2200) * (1 + .4 * np.sin(2 * np.pi * 1.7 * t_(d)) * np.sin(2 * np.pi * .23 * t_(d))); return x * env(d, .6, .8) * .02
put(amb, st[0], lp(brown(st[1] - st[0]), 400) * env(st[1] - st[0], .5, .5) * .05)
put(amb, ha[0], murmur(ha[1] - ha[0]))
put(amb, ba[0], lp(brown(ba[1] - ba[0]), 300) * env(ba[1] - ba[0], .8, .6) * .045)
put(amb, do[0], murmur(do[1] - do[0]) * .8)
put(amb, au[0], lp(brown(B['iris'] - au[0]), 350) * env(B['iris'] - au[0], .5, .8) * .05)
for k in range(5): put(fx, LN['s1a']['t0'] + .2 + k * .32, bp(noise(.16), 2000, 8000) * env(.16, .02, .1) * .08, 1.0, -.2)   # the wings rustle
put(fx, B['wink'], ding(.7), .35, .2)
for s in TL['shots'][1:]:
    if s['scene'] != TL['shots'][TL['shots'].index(s) - 1]['scene'] or s['id'] == 'end': put(fx, s['t0'] - .05, whoosh(.45, .6), .35)
for k in range(6): put(fx, SH['meet']['t0'] + .1 + k * .22, step(.6), .35, .3 - k * .05)                                         # Kabir walks over
for k in range(3): put(fx, SH['wide']['t0'] + .6 + k * 1.1, bp(noise(.05), 3000, 9000) * np.exp(-t_(.05) * 80) * .25, 1.0, (-.4, .4)[k % 2])  # glasses clink
for k in range(14): put(fx, SH['shiver']['t0'] + .3 + k * .13, bp(noise(.02), 2500, 6000) * .15, 1.0, -.15)                       # teeth chatter
put(fx, B['shawl'] - .2, bp(noise(.7), 400, 3000) * env(.7, .2, .4) * .12, 1.0, 0)                                               # the shawl
for k in range(8): put(fx, SH['rush']['t0'] + .2 + k * .1, step(.7), .4, -.4 + k * .08)                                        # Tanya runs in
def honk(): tt = t_(.32); return (np.sign(np.sin(2 * np.pi * 410 * tt)) * .5 + np.sin(2 * np.pi * 520 * tt)) * env(.32, .01, .08) * .06
def putt(d): tt = t_(d); return lp(noise(d), 300) * (np.sin(2 * np.pi * 14 * tt) > .3) * env(d, .2, 1.2) * .25
put(fx, SH['stand']['t0'] + .4, putt(SH['stand']['t1'] - SH['stand']['t0']) * .35)
put(fx, B['go'] - .5, honk(), 1.0, .4); put(fx, B['go'] - .1, honk(), 1.0, .4); put(fx, B['go'], putt(3.6), 1.0, .5)

# ───────── mix
mus = S.room(mus, size=.5, mix=.25)
duck = (1 - .6 * vp)[:, None]
fade = np.ones((N, 1), np.float32); m = int(1.5 * SR); fade[-m:, 0] = np.linspace(1, 0, m)
GM, GF, GA = 2.7, .6, 2.4
MIXF = lambda: (voice + fx * GF + amb * GA + mus * GM * duck) * fade
mix = MIXF()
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
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
mix = mix[:N].astype(np.float32); sf.write(os.path.join(HERE, 'out/mix.wav'), mix, SR, subtype='PCM_16')
g0 = lufs(mix) - lufs(MIXF().astype(np.float64))
print(f'out/mix.wav {DUR:.2f} s  {lufs(mix):.1f} LUFS')
print('stems:', {k: round(lufs(v.astype(np.float64)) + g0, 1) for k, v in {'voice': voice, 'fx': fx * GF, 'amb': amb * GA, 'music': mus * GM * duck}.items()})
print(S.credits(['vibraphone', 'contrabass_pizz', 'contrabass', 'flute', 'glockenspiel', 'hihat']))
