#!/usr/bin/env python3
"""Score, foley and narration for "गजमुख" -> out/mix.wav (48 kHz stereo, film length, -14 LUFS).
Music, original, in D:
- Opening: a synthesised tanpura (Pa-Sa-Sa-Sa) with a low flute phrase in a Bhairav colour (flat second): mysterious.
- Birth: the flute sings a gentle Bhupali (major pentatonic) line over harp plucks; glockenspiel rises as the boy is laid in.
- Conflict: cello ostinato, frame drum and toms, timpani rolls and low brass that build to the flash. Then a hard silence with one bell.
- Grief: erhu over the drone, in Bhairav.
- The elephant head: tremolo strings rise, a hummed "Om" drone, gong + tubular bells as the colour returns.
- Ending: an aarti groove (tambourine as manjira, frame drum as dholak, temple bells), flute melody; a conch-like horn on "मोरया".
Foley: palette-knife scrapes on every paint-over, wind on Kailash, lamp, staff, thunder, petals.
Samples: CC0 (VS Chamber Orchestra: Community Edition; Versilian Community Sample Library; FreePats). Run: LIB=~/lemo-opuscar ~/lemo-opuscar/.venv/bin/python mix.py"""
import os, sys, json
LIB = os.environ.get('LIB') or os.path.expanduser('~/lemo-opuscar'); sys.path.insert(0, LIB)
import numpy as np, soundfile as sf, soxr
from core.audio import sampler as S
from core.audio.sfx import SR, add, whoosh, noise, bp, hp, lp, t_, compress, brown, thump, rumble
HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, 'timeline.json'))); T = TL['T']; L = TL['L']; DUR = TL['DUR']; N = int(round(DUR * SR))
S.seed(11); rng = np.random.default_rng(5)
voice, fx, mus, amb = (np.zeros((N, 2), np.float32) for _ in range(4))
def load(p):
    x, sr = sf.read(p, dtype='float32'); x = x.mean(1) if x.ndim > 1 else x
    return soxr.resample(x, sr, SR) if sr != SR else x
def put(buf, t, x, g=1.0, pan=0.0):
    if 0 <= t < DUR: add(buf, np.asarray(x, np.float32)[:max(0, int((DUR - t) * SR) - 1)], t, g, pan)
def nt(t, inst, p, d, v, pan=0, g=1.0):
    if 0 <= t < DUR: put(mus, t, S.note(inst, p, d, v), g, pan)
def hit(t, inst, v, g=1.0, pan=0, buf=None):
    if 0 <= t < DUR: put(mus if buf is None else buf, t, S.hit(inst, None, v), g, pan)
def env(d, a=.3, r=.5):
    tt = t_(d); return np.minimum(1, tt / max(a, 1e-3)) * np.minimum(1, np.maximum(0, d - tt) / max(r, 1e-3))
hz = S.hz

# ───────── narration (pratham)
for k, l in L.items():
    x = hp(load(os.path.join(HERE, 'vo', k + '.wav')), 70); x = compress(x / (np.abs(x).max() + 1e-9) * .9, .3, 3.0)
    put(voice, l['t'], x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * .1)
vp = np.zeros(N, np.float32)
for l in L.values(): vp[int((l['t'] - .15) * SR):int((l['t'] + l['d'] + .25) * SR)] = 1
from scipy.ndimage import uniform_filter1d; vp = uniform_filter1d(vp, int(.3 * SR))

# ───────── synth voices
def tanpura(f, d=4.0, v=.12):                # plucked string with a jawari buzz: Karplus-Strong + a bright, slowly blooming overtone band
    n = int(d * SR); p = int(SR / f); buf = rng.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]; buf[i % p] = .4985 * (buf[i % p] + buf[(i + 1) % p])
    tt = t_(d)[:n]; buzz = bp(out, f * 6, f * 22) * (np.sin(np.pi * np.minimum(1, tt / 1.6)) * .9)
    return (out * .6 + buzz * 1.4) * v
