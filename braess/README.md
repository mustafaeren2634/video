# Braess Paradox Short (test video)

Vertical 9:16 animated short, ~62 s.

Pipeline:
1. Narration + word timings: ElevenLabs TTS (`audio/voice.mp3`) + speech-to-text (`audio/words.json`).
2. Scene stills: one AI image per shot, listed in `shots.json` (`images/<id>.jpg`).
3. Optional AI video clips for key shots (`clips/<id>.mp4`); used instead of the still when present.
4. `python3 render.py` -> `out/silent.mp4`: camera moves on stills, crossfades, word-by-word captions, sign overlay.
5. `./mix.sh` -> `out/final.mp4`: narration + ducked background music (`audio/music.mp3`).

Requires: ffmpeg, Python 3 with opencv-python-headless, numpy, pillow.
Media folders are git-ignored.
