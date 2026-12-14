# Why Did Lord Shiva Drink Poison?: credits, upload copy and rebuild

Based on the channel owner's script (Samudra Manthan and Neelkanth, as told in the Bhagavata and Vishnu Puranas).

- **Animation:** soft-3D, built in code with three.js (MIT; assets/vendor/LICENSE-three) and rendered with HyperFrames.
  No images, footage or AI-generated pictures. Characters, Mount Mandara, Vasuki, Kailash and the trishul are modelled in code.
- **Narration:** Kokoro-82M (Apache 2.0, commercial use OK), voice am_michael, offline; every line checked with whisper.
- **Music:** composed in mix.py with CC0 samples (VS Chamber Orchestra: Community Edition and Versilian Community Sample
  Library, Versilian Studios): strings, brass, timpani, gongs, bells, flute; the drone, tanpura and damru are synthesised.
- **Sound effects:** Pixabay Content License (bundled with the HyperFrames media skill; no attribution required) plus synthesis
  (waves, rope creaks, thunder, bubbling poison, heartbeats).
- **Fonts:** Playfair Display, Montserrat, Archivo Black (SIL OFL 1.1).

No attribution is legally required for anything in this film.

## Upload copy (from the script)
- **Title:** Why Did Lord Shiva Drink the Deadliest Poison? 😱🔱
- **Hashtags:** #LordShiva #Mahadev #Neelkanth #HinduMythology #SanatanDharma #ShivaStories #Shorts
- **Thumbnail:** thumbnail.jpg ("SHIVA DRANK THE DEADLIEST POISON! 🔱")

## Rebuild
```bash
LIB=~/lemo-opuscar; PY=$LIB/.venv/bin/python
$PY $LIB/core/tts/tts.py lines.json voice/raw
python3 build_timeline.py && python3 build_project.py
LIB=$LIB $PY mix.py
npx hyperframes@0.10.4 render -o renders/shiva-neelkanth.mp4 --quality delivery
```
