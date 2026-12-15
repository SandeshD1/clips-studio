#!/usr/bin/env python3
"""Single source of truth for "हनुमान जी ने अपना सीना क्यों चीर दिया?": narration starts, shots and beats.
Writes timeline.json and assets/timeline.js. Run: python3 build_timeline.py"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'voice/raw/dur.json')))
L = {l['id']: l for l in json.load(open(os.path.join(HERE, 'lines.json')))}
V, B, S = {}, {}, []
def say(i, t): V[i] = round(t, 2); return round(t + D[i], 2)
shot = lambda i, t: S.append([i, round(t, 2)])
# 1 · hook: Hanuman's face out of the dark; a golden heart pulses in his chest
shot('hook', 0); B['title1'] = 3.2; e = say('n1', .6); B['eyes'] = 2.4
shot('why', e + .35); e = say('n2', e + .4)
# 2 · Sita gives him a pearl necklace; he breaks each pearl to look inside; the court is shocked
shot('gift', e + .45); e = say('n3', e + .5); B['give'] = V['n3'] + 3.2
shot('break', e + .3); e = say('n4', e + .35); B['crack1'] = V['n4'] + 1.4; B['crack2'] = e + .7; B['crack3'] = e + 1.5
shot('shock', e + 2.0); e = say('n5', e + 2.05)
# 3 · "Why?" — "I look for my Lord Ram in these pearls"
shot('ask', e + .35); e = say('n6', e + .4)
shot('answer', e + .3); e = say('n7', e + .35); e = say('n8', e + .35)
# 4 · some doubt him; he opens his chest — Ram and Sita are in his heart
shot('doubt', e + .4); e = say('n9', e + .45)
shot('open', e + .35); e = say('n10', e + .5); B['open'] = V['n10'] + 1.9; B['reveal'] = V['n10'] + 3.3
shot('reveal', e + 1.2)
# 5 · the court is moved; Ram blesses him; the lesson
shot('weep', e + 3.0); e = say('n11', e + 3.05)
shot('bless', e + .35); e = say('n12', e + .4)
shot('love', e + .35); e = say('n13', e + .4)
shot('end', e + .7); B['card1'] = e + .7; B['card2'] = B['card1'] + 2.6
DUR = round(B['card2'] + 3.6, 2)
shots = [{'id': i, 'start': t} for i, t in S]
for k, s in enumerate(shots): s['end'] = shots[k + 1]['start'] if k + 1 < len(shots) else DUR
TL = {'dur': DUR, 'shots': shots, 'beats': {k: round(v, 2) for k, v in B.items()},
      'lines': [{'id': i, 'start': V[i], 'dur': D[i], 'who': L[i]['who'], 'sub': L[i]['text']} for i in V]}
json.dump(TL, open(os.path.join(HERE, 'timeline.json'), 'w'), indent=1, ensure_ascii=False)
open(os.path.join(HERE, 'assets/timeline.js'), 'w').write('window.TL = ' + json.dumps(TL, ensure_ascii=False) + ';\n')
print('dur', DUR); [print(f"{s['id']:9} {s['start']:6.2f} – {s['end']:6.2f}") for s in shots]; print(TL['beats'])
