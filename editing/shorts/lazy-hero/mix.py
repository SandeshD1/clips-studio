#!/usr/bin/env python3
"""Soundtrack for "Aalsi Stickman Bana Hero" -> assets/mix.wav (48 kHz stereo, exactly the film's length, -14 LUFS).
Voices: voice/fx/<id>.wav (Kokoro hi, pitched per character) at their timeline starts, levelled.
Music, written to the timeline with the Lemo-Opuscar sampler (CC0 samples):
  lazy (ukulele, bassoon, tuba) · trouble (pizz bass, tremolo strings, timpani on the stomps) · hero (riser into brass) ·
  fight (snare, staccato strings, tuba) cut to silence on the kick · victory (xylophone, trumpet, ukulele).
Effects: HyperFrames' bundled Pixabay set (whoosh, impacts, riser, sparkle, pop) plus synthesised boing, squeak,
slide whistle, crunch and thumps. Run: LIB=~/lemo-opuscar $LIB/.venv/bin/python mix.py"""
import os, sys, json
LIB = os.environ.get('LIB') or os.path.expanduser('~/lemo-opuscar'); sys.path.insert(0, LIB)
import numpy as np, soundfile as sf, soxr
from core.audio import sampler as S
from core.audio.sfx import SR, add, whoosh, noise, bp, hp, lp, t_, thump, ding, pop, roar, step
HERE = os.path.dirname(os.path.abspath(__file__))
PIX = os.path.expanduser('~/.claude/skills/media-use/audio/assets/sfx')
TL = json.load(open(os.path.join(HERE, 'timeline.json'))); B = TL['beats']; DUR = TL['dur']; N = int(round(DUR * SR))
LN = {l['id']: l for l in TL['lines']}; SC = {s['id']: s for s in TL['scenes']}
S.seed(4); rng = np.random.default_rng(2)
voice, fx, mus = (np.zeros((N, 2), np.float32) for _ in range(3))

def load(p, gain=1.0):
    x, sr = sf.read(p, dtype='float32'); x = x.mean(1) if x.ndim > 1 else x
    return (soxr.resample(x, sr, SR) if sr != SR else x) * gain
def fx_at(t, x, g=1.0, pan=0.0):
    if 0 <= t < DUR: add(fx, x.astype(np.float32), t, g, pan)
pix = lambda n: load(os.path.join(PIX, n + '.mp3'))

# ───────── voices
LEVEL = {'narrator': .09, 'alex': .095, 'little': .085, 'villain': .11}
for l in TL['lines']:
    x = hp(load(os.path.join(HERE, 'voice/fx', l['id'] + '.wav')), 80)
    x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * LEVEL[l['who']]
    add(voice, x.astype(np.float32), l['start'], 1.0, {'little': .15, 'villain': -.15}.get(l['who'], 0))
vp = np.abs(voice[:, 0]); k = int(.25 * SR); vp = np.convolve(vp, np.ones(k) / k, 'same'); vp = np.clip(vp / (vp.max() + 1e-9) * 3, 0, 1)

# ───────── synthesised effects
def boing(d=.7, f0=180):
    tt = t_(d); f = f0 * (1 + .5 * np.sin(2 * np.pi * 9 * tt) * np.exp(-tt * 4)); ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) * np.exp(-tt * 4.5) * .6).astype(np.float32)
def squeak(d=.28):
    tt = t_(d); f = 900 + 1700 * tt / d; return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) * .35).astype(np.float32)
def slide_whistle(d=1.5, a=500, b=1900):
    tt = t_(d); f = a * (b / a) ** (tt / d) * (1 + .01 * np.sin(2 * np.pi * 6 * tt)); x = np.sin(2 * np.pi * np.cumsum(f) / SR)
    return (x * np.minimum(1, tt / .05) * np.minimum(1, (d - tt) / .2) * .28).astype(np.float32)
def crunch(): return (bp(noise(.12), 1500, 6000) * np.exp(-t_(.12) * 30) * .5).astype(np.float32)
def punch(): return (lp(noise(.18), 900) * np.exp(-t_(.18) * 22) * 1.2 + thump(1.0, 55)[:int(.18 * SR)] * .9).astype(np.float32)

