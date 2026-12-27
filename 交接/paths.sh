# Which files belong to whom (sourced by step.sh, check.sh and autosave.sh, checked by test/structure.mjs).
# Every file has exactly one owner. How to share out work: 交接/并行开发.md
declare -A P=(
 [core]="site/js/core site/js/models/index.js site/js/models/kit site/models/things.json site/lib site/licenses.txt test/structure.mjs test/go.mjs test/still test/trace.mjs"
 [sim]="site/js/sim site/js/drive test/fair.mjs test/cover.mjs test/driver.mjs test/sim.test.mjs"
 [dangers]="site/js/dangers test/more.mjs"
 [cars]="site/js/models/cars site/models/cars site/models/fleet.json build test/fleet.test.mjs test/cars.html test/cars.cjs test/close.html test/close.py test/sheet.py 交接/换素材.md :(exclude)site/js/models/cars/jeepney.js :(exclude)build/ph :(exclude)build/fleet.md :(exclude)build/people.py :(exclude)build/trees.py :(exclude)build/facade.py :(exclude)build/pt.py"
 [things]="site/js/models/people site/js/models/animals site/js/models/riders site/js/models/special site/js/models/things site/js/models/road site/js/models/signs site/models/people site/models/animals build/people.py test/props.html test/props.cjs"
 [trees]="site/js/models/trees site/models/trees site/models/trees.json build/trees.py test/tree.html"
 [cn]="site/js/places/cn site/js/places/kit site/js/places/index.js site/models/places.json site/img build/facade.py build/pt.py test/view.html :(exclude)site/img/ph"
 [ph]="site/js/places/ph site/js/models/cars/jeepney.js site/models/ph site/img/ph build/ph test/ph.html test/ph.cjs"
 [world]="site/js/view site/js/models/cabin test/mirrors.html test/mirrors.cjs"
 [game]="site/js/app site/index.html test/play.cjs test/play.py test/boot.py test/csp.py test/startup.test.mjs"
 [fleet]="build/fleet.md"
)
notes() { echo "交接/任务书/$1.md 交接/计划/$1.md 交接/记录/$1.md 交接/草稿/$1"; }
TRAILER="Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
[ -s .git/ds-trailer ] && TRAILER+=$'\n'$(cat .git/ds-trailer) # extra lines of this session, not in the repository
true
