# sh finish.sh [out/film/film.mp4] [out/sound/film.wav]     the finished files, into out/final
set -e; cd "$(dirname "$0")"; mkdir -p out/final; FILM=${1:-out/film/film.mp4}; SOUND=${2:-out/sound/film.wav}
# The frames are full-range JPEG colour. Players expect video in TV range, or the greys turn black.
C="scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p"
T="-color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart"
if [ -f "$SOUND" ]; then A="-i $SOUND -map 0:v -map 1:a -c:a aac -b:a 256k"; else A="-an"; echo "no sound yet: silent files"; fi
ffmpeg -v error -y -i "$FILM" $A -vf "$C" -c:v libx264 -preset medium -crf 17 $T out/final/film.mp4
ffmpeg -v error -y -i "$FILM" $A -vf "fps=30,$C" -c:v libx264 -preset medium -crf 25 $T out/final/film-web.mp4
ls -la out/final
