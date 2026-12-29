#!/bin/bash
# frames.sh video.mp4 out.jpg [n=6] : n frames spread across the video, side by side, plus the poster if given as $4
V=$1; O=$2; N=${3:-6}; D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V"); T=$(mktemp -d); IN=""
for i in $(seq 0 $((N-1))); do t=$(python3 -c "print(round(($i+0.5)*$D/$N,2))"); ffmpeg -loglevel error -y -ss $t -i "$V" -frames:v 1 -vf "scale=360:-1,drawtext=text='$t s':x=8:y=8:fontsize=20:fontcolor=yellow:box=1:boxcolor=black" $T/f$i.jpg 2>/dev/null || ffmpeg -loglevel error -y -ss $t -i "$V" -frames:v 1 -vf scale=360:-1 $T/f$i.jpg; IN="$IN -i $T/f$i.jpg"; done
if [ -n "$4" ]; then ffmpeg -loglevel error -y -i "$4" -vf scale=360:-1 $T/p.jpg; IN="$IN -i $T/p.jpg"; N=$((N+1)); fi
ffmpeg -loglevel error -y $IN -filter_complex "hstack=inputs=$N" "$O"; rm -rf $T
