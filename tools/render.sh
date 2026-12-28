#!/bin/bash
set -eo pipefail
python3 tools/depth.py
g++ -O3 -ffast-math -march=native -fopenmp tools/render.cpp -o /tmp/render
for p in ${SHOTS:-0 1}; do
 size=1672x940; [ $p = 1 ] && size=900x1600
 /tmp/render $p 0 120 1 | ffmpeg -loglevel error -f rawvideo -pixel_format rgb24 -video_size $size -framerate 60 -i - -pix_fmt yuv420p -c:v libx264 -vf "unsharp=5:5:0.38:3:3:0" -preset fast -keyint_min 5 -sc_threshold 0 -crf 19 -g 5 -bf 0 -movflags +faststart -an -y /tmp/atelier$p.mp4
 ffmpeg -loglevel error -i /tmp/atelier$p.mp4 -frames:v 1 -quality 90 -y /tmp/cover$p.webp
 du -h /tmp/atelier$p.mp4
 cp /tmp/atelier$p.mp4 /tmp/cover$p.webp public/
 python3 tools/index.py $p
done
