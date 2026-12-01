#!/usr/bin/env python3
"""Single source of truth for "The Last Human on Earth": voice starts and action beats.
Writes timeline.json (mix.py, build_project.py) and assets/timeline.js (animation). Run: python3 build_timeline.py"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'voice/raw/dur.json')))
L = {l['id']: l for l in json.load(open(os.path.join(HERE, 'lines.json')))}
V, B, S = {}, {}, {}
def say(i, t): V[i] = round(t, 2); return round(t + D[i], 2)
# S1 the empty world: city, then a glitch cut into the lab where Alex wakes
S['s1'] = 0.0; B['title1'] = 3.4
e = say('n1', .6); e = say('n2', e + .3)
B['robot'] = V['n2']; B['aieye'] = V['n2'] + 1.6; B['empty'] = V['n2'] + 3.6
B['cut_lab'] = e + .3; B['wake'] = B['cut_lab'] + .3; B['situp'] = B['wake'] + .6; B['standup'] = B['wake'] + 1.4
e = say('a1', B['standup'] + .6)
# S2 the message
S['s2'] = e + .5; B['screen_on'] = S['s2'] + .1; B['face_on'] = S['s2'] + .7
e = say('i1', S['s2'] + 1.0); e = say('a2', e + .3); B['jump'] = V['a2']
e = say('i2', e + .4); B['holo'] = e + .1; B['holo_end'] = B['holo'] + 4.0
# S3 the terrifying truth
S['s3'] = B['holo_end'] + .3
e = say('a3', S['s3'] + .2); e = say('i3', e + .4); B['count10'] = V['i3'] + 2.6
B['redsky'] = e + .3; B['redsky_end'] = B['redsky'] + 3.3
e = say('a4', B['redsky_end'] + .2); e = say('i4', e + .4)
# S4 the big reveal
S['s4'] = e + .5; B['hatch'] = S['s4']; B['core_up'] = S['s4'] + 2.0
e = say('i5', B['core_up'] + .2); B['dna'] = V['i5'] + 1.0
e = say('a5', e + .45); B['point'] = V['a5'] + .8
e = say('i6', e + .4); B['count30'] = V['i6'] + 1.1
# S5 the cliffhanger
S['s5'] = e + .5; B['run'] = S['s5']; B['touch'] = B['run'] + 1.3; B['surge'] = B['touch'] + .2
B['space'] = B['surge'] + .4; B['shield'] = B['space'] + .2; B['boom0'] = B['space'] + 1.2; B['space_end'] = B['space'] + 3.0
e = say('a6', B['space_end'] + .2); B['cheer'] = V['a6'] - .1
B['red'] = e + .5; e = say('i7', B['red'] + .4); e = say('a7', e + .4); e = say('i8', e + .5)
B['black'] = e + .3; e = say('i9', B['black'] + 1.4)
B['eye'] = e + .4; B['eye_end'] = B['eye'] + 2.4
S['end'] = B['eye_end']; B['tbc'] = S['end']; B['bigger'] = B['tbc'] + 2.4
DUR = round(B['bigger'] + 3.2, 2)
scenes = [{'id': k, 'start': v} for k, v in S.items()]
for i, s in enumerate(scenes): s['end'] = scenes[i + 1]['start'] if i + 1 < len(scenes) else DUR
TL = {'dur': DUR, 'scenes': scenes, 'beats': B, 'lines': [{'id': i, 'start': V[i], 'dur': D[i], 'who': L[i]['who'], 'sub': L[i]['sub']} for i in V]}
json.dump(TL, open(os.path.join(HERE, 'timeline.json'), 'w'), indent=1)
os.makedirs(os.path.join(HERE, 'assets'), exist_ok=True)
open(os.path.join(HERE, 'assets/timeline.js'), 'w').write('window.TL = ' + json.dumps(TL) + ';\n')
print('dur', DUR); [print(f"{s['id']:4} {s['start']:6.2f} – {s['end']:6.2f}") for s in scenes]
