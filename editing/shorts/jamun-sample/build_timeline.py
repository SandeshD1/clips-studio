#!/usr/bin/env python3
"""Timeline for the 5-second "जामुन का रंग" sample (shot 1: Jamuni and her hand mirror). Writes timeline.json and assets/timeline.js."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'voice/raw/dur.json')))
L = {l['id']: l for l in json.load(open(os.path.join(HERE, 'lines.json')))}
V = {'n1': .5}; B = {'title1': 1.6, 'tear': 1.2}
DUR = round(max(5.0, V['n1'] + D['n1'] + .6), 2)
shots = [{'id': 'mirror', 'start': 0, 'end': DUR}]
TL = {'dur': DUR, 'shots': shots, 'beats': B,
      'lines': [{'id': i, 'start': V[i], 'dur': D[i], 'who': L[i]['who'], 'sub': L[i]['text']} for i in V]}
json.dump(TL, open(os.path.join(HERE, 'timeline.json'), 'w'), indent=1, ensure_ascii=False)
open(os.path.join(HERE, 'assets/timeline.js'), 'w').write('window.TL = ' + json.dumps(TL, ensure_ascii=False) + ';\n')
print('dur', DUR)