TP = {f: tanpura(f) for f in (hz('A2'), hz('D3'), hz('D2'))}
def drone(t0, t1, g=1.0):                    # Pa Sa Sa Sa, one cycle every 2.4 s
    t, i = t0, 0
    while t < t1 - .2:
        f = (hz('A2'), hz('D3'), hz('D3'), hz('D2'))[i % 4]; x = TP[f][:int(min(4.0, t1 - t + .8) * SR)]
        x = x * np.minimum(1, np.maximum(0, (len(x) / SR - t_(len(x) / SR)) / .8))
        put(mus, t, x, g, (-.25, .2, .25, -.1)[i % 4]); t += .6; i += 1
def om(d, f=hz('D2'), v=.05):                # a hummed "Om": harmonic series through an O formant, closing to M
    tt = t_(d); x = sum(np.sin(2 * np.pi * f * h * tt + h) / h ** .8 for h in range(1, 14)) * (1 + .01 * np.sin(2 * np.pi * 5 * tt))
    o = bp(x, 380, 900) * 1.2 + lp(x, 300); m = lp(x, 260) * 1.6
    k2 = np.clip((tt - d * .55) / (d * .2), 0, 1); return (o * (1 - k2) + m * k2) * env(d, .8, 1.2) * v
def scrape(v=1.0):                           # palette knife dragged across wet paint
    d = .42; tt = t_(d); x = bp(noise(d), 900, 5200) * (.5 + .5 * np.abs(np.sin(2 * np.pi * 23 * tt))) * env(d, .05, .2)
    return x * .1 * v + lp(noise(d), 300) * env(d, .05, .2) * .05 * v

