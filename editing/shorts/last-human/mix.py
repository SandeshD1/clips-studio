#!/usr/bin/env python3
"""Soundtrack for "The Last Human on Earth" -> assets/mix.wav (48 kHz stereo, film length, -14 LUFS).
Voices: voice/fx/<id>.wav (Kokoro en, processed per character). Score: synthesised dark drone + pulse (numpy), with
CC0 sampled brass, timpani and low strings (Lemo-Opuscar sampler) on the big moments; silence on the blackout, then a
deep cosmic boom. Effects: HyperFrames' bundled Pixabay set (glitch, whoosh, impacts, riser, sparkle) plus synthesis.
Run: LIB=~/lemo-opuscar $LIB/.venv/bin/python mix.py"""
import os, sys, json
LIB = os.environ.get('LIB') or os.path.expanduser('~/lemo-opuscar'); sys.path.insert(0, LIB)
import numpy as np, soundfile as sf, soxr
from core.audio import sampler as S
from core.audio.sfx import SR, add, whoosh, noise, bp, hp, lp, t_, thump, ding, brown
HERE = os.path.dirname(os.path.abspath(__file__))
PIX = os.path.expanduser('~/.claude/skills/media-use/audio/assets/sfx')
TL = json.load(open(os.path.join(HERE, 'timeline.json'))); B = TL['beats']; DUR = TL['dur']; N = int(round(DUR * SR))
LN = {l['id']: l for l in TL['lines']}; SC = {s['id']: s for s in TL['scenes']}
S.seed(9); rng = np.random.default_rng(5)
voice, fx, mus = (np.zeros((N, 2), np.float32) for _ in range(3))
def load(p):
    x, sr = sf.read(p, dtype='float32'); x = x.mean(1) if x.ndim > 1 else x
    return soxr.resample(x, sr, SR) if sr != SR else x
def put(buf, t, x, g=1.0, pan=0.0):
    if 0 <= t < DUR: add(buf, np.asarray(x, np.float32), t, g, pan)
pix = lambda n: load(os.path.join(PIX, n + '.mp3'))

# ───────── voices
LEVEL = {'narrator': .1, 'alex': .09, 'ai': .095}
for l in TL['lines']:
    x = hp(load(os.path.join(HERE, 'voice/fx', l['id'] + '.wav')), 70); x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * LEVEL[l['who']]
    put(voice, l['start'], x, 1.0, {'ai': .1, 'alex': -.1}.get(l['who'], 0))
vp = np.abs(voice[:, 0]); k = int(.25 * SR); vp = np.convolve(vp, np.ones(k) / k, 'same'); vp = np.clip(vp / (vp.max() + 1e-9) * 3, 0, 1)

# ───────── synth helpers
def saw(f, d):
    ph = np.cumsum(np.full(int(round(d * SR)), f) / SR); return 2 * (ph % 1) - 1
def drone(t0, t1, notes, bright=600, g=.12):
    d = t1 - t0; out = np.zeros(int(round(d * SR)))
    for n in notes:
        f = 440 * 2 ** ((n - 69) / 12)
        for det in (-.12, 0, .1): out += saw(f * 2 ** (det / 12), d)[:len(out)]
    out = lp(out, bright) / (len(notes) * 3); env = np.minimum(1, t_(d) / 2.0) * np.minimum(1, (d - t_(d)) / 1.0)
    put(mus, t0, out * env * g, 1.0, 0); put(mus, t0 + .013, out * env * g * .8, 1.0, .5)
def pulse(t0, t1, f=55, bpm=120, g=.25):                                   # filtered sub pulse in eighths
    bt = 60 / bpm / 2; t = t0
    while t < t1:
        d = bt * .9; x = np.sin(2 * np.pi * f * t_(d)) * np.exp(-t_(d) * 9) + lp(saw(f * 2, d), 900) * .25 * np.exp(-t_(d) * 14)
        put(mus, t, x * g); t += bt
def boom(d=4.0, f0=48, g=1.0):                                             # deep cosmic sound: falling sub + air
    tt = t_(d); f = f0 * (1 + .6 * np.exp(-tt * 1.5)); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 1.6)
    x += lp(noise(d), 300) * np.exp(-tt / 2.5) * .5; return x * g
def beep(f=1300, d=.12): return np.sin(2 * np.pi * f * t_(d)) * np.minimum(1, (d - t_(d)) / .02) * .35
def alarm(d=3.0):
    tt = t_(d); f = np.where((tt * 2.2) % 1 < .5, 680, 520); return np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .08
def nt(t, inst, p, d, v, pan=0, g=1.0):
    if 0 <= t < DUR: add(mus, S.note(inst, p, d, v), t, g, pan)

