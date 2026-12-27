#!/bin/bash
# Who has saved what: last finished step and last autosave per agent, files not committed yet, commits not pushed.
#   bash 交接/check.sh            once
#   bash 交接/check.sh watch 40   keeps checking; ends (and says why) as soon as something is wrong: not pushed, autosave not running, or changed files without a finished step for 40 minutes
cd "$(dirname "$0")/.." || exit 1; . 交接/paths.sh; b=$(git branch --show-current); now() { date +%s; }
look() { local bad=0 a f t n s; git fetch -q origin "$b"; s=$(git rev-list --count FETCH_HEAD..HEAD); [ "$s" -gt 0 ] && { echo "!! $s commits not pushed"; bad=1; }
  pgrep -f 'autosave\.sh' >/dev/null || { echo "!! autosave is not running"; bad=1; }
  for a in ${WHO:-world cars game ph dangers}; do set -f; f=$(git status --porcelain -- ${P[$a]} | wc -l); set +f; t=$(git log -1 --format=%ct --invert-grep --grep=autosave --grep='$^' HEAD -- "交接/计划/$a.md" 2>/dev/null)
    t=$(git log --format='%ct %s' -300 | grep -F "[$a]" | grep -v autosave | head -1); t=${t:-$(now) no step yet}; n=$(( ($(now) - ${t%% *}) / 60 )); s=$(git log --format='%ct %s' -60 | grep -F "[$a] autosave" | head -1)
    printf '%-8s %s/%s  last step %3d min ago: %s | autosave %s | %d files not committed\n' $a "$(grep -c '^- \[x\]' 交接/计划/$a.md)" "$(grep -c '^- \[.\]' 交接/计划/$a.md)" $n "$(echo "${t#* }" | cut -c1-60)" "${s:+$(( ($(now) - ${s%% *}) / 60 )) min ago}" $f
    [ -n "$1" ] && [ $n -gt "$1" ] && [ -n "$s" ] && [ $(( $(now) - ${s%% *} )) -lt 1500 ] && { echo "!! $a works without a finished step for $n min"; bad=1; }
  done; return $bad; }
[ "$1" = watch ] || { look; exit; }
while sleep 300; do o=$(look "${2:-40}") && continue; sleep 60; o=$(look "${2:-40}") || { echo "$o"; exit 0; }; done