# ───────── score
K, CHB, DR, AR, TW, AN, FL, FA, GR, RS, GJ, CO, PE, EN = (T[k] for k in ('cutKailash', 'cutChamber', 'cutDoor', 'cutArrive', 'cutTwo', 'cutAnger', 'flash', 'cutFallen', 'cutGrief', 'cutResolve', 'cutGaj', 'colour', 'petals', 'cutEnd'))
# opening: drone + a low flute phrase with the flat second (mysterious)
drone(.1, AR + .5, .9)
hit(.5, 'nepal_bells', .45, .5, .2)
for (o, p, d) in [(1.2, 'D4', 1.0), (2.2, 'Eb4', .6), (2.8, 'D4', 1.2), (4.6, 'F#4', .7), (5.3, 'G4', .5), (5.8, 'Eb4', .8), (6.6, 'D4', 1.6)]: nt(o, 'flute', p, d, .32, .15, .5)
nt(K - .1, 'gong', 'D2', 4, .3, 0, .25); hit(K + .1, 'hand_chimes', .4, .3, .3)
for i, p in enumerate(('D3', 'A3', 'D4')): nt(K + i * .3, 'cellos', p, 4.5 - i * .3, .3, -.2 + i * .2, .25)
# birth: bansuri over harp, Bhupali (D E F# A B)
BEAT = 60 / 72
for i in range(int((AR - CHB) / BEAT)):
    t = CHB + .2 + i * BEAT; c = (('D3', 'A3'), ('B2', 'F#3'), ('G2', 'D3'), ('A2', 'E3'))[(i // 4) % 4]
    nt(t, 'harp', c[i % 2], 1.6, .32, -.25, .35)
    if i % 2: nt(t + BEAT / 2, 'harp', ('F#4', 'A4', 'B4', 'E4')[(i // 2) % 4], 1.2, .25, .25, .22)
MEL = [(0, 'A4', 1), (1, 'B4', .5), (1.5, 'A4', .5), (2, 'F#4', 1.5), (4, 'E4', .5), (4.5, 'F#4', .5), (5, 'A4', 1), (6, 'F#4', .5), (6.5, 'E4', .5), (7, 'D4', 2),
       (10, 'F#4', .5), (10.5, 'A4', .5), (11, 'B4', 1), (12, 'D5', 1.5), (14, 'B4', .5), (14.5, 'A4', .5), (15, 'F#4', 1), (16, 'E4', .5), (16.5, 'F#4', .5), (17, 'D4', 2.5)]
for (o, p, d) in MEL: nt(CHB + .9 + o * BEAT, 'flute', p, d * BEAT * 1.05, .36, .1, .62)
for i, p in enumerate(('D5', 'F#5', 'A5', 'B5', 'D6', 'F#6', 'A6')): nt(T['form'] + i * .22, 'glockenspiel', p, 1.4, .3, -.3 + i * .1, .22)
hit(T['prana'], 'nepal_bells', .55, .6, 0)
for i, p in enumerate(('D4', 'E4', 'F#4', 'A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6')): nt(T['prana'] - .35 + i * .035, 'harp', p, 1.5, .3, -.3 + i * .06, .3)
# conflict: ostinato + drums, building to the flash
B2 = 60 / 96
nt(AR + .05, 'gong', 'D2', 4, .4, 0, .3)
n = int((FL - AR) / (B2 / 2)) + 1
for i in range(n):
    t = AR + .3 + i * B2 / 2; k2 = (t - AR) / (FL - AR)
    if t >= FL: break
    nt(t, 'cellos_spic', ('D2', 'D2', 'Eb2', 'D2', 'D2', 'D2', 'C2', 'Eb2')[i % 8], B2 * .45, .45 + .35 * k2, -.15, .35 + .3 * k2)
    if i % 2 == 0: hit(t, 'frame_drum', .5 + .4 * k2, .4 + .3 * k2, .1)
    if t > TW and i % 4 == 3: hit(t, 'toms', .5 + .3 * k2, .35 + .3 * k2, -.2)
    if t > AN and i % 8 == 0: hit(t, 'gran_cassa', .7, .5, 0)
for t0 in (TW, AN):
    for i, p in enumerate(('D2', 'A2', 'D3')): nt(t0 + .1, ('trombone', 'horn', 'horn')[i], p, 3.5, .45, -.2 + i * .2, .22)
for i in range(int((FL - AN + 1.2) / .07)):                                   # timpani roll, crescendo into the flash
    t = AN + 1.0 + i * .07
    if t < FL - .05: nt(t, 'timpani', 'D2', .3, .2 + .7 * (t - AN) / (FL - AN), 0, .22)
for i, p in enumerate(('D3', 'Eb3', 'D4', 'Eb4')): nt(FL - 1.4, 'violins_trem' if i > 1 else 'cellos', p, 1.45, .6, -.3 + i * .2, .28)
hit(FL, 'gran_cassa', .95, .9); hit(FL, 'crash', .9, .5, .2); nt(FL, 'gong', 'D2', 2.5, .8, 0, .45)
# hard silence: everything stops at the cut; one distant bell
cut = int((FA + .35) * SR); mus[cut:int(GR * SR)] *= 0
put(mus, FA + 1.0, S.hit('nepal_bells', None, .3), .35, -.3)
# grief: drone + erhu in Bhairav
drone(GR + .1, GJ + .3, .7)
for (o, p, d) in [(.6, 'A4', 1.2), (1.9, 'Bb4', .6), (2.5, 'A4', .8), (3.4, 'G4', .6), (4.0, 'F#4', 1.4), (5.6, 'Eb4', .8), (6.5, 'D4', 2.2)]: nt(GR + o, 'erhu', p, d, .4, .15, .45)
for i, p in enumerate(('D3', 'A3', 'F#4')): nt(RS + .1, 'cellos', p, GJ - RS + .4, .3, -.2 + i * .2, .22)
for (o, p, d) in [(.4, 'D4', 1.0), (1.5, 'F#4', .8), (2.4, 'A4', 1.6)]: nt(RS + o, 'erhu', p, d, .38, .15, .38)
# the elephant head: rising tremolo, Om, gong + bells at the colour
for i, p in enumerate(('D3', 'A3', 'D4', 'F#4')): nt(GJ, 'violins_trem', p, CO - GJ + .2, .35 + i * .05, -.3 + i * .2, .2)
put(mus, GJ - .2, om(CO - GJ + 4.5), 1.0)
nt(CO, 'gong', 'D2', 5, .7, 0, .45); hit(CO, 'sus_cymbal', .6, .3, .2)
for i, p in enumerate(('D4', 'A4', 'D5', 'F#5')): nt(CO + .05 + i * .32, 'tubular_bells', p, 3.5, .55, -.3 + i * .2, .3)
for i, p in enumerate(('D3', 'F#3', 'A3', 'D4', 'F#4', 'A4', 'D5', 'F#5', 'A5', 'D6')): nt(CO - .3 + i * .03, 'harp', p, 2.0, .38, -.3 + i * .06, .32)
for i, p in enumerate(('D3', 'A3', 'D4', 'F#4', 'A4')): nt(CO + .1, 'organ_soft', p, PE - CO + .6, .35, -.2 + i * .1, .1)
for i, p in enumerate(('D2', 'D3', 'A3', 'F#4')): nt(CO + .1, 'cellos' if i < 2 else 'violins', p, PE - CO + .8, .4, -.2 + i * .15, .2)
# aarti: keherwa groove at 100 bpm, manjira (tambourine), dholak (frame drum), temple bells, flute melody
A = 60 / 100; t0 = PE - .4
AMEL = [(0, 'D5', 1), (1, 'E5', .5), (1.5, 'F#5', .5), (2, 'A5', 1), (3, 'F#5', 1), (4, 'E5', .5), (4.5, 'D5', .5), (5, 'E5', 1), (6, 'D5', 2),
        (8, 'A4', 1), (9, 'B4', .5), (9.5, 'D5', .5), (10, 'E5', 1), (11, 'F#5', 1), (12, 'E5', .5), (12.5, 'D5', .5), (13, 'B4', 1), (14, 'D5', 2)]
i = 0
while t0 + i * A < DUR - 2.2:
    t = t0 + i * A
    hit(t, 'tambourine', .45 if i % 2 == 0 else .3, .22, .3); hit(t + A / 2, 'tambourine', .25, .16, .3)
    if i % 8 in (0, 3, 6): hit(t, 'frame_drum', .6, .45, -.1)
    if i % 8 in (2, 5): hit(t, 'frame_drum', .4, .3, -.1)
    if i % 4 == 0: nt(t, 'tubular_bells', 'D5', 2.0, .35, .35, .14)
    if i % 2 == 0: nt(t, 'harp', ('D3', 'A3', 'B2', 'F#3', 'G2', 'D3', 'A2', 'E3')[(i // 2) % 8], 1.4, .3, -.25, .3)
    i += 1
for rep in range(3):
    for (o, p, d) in AMEL:
        t = t0 + (rep * 16 + o) * A + .02
        if t < EN + .1: nt(t, 'flute', p, d * A * 1.02, .38, .12, .55)
# "गणपति बप्पा मोरया!": conch-like horn, gong, bells; the last chord rings out
m = L['n14']['t']
nt(m + .55, 'horn', 'D4', 2.6, .7, 0, .32); nt(m + .55, 'trombone', 'D3', 2.6, .6, 0, .2)
nt(m + .8, 'gong', 'D2', 4.5, .65, 0, .4); hit(m + .8, 'crash', .5, .25, .2)
for i, p in enumerate(('D3', 'A3', 'D4', 'F#4', 'A4', 'D5')): nt(m + .8 + i * .03, 'organ_soft' if i < 3 else 'tubular_bells', p, DUR - m - 1.0, .45, -.25 + i * .1, .18)

# ───────── ambience and foley
put(amb, 0, lp(brown(K), 260) * env(K, .5, .4) * .04)
put(amb, K, bp(noise(CHB - K + .3), 200, 1400) * (1 + .5 * np.sin(2 * np.pi * .3 * t_(CHB - K + .3))) * env(CHB - K + .3, .6, .5) * .03, 1.0)   # wind on Kailash
put(amb, CHB, lp(brown(AR - CHB), 300) * env(AR - CHB, .5, .5) * .035)
for i in range(int((DR - CHB) * 3)): put(fx, CHB + .3 + i / 3 + rng.uniform(0, .2), bp(noise(.02), 2000, 7000) * np.exp(-t_(.02) * 200) * .05, 1.0, -.4)   # lamp crackle
put(amb, AR, lp(brown(FA - AR), 200) * env(FA - AR, .5, .2) * .05)
put(amb, GR, lp(brown(GJ - GR), 220) * env(GJ - GR, .8, .5) * .035)
put(amb, GJ, lp(brown(DUR - GJ), 260) * env(DUR - GJ, .5, 1.5) * .03)
for t in (K, CHB, DR, AN, GR, RS, GJ): put(fx, t - .05, scrape(1.0), 1.0, rng.uniform(-.3, .3))      # every paint-over
put(fx, 0, scrape(.7)); put(fx, T['title'] + .1, scrape(.6), 1.0, -.2); put(fx, T['title'] + .7, scrape(.6), 1.0, .2)
put(fx, EN + .05, scrape(.7)); put(fx, EN + .35, scrape(.8), 1.0, -.2); put(fx, EN + .8, scrape(.8), 1.0, .2)
for i in range(10): put(fx, T['form'] + i * .15, bp(noise(.08), 600, 3000) * env(.08, .01, .06) * .07, 1.0, .2)   # wet dabs of paste
put(fx, T['shivaIn'] - .4, whoosh(1.4, .9), .6, -.3); put(fx, T['shivaIn'], scrape(1.2), 1.0, -.3)
put(fx, T['shake'] + 1.15, thump(.9, 90), .7, .1)                                                           # the staff planted
put(fx, AN + .3, rumble(2.5, .8), .8); put(fx, FL - 1.2, rumble(1.4, 1.0), .9)
rev = bp(noise(1.2), 300, 6000) * np.linspace(0, 1, int(1.2 * SR)) ** 3 * .25; put(fx, FL - 1.2, rev)           # reverse swell into the flash
put(fx, FL, thump(1.0, 50), 1.0); put(fx, FL, bp(noise(1.5), 200, 9000) * np.exp(-t_(1.5) * 3) * .3)
fx[int((FA + .35) * SR):int(GR * SR)] *= 0; amb[int((FA + .35) * SR):int(GR * SR)] *= 0                      # the hard silence
for i in range(26): put(fx, PE + i * .45 + rng.uniform(0, .3), S.note('glockenspiel', ('D6', 'F#6', 'A6', 'B6', 'E6')[i % 5], .6, .15), .08, rng.uniform(-.5, .5))

# ───────── mix
mus = S.room(mus, size=.6, mix=.28)
mus[int((FA + .35) * SR):int((FA + .9) * SR)] *= np.linspace(1, 0, int((FA + .9) * SR) - int((FA + .35) * SR))[:, None]
duck = (1 - .6 * vp)[:, None]
fade = np.ones((N, 1), np.float32); m2 = int(1.2 * SR); fade[-m2:, 0] = np.linspace(1, 0, m2)
GM, GF, GA = 2.6, .9, 2.2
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
print(S.credits(['flute', 'harp', 'glockenspiel', 'nepal_bells', 'gong', 'hand_chimes', 'cellos', 'cellos_spic', 'frame_drum', 'toms', 'gran_cassa', 'trombone', 'horn', 'timpani', 'violins_trem', 'violins', 'crash', 'erhu', 'sus_cymbal', 'tubular_bells', 'organ_soft', 'tambourine']))
