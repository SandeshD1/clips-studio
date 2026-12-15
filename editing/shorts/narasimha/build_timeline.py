#!/usr/bin/env python3
"""Single source of truth for "जब खंभे से प्रकट हुए भगवान विष्णु" (Narasimha): narration starts, shots and beats.
Writes timeline.json and assets/timeline.js. Run: python3 build_timeline.py"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'voice/raw/dur.json')))
L = {l['id']: l for l in json.load(open(os.path.join(HERE, 'lines.json')))}
V, B, S = {}, {}, []
def say(i, t): V[i] = round(t, 2); return round(t + D[i], 2)
shot = lambda i, t: S.append([i, round(t, 2)])
# 1 · hook: a dark palace, a pillar that hums with light; a glimpse of the lion
shot('hook', 0); B['title1'] = 3.2; e = say('n1', .5)
shot('tease', e + .3); e = say('n2', e + .35); B['eyes'] = V['n2'] + 1.0
# 2 · the proud asura king; his decree; his son Prahlad, devoted to Vishnu
shot('king', e + .35); e = say('n3', e + .4)
shot('decree', e + .25); e = say('n4', e + .3); B['bow'] = V['n4'] + 2.4
shot('prahlad', e + .3); e = say('n5', e + .35)
# 3 · "Where is your Vishnu? In this pillar?" — "Everywhere, father!"
shot('ask', e + .35); e = say('n6', e + .4); e = say('n7', e + .25); B['point'] = V['n7'] + 2.3
shot('answer', e + .3); e = say('n8', e + .35); e = say('n9', e + .2)
# 4 · he strikes the pillar; a roar; Narasimha bursts out and protects Prahlad
shot('strike', e + .3); e = say('n10', e + .35); B['strike'] = V['n10'] + 1.9
shot('emerge', e + .15); B['burst'] = e + .25; e = say('n11', e + .9)
shot('protect', e + .3); e = say('n12', e + .35); B['fall'] = V['n12'] + 2.4
# 5 · the lesson; Jai Shri Hari Vishnu
shot('lesson', e + .45); e = say('n13', e + .5)
shot('jai', e + .3); e = say('n14', e + .35); B['jai'] = V['n14'] + 2.3
shot('end', e + .5); B['card1'] = e + .5; B['card2'] = B['card1'] + 2.6
DUR = round(B['card2'] + 3.4, 2)
shots = [{'id': i, 'start': t} for i, t in S]
for k, s in enumerate(shots): s['end'] = shots[k + 1]['start'] if k + 1 < len(shots) else DUR
TL = {'dur': DUR, 'shots': shots, 'beats': {k: round(v, 2) for k, v in B.items()},
      'lines': [{'id': i, 'start': V[i], 'dur': D[i], 'who': L[i]['who'], 'sub': L[i]['text']} for i in V]}
json.dump(TL, open(os.path.join(HERE, 'timeline.json'), 'w'), indent=1, ensure_ascii=False)
open(os.path.join(HERE, 'assets/timeline.js'), 'w').write('window.TL = ' + json.dumps(TL, ensure_ascii=False) + ';\n')
print('dur', DUR); [print(f"{s['id']:9} {s['start']:6.2f} – {s['end']:6.2f}") for s in shots]; print(TL['beats'])
