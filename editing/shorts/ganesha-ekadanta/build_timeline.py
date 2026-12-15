#!/usr/bin/env python3
"""Single source of truth for "Why Did Lord Ganesha Lose His Own Tusk?": narration starts, shots and beats.
Writes timeline.json and assets/timeline.js. Run: python3 build_timeline.py"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'voice/raw/dur.json')))
L = {l['id']: l for l in json.load(open(os.path.join(HERE, 'lines.json')))}
V, B, S = {}, {}, []
def say(i, t): V[i] = round(t, 2); return round(t + D[i], 2)
shot = lambda i, t: S.append([i, round(t, 2)])
# 1 · hook: Ganesha in a golden glow, one tusk broken
shot('hook', 0); B['title1'] = 3.0; e = say('n1', .5); B['tusk'] = V['n1'] + 3.0
shot('epic', e + .4); e = say('n2', e + .45)                          # a giant glowing book rises
# 2 · Vyasa at his forest ashram; the epic is enormous; he chooses Ganesha
shot('vyasa', e + .45); e = say('n3', e + .5)
shot('pile', e + .25); e = say('n4', e + .3); B['grow'] = V['n4'] + .4
shot('arrive', e + .3); e = say('n5', e + .35); B['flash'] = V['n5'] - .15
# 3 · two conditions
shot('cond1', e + .4); e = say('n6', e + .45); B['finger1'] = V['n6'] + 1.6
shot('cond2', e + .3); e = say('n7', e + .35); B['finger2'] = V['n7'] + 2.2
shot('writing', V['n7'] + 4.0); B['fast'] = V['n7'] + 4.0              # Ganesha writes, the leaves fly
# 4 · the stylus breaks; he breaks his own tusk and writes on
shot('snap', e + .35); e = say('n8', e + .4); B['snap'] = V['n8'] + 1.6
shot('resolve', e + .25); e = say('n9', e + .3)
shot('tusk', e + .3); e = say('n10', e + .35); B['break'] = V['n10'] + 2.0; B['write2'] = V['n10'] + 3.3
# 5 · Ekadanta, and the moral
shot('ekadanta', e + .45); e = say('n11', e + .5); B['name'] = V['n11'] + 2.2
shot('dawn', e + .35); e = say('n12', e + .4); B['pullback'] = V['n12'] + 2.6
shot('end', e + .6); B['card1'] = e + .6; B['card2'] = B['card1'] + 2.6
DUR = round(B['card2'] + 3.4, 2)
shots = [{'id': i, 'start': t} for i, t in S]
for k, s in enumerate(shots): s['end'] = shots[k + 1]['start'] if k + 1 < len(shots) else DUR
TL = {'dur': DUR, 'shots': shots, 'beats': {k: round(v, 2) for k, v in B.items()}, 'lines': [{'id': i, 'start': V[i], 'dur': D[i], 'who': 'narrator', 'sub': L[i]['sub']} for i in V]}
json.dump(TL, open(os.path.join(HERE, 'timeline.json'), 'w'), indent=1)
open(os.path.join(HERE, 'assets/timeline.js'), 'w').write('window.TL = ' + json.dumps(TL) + ';\n')
print('dur', DUR); [print(f"{s['id']:9} {s['start']:6.2f} – {s['end']:6.2f}") for s in shots]; print(TL['beats'])