# ───────── score
drone(0, B['cut_lab'] + .4, [38, 45, 50], 700, .14)                        # the empty city: wide, cold
for i, n in enumerate([74, 77, 81]): nt(1.2 + i * 2.4, 'glass', 'D5' if i == 0 else 'F5' if i == 1 else 'A5', 3, .35, (i - 1) * .4, .5)
drone(B['cut_lab'], B['holo'], [38, 41], 380, .1)                          # the lab: closer, darker
pulse(B['holo'], B['redsky'], 55, 110, .2)                                 # tension from the hologram
drone(B['holo'], B['redsky'], [38, 44], 600, .1)
drone(B['redsky'], B['redsky_end'] + .3, [37, 44, 49], 1400, .18)          # the red sky: rising, brighter
for i in range(4): nt(B['redsky'] + i * .82, 'timpani', 'D2', 1.2, .8, 0, .7)
nt(B['redsky'], 'horn', 'D3', 3.2, .7, 0, .45); nt(B['redsky'], 'trombone', 'A2', 3.2, .7, 0, .45)
drone(B['redsky_end'], B['hatch'], [38, 45], 500, .1); pulse(B['redsky_end'], B['hatch'], 55, 120, .16)
for p in ('D2', 'A2', 'D3', 'F3'): nt(B['core_up'], 'horn' if p > 'D2' else 'tuba', p, 3, .75, 0, .4)   # the core: a held brass chord
nt(B['core_up'], 'timpani', 'D2', 2, .9, 0, .7)
drone(B['core_up'], B['count30'], [38, 45, 53], 900, .12)
pulse(B['count30'], B['touch'], 55, 150, .28); drone(B['count30'], B['touch'], [38, 44, 50], 1600, .15)   # 30 seconds: urgent
put(fx, B['count30'], np.concatenate([np.concatenate([beep(1500, .08), np.zeros(int(.92 * SR))]) for _ in range(3)]), .6)
for p in ('D3', 'A3', 'D4', 'F#4'): nt(B['space'], 'horn', p, 3, .8, 0, .45)                        # the shield: triumph
nt(B['space'], 'timpani', 'D2', 2, 1, 0, .8); nt(B['space'], 'crash', 'C4', 3, .6, .2, .4); nt(B['space'] + .5, 'trumpet', 'A4', 2.2, .7, 0, .4)
drone(B['red'], B['black'], [37, 38, 44], 500, .16)                        # the red alert: dissonant
pulse(B['red'], LN['i8']['start'], 52, 100, .18)
put(mus, B['eye'], boom(4.5, 42, .9), 1.0, 0)                              # after the silence: the cosmic sound
drone(B['eye'] + .6, DUR - .2, [26, 33], 250, .12)

# ───────── effects
put(fx, .2, lp(brown(3.5), 500) * .2)                                      # city wind
for i in range(8): put(fx, .8 + i * 1.3, whoosh(.5, .6) * .25, 1.0, (-1) ** i * .6)               # flying cars passing
for i in range(10): put(fx, B['robot'] + .2 + i * .45, thump(.5, 110)[:int(.15 * SR)] * .25, 1.0, .4)  # robot steps
for g in (B['cut_lab'], B['redsky'], B['redsky_end'], B['space'], B['space_end'], B['red'], B['black']): put(fx, g - .15, pix('glitch-' + str(1 + int(g) % 3)), .55)
put(fx, B['wake'], lp(noise(.4), 2000) * np.exp(-t_(.4) * 8) * .3)
put(fx, B['screen_on'], np.sin(2 * np.pi * np.cumsum(np.linspace(80, 900, int(.6 * SR))) / SR) * .12)                   # screen powers on
put(fx, B['face_on'], pix('chime'), .35)
put(fx, B['jump'], whoosh(.3, .8) * .4)
put(fx, B['holo'], pix('sparkle'), .45); put(fx, B['holo'], bp(noise(4), 2000, 6000) * .03 * np.sin(np.pi * t_(4) / 4))
put(fx, B['count10'], beep(1200), .6)
put(fx, B['redsky'], alarm(3.3), 1.0); put(fx, B['redsky'], boom(2, 60, .5))
put(fx, B['hatch'], lp(noise(1.0), 700) * np.sin(np.pi * t_(1.0)) * .35); put(fx, B['hatch'] + .9, thump(1, 60) * .6)
put(fx, B['core_up'] - .3, pix('riser')[-int(1.4 * SR):], .4)
put(fx, B['dna'], pix('sparkle'), .3)
r = pix('riser'); put(fx, B['touch'] - 1.0, r[-int(1.2 * SR):], .6)
put(fx, B['surge'], pix('impact-bass-2'), 1.0); put(fx, B['surge'], pix('whoosh-cinematic')[int(2 * SR):int(4 * SR)], .5)
put(fx, B['shield'], bp(noise(1.2), 300, 3000) * np.exp(-t_(1.2) * 2) * .3)
def blast():
    x = lp(noise(.9), 1200) * np.exp(-t_(.9) * 4) * .6; th = thump(1, 50)[:len(x)]; x[:len(th)] += th * .5; return x
for d in (0, .3, .6, .84, 1.08, 1.2): put(fx, B['boom0'] + d * 1.2, blast(), 1.0, rng.uniform(-.6, .6))
put(fx, B['red'], pix('glitch-3'), .7)
for i in range(int((B['black'] - B['red']) / .8)): put(fx, B['red'] + .3 + i * .8, beep(880, .18), .5)   # warning beeps
put(fx, B['eye'] + .2, lp(noise(2.0), 150) * np.sin(np.pi * t_(2.0) / 2.0) * .5)
put(fx, B['tbc'], pix('impact-bass-1'), .4); put(fx, B['bigger'], pix('glitch-2'), .4)

# ───────── mix, with true silence on the blackout before "running away from something"
mus = S.room(mus, size=.7, mix=.3)
duck = (1 - .75 * vp)[:, None]
mix = voice + fx * .25 + mus * 1.0 * duck
a, b = int(B['black'] * SR), int((B['black'] + 1.35) * SR)
ramp = np.linspace(1, 0, int(.08 * SR)); mix[a:a + len(ramp)] *= ramp[:, None]; mix[a + len(ramp):b] = 0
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
g0 = lufs(mix) - lufs((voice + fx * .25 + mus * duck).astype(np.float64))
print(f'assets/mix.wav {DUR:.2f} s  {lufs(mix):.1f} LUFS')
print('stems:', {k: round(lufs(v.astype(np.float64)) + g0, 1) for k, v in {'voice': voice, 'fx': fx * .25, 'music': mus * duck}.items()})
print(S.credits(['glass', 'timpani', 'horn', 'trombone', 'tuba', 'crash', 'trumpet']))
