#!/bin/bash
# An agent has finished a step of its plan: save it on the agent's own branch and push.
#   bash 交接/step.sh <agent> "<step number>/<total> <what is done>"
# The shared working folder is not touched: only the agent's own files go into the commit.
cd "$(dirname "$0")/.." || exit 1; . 交接/paths.sh; a=$1; msg=$2
[ -n "${P[$a]}" ] && [ -n "$msg" ] || { echo "usage: step.sh <${!P[*]}> \"3/8 what is done\""; exit 1; }
[ -s "交接/计划/$a.md" ] || { echo "write 交接/计划/$a.md first"; exit 1; }
exec 9>.git/ds.lock; flock -w 60 9 || { echo "busy, try again"; exit 1; }
b=$BASE-$a; ref=refs/heads/$b; tip=$(git rev-parse -q --verify $ref || git rev-parse HEAD); export GIT_INDEX_FILE=$PWD/.git/index.$a; rm -f "$GIT_INDEX_FILE"
git read-tree "$tip"; set -f; have=(); for f in ${P[$a]} $(notes $a); do case $f in :*) have+=("$f");; *) { [ -e "$f" ] || [ -n "$(git ls-files -- "$f")" ]; } && have+=("$f");; esac; done
git add -A -- "${have[@]}" || exit 1; tree=$(git write-tree); rm -f "$GIT_INDEX_FILE"; unset GIT_INDEX_FILE
[ "$tree" = "$(git rev-parse "$tip^{tree}")" ] && { echo "nothing new to save"; exit 0; }
git -c core.quotepath=off diff --name-only "$tip" "$tree" | grep -q "^交接/计划/$a.md$" || echo "note: 交接/计划/$a.md is unchanged - tick the step off there"
c=$(git commit-tree "$tree" -p "$tip" -m "[$a] $msg" -m "$TRAILER"); git update-ref $ref "$c"
for i in 1 2 3; do git push -q origin "$ref:$ref" && { echo "saved ${c:0:7} on $b: [$a] $msg"; exit 0; }; sleep $((i * 3)); done; echo "saved locally ${c:0:7}, push failed"; exit 1
