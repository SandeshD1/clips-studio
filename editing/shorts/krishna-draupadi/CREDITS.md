# जब भगवान कृष्ण ने अपने भक्त की लाज बचाई (Krishna saves Draupadi): credits, upload copy and rebuild

Based on the channel owner's Hindi script (the dice game and Draupadi's vastraharan in the Mahabharata's Sabha Parva).
Told with restraint: Draupadi stays fully clothed throughout. The miracle is shown as an endless sari unfurling as a ribbon.

- **Animation:** soft-3D, built in code with three.js (MIT; assets/vendor/LICENSE-three) and rendered with HyperFrames.
  No images, footage or AI-generated pictures. Krishna, Draupadi, the Kauravas, the Pandavas, Bhishma, Drona, the Hastinapur
  court, the cloud heaven and every prop are modelled in code.
- **Narration:** Kokoro-82M (Apache 2.0, commercial use OK), Hindi voices hm_omega (narrator) and hf_alpha (Draupadi), offline.
- **Music:** composed in mix.py with CC0 samples (VS Chamber Orchestra: Community Edition and Versilian Community Sample
  Library, Versilian Studios): bansuri-style flute, harp, strings, brass, timpani, gongs, bells, hand drums; drone and tanpura synthesised.
- **Sound effects:** Pixabay Content License (bundled with the HyperFrames media skill; no attribution required) plus synthesis
  (dice, coins, footsteps, cloth whooshes, the fall).
- **Fonts:** Mukta and Rozha One (SIL OFL 1.1, bundled in assets/fonts); Noto Color Emoji (SIL OFL 1.1) on the thumbnail.

No attribution is legally required for anything in this film.

## Upload copy (from the script)
- **Title:** जब सबने साथ छोड़ दिया, तब कृष्ण ने बचाई द्रौपदी की लाज! 😱🙏
- **Description:** महाभारत की एक ऐसी घटना जिसने पूरी दुनिया को भगवान श्रीकृष्ण की महिमा दिखाई। ❤️
- **Hashtags:** #श्रीकृष्ण #महाभारत #द्रौपदी #भगवानकृष्ण #सनातनधर्म #Krishna #HinduMythology #Shorts
- **Thumbnail:** thumbnail.jpg ("जब सबने छोड़ा साथ, कृष्ण बने सहारा! 🙏")

## Rebuild
```bash
LIB=~/lemo-opuscar; PY=$LIB/.venv/bin/python
$PY $LIB/core/tts/tts.py lines.json voice/raw
python3 build_timeline.py && python3 build_project.py
LIB=$LIB $PY mix.py
npx hyperframes@0.10.4 render -o renders/krishna-draupadi.mp4 --quality delivery
```
