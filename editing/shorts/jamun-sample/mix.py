#!/usr/bin/env python3
"""Soundtrack for "रात को देर तक फोन चलाने की खतरनाक आदत!" (health-awareness reel) -> assets/mix.wav (48 kHz stereo, film length, -14 LUFS).
Narration: voice/raw/<id>.wav (Kokoro hf_alpha, female Hindi), a touch of room. Score: a ticking-clock suspense hook with
phone pings and a red-alert hit; playful pizzicato and glockenspiel while "five minutes" becomes an hour (the clock spins,
reels pop, the morning alarm rings); slow, tired strings for the problem and a hit when he snaps; curious vibraphone and
marimba at the clinic with a rising chime on the sleep chart; warm harp and strings for the advice; a bright morning to close.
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
LN = {l["id"]: l for l in TL["lines"]}
def drone(f, d, g=.05):                     # a dark, slowly breathing low drone
    tt = t_(d); x = sum(np.sin(2 * np.pi * f * h * tt + h) / h ** 1.3 for h in (1, 2, 3)) * (1 + .3 * np.sin(2 * np.pi * .2 * tt))
    return (lp(x, 900) * env(d, 1.0, 1.5) * g).astype(np.float32)
def tick(v=1.0, f=3800):                    # one clock tick
    d = .03; tt = t_(d); return (bp(noise(d), f * .7, f * 1.3) * np.exp(-tt * 260) * v * .5).astype(np.float32)
def ring(d=2.2):                            # an old twin-bell alarm clock: a fast metallic trill
    tt = t_(d); x = sum(np.sin(2 * np.pi * f * tt) * a for f, a in ((2100, 1), (2780, .6), (4300, .3), (5650, .2)))
    gate = (np.sin(2 * np.pi * 22 * tt) > 0).astype(np.float32); gate = np.convolve(gate, np.ones(60) / 60, 'same')
    return (x * gate * env(d, .01, .15) * .12).astype(np.float32)
def chirp(f0=3200, f1=4600, d=.09):         # a small bird
    tt = t_(d); f = f0 + (f1 - f0) * tt / d; return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) * .2).astype(np.float32)
def click(v=1.0):
    d = .02; tt = t_(d); return (hp(noise(d), 1500) * np.exp(-tt * 300) * v * .5).astype(np.float32)
def phrase(t0, notes, inst='flute', v=.5, g=.65, pan=.1):
    t = t0
    for p, d in notes:
        if p: nt(t, inst, p, d * 1.05, v, pan, g)
        t += d
def heart(t, v=.6):
    put(fx, t, thump(.35, 48), v); put(fx, t + .22, thump(.3, 44), v * .7)

# ───────── HOOK + WARN (0 – 10.6): suspense — a low drone, a high tremolo, a ticking clock, phone pings; a red-alert hit
t5 = SH['five']['start']
put(mus, 0, drone(55.0, t5 + .5, .05)); nt(.1, 'contrabass', 'A1', t5 - .2, .34, 0, .32)
for p, dt in (('E5', .3), ('F5', 2.2), ('E5', 4.4)): nt(dt, 'violins_trem', p, 2.4 if dt < 4 else t5 - dt, .18, (-.3, .3)[dt > 2], .15)
for k in range(int(t5)): put(fx, .5 + k, tick(.9 if k % 2 else .7, 3800 if k % 2 else 3200), 1.0, (-.2, .2)[k % 2])
for t in (.6, 2.3, 3.9, 7.6, 9.2): put(fx, t, pix('notification' if t < 3 else 'ping'), .14, .3)
hit(B['title1'] - .15, 'timpani', .34, .32); put(fx, .2, pix('whoosh-cinematic'), .2)
put(fx, B['alert'] - .6, pix('riser')[-int(.6 * SR):], .25); put(fx, B['alert'], pix('impact-bass-1'), .4)
hit(B['alert'], 'timpani', .5, .42); hit(B['alert'], 'gran_cassa', .45, .36)
for p in ('A1', 'E2', 'A2'): nt(B['alert'], 'tuba' if p == 'A1' else 'trombone', p, 1.8, .5, 0, .32)
nt(B['alert'] + .05, 'violins_trem', 'Bb4', 2.4, .3, .2, .2); heart(B['alert'] + 1.6, .5); heart(B['alert'] + 2.6, .4)

# ───────── FIVE + HOUR + REELS (10.6 – 25.4): playful — pizzicato in C, glockenspiel, woodblock; the clock spins; the alarm
ttd = SH['tired']['start']
bass = ['C3', 'G2', 'A2', 'F2']; mel = [('E5', .5), ('G5', .5), ('C6', .5), ('G5', .5), ('A5', .5), ('G5', .5), ('E5', 1.0)]
t = t5 + .1; i = 0
while t < B['alarm'] - .2:
    nt(t, 'cellos_pizz', bass[(i // 4) % 4], .3, .5, -.1, .32)
    nt(t + .25, 'violins_pizz', ['E4', 'G4', 'C5', 'G4'][i % 4], .2, .42, .15, .24)
    if i % 2 == 0: hit(t, 'woodblock', .3, .18, (-.2, .2)[i % 4 == 0])
    t += .5; i += 1
phrase(t5 + .6, mel, inst='glockenspiel', v=.32, g=.24, pan=.3)
nt(B['spin0'] - .2, 'harp', 'C5', 1.5, .4, -.2, .28)
sp0, sp1 = B['spin0'], B['spin1']; tt0 = sp0                                      # the clock races: ticks speed up
while tt0 < sp1:
    k = (tt0 - sp0) / (sp1 - sp0); put(fx, tt0, tick(.7, 3600), 1.0, (-.15, .15)[int(tt0 * 20) % 2]); tt0 += .32 - .25 * k
put(fx, sp0, pix('whoosh-cinematic'), .3); put(fx, sp1 - 1.2, pix('riser')[-int(1.2 * SR):], .2)
for j, p in enumerate(['C5', 'D5', 'E5', 'G5', 'A5', 'C6']): nt(sp0 + j * .5, 'glockenspiel', p, .6, .3, .2, .2)
trl = SH['reels']['start']
for k in range(int((B['alarm'] - trl) / 1.4)): put(fx, trl + k * 1.4 + .05, pix('pop'), .14, .25)
for k in range(4): phrase(trl + .3 + k * 0.7, [('G5', .2), ('E5', .2)], inst='flute_stac', v=.4, g=.22, pan=-.2)
put(fx, B['alarm'], ring(2.3), 1.0, .35); hit(B['alarm'], 'crash', .3, .2, .3)
nt(B['alarm'] + .2, 'bassoon_stac', 'C3', .3, .5, 0, .3); nt(B['alarm'] + .7, 'bassoon_stac', 'G2', .3, .5, 0, .3)
nt(B['alarm'] + 1.4, 'cellos', 'A2', ttd - B['alarm'] - 1.2, .3, 0, .24)

# ───────── TIRED + STUDY + CONFUSED (25.4 – 42.4): the problem — slow, tired strings in A minor; a hit when he snaps
tdr = SH['doctor']['start']
pad = [('A2', 'E3', 'A3', 'C4'), ('F2', 'C3', 'F3', 'A3'), ('D2', 'A2', 'D3', 'F3'), ('E2', 'B2', 'E3', 'G#3')]
t = ttd + .1; k = 0
while t < tdr - .5:
    for j, p in enumerate(pad[k % 4]): nt(t, 'contrabass' if j == 0 else 'cellos' if j < 3 else 'violas', p, 3.0, .34, (-.2, 0, .1, .2)[j], .26)
    t += 2.9; k += 1
phrase(ttd + 1.0, [('E4', 1.0), ('D4', .5), ('C4', 1.0), ('B3', 1.6)], inst='clarinet', v=.4, g=.4, pan=.15)
for k in range(3): put(fx, ttd + 1.2 + k * 1.9, pix('whoosh-short'), .05, 0)       # nodding off
put(fx, B['snap'] - .1, pix('whoosh-short'), .25); hit(B['snap'], 'timpani', .48, .4); hit(B['snap'], 'crash', .35, .24, -.2)
nt(B['snap'], 'trombone', 'Bb2', 1.2, .5, 0, .3); nt(B['snap'], 'violins_trem', 'Bb4', 1.4, .32, .2, .2)
tcf = SH['confused']['start']
for j, p in enumerate(['E3', 'G3', 'B3', None, 'E3', 'G3', 'C4', None, 'B3', 'A3', 'G#3']):
    if p: nt(tcf + .4 + j * .38, 'cellos_pizz', p, .3, .48, .1, .3)
for k in range(3): nt(tcf + 1.0 + k * 1.3, 'bassoon_stac', ['E3', 'G3', 'B3'][k], .25, .45, -.2, .26)

# ───────── DOCTOR + SCIENCE (42.4 – 57.3): the twist — curious vibraphone and marimba, harp; a rising chime on the chart
tad = SH['advice']['start']; t = tdr + .2; i = 0
arp = ['A3', 'C4', 'E4', 'A4', 'B3', 'D4', 'F4', 'B4', 'C4', 'E4', 'G4', 'C5', 'B3', 'E4', 'G#4', 'B4']
while t < tad - .4:
    nt(t, 'marimba', arp[i % 16], .5, .4, (-.2, .2)[i % 2], .22)
    if i % 8 == 0: nt(t, 'vibraphone', arp[i % 16].replace('3', '5').replace('4', '5'), 2.0, .32, .3, .2)
    if i % 4 == 0: nt(t, 'contrabass_pizz', ['A1', 'B1', 'C2', 'E2'][(i // 4) % 4], .5, .5, 0, .3)
    t += .32; i += 1
put(fx, SH['science']['start'] + .6, pix('sparkle'), .2, -.3)
for j, p in enumerate(['C5', 'E5', 'G5', 'C6', 'E6']): nt(B['bars'] + j * .14, 'glockenspiel', p, 1.0, .36, -.2 + j * .1, .26)
put(fx, B['bars'], pix('chime'), .25); hit(B['bars'], 'timpani', .32, .28)

# ───────── ADVICE (57.3 – 66.1): warm and gentle — harp and strings in C, a click for each step
tfr = SH['fresh']['start']
pad2 = [('C3', 'G3', 'C4', 'E4'), ('A2', 'E3', 'A3', 'C4'), ('F2', 'C3', 'F3', 'A3'), ('G2', 'D3', 'G3', 'B3')]
t = tad + .1; k = 0
while t < tfr - .3:
    for j, p in enumerate(pad2[k % 4]): nt(t, 'cellos' if j < 2 else 'violins', p, 2.3, .32, (-.2, 0, .1, .2)[j], .24)
    for q, p in enumerate(pad2[k % 4]): nt(t + q * .18, 'harp', p.replace('2', '4').replace('3', '4'), 1.6, .34, .2, .24)
    t += 2.2; k += 1
put(fx, B['adv1'] + .7, pix('click-soft'), .4, .2); put(fx, B['adv2'] + 1.5, click(1.0), .8, .3)
nt(B['adv3'], 'vibraphone', 'E5', 2.5, .35, .2, .24); nt(B['adv3'] + .3, 'vibraphone', 'C5', 2.5, .3, -.2, .22)
put(mus, B['adv3'], drone(65.4, tfr - B['adv3'] + .4, .02))

# ───────── FRESH + CARDS (66.1 – end): a bright morning — birds, flute melody over strings, bells on the cards
for k in range(10): put(fx, tfr + .2 + k * .55 + .15 * (k % 3), chirp(3000 + 300 * (k % 4), 4400 + 200 * (k % 3)), .9, (-.4, .4)[k % 2])
t = tfr; k = 0
while t < DUR - 1.5:
    ch = pad2[k % 4]
    for j, p in enumerate(ch): nt(t, 'cellos' if j < 2 else 'violins', p, 2.0, .34, (-.2, 0, .1, .2)[j], .24)
    for q in range(4): nt(t + q * .45, 'violins_pizz', ch[2 + q % 2].replace('3', '4'), .3, .4, .2, .18)
    hit(t, 'frame_drum', .3, .2); t += 1.8; k += 1
phrase(tfr + .4, [('E5', .45), ('G5', .45), ('C6', .9), ('B5', .45), ('G5', .45), ('A5', .9), ('G5', 1.2), (None, .3),
  ('E5', .45), ('F5', .45), ('G5', .9), ('E5', .45), ('D5', .45), ('C5', 1.8)], inst='flute', v=.45, g=.5)
for t in (B['card1'], B['card2']): hit(t, 'nepal_bells', .45, .38, .2); put(fx, t, pix('chime'), .22)
nt(B['card2'], 'tubular_bells', 'C4', 3.0, .4, 0, .34); nt(B['card2'] + .05, 'tubular_bells', 'G4', 3.0, .32, .2, .28)
nt(B['card2'] + .1, 'glockenspiel', 'C6', 2.0, .35, .3, .22)

# ───────── soft air on every cut
for c in [s['start'] for s in TL['shots'][1:]]: put(fx, c - .1, whoosh(.35, .5) * .1, 1.0, 0)

# ───────── mix
mus = S.room(mus, size=.7, mix=.3)
duck = (1 - .55 * vp)[:, None]
fade = np.ones((N, 1), np.float32); m = int(1.8 * SR); fade[-m:, 0] = np.linspace(1, 0, m)
MIXF = lambda: (voice + fx * .44 + mus * 3.6 * duck) * fade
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
print('stems:', {k: round(lufs(v.astype(np.float64)) + g0, 1) for k, v in {'voice': voice, 'fx': fx * .44, 'music': mus * 3.6 * duck}.items()})
print(S.credits(['violins', 'violins_trem', 'violins_pizz', 'violas', 'cellos', 'cellos_pizz', 'contrabass', 'contrabass_pizz', 'trombone', 'tuba', 'timpani', 'crash', 'gran_cassa', 'woodblock',
                 'tubular_bells', 'glockenspiel', 'marimba', 'vibraphone', 'harp', 'flute', 'flute_stac', 'clarinet', 'bassoon_stac', 'nepal_bells', 'frame_drum']))
