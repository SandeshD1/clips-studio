#!/usr/bin/env python3
"""Write index.html and compositions/*.html from timeline.json.
Scenes: one sub-composition per scene; each is a canvas that the shared rig (assets/film.js) draws at the scene's time.
Captions: the Hinglish line split into short groups (max 5 words), timed by each group's share of the letters, coloured by speaker.
Run after build_timeline.py: python3 build_project.py"""
import json, os, re, html
HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, 'timeline.json')))
DUR, B = TL['dur'], TL['beats']
os.makedirs(os.path.join(HERE, 'compositions'), exist_ok=True)
w = lambda name, s: open(os.path.join(HERE, 'compositions', name), 'w').write(s)

# ── scenes
for sc in TL['scenes']:
    i, d = sc['id'], round(sc['end'] - sc['start'], 3)
    w(f'{i}.html', f'''<template>
  <style>
    #root {{ position: absolute; inset: 0; }}
    #{i}-cv {{ position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }}
  </style>
  <div id="root" data-composition-id="{i}" data-width="1080" data-height="1920">
    <canvas id="{i}-cv" width="1080" height="1920"></canvas>
  </div>
  <script>
    const cv = document.getElementById("{i}-cv"), ctx = cv.getContext("2d");
    const start = {sc['start']}, o = {{ t: 0 }};
    const tl = gsap.timeline({{ paused: true }});
    tl.fromTo(o, {{ t: 0 }}, {{ t: {d}, duration: {d}, ease: "none", onUpdate: () => window.Film.draw(ctx, start + o.t) }}, 0);
    window.Film.draw(ctx, start);
    window.__timelines["{i}"] = tl;
  </script>
</template>
''')

# ── captions: Hinglish groups, one on screen at a time
COL = {'narrator': '#141414', 'alex': '#1f6fd6', 'little': '#1d9a4a', 'villain': '#d0302a'}
NAME = {'narrator': '', 'alex': 'ALEX', 'little': 'CHHOTU', 'villain': 'VILLAIN'}
groups = []
for ln in TL['lines']:
    words = ln['sub'].split()
    chunks, cur = [], []
    for wd in words:
        cur.append(wd)
        if len(cur) >= 5 or re.search(r'[.!?,]$', wd): chunks.append(cur); cur = []
    if cur: chunks.append(cur)
    tot = sum(len(' '.join(c)) for c in chunks); acc = 0
    for k, c in enumerate(chunks):
        a = ln['start'] + ln['dur'] * acc / tot; acc += len(' '.join(c)); b = ln['start'] + ln['dur'] * acc / tot
        groups.append({'who': ln['who'], 'text': ' '.join(c), 't0': round(a - .05, 2), 't1': round(b, 2), 'first': k == 0})
for k, g in enumerate(groups):                       # hold short groups a little, never into the next one
    nxt = groups[k + 1]['t0'] if k + 1 < len(groups) else DUR
    g['t1'] = round(min(max(g['t1'] + .15, g['t0'] + .7), nxt), 2)
blocks, js = [], []
for k, g in enumerate(groups):
    gid = f'cap{k}'; d = round(g['t1'] - g['t0'], 2)
    tag = f'<span class="cap-who" style="color:{COL[g["who"]]}">{NAME[g["who"]]}</span>' if NAME[g['who']] else ''
    blocks.append(f'    <div id="{gid}" class="clip cap" data-start="{g["t0"]}" data-duration="{d}" data-track-index="1"><div id="{gid}-in" class="cap-in">{tag}<span class="cap-t" style="color:{COL[g["who"]]}">{html.escape(g["text"].upper())}</span></div></div>')
    js.append(f'    tl.fromTo("#{gid}-in", {{ y: 18, scale: .92, opacity: 0 }}, {{ y: 0, scale: 1, opacity: 1, duration: .14, ease: "back.out(2.5)" }}, {g["t0"]});')
w('captions.html', f'''<template>
  <style>
    #root {{ position: absolute; inset: 0; }}
    .cap {{ position: absolute; left: 120px; width: 720px; top: 1095px; height: 150px; display: flex; align-items: flex-end; justify-content: center; text-align: center; overflow: visible; }}
    .cap-in {{ font-family: "Archivo Black", sans-serif; line-height: 1.05; }}
    .cap-t {{ display: block; font-size: 52px; -webkit-text-stroke: 10px #fbfaf6; paint-order: stroke fill; }}
    .cap-who {{ display: block; font-size: 26px; letter-spacing: .12em; margin-bottom: 4px; }}
  </style>
  <div id="root" data-composition-id="captions" data-width="1080" data-height="1920">
{chr(10).join(blocks)}
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
{chr(10).join(js)}
    window.__timelines["captions"] = tl;
  </script>
</template>
''')

