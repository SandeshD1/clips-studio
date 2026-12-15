# जब खंभे से प्रकट हुए भगवान विष्णु (Narasimha): credits, upload copy and rebuild

Based on the channel owner's Hindi script (Prahlad and Narasimha, as told in the Bhagavata Purana).
Told for all ages: Hiranyakashipu's end is shown as his crown falling and his darkness dissolving into light.

- **Animation:** soft-3D, built in code with three.js (MIT; assets/vendor/LICENSE-three) and rendered with HyperFrames.
  No images, footage or AI-generated pictures. Narasimha (lion head, mane and kirit), Hiranyakashipu, Prahlad, the courtiers,
  the asura palace, the pillar that splits, Vishnu's chakra and the cloud heaven are all modelled in code.
- **Narration:** Piper with the hi_IN "pratham" voice (rhasspy/piper-voices), offline. **Voice licence: CC BY-NC-SA 4.0 (non-commercial).**
- **Music:** composed in mix.py with CC0 samples (VS Chamber Orchestra: Community Edition and Versilian Community Sample
  Library, Versilian Studios): bansuri-style flute, harp, strings, brass, timpani, gongs, bells, hand drums; drone, tanpura
  and the lion's roar synthesised.
- **Sound effects:** Pixabay Content License (bundled with the HyperFrames media skill; no attribution required) plus synthesis
  (heartbeats, cracking stone, falling rubble, the roar).
- **Fonts:** Mukta and Rozha One (SIL OFL 1.1, bundled in assets/fonts); Noto Color Emoji (SIL OFL 1.1) on the thumbnail.

The pratham voice is trained on data licensed CC BY-NC-SA 4.0 (model card: huggingface.co/rhasspy/piper-voices, hi/hi_IN/pratham). That allows
non-commercial use with credit ("Voice: Piper / pratham, CC BY-NC-SA 4.0"); a monetised channel would need a commercially licensed voice
(e.g. Kokoro hm_omega / hm_psi, Apache 2.0). Everything else in this film is free for commercial use.

## Upload copy (from the script)
- **Title:** जब खंभे से प्रकट हुए भगवान विष्णु! 😱🔥
- **Description:** जानिए भगवान विष्णु के नरसिंह अवतार की अद्भुत कहानी, जिन्होंने अपने परम भक्त प्रह्लाद की रक्षा की।
- **Hashtags:** #नरसिंहअवतार #भगवानविष्णु #प्रह्लाद #हिंदूमाइथोलॉजी #सनातनधर्म #Vishnu #Narasimha #Shorts
- **Thumbnail:** thumbnail.jpg ("खंभे से निकले भगवान! 😱🔥")

## Rebuild
```bash
python3 ../../tools/tts.py lines.json voice/raw
python3 build_timeline.py && python3 build_project.py
LIB=~/lemo-opuscar ~/lemo-opuscar/.venv/bin/python mix.py
npx hyperframes@0.10.4 render -o renders/narasimha.mp4 --quality delivery
```
