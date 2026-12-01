# The Last Human on Earth: credits and rebuild

Based on the script "The Last Human on Earth" (supplied by the channel owner).

- **Animation:** drawn in code (assets/film.js; stick-figure rig shared with the lazy-hero short), no images or footage. HyperFrames.
- **Voices:** Kokoro-82M (Apache 2.0, commercial use OK): am_onyx (narrator, pitched down, reverb), am_puck (Alex, room echo),
  af_sky (AI-900, ring-modulated, flanged, bit-crushed). Offline; every line checked with faster-whisper.
- **Music:** synthesised drones and pulses in mix.py, plus CC0 samples (FreePats; VS Chamber Orchestra: Community Edition, Versilian
  Studios) for brass, timpani, glass and crash, via the Lemo-Opuscar sampler.
- **Sound effects:** Pixabay Content License (bundled with the HyperFrames media skill; no attribution required) plus synthesis.
- **Font:** Archivo Black (SIL OFL 1.1).

No attribution is legally required for anything in this film.

## Rebuild
```bash
LIB=~/lemo-opuscar; PY=$LIB/.venv/bin/python
$PY $LIB/core/tts/tts.py lines.json voice/raw     # then process voice/raw -> voice/fx (ffmpeg chains in the project history)
python3 build_timeline.py && python3 build_project.py
LIB=$LIB $PY mix.py
npx hyperframes@0.10.4 render -o renders/last-human.mp4
```
