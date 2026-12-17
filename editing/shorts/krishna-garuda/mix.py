#!/usr/bin/env python3
"""Soundtrack for "जब कृष्ण ने एक साथ तोड़ा तीन लोगों का घमंड!" (Krishna, Garuda, Hanuman) -> assets/mix.wav (48 kHz stereo, film length, -14 LUFS).
Narration: voice/raw/<id>.wav (Piper hi_IN pratham), a touch of room. Score in D: mysterious suspense as the chakra
spins on Krishna's finger, serious cinematic brass and strings for the three prides, fast wing-beats, wind and a driving
ostinato for Garuda's flight, a divine burst as Krishna becomes Ram, a comic gulp as Hanuman takes the chakra in his mouth,
and a sweet Ram dhun on bansuri, bells and frame drum to close.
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

def flap(v=1.0):                            # one wing-beat: a soft low whump of air
    d = .22; tt = t_(d); return (lp(noise(d), 500) * np.sin(np.pi * tt / d) ** 2 * v * .9).astype(np.float32)
def hum(d, f=196, g=.05):                   # the chakra's spinning hum, beating and shimmering
    tt = t_(d); x = sum(np.sin(2 * np.pi * f * h * tt + h) / h for h in (1, 2, 3, 5)) * (1 + .5 * np.sin(2 * np.pi * 7 * tt))
    x += bp(noise(d), 3000, 9000) * .4 * (1 + np.sin(2 * np.pi * 14 * tt)); return (x * env(d, .3, .4) * g).astype(np.float32)
def gulp():                                 # a comic gulp: a quick downward bubble
    d = .28; tt = t_(d); f = 600 * np.exp(-tt * 9) + 120; return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 9) * .35).astype(np.float32)
def boing():
    d = .6; tt = t_(d); f = 220 + 140 * np.sin(2 * np.pi * 9 * tt) * np.exp(-tt * 4); return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 5) * .25).astype(np.float32)

# ───────── HOOK + TRIO (0 – 10): mysterious suspense — a low drone, high tremolo, the chakra's hum; three spotlights
tz = SH['garuda']['start']
put(mus, 0, drone(73.42, tz + 1, .05)); hit(.05, 'gong', .45, .45, -.15); hit(.05, 'gran_cassa', .4, .35)
nt(.2, 'contrabass', 'D2', tz, .38, 0, .36)
for p, dt in (('A4', .4), ('Bb4', 1.6), ('D5', 3.4), ('E5', 6.0)): nt(dt, 'violins_trem', p, tz - dt, .2, (-.3, .3)[dt > 2], .17)
put(fx, B['spin'] - .3, hum(2.0, 220, .05), 1.0, .2); put(fx, B['spin'] - .2, pix('sparkle'), .2)
put(fx, .3, pix('whoosh-cinematic'), .25); hit(B['title1'] - .2, 'timpani', .36, .34)
put(fx, B['g1'] - .1, pix('whoosh-cinematic'), .3, -.4); [put(fx, B['g1'] + k * .16, flap(.8), 1.0, -.4) for k in range(3)]; hit(B['g1'], 'timpani', .4, .36); nt(B['g1'], 'horn', 'D3', 1.0, .4, -.3, .3)
put(fx, B['g2'] - .2, hum(1.8, 196, .06)); hit(B['g2'], 'gong2', .45, .4); nt(B['g2'], 'trombone', 'A2', 1.2, .45, 0, .32)
put(fx, B['g3'] - .1, pix('sparkle'), .3, .4); nt(B['g3'], 'glockenspiel', 'A5', 1.2, .35, .4, .26); nt(B['g3'] + .12, 'harp', 'D5', 1.4, .35, .4, .26)
put(fx, SH['trio']['end'] - 1.0, pix('riser')[-int(1.0 * SR):], .25)
# ───────── GARUDA + SATYA + CHAKRA + PLAN (10 – 24): serious cinematic — low brass and strings in D minor, timpani
for k, ch in enumerate([('D2', 'D3', 'F3', 'A3'), ('Bb1', 'Bb2', 'D3', 'F3'), ('G1', 'G2', 'Bb2', 'D3'), ('A1', 'A2', 'C#3', 'E3')] * 3):
    t = tz + k * 1.7
    if t > SH['order']['start'] - .4: break
    for j, p in enumerate(ch): nt(t, 'contrabass' if j == 0 else ('cellos' if j < 3 else 'violins'), p, 1.8, .4, (-.2, 0, .2, 0)[j], .3)
    hit(t, 'timpani', .32, .34)
    if SH['satya']['start'] - .2 < t < SH['plan']['start']: pass
    elif k % 2 == 0: nt(t, 'horn', ch[1], 1.6, .4, -.1, .28)
put(fx, tz, pix('whoosh-cinematic'), .35); put(mus, tz, lp(noise(SH['satya']['start'] - tz), 1200) * env(SH['satya']['start'] - tz, .2, .5) * .06)   # wind
for k in range(int((SH['satya']['start'] - tz) / .07)): put(fx, tz + k * .07, flap(.5), 1.0, (-.2, .2)[k % 2])
tsa = SH['satya']['start']; put(fx, tsa + .3, pix('sparkle'), .3, .2)
for i, p in enumerate(['D5', 'F5', 'A5', 'D6']): nt(tsa + .2 + i * .25, 'glockenspiel', p, 1.0, .3, .3, .24)
phrase(tsa + .4, [('A4', .5), ('Bb4', .5), ('A4', .5), ('F4', 1.0)], inst='flute', v=.42, g=.45, pan=.2)
tck = SH['chakra']['start']; put(fx, tck, hum(SH['plan']['start'] - tck + .3, 196, .07)); hit(tck, 'gong', .55, .45); hit(tck, 'gran_cassa', .5, .4); put(fx, tck, pix('impact-bass-1'), .3)
for p in ('D2', 'A2', 'D3'): nt(tck + .1, 'tuba' if p == 'D2' else 'trombone', p, 2.4, .5, 0, .36)
tpl = SH['plan']['start']; nt(tpl + .3, 'harp', 'D4', 2, .35, -.2, .3); nt(tpl + .45, 'harp', 'F4', 2, .3, 0, .28); nt(tpl + .6, 'harp', 'A4', 2, .3, .2, .26)
phrase(tpl + 1.0, [('D5', .4), ('E5', .4), ('F5', .8), ('E5', .4), ('D5', 1.2)], inst='flute', v=.42, g=.45)
# ───────── ORDER + FLY + REFUSE (24 – 35): Garuda's flight — a driving string ostinato, wing-beats and rushing wind
tor = SH['order']['start']; hit(tor, 'timpani', .35, .34); nt(tor, 'horn', 'D3', 2.5, .4, 0, .3); nt(tor, 'horn', 'A3', 2.5, .38, 0, .28)
tf = SH['fly']['start'] - .4; t = tf; i = 0
while t < SH['refuse']['start'] + .2:
    nt(t, 'cellos_spic' if i % 2 else 'cellos_pizz', ['D3', 'D3', 'F3', 'A3', 'D3', 'D3', 'G3', 'F3'][i % 8], .2, .55, -.1, .34)
    if i % 4 == 0: hit(t, 'toms', .4, .3, .2)
    t += .19; i += 1
for p in ('D4', 'F4', 'A4'): nt(tf, 'violins_trem', p, SH['refuse']['start'] - tf, .32, .1, .2)
put(fx, B['takeoff'] - .2, pix('whoosh-cinematic'), .45); put(fx, B['takeoff'], pix('impact-bass-2'), .25)
for k in range(10): put(fx, B['takeoff'] + k * .14, flap(1.0), 1.0, (-.3, .3)[k % 2])
put(mus, B['takeoff'], lp(noise(2.4), 1800) * env(2.4, .3, 1.2) * .1)
trf = SH['refuse']['start']; tanpura(trf, SH['rama']['start'] + .2, .8)
for k in range(5): put(fx, trf + k * .2, flap(.7 - k * .1), 1.0, .3)
put(fx, trf + .1, pix('chirp') if os.path.exists(os.path.join(PIX, 'chirp.mp3')) else chirp(), .2, -.3)
phrase(trf + .8, [('A4', .7), ('B4', .35), ('D5', .8), ('B4', .35), ('A4', 1.2)], v=.45, g=.55)
hit(B['shake'], 'woodblock', .4, .3, .1); hit(B['shake'] + .25, 'woodblock', .35, .28, -.1); nt(B['shake'] + .6, 'cellos_pizz', 'D3', .4, .5, 0, .3); nt(B['shake'] + .85, 'cellos_pizz', 'A2', .4, .5, 0, .3)
# ───────── RAMA + ARRIVE + STOP + MOUTH + HUMBLE + LESSON (35 – 57): divine and powerful
tra = SH['rama']['start']; put(fx, B['morph'] - 1.4, pix('riser')[-int(1.4 * SR):], .35)
hit(B['morph'], 'gong2', .65, .5); hit(B['morph'], 'gran_cassa', .5, .4); put(fx, B['morph'], pix('sparkle'), .45)
for i, p in enumerate(['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5', 'D6']): nt(B['morph'] + .05 + i * .07, 'harp', p, 2.4, .5, -.3 + i * .1, .42)
for p in ('D2', 'A2', 'D3', 'F#3', 'A3'): nt(B['morph'], 'tuba' if p < 'D3' else 'horn', p, 3.0, .55, 0, .38)
for p in ('D4', 'F#4', 'A4', 'D5'): nt(B['morph'], 'violins', p, 3.0, .45, 0, .32)
tar = SH['arrive']['start']; put(fx, B['land'] - .7, pix('whoosh-cinematic'), .45); put(fx, B['land'], thump(.45, 55), .9); put(fx, B['land'], pix('impact-bass-1'), .45); hit(B['land'], 'timpani', .55, .44)
phrase(B['land'] + .4, [('D5', .3), ('F#5', .3), ('A5', .7)], inst='flute', v=.5, g=.5)
for k in range(4): hit(tar + .2 + k * .5, 'frame_drum', .4, .28)
tst = SH['stop']['start']; put(fx, tst, hum(SH['mouth']['start'] - tst + 1.4, 220, .08), 1.0, -.3); hit(tst, 'timpani', .45, .38)
for k in range(8): nt(tst + k * .24, 'cellos_spic', 'D3' if k % 2 else 'Eb3', .2, .55, 0, .34)
nt(tst, 'violins_trem', 'Eb4', 2.0, .35, .2, .24); nt(tst, 'trombone', 'A2', 2.0, .45, 0, .3)
put(fx, B['gulp'] - .1, gulp(), 1.4); put(fx, B['gulp'] + .3, boing(), 1.2); nt(B['gulp'] + .35, 'cellos_pizz', 'D3', .3, .55, 0, .34); nt(B['gulp'] + .6, 'cellos_pizz', 'A3', .3, .55, 0, .34)
nt(B['gulp'] + .85, 'glockenspiel', 'D6', .8, .4, .2, .3)
thu = SH['humble']['start']
for j, p in enumerate(('B1', 'F#2', 'B2', 'D3', 'F#3')): nt(thu, 'contrabass' if j == 0 else 'cellos', p, 4.4, .38, 0, .3)
phrase(thu + .6, [('F#4', .8), ('E4', .4), ('D4', .8), ('B3', 1.4)], inst='flute', v=.4, g=.45)
for k in range(6): put(fx, B['garudaIn'] + k * .2, flap(.6 - k * .07), 1.0, .4)
tle = SH['lesson']['start']; tanpura(tle, SH['end']['start'] + .2, .9); put(mus, tle, drone(73.42, SH['end']['start'] - tle + 1, .03))
hit(B['back'], 'gong2', .5, .45); put(fx, B['back'], pix('sparkle'), .35); put(fx, B['release'], gulp()[::-1].copy(), 1.0); put(fx, B['release'] + .2, hum(1.6, 220, .05))
pad = [('D3', 'A3', 'D4', 'F#4', 'A4'), ('G2', 'D3', 'B3', 'D4', 'G4'), ('B2', 'F#3', 'B3', 'D4', 'F#4'), ('A2', 'E3', 'A3', 'C#4', 'E4')]
tpd = tle + .2; k = 0
while tpd < SH['end']['start'] - .3:
    for j, p in enumerate(pad[k % 4]): nt(tpd, 'organ_soft', p, 2.9, .38, (-.3, -.1, 0, .1, .3)[j], .28)
    tpd += 2.8; k += 1
for k in range(5): hit(tle + 1 + k * 2.2, 'nepal_bells', .35, .3, (-.3, .3)[k % 2])
phrase(SH['wisdom']['start'] + .3, [('A4', .8), ('D5', .8), ('E5', .5), ('F#5', 1.4), ('E5', .5), ('D5', 1.2)], v=.42, g=.5)
# ───────── END (57 – end): a sweet Ram dhun — bansuri melody, bells, a soft frame-drum groove
tl = SH['end']['start'] - .2; tanpura(tl, DUR, .9); put(mus, tl, drone(73.42, DUR - tl, .025))
hit(tl, 'nepal_bells', .5, .45, .25); nt(tl + .1, 'tubular_bells', 'D4', 3, .38, -.25, .32)
phrase(tl + .5, [('D5', .45), ('D5', .45), ('E5', .45), ('F#5', .9), ('E5', .45), ('D5', .45), ('B4', .9), ('A4', .9), (None, .3),
  ('A4', .45), ('B4', .45), ('D5', .45), ('E5', .9), ('F#5', .45), ('E5', .45), ('D5', 2.0)], v=.48, g=.6)
bar = 1.8; nb = int((DUR - 1.5 - tl) / bar)
for b2 in range(nb):
    t = tl + .5 + b2 * bar
    for off, v in ((0, .45), (.9, .32), (1.35, .26)): hit(t + off, 'frame_drum', v, .28, (-.15, .15)[int(off * 10) % 2])
    for q in range(4): hit(t + q * .45, 'hand_chimes' if q % 2 else 'nepal_bells', .22, .16, (-.3, .3)[q % 2])
for p in ('D3', 'A3', 'F#4'): nt(tl, 'violins' if p > 'D4' else 'cellos', p, 4, .32, 0, .24)
for t in (B['card1'], B['card2']): hit(t, 'nepal_bells', .5, .45, .2); put(fx, t, pix('chime'), .25)
nt(B['card2'], 'tubular_bells', 'D4', 3.0, .45, 0, .4); nt(B['card2'] + .05, 'tubular_bells', 'A4', 3.0, .35, .2, .32); hit(DUR - 3.0, 'gong', .3, .34)

# ───────── soft air on every cut
for c in [s['start'] for s in TL['shots'][1:]]: put(fx, c - .1, whoosh(.35, .5) * .1, 1.0, 0)

# ───────── mix
mus = S.room(mus, size=.7, mix=.3)
duck = (1 - .55 * vp)[:, None]
fade = np.ones((N, 1), np.float32); m = int(1.8 * SR); fade[-m:, 0] = np.linspace(1, 0, m)
MIXF = lambda: (voice + fx * .34 + mus * 1.5 * duck) * fade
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
print('stems:', {k: round(lufs(v.astype(np.float64)) + g0, 1) for k, v in {'voice': voice, 'fx': fx * .34, 'music': mus * 1.5 * duck}.items()})
print(S.credits(['violins', 'violins_trem', 'violins_pizz', 'cellos', 'contrabass', 'trombone', 'cellos_pizz', 'cellos_spic', 'horn', 'tuba', 'timpani', 'gong', 'gong2', 'crash', 'gran_cassa', 'toms', 'conga', 'woodblock',
                 'tubular_bells', 'glockenspiel', 'hand_chimes', 'harp', 'flute', 'flute_stac',
                 'organ_soft', 'nepal_bells', 'frame_drum']))
