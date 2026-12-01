#!/usr/bin/env python3
"""The single source of truth: when every voice line plays and when every action beat happens.
Writes timeline.json (read by mix.py and build_captions.py) and assets/timeline.js (read by the animation).
Voice lengths come from voice/raw/dur.json. Run: python3 build_timeline.py"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'voice/raw/dur.json')))
L = {l['id']: l for l in json.load(open(os.path.join(HERE, 'lines.json')))}
V = {}                                   # line id -> start
def say(i, t): V[i] = round(t, 2); return round(t + D[i], 2)   # returns the end
B = {}                                   # action beats (absolute seconds)
S = {}                                   # scene starts

# ── S1 lazy life
S['s1'] = 0.0
B['title1'] = 2.8
e = say('n1', .5)
B['wake'] = 4.3; e = say('n2', 4.3)
B['clock10'] = 4.3; B['clock11'] = 6.9; B['toast'] = 7.0; B['work'] = 8.7; B['flop'] = 10.4
B['remote0'] = 11.3; B['remote1'] = 13.6                       # tries to reach the phone with a foot, gives up
e = say('a1', 14.0)
B['roll0'] = e - .3; B['roll1'] = B['roll0'] + 1.8            # rolls to the phone
# ── S2 trouble
S['s2'] = 18.0
B['nap'] = 18.0; e = say('n3', 18.3)
B['little_in'] = 20.4; e = say('l1', 21.0)
B['villain_in'] = 22.0; B['steps'] = [22.0, 22.6, 23.2, 23.8, 24.4, 25.0]
B['hide'] = 23.4; B['wakeup'] = 25.3
e = say('a2', 26.0)
# ── S3 the hero awakens
S['s3'] = e + .4
B['tiptoe0'] = S['s3'] + .2; e = say('n4', S['s3'] + .2)
B['lookback'] = V['n4'] + 2.6; B['crying'] = V['n4'] + 3.0; B['resolve'] = V['n4'] + 5.4
B['transform0'] = e + .1; B['transform1'] = B['transform0'] + 1.8
e = say('a3', B['transform1'] + .2)
B['villain_loom'] = e + .2; e = say('v1', e + .4)
e = say('a4', e + .35); B['shrug'] = V['a4'] + .9
# ── S4 the fight
S['s4'] = e + .45; t = S['s4']
B['roar'] = t + .2; B['punch1'] = t + 1.0; B['duck1'] = t + .9
B['punch2'] = t + 2.1; B['duck2'] = t + 2.0
B['bonk'] = t + 3.2                                              # Alex bonks the villain: the stick bends, nothing happens
B['windup'] = t + 4.6; B['backstep'] = t + 4.8; B['banana'] = t + 5.3; B['slip'] = t + 5.45; B['kick'] = t + 5.6
B['fly0'] = B['kick'] + .05; B['fly1'] = B['fly0'] + 1.6; B['twinkle'] = B['fly1']
B['land'] = B['slip'] + .9
e = say('v2', B['kick'] + .45)
B['dazed0'] = B['land']; e = say('a5', max(e + .4, B['twinkle'] + .3)); B['thumbs'] = V['a5'] + .3
# ── S5 the ending
S['s5'] = e + .5; t = S['s5']
B['hug'] = t + .2; e = say('l2', t + .3)
e = say('a6', e + .4); B['yawn'] = V['a6'] + .6
B['home0'] = e + .2; e = say('n5', e + .3); B['liedown'] = V['n5'] + 2.6; B['asleep'] = V['n5'] + 3.2
# ── outro cards
S['outro'] = e + .6
B['card1'] = S['outro']; B['card2'] = B['card1'] + 3.2; B['card3'] = B['card2'] + 3.6
DUR = round(B['card3'] + 3.4, 2)
scenes = [{'id': k, 'start': v} for k, v in S.items()]
for i, s in enumerate(scenes): s['end'] = scenes[i + 1]['start'] if i + 1 < len(scenes) else DUR
TL = {'dur': DUR, 'scenes': scenes, 'beats': B,
      'lines': [{'id': i, 'start': V[i], 'dur': D[i], 'who': L[i]['who'], 'sub': L[i]['sub']} for i in V]}
json.dump(TL, open(os.path.join(HERE, 'timeline.json'), 'w'), indent=1)
os.makedirs(os.path.join(HERE, 'assets'), exist_ok=True)
open(os.path.join(HERE, 'assets/timeline.js'), 'w').write('window.TL = ' + json.dumps(TL) + ';\n')
print('dur', DUR); [print(f"{s['id']:6} {s['start']:6.2f} – {s['end']:6.2f}") for s in scenes]
