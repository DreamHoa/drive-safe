#!/bin/bash
# An agent has finished a step of its plan: commit only that agent's own files on the session's branch and push.
#   bash 交接/step.sh <agent> "<step number>/<total> <what is done>"
cd "$(dirname "$0")/.." || exit 1; . 交接/paths.sh; a=$1; msg=$2
[ -n "${P[$a]}" ] && [ -n "$msg" ] || { echo "usage: step.sh <${!P[*]}> \"3/8 what is done\""; exit 1; }
[ -s "交接/计划/$a.md" ] || { echo "write 交接/计划/$a.md first"; exit 1; }
exec 9>.git/ds.lock; flock -w 100 9 || { echo "busy, try again"; exit 1; }
git reset -q; set -f; have=(); for f in ${P[$a]} $(notes $a); do case $f in :*) have+=("$f");; *) { [ -e "$f" ] || [ -n "$(git ls-files -- "$f")" ]; } && have+=("$f");; esac; done; set +f
git add -A -- "${have[@]}" || exit 1
git diff --cached --quiet && { echo "nothing new to save"; exit 0; }
git -c core.quotepath=off diff --cached --name-only | grep -q "^交接/计划/$a.md$" || echo "note: 交接/计划/$a.md is unchanged - tick the step off there"
git commit -qm "[$a] $msg" -m "$TRAILER" || exit 1; c=$(git rev-parse --short HEAD); b=$(git branch --show-current)
for i in 1 2 3; do git push -q origin "HEAD:$b" && { echo "saved $c on $b: [$a] $msg"; exit 0; }; sleep $((i * 3)); done; echo "saved locally $c, push failed"; exit 1
