#!/bin/bash
# Safety net between steps. Every 3 minutes: collect each agent's current files on the shared branch and push.
# Run in the background from the main session: bash 交接/autosave.sh [scratchpad folder] [rounds]
cd "$(dirname "$0")/.." || exit 1; . 交接/paths.sh; S=${1:-/none}; R=${2:-120}
save() { # name, paths...
  local a=$1; shift; local ok=() note= f; set -f
  for f in "$@"; do case $f in :*) ok+=("$f");; *) { [ -e "$f" ] || [ -n "$(git ls-files -- "$f")" ]; } && ok+=("$f");; esac; done; set +f
  git add -A -- "${ok[@]}" || return; git diff --cached --quiet -- "${ok[@]}" && return
  while read -r f; do [ "$(stat -c %s "$f")" -gt 9000000 ] && { git reset -q -- "$f"; echo "[$a] $f is over 9 MB, left out"; }; done < <(git -c core.quotepath=off diff --cached --name-only --diff-filter=d -- "${ok[@]}")
  for f in $(git diff --cached --name-only --diff-filter=d -- "${ok[@]}" | grep -E '\.(m|c)?js$'); do node --check "$f" 2>/dev/null || note=" (half-written: $f does not run yet)"; done
  git commit -qm "[$a] autosave$note" -m "$TRAILER" && echo "$(date +%H:%M) $(git log --oneline -1)"
}
for i in $(seq 1 "$R"); do
  ( flock -w 100 9 || exit; git reset -q
    for a in core sim dangers cars things trees cn ph world game fleet; do
      src=$a; [ $a = dangers ] && src=more; mkdir -p "交接/草稿/$a" # small scripts from the scratch folder, no downloads
      [ -d "$S/$src" ] && find "$S/$src" -maxdepth 1 -type f -size -80k \( -name '*.py' -o -name '*.mjs' -o -name '*.cjs' -o -name '*.js' -o -name '*.sh' -o -name '*.html' -o -name '*.md' \) -exec cp -u {} "交接/草稿/$a/" \;
      set -f; save $a ${P[$a]} $(notes $a); set +f
    done
    save main 交接 截图 进度.md CLAUDE.md 交接文档.md site test
    git push -q origin "HEAD:$(git branch --show-current)" 2>&1 | tail -1; [ "$(git rev-parse HEAD)" = "$(git rev-parse '@{u}')" ] || echo "$(date +%H:%M) push did not go through"
  ) 9>.git/ds.lock
  [ $i -lt $R ] && sleep 180
done
exit 0 # all rounds done
