#!/usr/bin/env python3
"""Single source of truth for "Why Did Lord Shiva Drink Poison?": narration starts, shots and beats.
Writes timeline.json and assets/timeline.js. Run: python3 build_timeline.py"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'voice/raw/dur.json')))
L = {l['id']: l for l in json.load(open(os.path.join(HERE, 'lines.json')))}
V, B, S = {}, {}, []
def say(i, t): V[i] = round(t, 2); return round(t + D[i], 2)
shot = lambda i, t: S.append([i, round(t, 2)])
# 1 · hook: Shiva at night, the poison glowing in his hands
shot('hook', 0); B['title1'] = 3.0; e = say('n1', .5); e = say('n2', e + .35)
# 2 · the churning of the cosmic ocean; the poison erupts
shot('ocean', e + .5); e = say('n3', e + .6)
shot('poison', e + .3); e = say('n4', e + .35); B['erupt'] = V['n4'] + 2.3; B['name'] = V['n4'] + 4.6
# 3 · the danger, the fear, the plea at Kailash
shot('danger', e + .35); e = say('n5', e + .4)
shot('fear', e + .3); e = say('n6', e + .35)
shot('plea', e + .35); e = say('n7', e + .4); B['kneel'] = V['n7'] + 1.6; B['open'] = V['n7'] + 3.9
# 4 · he drinks; Parvati holds his throat; it turns blue
shot('drink', e + .45); e = say('n8', e + .5); B['gather'] = V['n8'] + .3; B['sip'] = V['n8'] + 2.0
shot('parvati', e + .3); e = say('n9', e + .35); B['hold'] = V['n9'] + 1.4
shot('blue', e + .3); e = say('n10', e + .35); B['turn'] = V['n10'] + 1.3
# 5 · Neelkanth, and the moral at sunrise
shot('neelkanth', e + .5); e = say('n11', e + .6)
shot('dawn', e + .4); e = say('n12', e + .45); B['pullback'] = V['n12'] + 2.5
shot('end', e + .6); B['card1'] = e + .6; B['card2'] = B['card1'] + 2.6
DUR = round(B['card2'] + 3.4, 2)
shots = [{'id': i, 'start': t} for i, t in S]
for k, s in enumerate(shots): s['end'] = shots[k + 1]['start'] if k + 1 < len(shots) else DUR
TL = {'dur': DUR, 'shots': shots, 'beats': B, 'lines': [{'id': i, 'start': V[i], 'dur': D[i], 'who': 'narrator', 'sub': L[i]['sub']} for i in V]}
json.dump(TL, open(os.path.join(HERE, 'timeline.json'), 'w'), indent=1)
open(os.path.join(HERE, 'assets/timeline.js'), 'w').write('window.TL = ' + json.dumps(TL) + ';\n')
print('dur', DUR); [print(f"{s['id']:9} {s['start']:6.2f} – {s['end']:6.2f}") for s in shots]
