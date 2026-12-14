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
COL = {'narrator': '#fff6e6'}
NAME = {'narrator': ''}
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
    .cap-in {{ font-family: "Montserrat", sans-serif; font-weight: 800; line-height: 1.12; background: rgba(8,14,48,.58); border-radius: 30px; padding: 14px 26px 16px; box-shadow: 0 8px 30px rgba(0,0,0,.35); }}
    .cap-t {{ display: block; font-size: 50px; text-shadow: 0 2px 10px rgba(0,0,0,.35); -webkit-text-stroke: 0; paint-order: stroke fill; }}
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
    #ti {{ position: absolute; left: 120px; width: 720px; top: 320px; text-align: center; font-family: "Playfair Display", serif; font-weight: 900; color: #eaf2ff; line-height: 1.0; text-shadow: 0 4px 24px rgba(0,10,60,.7), 0 0 20px rgba(110,170,255,.7); }}
    #ti-a {{ display: block; font-size: 52px; letter-spacing: .04em; }}
    #ti-b {{ display: block; font-size: 88px; color: #8fc0ff; }}
  </style>
  <div id="root" data-composition-id="title" data-width="1080" data-height="1920">
    <div id="ti" class="clip" data-start="0" data-duration="{B['title1']}" data-track-index="1"><span id="ti-a">WHY DID LORD SHIVA</span><span id="ti-b">DRINK POISON?</span></div>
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
o0 = B['card1']; c1, c2 = 0, B['card2'] - o0; od = DUR - o0
HEART = '<svg viewBox="0 0 40 60" width="56" height="84" style="display:block;margin:0 auto 14px"><g fill="none" stroke="#9fd0ff" stroke-width="4" stroke-linecap="round"><path d="M20 58 V12"/><path d="M6 6 V20 Q6 30 20 30 Q34 30 34 20 V6"/><path d="M20 4 V14"/></g><g fill="#9fd0ff"><path d="M6 0 L10 8 H2Z"/><path d="M34 0 L38 8 H30Z"/><path d="M20 0 L24 8 H16Z"/></g></svg>'
w('cards.html', f'''<template>
  <style>
    #root {{ position: absolute; inset: 0; }}
    .card {{ position: absolute; left: 120px; width: 720px; text-align: center; }}
    #k1 {{ top: 330px; font-family: "Playfair Display", serif; font-weight: 800; font-style: italic; color: #fff6e6; font-size: 46px; line-height: 1.2; text-shadow: 0 4px 22px rgba(60,30,60,.75); }}
    #k1a {{ background: rgba(14,16,44,.55); padding: 16px 30px 20px; border-radius: 26px; }}
    #k2 {{ top: 560px; font-family: "Montserrat", sans-serif; font-weight: 900; color: #ffffff; font-size: 60px; line-height: 1.05; text-shadow: 0 4px 26px rgba(0,20,80,.8), 0 0 22px rgba(110,170,255,.7); }}
  </style>
  <div id="root" data-composition-id="cards" data-width="1080" data-height="1920">
    <div id="k1" class="clip card" data-start="{c1}" data-duration="{round(od - c1, 2)}" data-track-index="1"><span id="k1a" style="display:inline-block">“True greatness lies in<br>protecting others.”</span></div>
    <div id="k2" class="clip card" data-start="{c2}" data-duration="{round(od - c2, 2)}" data-track-index="1"><span id="k2a" style="display:inline-block">{HEART}SHIVA DRANK THE DEADLIEST POISON!</span></div>
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    tl.fromTo("#k1a", {{ opacity: 0, y: 30 }}, {{ opacity: 1, y: 0, duration: 1.0, ease: "power3.out" }}, {c1} + .1);
    tl.fromTo("#k2a", {{ opacity: 0, scale: .7 }}, {{ opacity: 1, scale: 1, duration: .7, ease: "back.out(2.2)" }}, {c2});
    tl.fromTo("#k2a svg", {{ scale: 1 }}, {{ scale: 1.18, duration: .35, yoyo: true, repeat: 5, ease: "sine.inOut", transformOrigin: "50% 50%" }}, {c2} + .8);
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
    
    <style>
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ width: 1080px; height: 1920px; overflow: hidden; background: #050a1e; }}
      #root {{ width: 100%; height: 100%; position: relative; font-family: "Archivo Black", sans-serif; }}
      #bg {{ position: absolute; inset: 0; background: #02040c; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{DUR}" data-width="1080" data-height="1920">
      <div id="bg"></div>
      <!-- The soft-3D world (three.js + bloom, assets/world3d.js) -->
{hosts}
      <div id="title" data-composition-id="title" data-composition-src="compositions/title.html" data-start="0" data-duration="{B['title1']}" data-track-index="2" data-track-kind="graphics" data-width="1080" data-height="1920"></div>
      <div id="cards" data-composition-id="cards" data-composition-src="compositions/cards.html" data-start="{o0}" data-duration="{round(od, 3)}" data-track-index="2" data-track-kind="graphics" data-width="1080" data-height="1920"></div>
      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="{DUR}" data-track-index="3" data-track-kind="captions" data-width="1080" data-height="1920"></div>
      <!-- Narration (Kokoro en), score, damru and effects, mixed by mix.py -->
      <audio id="mix" class="clip" src="assets/mix.wav" data-start="0" data-duration="{DUR}" data-track-index="5" data-volume="1"></audio>
    </div>
    <script>
      window.__timelines["main"] = gsap.timeline({{ paused: true }});
    </script>
  </body>
</html>
''')
print(f'{len(TL["shots"])} shots, {len(groups)} caption groups, dur {DUR}')