# ── title (over scene 1's opening) and the closing message cards
w('title.html', f'''<template>
  <style>
    #root {{ position: absolute; inset: 0; }}
    #ti {{ position: absolute; left: 130px; width: 820px; top: 330px; text-align: center; font-family: "Archivo Black", sans-serif; color: #141414; line-height: .98; }}
    #ti-a {{ display: block; font-size: 84px; }}
    #ti-b {{ display: block; font-size: 112px; color: #d0302a; -webkit-text-stroke: 4px #141414; }}
  </style>
  <div id="root" data-composition-id="title" data-width="1080" data-height="1920">
    <div id="ti" class="clip" data-start="0" data-duration="{B['title1']}" data-track-index="1"><span id="ti-a">AALSI STICKMAN</span><span id="ti-b">BANA HERO!</span></div>
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    tl.fromTo("#ti-a", {{ y: -40, opacity: 0 }}, {{ y: 0, opacity: 1, duration: .3, ease: "back.out(2)" }}, .05);
    tl.fromTo("#ti-b", {{ scale: .4, opacity: 0, rotation: -8 }}, {{ scale: 1, opacity: 1, rotation: -3, duration: .35, ease: "back.out(3)" }}, .3);
    tl.to("#ti", {{ y: -30, opacity: 0, duration: .25, ease: "power2.in" }}, {B['title1'] - .3});
    window.__timelines["title"] = tl;
  </script>
</template>
''')
o0 = next(s['start'] for s in TL['scenes'] if s['id'] == 'outro')
c1, c2, c3 = B['card1'] - o0, B['card2'] - o0, B['card3'] - o0; od = DUR - o0
w('cards.html', f'''<template>
  <style>
    #root {{ position: absolute; inset: 0; }}
    .card {{ position: absolute; left: 120px; width: 720px; top: 430px; text-align: center; font-family: "Archivo Black", sans-serif; color: #141414; }}
    .big {{ display: block; font-size: 66px; line-height: 1.05; }}
    .acc {{ color: #d0302a; }}
    #k3 .big {{ font-size: 62px; }}
  </style>
  <div id="root" data-composition-id="cards" data-width="1080" data-height="1920">
    <div id="k1" class="clip card" data-start="{c1}" data-duration="{round(c2 - c1, 2)}" data-track-index="1"><span id="k1a" class="big">HERO WOH NAHI</span><span id="k1b" class="big">JISE DAR NAHI</span><span id="k1c" class="big">LAGTA...</span></div>
    <div id="k2" class="clip card" data-start="{c2}" data-duration="{round(c3 - c2, 2)}" data-track-index="1"><span id="k2a" class="big">HERO WOH HAI</span><span id="k2b" class="big acc">JO DAR KE BAAVJOOD</span><span id="k2c" class="big">KUCH KARTA HAI!</span></div>
    <div id="k3" class="clip card" data-start="{c3}" data-duration="{round(od - c3, 2)}" data-track-index="1"><span id="k3a" class="big">AUR STICKMAN</span><span id="k3b" class="big">KAHANIYON KE LIYE</span><span id="k3c" class="big acc">FOLLOW KARO!</span></div>
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    [["#k1", {c1}, {c2}], ["#k2", {c2}, {c3}], ["#k3", {c3}, {od}]].forEach(([k, a, b], n) => {{
      [k + "a", k + "b", k + "c"].forEach((s, i) => tl.fromTo(s, {{ y: 40, opacity: 0 }}, {{ y: 0, opacity: 1, duration: .3, ease: "back.out(2)" }}, a + .1 + i * .28));
      if (n < 2) tl.to(k + " .big", {{ opacity: 0, duration: .2 }}, b - .22);
    }});
    tl.fromTo("#k3c", {{ scale: 1 }}, {{ scale: 1.08, duration: .3, yoyo: true, repeat: 3, ease: "sine.inOut" }}, {c3} + 1.2);
    window.__timelines["cards"] = tl;
  </script>
</template>
''')

# ── root
hosts = '\n'.join(f'''      <div id="{s['id']}" data-composition-id="{s['id']}" data-composition-src="compositions/{s['id']}.html" data-start="{s['start']}" data-duration="{round(s['end'] - s['start'], 3)}" data-track-index="1" data-track-kind="graphics" data-width="1080" data-height="1920"></div>''' for s in TL['scenes'])
open(os.path.join(HERE, 'index.html'), 'w').write(f'''<!doctype html>
<html lang="hi" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <script src="assets/timeline.js"></script>
    <script src="assets/film.js"></script>
    <style>
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ width: 1080px; height: 1920px; overflow: hidden; background: #fbfaf6; }}
      #root {{ width: 100%; height: 100%; position: relative; font-family: "Archivo Black", sans-serif; }}
      #bg {{ position: absolute; inset: 0; background: #fbfaf6; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{DUR}" data-width="1080" data-height="1920">
      <div id="bg"></div>
      <!-- Scenes (canvas, drawn by assets/film.js from assets/timeline.js) -->
{hosts}
      <div id="title" data-composition-id="title" data-composition-src="compositions/title.html" data-start="0" data-duration="{B['title1']}" data-track-index="2" data-track-kind="graphics" data-width="1080" data-height="1920"></div>
      <div id="cards" data-composition-id="cards" data-composition-src="compositions/cards.html" data-start="{o0}" data-duration="{round(od, 3)}" data-track-index="2" data-track-kind="graphics" data-width="1080" data-height="1920"></div>
      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="{DUR}" data-track-index="3" data-track-kind="captions" data-width="1080" data-height="1920"></div>
      <!-- Voices (Kokoro hi), music and effects, mixed by mix.py -->
      <audio id="mix" class="clip" src="assets/mix.wav" data-start="0" data-duration="{DUR}" data-track-index="5" data-volume="1"></audio>
    </div>
    <script>
      window.__timelines["main"] = gsap.timeline({{ paused: true }});
    </script>
  </body>
</html>
''')
print(f'{len(TL["scenes"])} scenes, {len(groups)} caption groups, dur {DUR}')
