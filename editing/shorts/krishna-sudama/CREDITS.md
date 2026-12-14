# Lord Krishna's One Promise: credits, upload copy and rebuild

Based on the channel owner's script (the story of Krishna and Sudama, as told in the Bhagavata Purana, Book 10).

- **Animation:** soft-3D, built in code with three.js (MIT; assets/vendor/LICENSE-three) and rendered with HyperFrames.
  No images, footage or AI-generated pictures. Characters, sets and the peacock feather are modelled and drawn in code.
- **Narration:** Kokoro-82M (Apache 2.0, commercial use OK), voice am_michael, offline; every line checked with faster-whisper.
- **Music:** composed in mix.py with CC0 samples (VS Chamber Orchestra: Community Edition and Versilian Community Sample
  Library, Versilian Studios): flute, harp, strings, glockenspiel, chimes; the tanpura drone is synthesised.
- **Sound effects:** Pixabay Content License (bundled with the HyperFrames media skill; no attribution required) plus synthesis.
- **Fonts:** Playfair Display, Montserrat, Archivo Black (SIL OFL 1.1).

No attribution is legally required for anything in this film.

## Upload copy (from the script)
- **Title:** Why Did Lord Krishna Bow Down Before a Poor Man? 🥺🙏
- **Hashtags:** #LordKrishna #HinduMythology #KrishnaStories #Sudama #HinduStories #SanatanDharma #Shorts
- **Thumbnail:** thumbnail.jpg ("KRISHNA'S TRUE FRIENDSHIP! ❤️")

## Rebuild
```bash
LIB=~/lemo-opuscar; PY=$LIB/.venv/bin/python
$PY $LIB/core/tts/tts.py lines.json voice/raw
python3 build_timeline.py && python3 build_project.py
LIB=$LIB $PY mix.py
npx hyperframes@0.10.4 render -o renders/krishna-sudama.mp4 --quality delivery
```
