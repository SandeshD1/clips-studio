#!/usr/bin/env python3
"""Soundtrack for "Why Did Lord Shiva Drink Poison?" -> assets/mix.wav (48 kHz stereo, film length, -14 LUFS).
Narration: voice/raw/<id>.wav (Kokoro am_michael), a touch of room. Score in D, Bhairav-coloured (D Eb F# G A Bb C#).
Hook: mysterious low drone, tremolo strings, a distant gong. Ocean: churning drums and spiccato cellos, waves, rope creaks.
Poison: a riser into a bass impact, gong, thunder and bubbling, dark low brass. Fear: shrill tremolo and heartbeats.
Plea: strings soften, bells as Shiva opens his eyes. Drink: a powerful divine brass-and-strings swell with timpani.
Blue throat: a magical shimmer. Neelkanth: triumphant horns. Ending: tanpura drone, a peaceful bansuri-like flute,
temple bells and a synthesised damru. Effects: HyperFrames' bundled Pixabay set plus synthesis.
Samples: CC0 (FreePats; VS Chamber Orchestra: Community Edition, Versilian). Run: LIB=~/lemo-opuscar $LIB/.venv/bin/python mix.py"""
import os, sys, json
LIB = os.environ.get('LIB') or os.path.expanduser('~/lemo-opuscar'); sys.path.insert(0, LIB)
import numpy as np, soundfile as sf, soxr
from core.audio import sampler as S
from core.audio.sfx import SR, add, whoosh, noise, bp, hp, lp, t_, thump
HERE = os.path.dirname(os.path.abspath(__file__)); PIX = os.path.expanduser('~/.claude/skills/media-use/audio/assets/sfx')
TL = json.load(open(os.path.join(HERE, 'timeline.json'))); B = TL['beats']; DUR = TL['dur']; N = int(round(DUR * SR))
SH = {s['id']: s for s in TL['shots']}
S.seed(21); rng = np.random.default_rng(5)
voice, fx, mus = (np.zeros((N, 2), np.float32) for _ in range(3))
def load(p):
    x, sr = sf.read(p, dtype='float32'); x = x.mean(1) if x.ndim > 1 else x
    return soxr.resample(x, sr, SR) if sr != SR else x
def put(buf, t, x, g=1.0, pan=0.0):
    if 0 <= t < DUR: add(buf, np.asarray(x, np.float32), t, g, pan)
pix = lambda n: load(os.path.join(PIX, n + '.mp3'))
def nt(t, inst, p, d, v, pan=0, g=1.0):
    if 0 <= t < DUR: add(mus, S.note(inst, p, d, v), t, g, pan)
def hit(t, inst, v, g=1.0, pan=0, buf=None):
    if 0 <= t < DUR: add(mus if buf is None else buf, S.hit(inst, None, v), t, g, pan)
def env(d, a=.3, r=.5):
    tt = t_(d); return np.minimum(1, tt / max(a, 1e-3)) * np.minimum(1, np.maximum(0, d - tt) / max(r, 1e-3))

# ───────── narration
for l in TL['lines']:
    x = hp(load(os.path.join(HERE, 'voice/raw', l['id'] + '.wav')), 70); x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * .1
    put(voice, l['start'], x)
voice = (voice * .9 + S.room(voice, size=.45, mix=.35) * .28).astype(np.float32)
vp = np.abs(voice[:, 0]); k = int(.3 * SR); vp = np.convolve(vp, np.ones(k) / k, 'same'); vp = np.clip(vp / (vp.max() + 1e-9) * 3, 0, 1)

# ───────── synthesised textures
def drone(f, d, g=.05):                     # a dark, slowly breathing low drone
    tt = t_(d); x = np.zeros_like(tt)
    for h in range(1, 9): x += np.sin(2 * np.pi * f * h * tt * (1 + .0009 * h) + h) * (1 / h ** 1.1) * (1 + .4 * np.sin(2 * np.pi * (.11 + h * .05) * tt))
    return (x * env(d, 1.5, 1.5) * g).astype(np.float32)
