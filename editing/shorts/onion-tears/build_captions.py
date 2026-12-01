#!/usr/bin/env python3
"""Write compositions/captions.html from words.json (faster-whisper word timings).

Groups: up to 3 words, broken at sentence ends and pauses >= 0.15 s. One group
on screen at a time; the spoken word lights up in the accent colour.
Run: python3 build_captions.py
"""
import html
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
SKIP_UNTIL = 1.8  # the hook's title already shows "Why do onions make you cry?"
MAX_WORDS = 3

words = [w for w in json.loads((HERE / "words.json").read_text()) if w["s"] >= SKIP_UNTIL]
groups, cur = [], []
for i, w in enumerate(words):
    cur.append(w)
    nxt = words[i + 1] if i + 1 < len(words) else None
    if (len(cur) == MAX_WORDS or w["w"][-1] in ".?!," or nxt is None
            or nxt["s"] - w["e"] >= 0.15):
        groups.append(cur)
        cur = []

blocks, js = [], []
for gi, g in enumerate(groups):
    start = round(max(g[0]["s"] - 0.05, groups[gi - 1][-1]["e"] if gi else 0), 2)
    nxt_start = groups[gi + 1][0]["s"] - 0.05 if gi + 1 < len(groups) else g[-1]["e"] + 0.6
    end = round(max(min(nxt_start, g[-1]["e"] + 0.6), g[-1]["e"]), 2)
    gid = f"cap-{gi}"
    spans = " ".join(
        f'<span id="{gid}-w{wi}" class="cap-w">{html.escape(w["w"].upper())}</span>'
        for wi, w in enumerate(g))
    blocks.append(
        f'    <div id="{gid}" class="clip cap-group" data-start="{start}" '
        f'data-duration="{round(end - start, 2)}" data-track-index="1">'
        f'<div id="{gid}-in" class="cap-in">{spans}</div></div>')
    js.append(f'    tl.fromTo("#{gid}-in", {{ y: 24, opacity: 0 }}, '
              f'{{ y: 0, opacity: 1, duration: 0.12, ease: "power2.out" }}, {start});')
    for wi, w in enumerate(g):
        js.append(f'    tl.set("#{gid}-w{wi}", {{ color: "#ffd23f" }}, {w["s"]});')
        if wi < len(g) - 1:
            js.append(f'    tl.set("#{gid}-w{wi}", {{ color: "#ffffff" }}, {g[wi + 1]["s"]});')

out = f"""<template>
  <style>
    #root {{ position: absolute; inset: 0; }}
    .cap-group {{
      position: absolute; left: 140px; width: 760px; top: 1090px; height: 150px;
      display: flex; align-items: center; justify-content: center; text-align: center;
      overflow: visible;
    }}
    .cap-in {{
      font-family: "Archivo Black", sans-serif; font-size: 66px; line-height: 1.05; color: #fff;
      paint-order: stroke fill; -webkit-text-stroke: 12px #1b1030;
    }}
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
"""
(HERE / "compositions" / "captions.html").write_text(out)
print(f"{len(groups)} caption groups:", " | ".join(" ".join(w["w"] for w in g) for g in groups))
