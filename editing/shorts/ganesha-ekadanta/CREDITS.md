# Why Did Lord Ganesha Lose His Own Tusk?: credits, upload copy and rebuild

Based on the channel owner's script (Ganesha as the scribe of the Mahabharata, as told in the Mahabharata's Adi Parva tradition).

- **Animation:** soft-3D, built in code with three.js (MIT; assets/vendor/LICENSE-three) and rendered with HyperFrames.
  No images, footage or AI-generated pictures. Ganesha, Vyasa, Mooshak, the ashram, the lotus and every prop are modelled in code.
- **Narration:** Kokoro-82M (Apache 2.0, commercial use OK), voice am_michael, offline; every line checked with whisper.
- **Music:** composed in mix.py with CC0 samples (VS Chamber Orchestra: Community Edition and Versilian Community Sample
  Library, Versilian Studios): flute, harp, strings, brass, timpani, gongs, bells, hand drums; drone and tanpura synthesised.
- **Sound effects:** Pixabay Content License (bundled with the HyperFrames media skill; no attribution required) plus synthesis
  (birdsong, rustling leaves, the quill's crack, the tusk breaking, heartbeats).
- **Fonts:** Playfair Display, Montserrat, Archivo Black (SIL OFL 1.1); Noto Color Emoji (SIL OFL 1.1) on the thumbnail.

No attribution is legally required for anything in this film.

## Upload copy (from the script)
- **Title:** Why Does Lord Ganesha Have Only One Tusk? 😱🐘
- **Description:** Discover the fascinating Hindu mythology story behind Lord Ganesha's broken tusk and how he helped write the Mahabharata.
- **Hashtags:** #LordGanesha #Ganesh #HinduMythology #Mahabharata #SanatanDharma #HinduStories #Shorts
- **Thumbnail:** thumbnail.jpg ("GANESHA BROKE HIS OWN TUSK! 😱")

## Rebuild
```bash
LIB=~/lemo-opuscar; PY=$LIB/.venv/bin/python
$PY $LIB/core/tts/tts.py lines.json voice/raw
python3 build_timeline.py && python3 build_project.py
LIB=$LIB $PY mix.py
npx hyperframes@0.10.4 render -o renders/ganesha-ekadanta.mp4 --quality delivery
```
