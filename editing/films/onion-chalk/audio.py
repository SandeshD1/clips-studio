"""Sound for "Why Onions Make You Cry" -> mix.wav (48 kHz stereo, exactly DUR seconds).
Run from the library root (build.sh does it): node core/render/events.mjs <film>; $LIB/.venv/bin/python <film>/audio.py
Voice (Kokoro af_heart) loudest. Chalk: real recordings cut into grains (foley/lib), one grain chain per stroke.
Score (treatment §6, 84 bpm): silent hook; one marimba note on "GAS"; a plucked nylon-guitar figure with pizzicato bass
from the panel slide; a marimba note born from the gas; one pluck a bar under the eye; silence for the verdict beat;
a two-note plucked resolution with marimba under the fix and the wide shot."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '../../..'))
sys.path.insert(0, LIB)
import numpy as np, soundfile as sf, soxr
from core.audio import sampler as S, pluck as P
from core.audio.sfx import SR, add, whoosh, noise, bp, hp, lp, t_, brown, thump

S.seed(5)
rng = np.random.default_rng(3)
EV = json.load(open(os.path.join(HERE, 'events.json')))
DUR = EV['dur']; ev = EV['ev']; N = int(round(DUR * SR))
first = lambda k: next(e for e in ev if e['type'] == k)
alle = lambda k: [e for e in ev if e['type'] == k]
vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
vlen = json.load(open(os.path.join(HERE, 'vo', 'dur.json')))
voice, fx, mus = (np.zeros((N, 2), np.float32) for _ in range(3))

def fade(x, a=.004, b=.03):
    n = len(x); a, b = min(int(a * SR), n // 2), min(int(b * SR), n // 2)
    x = x.copy(); x[:a] *= np.linspace(0, 1, a); x[n - b:] *= np.linspace(1, 0, b); return x

# ---------------------------------------------------------------- voice
for vid, t in vo.items():
    x, sr = sf.read(os.path.join(HERE, 'vo', vid + '.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR); x = hp(x, 90).astype(np.float32)
    x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * .085
    add(voice, x, t, 1.0, 0)
vpres = np.abs(voice[:, 0]); k = int(.25 * SR)
vpres = np.convolve(vpres, np.ones(k) / k, 'same'); vpres = np.clip(vpres / (vpres.max() + 1e-9) * 3, 0, 1)

# ---------------------------------------------------------------- chalk
IDX = json.load(open(os.path.join(HERE, 'foley/lib/index.json')))
strokes = [g for g in IDX if g['kind'] == 'stroke']
taps = [g for g in IDX if g['kind'] == 'tap'] or strokes
cache = {}
def grain(g):
    if g['file'] not in cache:
        x, sr = sf.read(os.path.join(HERE, 'foley/lib', g['file']), dtype='float32')
        if x.ndim > 1: x = x.mean(1)
        if sr != SR: x = soxr.resample(x, sr, SR)
        cache[g['file']] = x / (np.abs(x).max() + 1e-9)
    return cache[g['file']]
def chalk(d, v, orange=False):
    out = np.zeros(int((d + .06) * SR), np.float32); pos = 0
    while pos < len(out) - int(.03 * SR):
        g = grain(strokes[rng.integers(len(strokes))]); n = min(len(g), len(out) - pos)
        out[pos:pos + n] += fade(g[:n], .006, .02); pos += max(int(.6 * n), int(.04 * SR))
    env = np.ones(len(out)); a = int(.012 * SR); env[:a] = np.linspace(.3, 1, a); env[-int(.05 * SR):] *= np.linspace(1, 0, int(.05 * SR))
    out = out * env
    out = lp(out, 3800) if orange else hp(out, 500)          # the accent chalk is softer and duller
    return (out * v).astype(np.float32)
for e in alle('chalk'):
    if e['t'] < 0: continue
    d = max(.04, e['d']); size = min(1.0, e['len'] / 700)
    v = (.12 + .32 * size) * (1.25 if e['big'] else .8)
    add(fx, chalk(d, v, e['color'] == 'orange'), e['t'], 1.0, e['pan'])
    if d > .12 and rng.random() < .55:
        add(fx, fade(grain(taps[rng.integers(len(taps))]), .002, .03) * .35 * v, e['t'] - .005, 1.0, e['pan'])

# ---------------------------------------------------------------- room, panel, wipe, knife, tears, bell
room = lp(brown(DUR), 900) * .006; fx[:, 0] += room[:N]; fx[:, 1] += np.roll(room, 997)[:N]
e = first('slide'); d = e['d']                                  # the panel's low roll, ending on its stop
r = lp(brown(d + .3), 260) * .5; r *= np.sin(np.pi * np.clip(t_(d + .3) / (d + .3), 0, 1)) ** .7
tick = np.zeros_like(r); per = int(.045 * SR)
for i in range(0, len(tick) - 400, per): tick[i:i + 300] += np.exp(-np.arange(300) / 40) * .25 * (.5 + .5 * np.sin(np.pi * i / len(tick)))
add(fx, ((r + lp(tick, 1200)) * .7).astype(np.float32), e['t'] - .15, 1.0, .2)   # starts under the end of "It's a gas" (L-cut)
add(fx, thump(.8, 62) * .7, e['t'] + d, 1.0, .35)
e = first('wipe'); d = e['d']                                   # one soft felt pass
w = bp(noise(d + .1), 280, 2200) * .22; w *= np.sin(np.pi * np.clip(t_(d + .1) / (d + .1), 0, 1)) ** 1.2 * (1 + .35 * np.sin(2 * np.pi * 2.2 * t_(d + .1)))
add(fx, w.astype(np.float32), e['t'], 1.0, 0)
e = first('knife')                                              # the knife line: a fast, hard chalk slash
add(fx, chalk(e['d'], .55), e['t'], 1.0, -.1); add(fx, whoosh(.22, .9) * .18, e['t'] - .03, 1.0, -.1)
for e in alle('drop'):                                          # three tear drops: soft taps
    add(fx, fade(grain(taps[rng.integers(len(taps))]), .002, .03) * .22, e['t'], 1.0, .1)
e = first('bell'); d = 2.2                                      # a distant school bell over the wide shot
b = (np.sign(np.sin(2 * np.pi * 980 * t_(d))) * .3 + np.sin(2 * np.pi * 1960 * t_(d)) * .2) * (.6 + .4 * np.sin(2 * np.pi * 24 * t_(d)))
b = lp(bp(b, 600, 3000), 2000) * np.minimum(1, t_(d) / .05) * np.exp(-np.maximum(0, t_(d) - 1.7) / .15) * .05
add(fx, S.room(np.stack([b, b], 1).astype(np.float32), size=.7, mix=.6)[:, 0], e['t'], 1.0, .5)

# ---------------------------------------------------------------- score (84 bpm)
BEAT = 60 / 84
def pl(t, p, dur=2.5, v=.6, pan=0, g=1.0, inst='nylon_guitar'):
    if 0 <= t < DUR: add(mus, P.pluck(inst, p, dur, v), t, g, pan)
def nt(t, inst, p, dur, v, pan=0, g=1.0):
    if 0 <= t < DUR: add(mus, S.note(inst, p, dur, v), t, g, pan)
# "it's a GAS": one low marimba note
nt(first('tap')['t'], 'marimba', 'G3', 1.6, .5, 0, .7)
# from the slide: the plucked figure (two notes a beat) and pizzicato bass on bar downbeats, until the eye line
t0 = first('slide')['t'] + .3; t1 = vo['n7']
fig = ['G3', 'D4', 'B3', 'D4', 'A3', 'D4', 'C4', 'D4', 'B3', 'D4', 'G3', 'D4', 'A3', 'E4', 'C4', 'E4']
bass = ['G1', 'D2', 'E2', 'D2']
i = 0; t = t0
while t < t1:
    pl(t, fig[i % 16], 1.4, .5 if i % 2 else .62, -.2 + .4 * (i % 2), .7)
    if i % 8 == 0: nt(t, 'contrabass_pizz', bass[(i // 8) % 4], .7, .55, 0, .7)
    t += BEAT / 2; i += 1
nt(first('gas')['t'] + .1, 'marimba', 'D5', 1.8, .45, .25, .55)     # a note born from the gas
nt(first('mix')['t'], 'marimba', 'B4', 1.0, .35, -.2, .45)
# under the eye: one pluck a bar, then silence for the verdict beat
t = vo['n7']; tend = vo['n7'] + vlen['n7'] + .2
while t < tend: pl(t, 'G3', 2.6, .5, 0, .65); t += 4 * BEAT
# the fix: a two-note plucked resolution, marimba doubling the last chord under the wide shot
tf = vo['n8']
pl(tf + .1, 'D4', 3, .6, -.15, .75); pl(tf + .1 + BEAT, 'G4', 3.5, .62, .15, .75)
tw = first('bell')['t'] - .6
pl(tw, 'G3', 4, .6, -.2, .7); pl(tw + .02, 'B3', 4, .5, 0, .6); pl(tw + .04, 'D4', 4, .5, .2, .6)
nt(tw, 'marimba', 'G4', 2.8, .4, -.2, .5); nt(tw, 'marimba', 'B4', 2.8, .36, .2, .45); nt(tw, 'contrabass_pizz', 'G1', 1.5, .55, 0, .65)

mus = S.room(mus, size=.45, mix=.22)
duck = (1 - .85 * vpres)[:, None]                                 # about -16 dB under the voice, up in the pauses
mix = voice * 1.0 + fx * .9 + mus * .8 * duck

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
    n = int(look * SR); m = maximum_filter1d(np.abs(x).max(1), size=2 * n + 1)
    g = uniform_filter1d(np.minimum(1, ceil / np.maximum(m, 1e-9)), size=n); return x * g[:, None]
stems = {'voice': voice, 'chalk+fx': fx * .9, 'score': mus * .8 * duck}
raw = {k: lufs(v.astype(np.float64)) for k, v in stems.items()}
for _ in range(4):
    mix *= 10 ** ((-16 - lufs(mix)) / 20); mix = limit2(mix, .6)
over = soxr.resample(mix, SR, SR * 4); tp = 20 * np.log10(np.abs(over).max() + 1e-12)
if tp > -2.0: mix *= 10 ** ((-2.0 - tp) / 20)
mix = mix[:N].astype(np.float32)
if len(mix) < N: mix = np.pad(mix, ((0, N - len(mix)), (0, 0)))
sf.write(os.path.join(HERE, 'mix.wav'), mix, SR, subtype='PCM_24')
g0 = lufs(mix) - lufs((voice + fx * .9 + mus * .8 * duck).astype(np.float64))
print(f'mix.wav  {DUR:.2f} s  {lufs(mix):.1f} LUFS')
print('stems (relative, LUFS):', {k: round(v + g0, 1) for k, v in raw.items()})
print(S.credits(['marimba', 'contrabass_pizz']))
