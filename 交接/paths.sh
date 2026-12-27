# Which files belong to which agent (sourced by step.sh and autosave.sh)
declare -A P=(
 [world]="site/js/world.js site/js/road.js site/js/cabin.js site/js/reflect.js site/img test/mirrors.html test/mirrors.cjs :(exclude)site/img/ph"
 [sim]="site/js/sim.js site/js/traffic.js site/js/events.js site/js/ego.js test/fair.mjs test/cover.mjs test/driver.mjs test/sim.test.mjs"
 [game]="site/js/game.js site/js/sound.js site/index.html test/play.cjs"
 [dangers]="site/js/events-more.js site/js/props.js test/more.mjs test/props.html test/props.cjs"
 [ph]="site/js/ph.js site/js/phcars.js site/js/phplots.js site/models/ph site/img/ph build/ph test/ph.html test/ph.cjs"
 [fleet]="build/fleet.md"
 [cars]="site/js/models.js site/js/carmat.js site/js/fleet.js test/fleet.test.mjs 交接/换素材.md site/models build site/licenses.txt test/cars.html test/cars.cjs :(exclude)site/models/ph :(exclude)build/ph :(exclude)build/fleet.md"
)
notes() { echo "交接/任务书/$1.md 交接/计划/$1.md 交接/记录/$1.md 交接/草稿/$1"; }
TRAILER="Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01AyCa2AkqpfLwJ8vb7b9Jme"
