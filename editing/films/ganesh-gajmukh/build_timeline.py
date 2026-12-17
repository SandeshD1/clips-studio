# narration timing -> timeline.json + js/timeline.js (picture, subtitles and score all read this)
import json
lines = json.load(open('lines.json')); dur = json.load(open('vo/dur.json'))
GAP = {'n2': .35, 'n3': .8, 'n4': .35, 'n5': .5, 'n6': .8, 'n7': .4, 'n8': .6, 'n9': 1.4, 'n10': .8, 'n11': .5, 'n12': 1.2, 'n13': .4, 'n14': .7}
t = .5; L = {}
for l in lines:
    t += GAP.get(l['id'], 0)
    L[l['id']] = {'t': round(t, 3), 'd': dur[l['id']], 'text': l['text']}
    t += dur[l['id']]
DUR = round(t + 3.4, 2)
n = lambda k: L[k]['t']
T = {
    'title': .55,
    'cutKailash': n('n2') - .15,
    'cutChamber': n('n3') - .35,
    'form': n('n4') + 1.1,          # "एक बालक बनाया": the boy is laid in with the knife
    'prana': n('n4') + 2.8,         # "प्राण": golden breath, his eyes open
    'cutDoor': n('n5') - .25,
    'cutArrive': n('n6') - .3,
    'shivaIn': n('n6') + .6,        # Shiva painted in by the knife
    'cutTwo': n('n7') - .25,
    'shake': n('n7') + 2.9,         # "पीछे नहीं हटे": the boy shakes his head, plants his staff
    'cutAnger': n('n8') - .25,
    'flash': n('n8') + 3.5,         # "सिर": white flash
    'cutFallen': n('n8') + 3.62,
    'cutGrief': n('n9') - .35,
    'cutResolve': n('n10') - .3,
    'cutGaj': n('n11') - .15,
    'colour': n('n11') + 1.55,      # "नया जीवन": colour re-laid by the knife from the head outward
    'petals': n('n12'),
    'cutEnd': n('n14') - .3,
    'out': DUR - 1.0,
}
T = {k: round(v, 3) for k, v in T.items()}
data = {'DUR': DUR, 'L': L, 'T': T}
json.dump(data, open('timeline.json', 'w'), ensure_ascii=False, indent=1)
open('js/timeline.js', 'w').write('window.TL = ' + json.dumps(data, ensure_ascii=False) + ';\n')
print('DUR', DUR); print(T)
