#!/usr/bin/env bash
# Mix narration + background music onto out/silent.mp4 -> out/final.mp4
# Music is ducked under the voice (sidechain) and faded out at the end.
set -euo pipefail
cd "$(dirname "$0")"
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 out/silent.mp4)
FADE_START=$(python3 -c "print(max(0, $DUR - 2.0))")
ffmpeg -y -v error -i out/silent.mp4 -i audio/voice.mp3 -i audio/music.mp3 -filter_complex "
  [1:a]loudnorm=I=-15:TP=-1.5:LRA=9,aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,apad=whole_dur=${DUR},asplit=2[v][sc];
  [2:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=0.32,apad=whole_dur=${DUR},atrim=0:${DUR},afade=t=out:st=${FADE_START}:d=2[m];
  [m][sc]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[md];
  [v][md]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.95,atrim=0:${DUR}[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -movflags +faststart out/final.mp4
echo "out/final.mp4"