fx_at(.3, pop(.7), .6)                                                     # title
for c in ('clock10', 'clock11'): fx_at(B[c], ding(.6), .5, .3)
for i in range(4): fx_at(B['toast'] + .3 + i * .38, crunch(), .55)
fx_at(B['work'], pop(.8), .7, .2)
fx_at(B['flop'], thump(.9, 70), .9); fx_at(B['flop'] + .3, whoosh(.3, .5), .35, .4)
fx_at(B['remote1'], boing(.4, 120), .35)
fx_at(B['roll0'], whoosh(.5, .8), .5);  [fx_at(B['roll0'] + i * .45, thump(.5, 90), .35) for i in range(4)]
for i in range(int((B['hide'] - B['little_in']) / .16)): fx_at(B['little_in'] + i * .16, step(.5), .4, .3)
for s in B['steps']: fx_at(s, thump(1.0, 48), 1.0, .2); fx_at(s, pix('impact-bass-1')[:int(.6 * SR)], .35, .2)
r = pix('riser'); fx_at(B['transform0'] - 1.4, r[-int(3.2 * SR):], .5)
fx_at(B['transform0'], pix('whoosh-cinematic')[int(1.6 * SR):int(3.6 * SR)], .5)
fx_at(B['transform1'], pix('impact-bass-2'), .8); fx_at(B['transform1'], pix('sparkle'), .4)
fx_at(B['villain_loom'], lp(noise(1.2), 120) * np.sin(np.pi * t_(1.2) / 1.2) * .8, .7)
fx_at(B['roar'], roar(.9, .8), .6, -.2)
for p in ('punch1', 'punch2'): fx_at(B[p] - .16, pix('whoosh'), .9, -.1)
fx_at(B['bonk'], boing(.8, 160), .8); fx_at(B['bonk'], punch() * .4, .6)
fx_at(B['backstep'], step(.6), .5)
fx_at(B['slip'] - .02, squeak(), .7); fx_at(B['slip'] + .05, boing(.5, 240), .5)
fx_at(B['kick'], punch(), 1.0); fx_at(B['kick'], pix('impact-bass-1'), .9)
fx_at(B['fly0'] + .1, slide_whistle(1.5), .8, .4)
fx_at(B['twinkle'], pix('sparkle'), .6, .5); fx_at(B['twinkle'], ding(.6), .4, .5)
fx_at(B['land'], thump(.9, 65), .9)
for i in range(3): fx_at(B['land'] + .3 + i * .5, ding(.25), .2, (i - 1) * .4)
fx_at(B['thumbs'], pop(.7), .6)
for i in range(3): fx_at(B['hug'] + .2 + i * .4, pop(.4), .35, (i - 1) * .3)
fx_at(LN['n5']['start'] + 3.9, pix('sparkle'), .5)
for c in ('card1', 'card2', 'card3'): [fx_at(B[c] + .1 + i * .28, pop(.5), .35) for i in range(3)]

# ───────── music
def nt(t, inst, p, d, v, pan=0, g=1.0):
    if 0 <= t < DUR: add(mus, S.note(inst, p, d, v), t, g, pan)
def lazy(t0, t1):                                                          # 96 bpm, C – Am – F – G, ukulele off-beat strums
    bt = 60 / 96; ch = [['C4', 'E4', 'G4'], ['A3', 'C4', 'E4'], ['F3', 'A3', 'C4'], ['G3', 'B3', 'D4']]; bass = ['C2', 'A1', 'F1', 'G1']
    i = 0; t = t0
    while t < t1:
        bar, beat = divmod(i, 4); c = ch[bar % 4]
        if beat in (1, 3): [nt(t + k * .012, 'ukulele', p, .4, .42, -.2 + .2 * k, .7) for k, p in enumerate(c)]
        if beat in (0, 2): nt(t, 'bassoon_stac', bass[bar % 4].replace('1', '2').replace('2', '2'), .3, .6, 0, .55)
        if beat == 0: nt(t, 'tuba_stac', bass[bar % 4], .4, .55, 0, .5)
        t += bt; i += 1
def trouble(t0, t1):                                                       # pizz ostinato + tremolo strings
    bt = 60 / 110; t = t0; i = 0
    nt(t0, 'violins_trem', 'B4', t1 - t0, .35, .2, .35); nt(t0, 'violins_trem', 'F5', t1 - t0, .3, -.2, .3)
    while t < t1:
        nt(t, 'contrabass_pizz', ['E1', 'E1', 'F1', 'E1'][i % 4], .4, .6, 0, .75); t += bt / 2; i += 1
