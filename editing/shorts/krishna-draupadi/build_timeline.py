#!/usr/bin/env python3
"""Single source of truth for "जब कृष्ण ने द्रौपदी की लाज बचाई": narration starts, shots and beats.
Writes timeline.json and assets/timeline.js. Run: python3 build_timeline.py"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'voice/raw/dur.json')))
L = {l['id']: l for l in json.load(open(os.path.join(HERE, 'lines.json')))}
V, B, S = {}, {}, []
def say(i, t): V[i] = round(t, 2); return round(t + D[i], 2)
shot = lambda i, t: S.append([i, round(t, 2)])
# 1 · hook: Draupadi alone in the court, the warriors silent; then Krishna's glow
shot('hook', 0); B['title1'] = 3.0; e = say('n1', .45)
shot('glow', e + .3); e = say('n2', e + .35)
# 2 · the dice game, Yudhishthira loses everything, Duryodhana's order
shot('dice', e + .35); e = say('n3', e + .4); B['roll'] = V['n3'] + 2.2
shot('lose', e + .25); e = say('n4', e + .3)
shot('order', e + .25); e = say('n5', e + .3); B['point'] = V['n5'] + 1.4
# 3 · she begs the elders, no one moves; she raises her hands and calls Krishna
shot('elders', e + .3); e = say('n6', e + .35)
shot('call', e + .3); e = say('n7', e + .35); B['arms'] = V['n7'] + 2.0
e = say('n8', e + .25); B['cry'] = V['n8']
# 4 · the miracle: the cloth never ends; Dushasana tires
shot('pull', e + .35); e = say('n9', e + .4); B['tug'] = V['n9'] + 1.6
shot('miracle', e + .2); e = say('n10', e + .25); B['krishna'] = V['n10'] + .6
shot('tired', e + .3); e = say('n11', e + .35); B['fall'] = V['n11'] + 1.1
# 5 · the lesson; Jai Shri Krishna
shot('lesson', e + .4); e = say('n12', e + .45)
shot('jai', e + .3); e = say('n13', e + .35); B['jai'] = V['n13'] + 2.6
shot('end', e + .5); B['card1'] = e + .5; B['card2'] = B['card1'] + 2.6
DUR = round(B['card2'] + 3.4, 2)
shots = [{'id': i, 'start': t} for i, t in S]
for k, s in enumerate(shots): s['end'] = shots[k + 1]['start'] if k + 1 < len(shots) else DUR
TL = {'dur': DUR, 'shots': shots, 'beats': {k: round(v, 2) for k, v in B.items()}, 'lines': [{'id': i, 'start': V[i], 'dur': D[i], 'who': L[i]['who'], 'sub': L[i]['sub']} for i in V]}
json.dump(TL, open(os.path.join(HERE, 'timeline.json'), 'w'), indent=1, ensure_ascii=False)
open(os.path.join(HERE, 'assets/timeline.js'), 'w').write('window.TL = ' + json.dumps(TL, ensure_ascii=False) + ';\n')
print('dur', DUR); [print(f"{s['id']:9} {s['start']:6.2f} – {s['end']:6.2f}") for s in shots]; print(TL['beats'])
