#!/usr/bin/env bash
# Re-renders the intro video with real footage under the story scenes.
# Put clips in presentation/video/footage/ named after the scene they belong to (any length, any 16:9 size):
#   s0.mp4 campus establishing shot      s1.mp4 library, confused student     s2.mp4 student asks the teacher
#   s3.mp4 corridor, hesitant student    s4.mp4 friend in the canteen         s7.mp4 impact montage
# Scenes without a clip keep the built-in cinematic background. s5, s6 and s8 always use the real app screens.
# Then run:  bash compose.sh        -> ../BatchWise-Intro-Video.mp4 (overwrites the current one)
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out/seg
SCENES="s0:0:4 s1:4:17 s2:21:13 s3:34:13 s4:47:11 s5:58:12 s6:70:25 s7:95:11 s8:106:16"
LIST=""; USED=""
: > out/seg/list.txt
for sc in $SCENES; do
  IFS=: read -r id start dur <<< "$sc"
  if [ -f "footage/$id.mp4" ]; then
    USED="${USED:+$USED,}$id"
    ffmpeg -y -loglevel error -stream_loop -1 -i "footage/$id.mp4" -t "$dur" -an \
      -vf "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30,eq=saturation=0.9:contrast=1.04,format=yuv420p" \
      -c:v libx264 -crf 17 "out/seg/$id.mp4"
  else
    ffmpeg -y -loglevel error -f lavfi -i "color=c=black:s=1920x1080:r=30:d=$dur" -c:v libx264 -crf 17 -pix_fmt yuv420p "out/seg/$id.mp4"
  fi
  echo "file '$id.mp4'" >> out/seg/list.txt
done
if [ -z "$USED" ]; then echo "No clips in footage/. Nothing to do."; exit 1; fi
echo "Footage scenes: $USED"
ffmpeg -y -loglevel error -f concat -safe 0 -i out/seg/list.txt -c copy out/background.mp4
[ -f out/music.wav ] || python3 music.py out/music.wav 122
node render.js --footage "$USED" --out out/overlay.mov
ffmpeg -y -loglevel error -i out/background.mp4 -i out/overlay.mov -i out/music.wav \
  -filter_complex "[0:v][1:v]overlay=0:0:format=auto,format=yuv420p[v]" -map "[v]" -map 2:a \
  -c:v libx264 -preset medium -crf 18 -c:a aac -b:a 192k -shortest -movflags +faststart ../BatchWise-Intro-Video.mp4
echo "Wrote ../BatchWise-Intro-Video.mp4"
