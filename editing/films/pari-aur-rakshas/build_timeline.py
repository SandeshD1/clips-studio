#!/usr/bin/env python3
"""One timeline for picture, subtitles and sound: reads lines.json + vo/dur.json, writes timeline.json and js/timeline.js."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'vo/dur.json')))
L = {l['id']: l for l in json.load(open(os.path.join(HERE, 'lines.json')))}
GAP, CUT, SCENE = .42, .25, .7
# (scene, shot, lines, extra hold after the last line or a fixed duration when there are no lines)
PLAN = [
  ('street', 'two', ['s1a', 's1b', 's1c'], .2), ('street', 'wink', ['s1d'], 1.1),
  ('hall', 'wide', [], 3.4), ('hall', 'meet', ['s2a', 's2b', 's2c', 's2d'], .2), ('hall', 'meera', ['s2e', 's2f'], .3), ('hall', 'talk', ['s2g', 's2h', 's2i'], .5),
  ('balcony', 'city', [], 2.6), ('balcony', 'shiver', ['s3a', 's3b'], .2), ('balcony', 'shawl', [], 1.8), ('balcony', 'likes', ['s3c', 's3d'], .4),
  ('balcony', 'kabir', ['s3e'], .2), ('balcony', 'boring', ['s3f'], .1), ('balcony', 'wrong', ['s3g'], 2.2),
  ('door', 'rush', ['s4a', 's4b', 's4c'], .5),
  ('auto', 'walk', ['s5a'], .3), ('auto', 'stand', ['s5b', 's5c', 's5d'], .4), ('auto', 'leave', [], 4.2), ('auto', 'end', [], 3.6),
]
t, lines, shots, prev = 1.3, [], [], None
for sc, sh, ids, hold in PLAN:
    if prev and prev != sc: t += SCENE
    t0 = t if not shots else shots[-1]['t1']
    if ids:
        t = max(t, t0 + .35)
        for k, i in enumerate(ids):
            if k: t += GAP
            lines.append({'id': i, 'who': L[i]['who'], 't0': round(t, 2), 't1': round(t + D[i], 2), 'text': L[i]['text']}); t += D[i]
        t += hold
    else: t = t0 + hold
    shots.append({'scene': sc, 'id': sh, 't0': round(t0 if shots else 0, 2), 't1': round(t + CUT, 2)}); t += CUT; prev = sc
DUR = round(shots[-1]['t1'], 2)
LN = {l['id']: l for l in lines}; SH = {s['id']: s for s in shots}
B = {'title': 2.6, 'wink': LN['s1d']['t0'] + .9, 'shawl': SH['shawl']['t0'] + .4, 'wrap': SH['shawl']['t0'] + 1.2,
     'b1': LN['s3d']['t0'] + .2, 'b2': LN['s3d']['t0'] + 1.0, 'b3': LN['s3d']['t0'] + 2.9, 'b4': LN['s3d']['t0'] + 5.9,
     'smile': LN['s2f']['t0'] - .3, 'go': SH['leave']['t0'] + .6, 'look': SH['leave']['t0'] + 1.8, 'iris': SH['end']['t0']}
TL = {'dur': DUR, 'lines': lines, 'shots': shots, 'beats': {k: round(v, 2) for k, v in B.items()}}
json.dump(TL, open(os.path.join(HERE, 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
open(os.path.join(HERE, 'js/timeline.js'), 'w').write('window.TL = ' + json.dumps(TL, ensure_ascii=False) + ';\n')
print('dur', DUR); [print(f"{s['scene']:8} {s['id']:7} {s['t0']:6.2f} {s['t1']:6.2f}") for s in shots]
