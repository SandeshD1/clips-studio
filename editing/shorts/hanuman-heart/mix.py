#!/usr/bin/env python3
"""Soundtrack for "हनुमान जी ने अपना सीना क्यों चीर दिया?" (Hanuman) -> assets/mix.wav (48 kHz stereo, film length, -14 LUFS).
Narration: voice/raw/<id>.wav (Piper hi_IN pratham), a touch of room. Score in D: mysterious suspense under the glowing
chest (drone, tremolo, heartbeat), a calm bansuri over tanpura for Sita's gift and the breaking pearls, emotional cinematic
strings for Hanuman's answer and the doubters, a choir-like divine organ pad with bells and golden shimmer as his heart opens
to show Ram and Sita, and a sweet Ram dhun on bansuri, bells and frame drum to close.
Effects: HyperFrames' bundled Pixabay set plus synthesis.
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

def roar(d=2.4, f0=120):                    # a lion's roar: a rough, falling saw growl over breathy noise
    tt = t_(d); f = f0 * np.exp(-tt * .3) + 18 * np.sin(2 * np.pi * .9 * tt); ph = np.cumsum(f) / SR
    saw = 2 * (ph % 1) - 1; rough = 1 + .55 * np.sin(2 * np.pi * 31 * tt) * (.6 + .4 * noise(d))
    e = np.minimum(1, tt / .12) * np.exp(-np.maximum(0, tt - .5) * 1.6)
    x = bp(saw * rough, 120, 2600) * 1.2 + bp(noise(d), 300, 3500) * .5 + lp(noise(d), 160) * .8
    return (x * e * .5).astype(np.float32)
def growl(d=1.6): return (roar(d, 70) * .6).astype(np.float32)
lerp = lambda a, b, u: a + (b - a) * u
LN = {l["id"]: l for l in TL["lines"]}
def heart(t, v=.6):
    put(fx, t, thump(.35, 48), v); put(fx, t + .22, thump(.3, 44), v * .7)

# ───────── HOOK + WHY (0 – 8): mysterious suspense — a dark drone, high tremolo, a slow heartbeat under the glowing chest
put(mus, 0, drone(73.42, 9.5, .05)); hit(.05, 'gong', .45, .45, -.15); hit(.05, 'gran_cassa', .4, .35)
nt(.2, 'contrabass', 'D2', 8.2, .38, 0, .38)
for p, dt in (('A4', .4), ('Bb4', 1.3), ('D5', 2.6), ('E5', 4.6)): nt(dt, 'violins_trem', p, 8.4 - dt, .2, (-.3, .3)[dt > 2], .18)
for k in range(8): heart(.7 + k * 1.0, .4 + .02 * k)
put(fx, .3, pix('whoosh-cinematic'), .28); hit(B['title1'] - .2, 'timpani', .38, .36)
put(fx, B['eyes'] - .8, pix('riser')[-int(.8 * SR):], .25); hit(B['eyes'], 'timpani', .5, .42); nt(B['eyes'], 'horn', 'D3', 2.0, .45, 0, .34); nt(B['eyes'], 'trombone', 'A2', 2.0, .45, 0, .34)
tw = SH['why']['start']; nt(tw, 'harp', 'D4', 2, .35, -.2, .3); nt(tw + .1, 'harp', 'A4', 2, .3, .2, .28); nt(tw + .2, 'harp', 'Bb4', 2, .3, 0, .26)
put(fx, tw + 1.8, pix('chime'), .15)
# ───────── GIFT + BREAK + SHOCK (8 – 22): a calm bansuri over tanpura; the necklace sparkles; pearls crack one by one
tg = 8.0; tanpura(tg, 22.6, .85)
for i, p in enumerate(['D4', 'F#4', 'A4', 'D5', 'F#5']): nt(tg + .1 + i * .07, 'harp', p, 2.4, .38, -.3 + i * .12, .36)
phrase(tg + .6, [('A4', .9), ('B4', .45), ('D5', 1.1), ('B4', .45), ('A4', .8), ('F#4', 1.4), (None, .4),
  ('E4', .5), ('F#4', .5), ('A4', .9), ('F#4', .5), ('E4', .6), ('D4', 1.8)], v=.46, g=.6)
put(fx, B['give'] - .2, pix('sparkle'), .3); nt(B['give'], 'glockenspiel', 'A5', 1.2, .35, .2, .28); nt(B['give'] + .15, 'glockenspiel', 'D6', 1.2, .3, .2, .25)
tbk = SH['break']['start']; phrase(tbk + .4, [('F#5', .6), ('E5', .3), ('D5', .6), ('B4', .9)], v=.42, g=.5, pan=-.1)
for k, c in enumerate((B['crack1'], B['crack2'], B['crack3'])):
    put(fx, c, crack(.18, 3500, .55 + .1 * k), 1.0, .15); nt(c, 'cellos_pizz', ('D3', 'B2', 'A2')[k], .4, .5, -.1, .35)
    for j in range(3): put(fx, c + 1.0 + j * .07, crack(.05, 5000, .15), 1.0, (-.3, .3)[j % 2])   # halves landing
tsk = SH['shock']['start']; hit(tsk, 'timpani', .45, .38); nt(tsk, 'violins_trem', 'B4', 2.4, .3, .2, .25); nt(tsk, 'cellos', 'B2', 2.4, .4, -.2, .3)
put(fx, tsk + .1, pix('whoosh-cinematic'), .2)
# ───────── ASK + ANSWER + DOUBT (22 – 38): emotional cinematic — strings in D major turning to B minor, a horn line, harp
te = SH['ask']['start'] - 1.2; prog = [('D2', 'D3', 'F#3', 'A3'), ('B1', 'B2', 'D3', 'F#3'), ('G1', 'G2', 'B2', 'D3'), ('A1', 'A2', 'C#3', 'E3')]
for k in range(4):
    t = te + k * 3.0; ch = prog[k % 4]
    for j, p in enumerate(ch): nt(t, 'contrabass' if j == 0 else 'cellos', p, 3.2, .38, (-.2, 0, .2, 0)[j], .3)
    for i, p in enumerate(ch[1:] + (ch[2][:-1] + str(int(ch[2][-1]) + 1),)): nt(t + i * .25, 'harp', p, 1.6, .3, -.2 + i * .12, .26)
tans = SH['answer']['start']
for k, ch in enumerate([('D3', 'A3', 'D4', 'F#4'), ('G2', 'D3', 'G3', 'B3'), ('A2', 'E3', 'A3', 'C#4'), ('D3', 'A3', 'D4', 'F#4')]):
    for j, p in enumerate(ch): nt(tans + k * 1.75, 'cellos' if j < 2 else 'violins', p, 1.9, .42, (-.2, 0, .2, 0)[j], .32)
phrase(tans + .3, [('F#4', .9), ('A4', .9), ('D5', 1.6), ('C#5', .9), ('A4', 1.9)], inst='horn', v=.42, g=.36, pan=-.1)
put(fx, LN['n8']['start'] + .2, pix('sparkle'), .2); nt(LN['n8']['start'] + 2.6, 'tubular_bells', 'D5', 2, .3, .2, .25)
tdb = SH['doubt']['start']
for j, p in enumerate(('B1', 'F#2', 'B2', 'D3')): nt(tdb, 'contrabass' if j == 0 else 'cellos', p, 2.8, .42, 0, .32)
for p in ('D4', 'E4'): nt(tdb + .4, 'violins_trem', p, 2.4, .25, .2, .2)
hit(tdb, 'timpani', .4, .36); heart(tdb + .3, .45); heart(tdb + 1.3, .5)
# ───────── OPEN + REVEAL + WEEP + BLESS (38 – 55): divine — a choir-like organ pad, tanpura, bells; golden shimmer as the heart opens
to = SH['open']['start']; tanpura(to + .2, SH['love']['start'] + .4, .9); put(mus, to, drone(73.42, SH['love']['start'] - to + 1, .03))
put(fx, B['open'] - 1.8, pix('riser')[-int(1.8 * SR):], .35)
for i in range(12): hit(B['open'] - 1.2 + i * .1, 'timpani', .15 + .35 * i / 12, .36)
hit(B['open'], 'gong2', .65, .5); hit(B['open'], 'gran_cassa', .5, .4); put(fx, B['open'], pix('impact-bass-1'), .35); put(fx, B['open'] + .05, pix('sparkle'), .45)
for i, p in enumerate(['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5', 'D6']): nt(B['open'] + .1 + i * .07, 'harp', p, 2.6, .5, -.3 + i * .1, .42)
for i in range(12): nt(B['open'] + .3 + i * .22, 'glockenspiel', ['D6', 'A5', 'F#5', 'A5'][i % 4], .9, .3, (-.3, .3)[i % 2], .24)
pad = [('D3', 'A3', 'D4', 'F#4', 'A4'), ('G2', 'D3', 'B3', 'D4', 'G4'), ('B2', 'F#3', 'B3', 'D4', 'F#4'), ('A2', 'E3', 'A3', 'C#4', 'E4')]
tpd = B['open'] + .1; k = 0
while tpd < SH['love']['start'] - .3:
    for j, p in enumerate(pad[k % 4]): nt(tpd, 'organ_soft', p, 3.7, .4, (-.3, -.1, 0, .1, .3)[j], .3)
    for p in pad[k % 4][3:]: nt(tpd, 'violins', p[:-1] + str(int(p[-1]) + 1), 3.7, .3, 0, .22)
    tpd += 3.6; k += 1
hit(B['reveal'], 'nepal_bells', .55, .45, .2); put(fx, B['reveal'], pix('chime'), .3); nt(B['reveal'], 'tubular_bells', 'D5', 3, .4, -.2, .35)
for k in range(5): hit(SH['reveal']['start'] + 1 + k * 2.6, 'nepal_bells', .35, .3, (-.3, .3)[k % 2])
tww = SH['weep']['start']; phrase(tww + .2, [('A4', .8), ('D5', .8), ('E5', .5), ('F#5', 1.4)], v=.42, g=.5)
tbl = SH['bless']['start']; put(fx, tbl + .6, pix('sparkle'), .25); nt(tbl + .6, 'tubular_bells', 'A4', 2.4, .35, .2, .3)
phrase(tbl + 1.0, [('F#5', .6), ('E5', .4), ('D5', .6), ('B4', .4), ('A4', 1.2)], v=.4, g=.45)
# ───────── LOVE + END (55 – end): a sweet Ram dhun — bansuri melody, manjira-like bells, a soft frame-drum groove
tl = SH['love']['start']; tanpura(tl, DUR, .9); put(mus, tl, drone(73.42, DUR - tl, .025))
hit(tl, 'nepal_bells', .5, .45, .25); nt(tl + .1, 'tubular_bells', 'D4', 3, .38, -.25, .32)
phrase(tl + .5, [('D5', .45), ('D5', .45), ('E5', .45), ('F#5', .9), ('E5', .45), ('D5', .45), ('B4', .9), ('A4', .9), (None, .3),
  ('A4', .45), ('B4', .45), ('D5', .45), ('E5', .9), ('F#5', .45), ('E5', .45), ('D5', 1.4), (None, .3),
  ('F#5', .45), ('A5', .45), ('F#5', .45), ('E5', .9), ('D5', .45), ('B4', .45), ('A4', .9), ('B4', .45), ('D5', 2.2)], v=.48, g=.6)
bar = 1.8; nb = int((DUR - 1.5 - tl) / bar)
for b2 in range(nb):
    t = tl + .5 + b2 * bar
    for off, v in ((0, .45), (.9, .32), (1.35, .26)): hit(t + off, 'frame_drum', v, .28, (-.15, .15)[int(off * 10) % 2])
    for q in range(4): hit(t + q * .45, 'hand_chimes' if q % 2 else 'nepal_bells', .22, .16, (-.3, .3)[q % 2])
for p in ('D3', 'A3', 'F#4'): nt(tl, 'violins' if p > 'D4' else 'cellos', p, 4, .32, 0, .24)
for t in (B['card1'], B['card2']): hit(t, 'nepal_bells', .5, .45, .2); put(fx, t, pix('chime'), .25)
nt(B['card2'], 'tubular_bells', 'D4', 3.4, .45, 0, .4); nt(B['card2'] + .05, 'tubular_bells', 'A4', 3.4, .35, .2, .32); hit(DUR - 3.2, 'gong', .3, .34)

# ───────── soft air on every cut
for c in [s['start'] for s in TL['shots'][1:]]: put(fx, c - .1, whoosh(.35, .5) * .1, 1.0, 0)

# ───────── mix
mus = S.room(mus, size=.7, mix=.3)
duck = (1 - .55 * vp)[:, None]
fade = np.ones((N, 1), np.float32); m = int(1.8 * SR); fade[-m:, 0] = np.linspace(1, 0, m)
MIXF = lambda: (voice + fx * .45 + mus * 1.15 * duck) * fade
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
print('stems:', {k: round(lufs(v.astype(np.float64)) + g0, 1) for k, v in {'voice': voice, 'fx': fx * .45, 'music': mus * 1.15 * duck}.items()})
print(S.credits(['violins', 'violins_trem', 'violins_pizz', 'cellos', 'contrabass', 'trombone', 'cellos_pizz', 'cellos_spic', 'horn', 'tuba', 'timpani', 'gong', 'gong2', 'crash', 'gran_cassa', 'toms', 'conga', 'woodblock',
                 'tubular_bells', 'glockenspiel', 'hand_chimes', 'harp', 'flute', 'flute_stac',
                 'organ_soft', 'nepal_bells', 'frame_drum']))
