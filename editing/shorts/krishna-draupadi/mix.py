#!/usr/bin/env python3
"""Soundtrack for "जब भगवान कृष्ण ने अपने भक्त की लाज बचाई" (Krishna saves Draupadi) -> assets/mix.wav (48 kHz stereo, film length, -14 LUFS).
Narration: voice/raw/<id>.wav (Kokoro hm_omega, Draupadi hf_alpha), a touch of room. Score in D: a dark, serious opening
(drone, low strings, gong), tense pizzicato for the dice, ominous low brass for the order, an emotional bansuri for Draupadi's
plea and a swell on her cry, a divine burst for the miracle (gong, brass, strings, chimes, whooshing cloth), and a sweet Krishna
flute over tanpura with temple bells to close. Effects: HyperFrames' bundled Pixabay set plus synthesis.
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

# ───────── HOOK + GLOW (0 – 13.1): a silent court — dark drone, low strings, a gong; then a golden promise
tg = SH['glow']['start']
put(mus, 0, drone(73.42, tg + 1.5, .05)); hit(.05, 'gong', .5, .5, -.15); hit(.05, 'gran_cassa', .45, .4)
for p, pan in (('D2', 0), ('A2', -.2), ('D3', .2)): nt(.2, 'contrabass' if p == 'D2' else 'cellos', p, tg - .2, .38, pan, .38)
for p, dt in (('F4', .8), ('E4', 3.0), ('D4', 4.8)): nt(dt, 'violins_trem', p, 2.2, .26, .15, .2)
put(fx, .2, pix('whoosh-cinematic'), .3); hit(B['title1'] - .2, 'timpani', .45, .4)
put(fx, tg - .6, pix('riser')[-int(.7 * SR):], .25); put(fx, tg + .7, pix('sparkle'), .4); nt(tg + .6, 'tubular_bells', 'D4', 3, .45, -.2, .4)
for i, p in enumerate(['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5', 'D6']): nt(tg + .7 + i * .07, 'harp', p, 2.4, .45, -.3 + i * .1, .42)
for p in ('D3', 'A3', 'F#4', 'A4'): nt(tg + .7, 'organ_soft', p, 5.4, .35, 0, .22)
phrase(tg + 1.6, [('A4', .8), ('B4', .4), ('D5', .9), ('B4', .4), ('A4', 1.0), ('F#4', 1.4)], inst='flute', v=.42, g=.5)
# ───────── DICE + LOSE (13.1 – 23.1): tense — pizzicato ostinato, woodblock rattles; the loss sinks into a low cello line
t0, t1 = SH['dice']['start'], SH['lose']['start']; i = 0
while t0 + i * .3 < t1:
    t = t0 + i * .3; nt(t, 'cellos_pizz', ['D3', 'A2', 'D3', 'Eb3', 'D3', 'A2', 'C3', 'A2'][i % 8], .3, .5, -.1, .4)
    if i % 2: hit(t, 'woodblock', .25, .25, .3)
    if i % 8 == 0: hit(t, 'timpani', .35, .35)
    i += 1
tr = B['roll']
for k in range(10): put(fx, tr - .7 + k * .06, bp(noise(.04), 1800, 6000) * np.exp(-t_(.04) * 90) * .5, 1.0, .2)
for k in range(3): put(fx, tr + k * .09, lp(noise(.05), 1200) * np.exp(-t_(.05) * 60) * .8, 1.0, .1)
nt(tr + .1, 'violins_pizz', 'D5', .3, .6, .2, .4); nt(tr + .15, 'violins_pizz', 'A4', .3, .6, -.2, .4)
for k in range(7): put(fx, t1 + .4 + k * .18, bp(noise(.05), 2500, 7000) * np.exp(-t_(.05) * 70) * .35, 1.0, .3)   # coins slide away
phrase(t1 + .3, [('D3', 1.2), ('C3', .6), ('Bb2', 1.0), ('A2', 2.0)], inst='cellos', v=.45, g=.5, pan=-.1)
for p in ('D4', 'F4'): nt(t1 + .3, 'violins', p, 4.4, .28, .1, .22)
# ───────── ORDER (23.1 – 29.5): ominous low brass on the command, heavy footsteps
t0 = SH['order']['start']; tp = B['point']
put(mus, t0, drone(36.71, SH['elders']['start'] - t0 + .5, .05))
for p in ('D2', 'A2', 'D3'): nt(tp, 'tuba' if p == 'D2' else 'trombone', p, 2.4, .6, 0, .45)
hit(tp, 'gran_cassa', .6, .5); hit(tp, 'timpani', .55, .45); put(fx, tp, pix('impact-bass-2'), .35)
for p in ('Eb3', 'Bb3'): nt(tp + 2.4, 'trombone', p, 1.6, .45, 0, .35)
for k in range(9): put(fx, tp + .3 + k * .42, thump(.5, 70), .35, (-.15, .15)[k % 2])
# ───────── ELDERS (29.5 – 36.6): an emotional bansuri over tanpura and soft strings
t0 = SH['elders']['start']; tanpura(t0, SH['call']['end'], .8)
for p, pan in (('D3', -.2), ('A3', .2), ('F4', 0)): nt(t0, 'cellos' if p < 'D4' else 'violins', p, 7.2, .3, pan, .28)
phrase(t0 + .6, [('A4', .9), ('Bb4', .5), ('A4', .5), ('G4', .6), ('F4', 1.0), ('E4', .5), ('D4', 1.4), (None, .3), ('F4', .6), ('G4', .6), ('A4', 1.4)], v=.45, g=.6)
# ───────── CALL (36.6 – 44.3): "हे कृष्ण!" — strings rise, a held breath, a bright swell on the cry
t0, ta, tc = SH['call']['start'], B['arms'], B['cry']
for p, pan in (('D3', -.2), ('A3', .2), ('D4', -.1), ('F4', .1)): nt(t0, 'cellos' if p < 'D4' else 'violins', p, tc - t0, .38, pan, .32)
for p, pan in (('Bb3', -.2), ('G4', .2)): nt(ta, 'violins', p, tc - ta, .45, pan, .3)
put(fx, tc - 1.2, pix('riser')[-int(1.2 * SR):], .3); hit(tc - .05, 'timpani', .55, .4)
hit(tc, 'gong', .5, .45); put(fx, tc, pix('chime'), .35); hit(tc, 'nepal_bells', .5, .4, .2)
for p, pan in (('D3', 0), ('A3', -.2), ('D4', .2), ('F#4', -.1), ('A4', .1), ('D5', 0)): nt(tc, 'cellos' if p < 'D4' else 'violins', p, 3.4, .5, pan, .4)
phrase(tc + .4, [('D5', 1.0), ('E5', .5), ('F#5', 1.2), ('E5', .6), ('D5', 1.6)], v=.5, g=.62)
# ───────── PULL (44.3 – 48.5): a dark ostinato builds as he tugs
t0, tt = SH['pull']['start'], B['tug']; i = 0
while t0 + i * .2 < SH['miracle']['start'] - .2:
    t = t0 + i * .2; nt(t, 'cellos_spic', ['D3', 'D3', 'Eb3', 'D3'][i % 4], .2, .45 + .2 * i / 20, -.1, .38)
    if i % 4 == 0: hit(t, 'toms', .35 + .2 * i / 20, .3, -.2)
    i += 1
for k in range(3): put(fx, tt + k * .6, pix('whoosh'), .18, .3)
put(fx, SH['miracle']['start'] - 1.6, pix('riser')[-int(1.6 * SR):], .4)
# ───────── MIRACLE + TIRED (48.5 – 57.5): the divine burst — gong, brass and strings swell, chimes, cloth whooshing round and round
tm, tk = SH['miracle']['start'], B['krishna']
hit(tm, 'gong2', .65, .5); hit(tm, 'crash', .45, .35, -.3); put(fx, tm, pix('impact-bass-1'), .5); put(fx, tm + .05, pix('sparkle'), .45)
for p, pan in (('D2', 0), ('A2', 0), ('D3', -.3), ('F#3', .3), ('A3', 0)): nt(tm + .05, 'tuba' if p < 'D3' else 'horn', p, 4.4, .55, pan, .42)
for p, pan in (('D4', -.3), ('F#4', .3), ('A4', 0), ('D5', .1), ('F#5', -.1)): nt(tm + .05, 'violins', p, 4.6, .5, pan, .4)
for i in range(12): nt(tm + .3 + i * .35, 'glockenspiel', ['D5', 'F#5', 'A5', 'D6'][i % 4], 1.0, .35, (-.3, .3)[i % 2], .3)
for k in range(8): put(fx, tm + .2 + k * .55, whoosh(.5, .7) * .5, 1.0, (-.5, .5)[k % 2])
put(fx, tk, pix('chime'), .4); hit(tk, 'nepal_bells', .6, .45, .2); nt(tk, 'tubular_bells', 'D4', 3, .5, -.2, .45)
for i, p in enumerate(['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5', 'D6']): nt(tk + i * .05, 'harp', p, 2.2, .5, -.3 + i * .1, .45)
tw = SH['tired']['start']; tf = B['fall']
for k, ch in enumerate([('G2', 'B3', 'D4'), ('A2', 'C#4', 'E4'), ('D3', 'F#4', 'A4')]):
    for j, p in enumerate(ch): nt(tw + k * 1.4, 'cellos' if j == 0 else 'horn', p, 1.6 if k < 2 else 3.0, .48, (-.3, 0, .3)[j], .4)
put(fx, tf, thump(.9, 55), .7); put(fx, tf + .05, rustle(.4), 1.0, .3); hit(tf, 'timpani', .4, .35)
for i, p in enumerate(['F#5', 'A5', 'D6']): nt(tf + 1.6 + i * .15, 'hand_chimes', p, 2, .35, .2, .3)
# ───────── LESSON + JAI + END (57.5 – 75.5): sweet Krishna flute over tanpura, temple bells, soft frame drum
tl = SH['lesson']['start']
tanpura(tl + .2, DUR, 1.0); put(mus, tl, drone(73.42, DUR - tl, .028))
hit(tl, 'nepal_bells', .5, .45, .25); nt(tl + .1, 'tubular_bells', 'D4', 3, .4, -.25, .35); put(fx, tl, pix('sparkle'), .25)
phrase(tl + .9, [('A4', .7), ('B4', .35), ('D5', .7), ('E5', .35), ('F#5', 1.0), ('E5', .5), ('D5', .5), ('B4', .5), ('A4', 1.2), (None, .3),
  ('B4', .5), ('D5', .5), ('E5', .5), ('D5', .5), ('B4', .7), ('A4', .7), ('F#4', 1.2), (None, .3),
  ('A4', .5), ('B4', .5), ('A4', .5), ('F#4', .5), ('E4', .7), ('F#4', .7), ('D4', 1.6), (None, .4),
  ('F#4', .6), ('A4', .6), ('B4', .6), ('D5', .9), ('B4', .6), ('A4', 1.0), ('F#4', .8), ('E4', .8), ('D4', 3.0)], v=.48, g=.62)
bar = 1.45; nb = int((DUR - 2 - (tl + .9)) / bar)
for b in range(nb):
    t = tl + .9 + b * bar
    for off, v in ((0, .5), (.72, .32), (1.09, .28)): hit(t + off, 'frame_drum', v, .32, (-.15, .15)[int(off * 10) % 2])
tj = B['jai']; hit(tj, 'nepal_bells', .6, .5, .2); nt(tj, 'tubular_bells', 'D4', 3, .5, -.2, .45); nt(tj + .05, 'tubular_bells', 'A4', 3, .4, .2, .35); put(fx, tj, pix('chime'), .35)
for p in ('D3', 'A3', 'F#4', 'A4'): nt(tj, 'horn' if p < 'F4' else 'violins', p, 2.6, .4, 0, .3)
for t in (B['card1'], B['card2']): hit(t, 'nepal_bells', .5, .45, .2)
nt(B['card2'], 'tubular_bells', 'D4', 3.4, .45, 0, .4); hit(DUR - 3.4, 'gong', .35, .38); put(fx, B['card2'], pix('chime'), .3)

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
print(S.credits(['violins', 'violins_trem', 'violins_pizz', 'cellos', 'contrabass', 'trombone', 'cellos_pizz', 'cellos_spic', 'horn', 'tuba', 'timpani', 'gong', 'gong2', 'crash', 'gran_cassa', 'toms', 'conga', 'woodblock',
                 'tubular_bells', 'glockenspiel', 'hand_chimes', 'harp', 'flute', 'flute_stac',
                 'organ_soft', 'nepal_bells', 'frame_drum']))
