# Credits: "Why do onions make you cry?"

Paste into the video description:

> Music: "Upbeat Corporate" by Soundrider/Dope (Jamendo), CC BY 3.0, https://www.jamendo.com/track/1670486
> Voice: Piper TTS "bryce" voice (public-domain dataset). Sound effects: Pixabay.

- Voice: Piper `en_US-bryce-medium` (dataset licence: public domain). Commercial use OK.
- Music: CC BY 3.0. Attribution required (line above).
- SFX: Pixabay Content License (bundled with the HyperFrames media skill). No attribution required.
- Facts: alliinase and lachrymatory-factor synthase produce syn-propanethial-S-oxide
  when onion cells are damaged (Imai et al., Nature 419, 685, 2002).

Rebuild: audio assets are not committed. Regenerate the voice with
`python3 -m piper -m editing/voices/en_US-bryce-medium.onnx -f vo_raw.wav --length-scale 0.74 --sentence-silence 0.2 < vo.txt`,
normalize it to -16 LUFS into `assets/vo.wav`, fetch the music with `editing/tools/sfx.py`, then
`python3 build_captions.py && npx hyperframes@0.10.4 render`.
