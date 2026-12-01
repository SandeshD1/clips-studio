# Aalsi Stickman Bana Hero: credits and rebuild

Based on the script "The Lazy Stickman Who Became a Hero" (supplied by the channel owner), adapted to spoken Hinglish.

- **Animation:** drawn in code (assets/film.js), no images or footage. HyperFrames (HTML-to-video).
- **Voices:** Kokoro-82M (Apache 2.0, commercial use OK), Hindi voices hf_alpha (narrator), hm_psi (Alex),
  hm_omega pitched down (villain), hf_beta pitched up (Chhotu). Offline; lines checked with faster-whisper.
- **Music:** composed in mix.py with CC0 samples: FreePats, VS Chamber Orchestra: Community Edition and
  Versilian Community Sample Library (Versilian Studios), via the Lemo-Opuscar sampler.
- **Sound effects:** Pixabay Content License (bundled with the HyperFrames media skill; no attribution required)
  plus effects synthesised in mix.py.
- **Font:** Archivo Black (SIL OFL 1.1).

No attribution is legally required for anything in this film.

## Rebuild
```bash
LIB=~/lemo-opuscar; PY=$LIB/.venv/bin/python
$PY $LIB/core/tts/tts.py lines.json voice/raw          # then pitch: see the ffmpeg rubberband lines in the project history
python3 build_timeline.py && python3 build_project.py
LIB=$LIB $PY mix.py                                     # assets/mix.wav
npx hyperframes@0.10.4 render -o renders/lazy-hero.mp4
```