def tstring(f, d=3.2):                      # one tanpura string, buzzing overtones
    tt = t_(d); x = np.zeros_like(tt)
    for h in range(1, 14): x += np.sin(2 * np.pi * f * h * tt * (1 + .0007 * h)) * (1 / h ** .8) * (1 + .6 * np.sin(2 * np.pi * (.7 + h * .13) * tt)) * np.exp(-tt * (.5 + h * .07))
    return (x * np.minimum(1, tt / .02) * .05).astype(np.float32)
def damru(v=1.0):                           # one hourglass-drum stroke: a skin "dum" that bends down, with a rattle
    d = .22; tt = t_(d); f = 260 * np.exp(-tt * 9) + 150
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 22) + bp(noise(d), 1500, 5000) * np.exp(-tt * 45) * .35
    return (x * v * .5).astype(np.float32)
def rumble(d, g=.25):
    return (lp(noise(d), 140) * env(d, .05, d * .7) * g * 6).astype(np.float32)
def thunder(d=1.6):
    tt = t_(d); x = lp(noise(d), 900) * np.exp(-tt * 2.5) + bp(noise(d), 1500, 6000) * np.exp(-tt * 14) * .6
    return (x * .35).astype(np.float32)
def bubbles(d, rate=9, g=.12):
    out = np.zeros(int(d * SR), np.float32); R = np.random.default_rng(3); t = 0
    while t < d - .1:
        L = .05 + R.random() * .06; tt = t_(L); f0 = 250 + R.random() * 500
        b = np.sin(2 * np.pi * np.cumsum(f0 * (1 + tt * 12)) / SR) * np.exp(-tt * 40) * (.5 + R.random() * .5)
        i = int(t * SR); out[i:i + len(b)] += b[:len(out) - i]; t += R.exponential(1 / rate)
    return out * g
def creak(d=.7):
    tt = t_(d); f = 95 + 25 * np.sin(2 * np.pi * 1.3 * tt); saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    return (bp(saw * (1 + .5 * noise(d)), 300, 2200) * env(d, .15, .3) * .25).astype(np.float32)

# ───────── HOOK (0 – 9.5): mysterious and suspenseful
put(mus, 0, drone(36.71, SH['ocean']['start'] + 1.5, .06))                       # D1
hit(.15, 'gong', .5, .5, -.2)
for p, dt in (('D3', 0), ('Eb3', 2.2), ('A2', 4.6), ('Bb2', 6.6)): nt(.4 + dt, 'violins_trem', p, 2.6, .35, (-.3, .3, -.2, .25)[int(dt) % 4], .35)
for p, t in (('D2', .3), ('D2', 4.8)): nt(t, 'contrabass', p, 4.4, .45, 0, .5)
nt(B['title1'], 'tubular_bells', 'D4', 3, .35, .3, .35)
for i in range(10): hit(6.5 + i * .27, 'timpani', .15 + i * .04, .35)             # building into the story
hit(SH['ocean']['start'] - .05, 'gran_cassa', .7, .55)

# ───────── OCEAN (9.5 – 18.4): the churning — drums and spiccato cellos
t0, t1 = SH['ocean']['start'], SH['poison']['start']; i = 0
while t0 + i * .3 < t1 + .3:
    t = t0 + i * .3; nt(t, 'cellos_spic', ['D2', 'D2', 'A2', 'D2', 'Eb2', 'D2', 'A2', 'C#3'][i % 8], .3, .5 + .1 * (i % 2 == 0), -.15, .45)
    if i % 4 == 0: hit(t, 'toms', .5, .4, .2)
    if i % 8 == 0: hit(t, 'gran_cassa', .5, .45)
    i += 1
