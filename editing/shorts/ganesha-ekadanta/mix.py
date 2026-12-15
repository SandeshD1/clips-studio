#!/usr/bin/env python3
"""Soundtrack for "Why Did Lord Ganesha Lose His Own Tusk?" -> assets/mix.wav (48 kHz stereo, film length, -14 LUFS).
Narration: voice/raw/<id>.wav (Kokoro am_michael), a touch of room. Score in D, bright and devotional (Bilawal/Yaman colour).
Hook: mysterious divine drone, bells and harp. The epic: a swelling string chord with chimes. Vyasa: a peaceful bansuri-like
flute over tanpura with birdsong. The conditions: suspenseful low strings, ticking pulse and timpani. Writing: fast drums and
spiccato strings with rustling leaves. The quill snaps: a crack, then held breath. The tusk: a riser into a divine impact,
gong and brass swell. Ekadanta: triumphant horns and bells. Ending: a peaceful mantra-like drone, flute, temple bells, frame
drum and a conch call. Effects: HyperFrames' bundled Pixabay set plus synthesis.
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

def chirp(f0=3200, f1=4600, d=.09):
    tt = t_(d); f = np.linspace(f0, f1, len(tt)); return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) * .12).astype(np.float32)
def crack(d=.35, low=1500, g=1.0):
    tt = t_(d); x = bp(noise(d), low, 9000) * np.exp(-tt * 30) + np.sin(2 * np.pi * 900 * tt) * np.exp(-tt * 60) * .5
    return (x * g * .6).astype(np.float32)
def rustle(d=.25):
    return (bp(noise(d), 2500, 8000) * env(d, .03, .18) * .25).astype(np.float32)
def phrase(t0, notes, inst='flute', v=.5, g=.65, pan=.1):
    t = t0
    for p, d in notes:
        if p: nt(t, inst, p, d * 1.08, v, pan, g)
        t += d
TP = [tstring(f) for f in (110.0, 146.83, 146.83, 73.42)]                            # tanpura: A2, D3, D3, D2
def tanpura(t0, t1, g=1.0):
    t = t0
    while t < t1 - 1.5:
        for i, x in enumerate(TP): put(mus, t + i * .62, x, (.6 if i < 3 else .75) * g, (-.3, .15, .3, -.1)[i])
        t += 2.9

# ───────── HOOK (0 – 5.6): mysterious divine
put(mus, 0, drone(73.42, SH['epic']['start'] + 1, .045))
hit(.1, 'gong', .4, .45, -.2); nt(.3, 'tubular_bells', 'D4', 3, .4, .2, .35)
for i, p in enumerate(['D4', 'E4', 'F#4', 'A4', 'B4', 'D5', 'E5', 'F#5', 'A5']): nt(.25 + i * .05, 'harp', p, 2.4, .4, -.3 + i * .07, .4)
for p in ('D3', 'A3', 'F#4'): nt(.5, 'organ_soft', p, 5, .35, 0, .22)
phrase(1.2, [('A4', .9), ('B4', .4), ('A4', .4), ('F#4', 1.1), ('E4', .5), ('D4', 1.4)], inst='flute', v=.42, g=.5)
nt(B['tusk'], 'glockenspiel', 'A5', 1.2, .4, -.2, .35); put(fx, B['tusk'], pix('sparkle'), .3, -.2)
# ───────── EPIC (5.6 – 10.1): a swelling chord as the great book opens
te = SH['epic']['start']; hit(te, 'gran_cassa', .5, .45); put(fx, te - .2, pix('whoosh-cinematic'), .35)
for p, pan in (('D3', -.2), ('A3', .2), ('D4', -.1), ('F#4', .1), ('A4', 0)): nt(te + .1, 'cellos' if p < 'D4' else 'violins', p, 4.4, .45, pan, .42)
for i, p in enumerate(['D5', 'F#5', 'A5', 'D6', 'F#6']): nt(te + 1.0 + i * .12, 'hand_chimes', p, 2, .35, .2, .3)
for k in range(6): put(fx, te + .6 + k * .6, rustle(.3), 1.0, (-.3, .3)[k % 2])
# ───────── VYASA, PILE, ARRIVE (10.1 – 22.8): peaceful bansuri, birds, bundles stacking, a divine arrival
tv, ta = SH['vyasa']['start'], SH['arrive']['start']
tanpura(tv, SH['cond1']['start'] + 1, .9)
phrase(tv + .5, [('F#4', .8), ('A4', .6), ('B4', .5), ('A4', .5), ('F#4', .9), ('E4', .5), ('D4', 1.2), (None, .4), ('E4', .6), ('F#4', .6), ('A4', 1.4)], v=.45, g=.6)
R = np.random.default_rng(4)
for k in range(9): put(fx, tv + .4 + k * 1.1 + R.random() * .4, chirp(2800 + R.random() * 900, 4200 + R.random() * 900), .8, R.uniform(-.6, .6))
tg, tp1 = B['grow'], SH['pile']['end'] - .5
for k in range(0, 46, 2):
    t = tg + (tp1 - tg) * (k + 1) / 46; put(fx, t, lp(noise(.07), 700) * np.exp(-t_(.07) * 45) * .5, 1.0, .2)
    nt(t, 'violins_pizz', ['D4', 'E4', 'F#4', 'A4', 'B4', 'D5'][(k // 2) % 6], .25, .45, .2, .35)
for p in ('D3', 'A3'): nt(tg, 'cellos', p, tp1 - tg + .5, .3, 0, .3)
tf = B['flash']; put(fx, tf - .9, pix('riser')[-int(1.0 * SR):], .3); put(fx, tf, pix('sparkle'), .55); put(fx, tf + .05, pix('chime'), .35)
for i, p in enumerate(['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5', 'D6']): nt(tf + i * .05, 'harp', p, 2.2, .5, -.3 + i * .1, .45)
hit(tf, 'nepal_bells', .55, .45, .2)
# ───────── CONDITIONS (22.8 – 34.9): suspenseful — low ostinato, a ticking pulse, timpani
t0, t1 = SH['cond1']['start'], SH['writing']['start']; i = 0
while t0 + i * .45 < t1:
    t = t0 + i * .45; nt(t, 'cellos_pizz', ['D2', 'A2', 'D3', 'A2', 'C3', 'A2', 'Bb2', 'A2'][i % 8], .4, .5, -.1, .4)
    put(fx, t + .225, bp(noise(.03), 3000, 8000) * np.exp(-t_(.03) * 120) * .25, 1.0, .25)
    if i % 4 == 0: hit(t, 'timpani', .35 + .2 * (t - t0) / (t1 - t0), .4)
    i += 1
for p, dt in (('D4', 0), ('Eb4', 3.0), ('D4', 6.0), ('F4', 9.0)): nt(t0 + dt, 'violins_trem', p, 3.0, .28, .15, .22)
for tb in (B['finger1'], B['finger2']): nt(tb, 'violins_pizz', 'A4', .3, .7, .2, .45); nt(tb + .05, 'violins_pizz', 'D5', .3, .7, .2, .45); hit(tb, 'woodblock', .5, .35)
# ───────── WRITING (34.9 – 38.7): fast drums, spiccato strings, rustling leaves
t0, ts = SH['writing']['start'], B['snap']; i = 0
while t0 + i * .15 < ts:
    t = t0 + i * .15; nt(t, 'cellos_spic', ['D3', 'D3', 'A3', 'D3', 'F#3', 'D3', 'A3', 'B3'][i % 8], .15, .55 if i % 2 == 0 else .4, -.1, .38)
    if i % 2 == 0: hit(t, 'conga', .4 + .2 * (i % 4 == 0), .35, .25)
    if i % 4 == 2: hit(t, 'toms', .35, .3, -.2)
    i += 1
for k in range(int((ts - t0) / .35)): put(fx, t0 + k * .35, rustle(.22), .8, (-.4, .4)[k % 2])
phrase(t0 + .2, [('A4', .3), ('B4', .3), ('D5', .3), ('B4', .3), ('A4', .3), ('F#4', .3), ('A4', .3), ('B4', .3), ('D5', .6), ('E5', .6)], inst='flute_stac', v=.5, g=.45)
# ───────── SNAP (38.7 – 43.9): everything stops on a crack; held breath; a low drone builds resolve
put(fx, ts, crack(), 1.0, -.1); put(fx, ts, pix('glitch-3'), .15); hit(ts, 'crash', .3, .25, .3)
put(mus, ts + .3, drone(36.71, SH['tusk']['start'] - ts + .5, .05))
for p in ('D3', 'A3'): nt(SH['resolve']['start'], 'horn', p, SH['resolve']['end'] - SH['resolve']['start'] + .3, .35, 0, .35)
for i in range(6): put(fx, ts + 1.2 + i * .75, thump(.8, 55), .5)
# ───────── TUSK (43.9 – 49.9): a riser into the break, then a divine swell as he writes with it
tb, tw = B['break'], B['write2']
put(fx, tb - 1.8, pix('riser')[-int(1.8 * SR):], .4)
for i in range(int(1.6 / .1)): hit(tb - 1.6 + i * .1, 'timpani', .2 + .5 * i / 16, .45)
put(fx, tb, crack(.5, 700, 1.2)); put(fx, tb, pix('impact-bass-1'), .55); hit(tb, 'gong2', .65, .5); hit(tb, 'crash', .5, .35, -.3)
put(fx, tb + .15, pix('sparkle'), .45, .2); put(fx, tb + .4, pix('whoosh'), .25, -.2)
for p, pan in (('D2', 0), ('A2', 0), ('D3', -.3), ('F#3', .3), ('A3', 0)): nt(tw - .3, 'tuba' if p < 'D3' else 'horn', p, 2.8, .55, pan, .42)
for p, pan in (('D4', -.3), ('F#4', .3), ('A4', 0), ('D5', .1)): nt(tw - .3, 'violins', p, 3.0, .5, pan, .4)
for i, p in enumerate(['D5', 'F#5', 'A5', 'D6']): nt(tw + i * .1, 'glockenspiel', p, 1.4, .45, -.2 + i * .1, .4)
for k in range(5): put(fx, tw + .2 + k * .4, rustle(.22), .7, (-.4, .4)[k % 2])
# ───────── EKADANTA (49.9 – 55.4): triumphant horns and bells
t0 = SH['ekadanta']['start']; hit(t0, 'gong', .45, .45)
for k, ch in enumerate([('D3', 'F#3', 'A3'), ('G2', 'B3', 'D4'), ('A2', 'C#4', 'E4'), ('D3', 'F#4', 'A4')]):
    for j, p in enumerate(ch): nt(t0 + k * 1.3, 'cellos' if j == 0 else 'horn', p, 1.5 if k < 3 else 2.4, .48 + .03 * k, (-.3, 0, .3)[j], .42)
nt(B['name'], 'tubular_bells', 'D4', 3, .5, -.2, .45); nt(B['name'] + .05, 'tubular_bells', 'A4', 3, .4, .2, .35); put(fx, B['name'], pix('chime'), .3)
for p in ('F#5', 'A5', 'D6'): nt(t0 + 3.9, 'violins', p, 1.8, .42, 0, .3)
# ───────── DAWN + END (55.4 – 68): peaceful mantra — conch, tanpura, flute, bells, soft frame drum
td = SH['dawn']['start']
nt(td, 'horn', 'D3', 2.4, .5, 0, .4); nt(td + .05, 'horn', 'D4', 2.3, .3, 0, .25)            # a conch-like call
tanpura(td + .3, DUR, 1.0); put(mus, td, drone(73.42, DUR - td, .03))
hit(td, 'nepal_bells', .5, .45, .25); nt(td + .1, 'tubular_bells', 'D4', 3, .4, -.25, .35)
phrase(td + 1.4, [('A4', 1.0), ('B4', .5), ('A4', .5), ('F#4', 1.0), ('A4', .5), ('B4', .5), ('D5', 1.4), (None, .3), ('E5', .6), ('D5', .5), ('B4', .5), ('A4', 1.6), (None, .3),
  ('F#4', .6), ('A4', .6), ('B4', .6), ('A4', .6), ('F#4', .7), ('E4', .7), ('D4', 3.0)], v=.48, g=.62)
bar = 1.45; nb = int((DUR - 2 - (td + 1.4)) / bar)
for b in range(nb):
    t = td + 1.4 + b * bar
    for off, v in ((0, .55), (.72, .35), (1.09, .3)): hit(t + off, 'frame_drum', v, .35, (-.15, .15)[int(off * 10) % 2])
for t in (B['card1'], B['card2']): hit(t, 'nepal_bells', .5, .45, .2)
nt(B['card2'], 'tubular_bells', 'D4', 3.4, .45, 0, .4); hit(DUR - 3.4, 'gong', .35, .38)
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
print(S.credits(['violins', 'violins_trem', 'violins_pizz', 'cellos', 'cellos_pizz', 'cellos_spic', 'horn', 'tuba', 'timpani', 'gong', 'gong2', 'crash', 'gran_cassa', 'toms', 'conga', 'woodblock',
                 'tubular_bells', 'glockenspiel', 'hand_chimes', 'harp', 'flute', 'flute_stac',
                 'organ_soft', 'nepal_bells', 'frame_drum']))
