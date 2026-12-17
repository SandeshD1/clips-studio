#!/usr/bin/env python3
"""Single source of truth for "रात को देर तक फोन चलाने की खतरनाक आदत!": narration starts, shots and beats.
Writes timeline.json and assets/timeline.js. Run: python3 build_timeline.py"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'voice/raw/dur.json')))
L = {l['id']: l for l in json.load(open(os.path.join(HERE, 'lines.json')))}
V, B, S = {}, {}, []
def say(i, t): V[i] = round(t, 2); return round(t + D[i], 2)
shot = lambda i, t: S.append([i, round(t, 2)])
# 1 · hook: a dark bedroom, a phone's glow on a sleepy face; the clock says 2 a.m.
shot('hook', 0); B['title1'] = 3.0; e = say('n1', .4)
shot('warn', e + .25); e = say('n2', e + .3); B['alert'] = V['n2'] + .1
# 2 · "just five minutes" becomes an hour; reels late into the night; a morning alarm he can't wake to
shot('five', e + .4); e = say('n3', e + .45)
shot('hour', e + .2); e = say('n4', e + .25); B['spin0'] = V['n4'] + 1.2; B['spin1'] = e - .2
shot('reels', e + .2); e = say('n5', e + .25); B['alarm'] = V['n5'] + 2.7
# 3 · tired all day; can't focus; snaps at his mother; doesn't know why
shot('tired', e + .4); e = say('n6', e + .45)
shot('study', e + .2); e = say('n7', e + .25); B['snap'] = V['n7'] + 4.3
shot('confused', e + .25); e = say('n8', e + .3)
# 4 · the doctor: he isn't getting enough sleep; late-night phone use pushes back sleep and spoils its quality
shot('doctor', e + .4); e = say('n9', e + .45)
shot('science', e + .2); e = say('n10', e + .25); B['bars'] = V['n10'] + 4.6
# 5 · the advice: phone away, a regular bedtime, enough sleep; a fresh morning
shot('advice', e + .35); e = say('n11', e + .4); B['adv1'] = V['n11'] + .6; B['adv2'] = V['n11'] + 3.4; B['adv3'] = V['n11'] + 5.9
shot('fresh', e + .3); e = say('n12', e + .35); B['card1'] = e + .25; B['card2'] = B['card1'] + 2.3
DUR = round(B['card2'] + 2.8, 2)
shots = [{'id': i, 'start': t} for i, t in S]
for k, s in enumerate(shots): s['end'] = shots[k + 1]['start'] if k + 1 < len(shots) else DUR
TL = {'dur': DUR, 'shots': shots, 'beats': {k: round(v, 2) for k, v in B.items()},
      'lines': [{'id': i, 'start': V[i], 'dur': D[i], 'who': L[i]['who'], 'sub': L[i]['text']} for i in V]}
json.dump(TL, open(os.path.join(HERE, 'timeline.json'), 'w'), indent=1, ensure_ascii=False)
open(os.path.join(HERE, 'assets/timeline.js'), 'w').write('window.TL = ' + json.dumps(TL, ensure_ascii=False) + ';\n')
print('dur', DUR); [print(f"{s['id']:9} {s['start']:6.2f} – {s['end']:6.2f}") for s in shots]; print(TL['beats'])