for p, dt in (('D4', 0), ('Eb4', 2.2), ('F#4', 4.4), ('G4', 6.4)): nt(t0 + dt, 'horn', p, 2.3, .35, .2, .3)
waves = bp(noise(t1 - t0 + 6), 150, 1400) * (.55 + .45 * np.sin(2 * np.pi * .23 * t_(t1 - t0 + 6)) ** 2) * env(t1 - t0 + 6, 1, 1.5) * .15
put(fx, t0, waves)
for k in range(5): put(fx, t0 + 1.2 + k * 1.6, creak(), 1.0, (-.4, .4)[k % 2])

# ───────── POISON (18.4 – 25.1): a riser, then the eruption
te = B['erupt']
r = pix('riser'); put(fx, te - 2.4, r[-int(2.4 * SR):], .5)
for p in ('D2', 'Eb2', 'A2'): nt(te - 2.2, 'violins_trem', p.replace('2', '4'), 2.3, .4, 0, .3)
put(fx, te, pix('impact-bass-1'), .9); hit(te, 'gong2', .8, .6); hit(te, 'crash', .6, .35, .3); hit(te, 'timpani', .9, .7)
put(fx, te, rumble(4.5, .3)); put(fx, te + .2, thunder(), 1.0, -.3); put(fx, te + .4, pix('whoosh-cinematic'), .4)
put(fx, te + .5, bubbles(SH['fear']['end'] - te - .5, 8, .08), 1.0, .15)
for p in ('D2', 'Eb2', 'A2'): nt(te + .05, 'trombone', p, 3.6, .65, 0, .45)            # a dark, dissonant brass cluster
nt(te + .05, 'tuba', 'D1', 3.6, .7, 0, .5)
for p in ('Eb4', 'D4', 'A4'): nt(te + .1, 'violins_trem', p, 4.0, .5, 0, .35)
put(fx, B['name'] - .1, pix('glitch-2'), .25, .2); put(fx, B['name'] + .1, thunder(1.0), .6, .4)

