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

# ── the 3D world: one composition, a WebGL canvas plus a 2D overlay, drawn by assets/world3d.js
w('world.html', f'''<template>
  <style>
    #root {{ position: absolute; inset: 0; }}
    #world-cv, #world-ov {{ position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }}
  </style>
  <div id="root" data-composition-id="world" data-width="1080" data-height="1920">
    <canvas id="world-cv" width="1080" height="1920"></canvas>
    <canvas id="world-ov" width="1080" height="1920"></canvas>
  </div>
  <script>
    const cv = document.getElementById("world-cv"), ov = document.getElementById("world-ov");
    window.__hf = window.__hf || {{}}; window.__hf.buildReady = window.__hf.buildReady || {{}};
    window.__hf.buildReady["world"] = import("./assets/world3d.js").then((m) => {{
      const world = m.createWorld(cv, ov), o = {{ t: 0 }};
      const tl = gsap.timeline({{ paused: true }});
      tl.fromTo(o, {{ t: 0 }}, {{ t: {DUR}, duration: {DUR}, ease: "none", onUpdate: () => world.render(o.t) }}, 0);
      world.render(0);
      window.__timelines["world"] = tl;
    }});
  </script>
</template>
''')

# ── captions: Hinglish groups, one on screen at a time
COL = {'narrator': '#e9eef8', 'alex': '#ffffff', 'ai': '#38e8ff'}
NAME = {'narrator': '', 'alex': 'ALEX', 'ai': 'AI-900'}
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
    .cap-in {{ font-family: "Archivo Black", sans-serif; line-height: 1.05; background: rgba(8,14,40,.62); border-radius: 30px; padding: 14px 26px 16px; box-shadow: 0 8px 30px rgba(0,0,0,.35); }}
    .cap-t {{ display: block; font-size: 52px; -webkit-text-stroke: 0; paint-order: stroke fill; }}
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
    #ti {{ position: absolute; left: 120px; width: 720px; top: 330px; text-align: center; font-family: "Archivo Black", sans-serif; color: #e9f6ff; line-height: .98; text-shadow: 0 0 24px #38e8ff; }}
    #ti-a {{ display: block; font-size: 58px; letter-spacing: .08em; }}
    #ti-b {{ display: block; font-size: 96px; color: #38e8ff; }}
  </style>
  <div id="root" data-composition-id="title" data-width="1080" data-height="1920">
    <div id="ti" class="clip" data-start="0" data-duration="{B['title1']}" data-track-index="1"><span id="ti-a">THE LAST HUMAN</span><span id="ti-b">ON EARTH</span></div>
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    tl.fromTo("#ti-a", {{ y: -40, opacity: 0 }}, {{ y: 0, opacity: 1, duration: .3, ease: "back.out(2)" }}, .05);
    tl.fromTo("#ti-b", {{ scale: 1.25, opacity: 0, filter: "blur(10px)" }}, {{ scale: 1, opacity: 1, filter: "blur(0px)", duration: .6, ease: "power3.out" }}, .35);
    tl.to("#ti", {{ y: -30, opacity: 0, duration: .25, ease: "power2.in" }}, {B['title1'] - .3});
    window.__timelines["title"] = tl;
  </script>
</template>
''')
o0 = next(s['start'] for s in TL['scenes'] if s['id'] == 'end')
c1, c2 = B['tbc'] - o0, B['bigger'] - o0; od = DUR - o0
w('cards.html', f'''<template>
  <style>
    #root {{ position: absolute; inset: 0; }}
    .card {{ position: absolute; left: 120px; width: 720px; text-align: center; font-family: "Archivo Black", sans-serif; }}
    #k1 {{ top: 700px; color: #ffffff; font-size: 64px; letter-spacing: .04em; text-shadow: 0 0 30px #38e8ff; }}
    #k2 {{ top: 900px; color: #ff2a3a; font-size: 40px; letter-spacing: .06em; text-shadow: 0 0 26px #ff2a3a; }}
  </style>
  <div id="root" data-composition-id="cards" data-width="1080" data-height="1920">
    <div id="k1" class="clip card" data-start="{c1}" data-duration="{round(od - c1, 2)}" data-track-index="1"><span id="k1a" style="display:inline-block">TO BE CONTINUED...</span></div>
    <div id="k2" class="clip card" data-start="{c2}" data-duration="{round(od - c2, 2)}" data-track-index="1"><span id="k2a" style="display:inline-block">SOMETHING BIGGER IS COMING.</span></div>
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    tl.fromTo("#k1a", {{ opacity: 0, scale: 1.35, filter: "blur(8px)" }}, {{ opacity: 1, scale: 1, filter: "blur(0px)", duration: 1.2, ease: "power3.out" }}, {c1});
    tl.fromTo("#k2a", {{ opacity: 0, y: 20 }}, {{ opacity: 1, y: 0, duration: .8, ease: "power2.out" }}, {c2});
    tl.fromTo("#k2a", {{ x: 0 }}, {{ x: 6, duration: .05, yoyo: true, repeat: 5, ease: "none" }}, {c2} + .9);
    window.__timelines["cards"] = tl;
  </script>
</template>
''')

# ── root
hosts = f'''      <div id="world" data-composition-id="world" data-composition-src="compositions/world.html" data-start="0" data-duration="{DUR}" data-track-index="1" data-track-kind="graphics" data-width="1080" data-height="1920"></div>'''
open(os.path.join(HERE, 'index.html'), 'w').write(f'''<!doctype html>
<html lang="en" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <script src="assets/timeline.js"></script>
    <script src="assets/shared2d.js"></script>
    <style>
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ width: 1080px; height: 1920px; overflow: hidden; background: #02040c; }}
      #root {{ width: 100%; height: 100%; position: relative; font-family: "Archivo Black", sans-serif; }}
      #bg {{ position: absolute; inset: 0; background: #02040c; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{DUR}" data-width="1080" data-height="1920">
      <div id="bg"></div>
      <!-- The soft-3D world (three.js, assets/world3d.js) -->
{hosts}
      <div id="title" data-composition-id="title" data-composition-src="compositions/title.html" data-start="0" data-duration="{B['title1']}" data-track-index="2" data-track-kind="graphics" data-width="1080" data-height="1920"></div>
      <div id="cards" data-composition-id="cards" data-composition-src="compositions/cards.html" data-start="{o0}" data-duration="{round(od, 3)}" data-track-index="2" data-track-kind="graphics" data-width="1080" data-height="1920"></div>
      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="{DUR}" data-track-index="3" data-track-kind="captions" data-width="1080" data-height="1920"></div>
      <!-- Voices (Kokoro en, processed per character), score and effects, mixed by mix.py -->
      <audio id="mix" class="clip" src="assets/mix.wav" data-start="0" data-duration="{DUR}" data-track-index="5" data-volume="1"></audio>
    </div>
    <script>
      window.__timelines["main"] = gsap.timeline({{ paused: true }});
    </script>
  </body>
</html>
''')
print(f'{len(TL["scenes"])} scenes, {len(groups)} caption groups, dur {DUR}')
