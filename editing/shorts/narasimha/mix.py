#!/usr/bin/env python3
"""Soundtrack for "जब खंभे से प्रकट हुए भगवान विष्णु" (Narasimha) -> assets/mix.wav (48 kHz stereo, film length, -14 LUFS).
Narration: voice/raw/<id>.wav (Piper hi_IN pratham), a touch of room. Score in D minor turning to D major: a frightening opening
(drone, dissonant tremolo, heartbeats, a growl as eyes open in the pillar), a serious brass-and-timpani march for the asura king,
a devotional bansuri for Prahlad, suspense that tightens through the question, a roll into the strike, a synthesised lion's roar
and a divine brass/strings burst as Narasimha appears, a falling crown, and calm temple bells with a devotional flute to close.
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

# ───────── HOOK + TEASE (0 – 9.6): mysterious and frightening — a dark drone, dissonant tremolo, heartbeats; eyes open in the pillar
tt0 = SH['tease']['start']
put(mus, 0, drone(73.42, SH['king']['start'] + 1, .055)); hit(.05, 'gong', .5, .5, -.15); hit(.05, 'gran_cassa', .45, .4)
nt(.2, 'contrabass', 'D2', tt0 + 3, .4, 0, .4)
for p, dt in (('D4', .5), ('Eb4', 1.2), ('A4', 2.5), ('Bb4', 3.4)): nt(dt, 'violins_trem', p, tt0 + 3 - dt, .22, (-.3, .3)[dt > 2], .2)
for k in range(9): heart(.8 + k * .95, .45 + .03 * k)
put(fx, .3, pix('whoosh-cinematic'), .3); hit(B['title1'] - .2, 'timpani', .4, .38)
put(fx, B['eyes'] - .9, pix('riser')[-int(.9 * SR):], .3)
for p in ('D2', 'A2', 'D3'): nt(B['eyes'], 'tuba' if p == 'D2' else 'trombone', p, 2.2, .55, 0, .42)
hit(B['eyes'], 'timpani', .55, .45); put(fx, B['eyes'] + .05, growl(), .9, .1); put(fx, B['eyes'], pix('impact-bass-2'), .3)
# ───────── KING + DECREE (9.6 – 20.4): serious and mythological — low brass in D minor, timpani march, the court bows
tk, td = SH['king']['start'], SH['decree']['start']
hit(tk, 'gong', .45, .45); put(fx, tk - .2, pix('whoosh-cinematic'), .3)
for k, ch in enumerate([('D2', 'D3', 'F3', 'A3'), ('Bb1', 'Bb2', 'D3', 'F3'), ('G1', 'G2', 'Bb2', 'D3'), ('A1', 'A2', 'C#3', 'E3')] * 2):
    t = tk + k * 1.35
    if t > SH['prahlad']['start'] - .6: break
    for j, p in enumerate(ch): nt(t, 'tuba' if j == 0 else ('trombone' if j < 3 else 'horn'), p, 1.4, .45 + .04 * (k % 4 == 0), (-.2, 0, .2, 0)[j], .36)
    hit(t, 'timpani', .4, .38); hit(t + .675, 'timpani', .25, .3)
    for q in range(4): hit(t + q * .3375, 'frame_drum', .3 if q else .45, .28, .2)
hit(B['bow'], 'gong2', .5, .45); put(fx, B['bow'], pix('impact-bass-1'), .3)
for k in range(4): put(fx, B['bow'] + .1 + k * .12, thump(.4, 60), .35, (-.4, -.2, .2, .4)[k])
# ───────── PRAHLAD (20.4 – 24.3): devotional — bansuri over tanpura, harp, soft strings in D major
tp = SH['prahlad']['start']; tanpura(tp, SH['ask']['start'] + .6, .9)
for i, p in enumerate(['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5']): nt(tp + .1 + i * .06, 'harp', p, 2.4, .42, -.3 + i * .1, .4)
for p in ('D3', 'A3', 'F#4'): nt(tp + .1, 'violins' if p > 'D4' else 'cellos', p, 3.9, .3, 0, .26)
phrase(tp + .5, [('A4', .7), ('B4', .35), ('D5', .8), ('B4', .35), ('A4', .6), ('F#4', 1.1)], v=.48, g=.6)
put(fx, tp + .1, pix('sparkle'), .25); nt(tp + .2, 'tubular_bells', 'D5', 2.4, .3, .2, .25)
# ───────── ASK + ANSWER (24.3 – 36.2): slowly growing suspense — pizzicato ostinato that quickens, rising tremolo, heartbeats
ta, tb = SH['ask']['start'], SH['strike']['start']; t = ta; i = 0
while t < tb:
    step = lerp(.45, .25, (t - ta) / (tb - ta)); nt(t, 'cellos_pizz', ['D3', 'A2', 'D3', 'Eb3'][i % 4], .35, .45 + .15 * (t - ta) / (tb - ta), -.1, .38)
    if i % 4 == 0: hit(t, 'timpani', .25 + .2 * (t - ta) / (tb - ta), .35)
    t += step; i += 1
for k, p in enumerate(['D4', 'Eb4', 'E4', 'F4', 'F#4', 'G4']): nt(ta + k * 2.0, 'violins_trem', p, 2.1, .22 + .03 * k, .2, .22)
hit(B['point'], 'timpani', .55, .42); nt(B['point'], 'trombone', 'Eb3', 1.2, .55, 0, .35); nt(B['point'], 'trombone', 'A2', 1.2, .55, 0, .35)
t9 = LN['n9']['start']
phrase(t9 + .05, [('F#5', .4), ('A5', .5), ('D6', .9)], inst='flute', v=.45, g=.45, pan=.2)
for k in range(6): heart(SH['answer']['start'] + .3 + k * .65, .35 + .05 * k)
# ───────── STRIKE + EMERGE (36.2 – 45.6): a timpani roll and riser into the blow; the pillar cracks; a ROAR and a divine burst
ts, tbu = B['strike'], B['burst']
put(fx, ts - 1.6, pix('riser')[-int(1.6 * SR):], .4)
for i in range(16): hit(ts - 1.6 + i * .1, 'timpani', .2 + .5 * i / 16, .42)
put(fx, ts, crack(.45, 900, 1.3)); put(fx, ts, pix('impact-bass-2'), .5); hit(ts, 'crash', .4, .3, .3); hit(ts, 'gran_cassa', .6, .5)
put(fx, ts + .4, rumble(tbu - ts - .3, .2), 1.0)
for i in range(int((tbu - ts - .3) / .12)): put(fx, ts + .35 + i * .12, crack(.12, 2500, .12 + .03 * i), 1.0, ((-1) ** i) * .3)
put(fx, tbu, pix('impact-bass-1'), .7); put(fx, tbu, crack(.7, 400, 1.6)); hit(tbu, 'gong2', .75, .55); hit(tbu, 'crash', .6, .4, -.3); hit(tbu, 'gran_cassa', .8, .55)
put(fx, tbu + .1, roar(2.8), .9, 0); put(fx, tbu + .05, pix('whoosh-cinematic'), .35)
for k in range(14): put(fx, tbu + .2 + k * .09, lp(noise(.08), 900) * np.exp(-t_(.08) * 40) * .6, 1.0, ((-1) ** k) * .5)   # stones falling
te = tbu + 1.6
for p, pan in (('D2', 0), ('A2', 0), ('D3', -.3), ('F#3', .3), ('A3', 0), ('D4', 0)): nt(te, 'tuba' if p < 'D3' else 'horn', p, 3.8, .6, pan, .44)
for p, pan in (('D4', -.3), ('F#4', .3), ('A4', 0), ('D5', .1), ('F#5', -.1)): nt(te, 'violins', p, 4.0, .55, pan, .42)
for i in range(10): nt(te + .2 + i * .3, 'glockenspiel', ['D5', 'F#5', 'A5', 'D6'][i % 4], 1.0, .38, (-.3, .3)[i % 2], .3)
for i in range(int((SH['protect']['start'] - te) / .3)): hit(te + i * .3, 'toms' if i % 2 else 'timpani', .35, .3, (-.2, .2)[i % 2])
# ───────── PROTECT (45.6 – 50.7): the lion stands guard; the crown falls with a clang; darkness dissolves into light
tpr, tf = SH['protect']['start'], B['fall']
hit(tpr, 'gong', .4, .4); put(fx, tpr + .3, growl(1.2), .7, -.2)
for k, ch in enumerate([('D3', 'F3', 'A3'), ('Bb2', 'D3', 'F3'), ('A2', 'C#3', 'E3')]):
    for j, p in enumerate(ch): nt(tpr + k * .8, 'trombone' if j == 0 else 'horn', p, .9, .5, (-.2, 0, .2)[j], .36)
put(fx, tf, crack(.3, 3000, .6), 1.0, -.3); nt(tf, 'tubular_bells', 'D5', 1.2, .5, -.3, .4); nt(tf + .25, 'tubular_bells', 'A4', 1.0, .4, -.3, .3); nt(tf + .45, 'glockenspiel', 'D6', .6, .4, -.3, .3)
put(fx, tf + .6, pix('sparkle'), .5, -.2); put(fx, tf + .7, pix('chime'), .35)
for i, p in enumerate(['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5', 'D6']): nt(tf + .7 + i * .08, 'harp', p, 2.2, .5, -.3 + i * .1, .45)
for p in ('D3', 'A3', 'D4', 'F#4'): nt(tf + .7, 'violins' if p > 'D4' else 'cellos', p, 2.6, .4, 0, .32)
# ───────── LESSON + JAI + END (50.7 – 69): calm temple bells, tanpura, a devotional flute, soft frame drum
tl = SH['lesson']['start']
tanpura(tl + .2, DUR, 1.0); put(mus, tl, drone(73.42, DUR - tl, .028))
hit(tl, 'nepal_bells', .5, .45, .25); nt(tl + .1, 'tubular_bells', 'D4', 3, .4, -.25, .35)
phrase(tl + .9, [('A4', .8), ('B4', .4), ('D5', .8), ('E5', .4), ('F#5', 1.0), ('E5', .5), ('D5', .5), ('B4', .5), ('A4', 1.3), (None, .3),
  ('B4', .5), ('D5', .5), ('E5', .5), ('D5', .5), ('B4', .7), ('A4', .7), ('F#4', 1.2), (None, .3),
  ('A4', .5), ('B4', .5), ('A4', .5), ('F#4', .5), ('E4', .7), ('F#4', .7), ('D4', 1.6), (None, .4),
  ('F#4', .6), ('A4', .6), ('B4', .6), ('D5', .9), ('B4', .6), ('A4', 1.0), ('F#4', .8), ('E4', .8), ('D4', 2.6)], v=.48, g=.6)
bar = 1.45; nb = int((DUR - 2 - (tl + .9)) / bar)
for b2 in range(nb):
    t = tl + .9 + b2 * bar
    for off, v in ((0, .5), (.72, .32), (1.09, .28)): hit(t + off, 'frame_drum', v, .3, (-.15, .15)[int(off * 10) % 2])
for k in range(5): hit(tl + 2.9 * k + 1.5, 'nepal_bells', .35, .3, (-.3, .3)[k % 2])
tj = B['jai']; hit(tj, 'nepal_bells', .6, .5, .2); nt(tj, 'tubular_bells', 'D4', 3, .5, -.2, .45); nt(tj + .05, 'tubular_bells', 'A4', 3, .4, .2, .35); put(fx, tj, pix('chime'), .35)
for p in ('D3', 'A3', 'F#4', 'A4'): nt(tj, 'horn' if p < 'F4' else 'violins', p, 2.6, .42, 0, .32)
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
