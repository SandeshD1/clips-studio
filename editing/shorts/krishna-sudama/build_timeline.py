#!/usr/bin/env python3
"""Single source of truth for "Lord Krishna's One Promise": narration starts, shots and story beats.
Writes timeline.json (mix.py, build_project.py) and assets/timeline.js (the 3D world). Run: python3 build_timeline.py"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'voice/raw/dur.json')))
L = {l['id']: l for l in json.load(open(os.path.join(HERE, 'lines.json')))}
V, B = {}, {}
def say(i, t): V[i] = round(t, 2); return round(t + D[i], 2)
# shots: [id, start]; each runs to the next one
S = []
shot = lambda i, t: S.append([i, round(t, 2)])
# 1 · the hook: the king of Dwarka kneels before a poor man
shot('hook', 0); B['title1'] = 3.0; e = say('n1', .5); B['bow'] = 1.2
# 2 · the story: childhood friends; king and pauper; the wife's request
shot('child', e + .5); e = say('n2', e + .6)
shot('king', e + .35); e = say('n3', e + .4); B['pauper'] = V['n3'] + 2.5; shot('pauper', B['pauper'])
shot('wife', e + .35); e = say('n4', e + .4); B['point'] = V['n4'] + 1.6
# 3 · the journey and the meeting
shot('journey', e + .4); e = say('n5', e + .5); B['bundle'] = V['n5'] + 3.0
shot('meet', e + .35); e = say('n6', e + .4); B['see'] = V['n6'] + .3; B['run0'] = V['n6'] + .9; B['run1'] = V['n6'] + 2.2; B['hug'] = V['n6'] + 2.4
shot('feet', e + .35); e = say('n7', e + .4); B['wash'] = V['n7'] + .3
# 4 · the poha, the shyness, the miracle
shot('poha', e + .5); e = say('n8', e + .6); B['eat'] = V['n8'] + .6
shot('shy', e + .3); e = say('n9', e + .35)
shot('home', e + .35); e = say('n10', e + .4); B['arrive'] = V['n10'] + 1.8; B['miracle'] = V['n10'] + 3.9
# 5 · the moral at sunset
shot('sunset', e + .7); e = say('n11', e + .8); e = say('n12', e + .45); B['pullback'] = V['n12']
shot('end', e + .7); B['card1'] = e + .7; B['card2'] = B['card1'] + 2.6
DUR = round(B['card2'] + 3.4, 2)
shots = [{'id': i, 'start': t} for i, t in S]
for k, s in enumerate(shots): s['end'] = shots[k + 1]['start'] if k + 1 < len(shots) else DUR
TL = {'dur': DUR, 'shots': shots, 'beats': B, 'lines': [{'id': i, 'start': V[i], 'dur': D[i], 'who': 'narrator', 'sub': L[i]['sub']} for i in V]}
json.dump(TL, open(os.path.join(HERE, 'timeline.json'), 'w'), indent=1)
open(os.path.join(HERE, 'assets/timeline.js'), 'w').write('window.TL = ' + json.dumps(TL) + ';\n')
print('dur', DUR); [print(f"{s['id']:8} {s['start']:6.2f} – {s['end']:6.2f}") for s in shots]