def hero(t0):                                                              # brass hit, then a rising trumpet motif
    for p in ('C3', 'G3', 'C4', 'E4'): nt(t0, 'horn', p, 1.6, .7, 0, .55)
    nt(t0, 'timpani', 'C2', 1.5, .9, 0, .8); nt(t0, 'crash', 'C4', 2, .5, .2, .4)
    for k, (dt, p) in enumerate([(.7, 'G4'), (.95, 'C5'), (1.2, 'E5'), (1.45, 'G5')]): nt(t0 + dt, 'trumpet', p, .5 if k < 3 else 1.2, .65, 0, .5)
def fight(t0, t1):                                                         # 150 bpm snare + staccato strings + tuba, comic
    bt = 60 / 150; t = t0; i = 0
    while t < t1:
        if i % 2 == 0: nt(t, 'tuba_stac', ['C2', 'G1', 'A1', 'G1'][(i // 4) % 4], .25, .6, 0, .55)
        nt(t, 'violins_spic' if i % 2 else 'cellos_spic', ['C4', 'E4', 'G4', 'E4', 'D4', 'F4', 'A4', 'F4'][i % 8], .15, .45, -.2 + .4 * (i % 2), .45)
        if i % 4 == 2: nt(t, 'snare', 'C4', .2, .55, .1, .45)
        t += bt / 2; i += 1
def victory(t0, t1):                                                       # xylophone tune + trumpet, ukulele under it
    bt = 60 / 120; tune = ['C5', 'E5', 'G5', 'C6', 'G5', 'E5', 'F5', 'A5', 'G5', 'E5', 'D5', 'C5']
    for k, p in enumerate(tune): nt(t0 + k * bt / 2, 'xylophone', p, .4, .6, .1, .5)
    nt(t0 + 6 * bt, 'trumpet', 'G4', .5, .6, 0, .45); nt(t0 + 6.5 * bt, 'trumpet', 'C5', 1.3, .6, 0, .45)
    lazy(t0 + 6 * bt, t1)
lazy(.35, SC['s2']['start'])
trouble(SC['s2']['start'] + .2, LN['n4']['start'] + 5.2)                   # the strings fall away as Alex makes up his mind
nt(B['resolve'], 'cellos', 'C3', 1.6, .5, 0, .5)
hero(B['transform1']); nt(LN['a3']['start'] + 1.2, 'horn', 'G3', 2, .45, 0, .4)
fight(SC['s4']['start'] + .1, B['slip'] - .1)                              # silence on the slip and the kick
nt(B['kick'] + .02, 'timpani', 'G1', 1.0, .9, 0, .7); nt(B['twinkle'], 'glockenspiel', 'C6', 1.2, .5, .4, .4)
victory(SC['s5']['start'] + .1, DUR - .3)

mus = S.room(mus, size=.4, mix=.18)
duck = (1 - .78 * vp)[:, None]                                             # about -13 dB under the voices
fade_end = np.ones((N, 1), np.float32); m = int(1.2 * SR); fade_end[-m:, 0] = np.linspace(1, 0, m)
mix = (voice + fx * .3 + mus * 1.3 * duck) * fade_end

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
over = soxr.resample(mix, SR, SR * 4); tp = 20 * np.log10(np.abs(over).max() + 1e-12)
if tp > -1.0: mix *= 10 ** ((-1.0 - tp) / 20)
mix = mix[:N].astype(np.float32)
sf.write(os.path.join(HERE, 'assets/mix.wav'), mix, SR, subtype='PCM_16')
g0 = lufs(mix) - lufs((voice + fx * .3 + mus * 1.3 * duck).astype(np.float64))
print(f'assets/mix.wav {DUR:.2f} s  {lufs(mix):.1f} LUFS  true peak {20 * np.log10(np.abs(soxr.resample(mix, SR, SR * 4)).max()):.1f} dBTP')
print('stems:', {k: round(lufs(v.astype(np.float64)) + g0, 1) for k, v in {'voice': voice, 'fx': fx * .3, 'music': mus * 1.3 * duck}.items()})
print(S.credits(['ukulele', 'bassoon_stac', 'tuba_stac', 'violins_trem', 'contrabass_pizz', 'cellos', 'horn', 'timpani', 'crash', 'trumpet', 'violins_spic', 'cellos_spic', 'snare', 'xylophone', 'glockenspiel']))
