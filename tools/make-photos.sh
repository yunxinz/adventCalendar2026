#!/bin/zsh
# Makes the web-sized photographs in photos/ from the pictures of a folder.
#
#   zsh tools/make-photos.sh [folder]        the folder is pictures/ unless another one is named
#
# In the folder each day is a pair of files that carry the day's number: 1.png with 1(1).png, 2.png with 2(1).png,
# up to 25 ("1 (1).png" with a space is taken too). Of a pair, the larger file is the photograph and the square one
# its thumbnail, whichever of the two carries the "(1)".
#
# Output: photos/day-N.jpg (long edge at most 2000 px) and photos/day-N-thumb.jpg (at most 480 px square).
# Everything that is not picture is dropped on the way: EXIF with the GPS position, the camera, the time.
# The folder itself is not touched. photos/ is made anew on every run, so a picture that has changed or moved
# to another day does not leave an old copy behind.
set -eu
cd "${0:h}/.."
src="${1:-pictures}"
mkdir -p photos
rm -f photos/day-*.jpg(N)
# photographs from a phone often carry a wide-colour profile; they are changed to plain sRGB on the way
typeset -a conv
SRGB="/System/Library/ColorSync/Profiles/sRGB Profile.icc"
[[ -f "$SRGB" ]] && conv=(-profile "$SRGB")

pixels () { magick identify -format '%[fx:int(w*h)]' "$1" 2>/dev/null || echo 0; }

missing=0
for n in {1..25}; do
  # the day's files, and only them: 1.png and 1(1).png, not 10.png. The pattern is kept in a variable so that
  # its backslashes reach the regular expression
  re="^$n( ?\\([0-9]+\\))?\\.[A-Za-z0-9]+\$"
  pair=()
  for f in "$src"/"$n"*.*(N); do
    [[ "${f:t}" =~ $re ]] && pair+=("$f")
  done
  [[ ${#pair} -le 2 ]] || { printf 'day %s: more than two files are named after it in %s\n' $n "$src" >&2; exit 1; }
  if [[ ${#pair} -eq 0 ]]; then
    printf 'day %-2s no picture named %s in %s\n' $n "$n.png" "$src"
    missing=$((missing + 1))
    continue
  fi
  full="${pair[1]}"
  thumb="${pair[2]:-}"
  if [[ -n "$thumb" && "$(pixels "$thumb")" -gt "$(pixels "$full")" ]]; then
    swap=$full; full=$thumb; thumb=$swap
  fi
  out=$(printf 'photos/day-%d' $n)
  magick "$full" -auto-orient "${conv[@]}" -strip -resize '2000x2000>' -sampling-factor 4:2:0 -interlace Plane -quality 80 "$out.jpg"
  if [[ -n "$thumb" ]]; then
    magick "$thumb" -auto-orient "${conv[@]}" -strip -resize '480x480>' -sampling-factor 4:2:0 -interlace Plane -quality 80 "$out-thumb.jpg"
  else
    # no thumbnail came with the picture: the middle square of the photograph stands in
    magick "$full" -auto-orient "${conv[@]}" -strip -resize '480x480^' -gravity center -extent 480x480 -sampling-factor 4:2:0 -interlace Plane -quality 80 "$out-thumb.jpg"
  fi
  printf 'day %-2s %s\n' $n "${full:t}"
done
[[ $missing -eq 0 ]] || { printf '\n%d of the 25 days have no picture.\n' $missing; exit 1; }
