#!/usr/bin/env python3
"""Single source of truth for "जब कृष्ण ने एक साथ तोड़ा तीन लोगों का घमंड!": narration starts, shots and beats.
Writes timeline.json and assets/timeline.js. Run: python3 build_timeline.py"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'voice/raw/dur.json')))
L = {l['id']: l for l in json.load(open(os.path.join(HERE, 'lines.json')))}
V, B, S = {}, {}, []
def say(i, t): V[i] = round(t, 2); return round(t + D[i], 2)
shot = lambda i, t: S.append([i, round(t, 2)])
# 1 · hook: Krishna in the dark, the Sudarshan chakra spinning on his finger; the three proud ones in a row
shot('hook', 0); B['title1'] = 3.0; e = say('n1', .6); B['spin'] = 1.6
shot('trio', e + 1.0); e = say('n2', e + 1.1); B['g1'] = V['n2'] + 3.0; B['g2'] = V['n2'] + 3.8; B['g3'] = V['n2'] + 4.8
# 2 · Garuda's speed, Satyabhama's beauty, the chakra's power; Krishna smiles and plans
shot('garuda', e + .5); e = say('n3', e + .55)
shot('satya', e + .3); e = say('n4', e + .35)
shot('chakra', e + .25); e = say('n5', e + .3)
shot('plan', e + .4); e = say('n6', e + .45)
# 3 · "Go, bring Hanuman" — Garuda flies off; on his mountain Hanuman will come only at Shri Ram's command
shot('order', e + .4); e = say('n7', e + .45); e = say('n8', e + .3)
shot('fly', e + .2); e = say('n9', e + .25); B['takeoff'] = V['n9'] + .1
shot('refuse', e + .45); e = say('n10', e + .5); B['shake'] = V['n10'] + 1.2
# 4 · Krishna becomes Ram; Hanuman reaches Dwarka first; the chakra blocks him and he pops it in his mouth; Satyabhama is humbled
shot('rama', e + .45); e = say('n11', e + .5); B['morph'] = V['n11'] + 1.1
shot('arrive', e + .3); e = say('n12', e + .35); B['land'] = V['n12'] + .4
shot('stop', e + .3); e = say('n13', e + .35)
shot('mouth', e + .1); e = say('n14', e + .15); B['gulp'] = V['n14'] + 1.4
shot('humble', e + .7); e = say('n15', e + .75); B['garudaIn'] = V['n15'] + .6
# 5 · the lesson: all bow; the chakra returns; Jai Shri Ram, Jai Shri Krishna
shot('lesson', e + .45); e = say('n16', e + .5); B['back'] = V['n16'] + .3; B['release'] = V['n16'] + 2.2
shot('wisdom', e + .35); e = say('n17', e + .4)
shot('end', e + .45); e = say('n18', e + .5); B['card1'] = e + .3; B['card2'] = B['card1'] + 2.5
DUR = round(B['card2'] + 3.0, 2)
shots = [{'id': i, 'start': t} for i, t in S]
for k, s in enumerate(shots): s['end'] = shots[k + 1]['start'] if k + 1 < len(shots) else DUR
TL = {'dur': DUR, 'shots': shots, 'beats': {k: round(v, 2) for k, v in B.items()},
      'lines': [{'id': i, 'start': V[i], 'dur': D[i], 'who': L[i]['who'], 'sub': L[i]['text']} for i in V]}
json.dump(TL, open(os.path.join(HERE, 'timeline.json'), 'w'), indent=1, ensure_ascii=False)
open(os.path.join(HERE, 'assets/timeline.js'), 'w').write('window.TL = ' + json.dumps(TL, ensure_ascii=False) + ';\n')
print('dur', DUR); [print(f"{s['id']:9} {s['start']:6.2f} – {s['end']:6.2f}") for s in shots]; print(TL['beats'])