# ───────── DANGER (25.1 – 30.1): pounding low brass and timpani
t0 = SH['danger']['start']
for i in range(12):
    t = t0 + i * .42; hit(t, 'timpani', .55 + .03 * i, .55)
    if i % 2 == 0: nt(t, 'trombone_stac', ['D2', 'Eb2', 'D2', 'A1', 'Bb1', 'A1'][i // 2], .35, .7, 0, .45)
for p in ('D3', 'Eb3'): nt(t0, 'cellos', p, 5, .5, 0, .4)
put(fx, t0 + .3, thunder(1.4), .7, .35); put(fx, t0 + 2.6, thunder(1.2), .6, -.35); put(fx, t0, rumble(5, .22))
put(fx, t0 + 3.2, pix('glitch-1'), .2, -.2)

# ───────── FEAR (30.1 – 33.8): shrill tremolo and heartbeats
t0 = SH['fear']['start']
for p in ('D5', 'Eb5', 'A5'): nt(t0, 'violins_trem', p, 3.6, .4, 0, .28)
for i in range(5):
    put(fx, t0 + .2 + i * .72, thump(.9, 55), .7); put(fx, t0 + .38 + i * .72, thump(.6, 50), .6)

# ───────── PLEA (33.8 – 39.3): the strings soften, bells as Shiva opens his eyes
t0 = SH['plea']['start']
for i in range(8): put(fx, t0 + .05 + i * .19, lp(noise(.06), 1100) * np.exp(-t_(.06) * 50) * .35, 1.0, (-.2, .2)[i % 2])
for p in ('D3', 'A3', 'D4'): nt(t0, 'cellos', p, B['open'] - t0 + .5, .38, 0, .42)
for p in ('Bb3', 'F#4'): nt(t0 + 1.8, 'violins', p, 2.5, .3, .2, .3)
hit(B['open'], 'gong', .35, .4); nt(B['open'], 'tubular_bells', 'D4', 3, .5, -.2, .45); nt(B['open'] + .05, 'tubular_bells', 'A4', 3, .4, .2, .35)
for p in ('D3', 'F#3', 'A3'): nt(B['open'] + .1, 'horn', p, 1.8, .35, 0, .4)

# ───────── DRINK (39.3 – 43.1): powerful divine music
t0, ts = SH['drink']['start'], B['sip']
for i in range(int((ts - t0) / .12)): hit(t0 + i * .12, 'timpani', .2 + .5 * i / ((ts - t0) / .12), .5)   # timpani roll
for p in ('D2', 'A2', 'D3'): nt(t0, 'cellos', p, ts - t0 + 3.2, .45, 0, .45)
for p, pan in (('D3', -.2), ('F#3', .2), ('A3', 0)): nt(t0 + .2, 'horn', p, ts - t0 + .2, .45, pan, .4)
put(fx, ts - 1.4, pix('riser')[-int(1.4 * SR):], .35)
# the sip: full-orchestra D major with a gong
hit(ts, 'gong2', .7, .55); hit(ts, 'crash', .55, .35, -.3); hit(ts, 'timpani', 1.0, .75); put(fx, ts, pix('impact-bass-2'), .55)
for p in ('D2', 'A2'): nt(ts, 'tuba', p, 2.8, .7, 0, .5)
for p, pan in (('D3', -.3), ('F#3', .3), ('A3', 0), ('D4', -.1)): nt(ts, 'trombone' if p < 'D4' else 'trumpet', p, 2.8, .7, pan, .45)
for p, pan in (('D4', -.3), ('F#4', .3), ('A4', 0), ('D5', .1)): nt(ts, 'violins', p, 3.0, .65, pan, .45)
nt(ts, 'organ_soft', 'D3', 3.2, .5, 0, .3); nt(ts, 'organ_soft', 'A3', 3.2, .5, 0, .3)
put(fx, ts + .2, bp(noise(1.2), 200, 900) * env(1.2, .2, .8) * .18)                     # the swallow of fire

# ───────── PARVATI (43.1 – 48.1): tension holds, then her hand stops it
t0 = SH['parvati']['start']
for p in ('D3', 'A3'): nt(t0, 'cellos', p, 5.2, .38, 0, .4)
for p in ('Bb4', 'A4'): nt(t0 + (.0 if p == 'Bb4' else B['hold'] - t0), 'violins', p, 2.6, .35, .1, .32)
put(fx, B['hold'] - .4, pix('whoosh'), .25, -.3)
for i, p in enumerate(['D4', 'F#4', 'A4', 'D5']): nt(B['hold'] + i * .12, 'harp', p, 2.2, .45, -.2 + .1 * i, .45)

# ───────── BLUE (48.1 – 51.8): a magical shimmer as the throat turns blue
tb = B['turn']
for p in ('D4', 'A4', 'F#5'): nt(tb - 1.2, 'vibraphone_bowed', p, 3.4, .45, 0, .38)
for i, p in enumerate(['D5', 'F#5', 'A5', 'C#6', 'D6', 'F#6', 'A6']): nt(tb - .2 + i * .08, 'glockenspiel', p, 1.4, .45, -.3 + i * .1, .42)
for i, p in enumerate(['A5', 'D6', 'F#5']): nt(tb + .3 + i * .1, 'hand_chimes', p, 2, .4, .2, .35)
put(fx, tb - .1, pix('sparkle'), .55); put(fx, tb + .35, pix('sparkle'), .35, .3)

# ───────── NEELKANTH (51.8 – 57.1): triumphant horns
t0 = SH['neelkanth']['start']
hit(t0, 'gong', .5, .45)
for k, ch in enumerate([('D3', 'F#3', 'A3'), ('G2', 'B3', 'D4'), ('A2', 'C#4', 'E4'), ('D3', 'F#4', 'A4')]):
    for j, p in enumerate(ch): nt(t0 + k * 1.3, 'cellos' if j == 0 else 'horn', p, 1.5 if k < 3 else 2.4, .48 + .03 * k, (-.3, 0, .3)[j], .42)
for p in ('F#5', 'A5', 'D6'): nt(t0 + 3.9, 'violins', p, 2.0, .45, 0, .3)
put(fx, t0 + 1.4, pix('chime'), .3)

# ───────── DAWN + END (57.1 – 70.3): peaceful mantra — tanpura, flute, bells, damru
td = SH['dawn']['start']
TP = [tstring(f) for f in (110.0, 146.83, 146.83, 73.42)]                            # A2, D3, D3, D2
t = td - .3
while t < DUR - 1.5:
    for i, x in enumerate(TP): put(mus, t + i * .62, x, .6 if i < 3 else .75, (-.3, .15, .3, -.1)[i])
    t += 2.9
put(mus, td, drone(73.42, DUR - td, .035))
def phrase(t0, notes, inst='flute', v=.5, g=.65, pan=.1):
    t = t0
    for p, d in notes:
        if p: nt(t, inst, p, d * 1.08, v, pan, g)
        t += d
phrase(td + .6, [('A4', 1.2), ('Bb4', .5), ('A4', .5), ('F#4', 1.0), ('G4', .5), ('F#4', .5), ('Eb4', .7), ('D4', 1.8), (None, .4),
  ('F#4', .7), ('A4', .9), ('D5', 1.4), ('C#5', .5), ('Bb4', .5), ('A4', 2.0), (None, .4), ('G4', .6), ('F#4', .6), ('Eb4', .6), ('D4', 3.2)])
hit(td, 'nepal_bells', .5, .45, .25); nt(td + .1, 'tubular_bells', 'D4', 3, .4, -.25, .35)
# damru: rattling bursts "dum-da-da-dum", growing a little toward the end card
tdm = td + 2.0; bar = 1.45; nb = int((DUR - 2 - tdm) / bar)
for b in range(nb):
    t = tdm + b * bar; v = .5 + .3 * min(1, b / 5)
    for off, vv in ((0, 1), (.12, .6), (.24, .7), (.48, .9), (.72, .55), (.84, .55), (.96, .8)):
        put(mus, t + off, damru(v * vv), .9, (-.25, .25)[int(off * 10) % 2])
    hit(t, 'frame_drum', .45, .35)
for t in (B['card1'], B['card2']): hit(t, 'nepal_bells', .5, .45, .2)
nt(B['card2'], 'tubular_bells', 'D4', 3.4, .45, 0, .4); hit(DUR - 3.6, 'gong', .4, .4)
put(fx, B['card2'], pix('chime'), .3)

# ───────── soft air on every cut
for c in [s['start'] for s in TL['shots'][1:]]: put(fx, c - .1, whoosh(.35, .5) * .1, 1.0, 0)

# ───────── mix
mus = S.room(mus, size=.7, mix=.3)
duck = (1 - .55 * vp)[:, None]
fade = np.ones((N, 1), np.float32); m = int(1.8 * SR); fade[-m:, 0] = np.linspace(1, 0, m)
MIXF = lambda: (voice + fx * .32 + mus * 1.4 * duck) * fade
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
mix = mix[:N].astype(np.float32); sf.write(os.path.join(HERE, 'assets/mix.wav'), mix, SR, subtype='PCM_16')
g0 = lufs(mix) - lufs(MIXF().astype(np.float64))
print(f'assets/mix.wav {DUR:.2f} s  {lufs(mix):.1f} LUFS')
print('stems:', {k: round(lufs(v.astype(np.float64)) + g0, 1) for k, v in {'voice': voice, 'fx': fx * .32, 'music': mus * 1.4 * duck}.items()})
print(S.credits(['violins', 'violins_trem', 'cellos', 'cellos_spic', 'contrabass', 'horn', 'trombone', 'trombone_stac', 'trumpet', 'tuba', 'timpani',
                 'gong', 'gong2', 'crash', 'gran_cassa', 'toms', 'tubular_bells', 'glockenspiel', 'hand_chimes', 'vibraphone_bowed', 'harp', 'flute',
                 'organ_soft', 'nepal_bells', 'frame_drum']))
