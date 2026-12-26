#!/bin/bash
# Every 5 minutes: commit each agent's changes separately, "[name] ..." first, and push.
# Run in the background from the main session: bash 交接/autosave.sh [scratchpad folder] [rounds]
cd "$(dirname "$0")/.." || exit 1; S=${1:-/none}; R=${2:-22}
declare -A P=(
 [world]="site/js/world.js test/mirrors.html test/mirrors.cjs"
 [sim]="site/js/sim.js site/js/traffic.js site/js/events.js site/js/ego.js test/fair.mjs test/cover.mjs test/driver.mjs test/sim.test.mjs"
 [game]="site/js/game.js site/js/sound.js site/index.html test/play.cjs"
 [dangers]="site/js/events-more.js site/js/props.js test/more.mjs test/props.html test/props.cjs"
 [ph]="site/js/ph.js site/models/ph site/tex/ph build/ph test/ph.html test/ph.cjs"
 [fleet]="build/fleet.md"
 [cars]="site/js/models.js site/models build site/licenses.txt test/cars.html test/cars.cjs" # after ph and fleet: the rest of build/ and models/
)
save() { # name, paths...
  local a=$1; shift; local ok=() note=
  for f in "$@"; do [ -e "$f" ] && ok+=("$f"); git ls-files --error-unmatch "$f" >/dev/null 2>&1 && [ ! -e "$f" ] && ok+=("$f"); done
  [ ${#ok[@]} = 0 ] && return
  [ -n "$(find "${ok[@]}" -type f -size +9M 2>/dev/null | head -1)" ] && { echo "[$a] file over 9 MB, not saved"; return; }
  git add -A -- "${ok[@]}"; git diff --cached --quiet -- "${ok[@]}" && return
  for f in $(git diff --cached --name-only --diff-filter=d -- "${ok[@]}" | grep -E '\.(m|c)?js$'); do node --check "$f" 2>/dev/null || note=" (half-written: $f does not run yet)"; done
  git commit -qm "[$a] autosave$note

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01AyCa2AsLVRYr5F4RBgH4QD" -- "${ok[@]}" && echo "$(date +%H:%M) $(git log --oneline -1)"
}
for i in $(seq 1 "$R"); do
  if [ ! -e .git/index.lock ]; then
    for a in world sim game dangers ph fleet cars; do
      src=$a; [ $a = dangers ] && src=more; mkdir -p "交接/草稿/$a" # small scripts from the scratch folder, no downloads
      [ -d "$S/$src" ] && find "$S/$src" -maxdepth 1 -type f -size -80k \( -name '*.py' -o -name '*.mjs' -o -name '*.cjs' -o -name '*.js' -o -name '*.sh' -o -name '*.html' -o -name '*.md' \) -exec cp -u {} "交接/草稿/$a/" \;
      save $a ${P[$a]} "交接/记录/$a.md" "交接/草稿/$a"
    done
    save main 交接 截图 进度.md CLAUDE.md 交接文档.md site test
    git push -q 2>&1 | tail -1; [ "$(git rev-parse HEAD)" = "$(git rev-parse @{u})" ] || echo "$(date +%H:%M) push did not go through"
  fi
  sleep 300
done
