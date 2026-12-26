# sim：车流、危险、车的物理

主会话发给这个子代理的全部要求，按时间排列。重新派子代理时，把本文件和 `交接/记录/sim.md` 一起交给它。

## 2026-12-26T14:12 UTC  Tune traffic and dangers

You are the simulation engineer for Drive-Safe, a first-person driving web game in /home/user/drive-safe (read CLAUDE.md, 进度.md and 交接文档.md first; the last one describes the old sim, which has just been rewritten).

GOAL OF THE GAME: people meet, within minutes, sudden dangers that real driving shows once in years. Only the PROBABILITY is raised, never the difficulty: speeds, distances and other drivers' reactions are as in real life, nothing is unavoidable. A driver who watches ahead, mirrors and side lanes drives smoothly; one who changes lane without looking or slams the brakes with a car on the bumper has a crash.

YOU OWN: site/js/sim.js, site/js/traffic.js, site/js/events.js, site/js/ego.js, test/fair.mjs, test/cover.mjs, test/driver.mjs, test/sim.test.mjs. Do not edit any other file (other agents work in parallel on world.js, models.js, game.js/index.html/sound.js, events-more.js/props.js, ph.js). Do not run git commit/add/push/stash/checkout; the main session commits your work. Keep the files loadable at all times, since others run them.

STATE: new physics (ego.js), traffic with reaction delay (`past`, `rt`), tailgaters, overtakers (`overtakers`, PASS), 23 events including `rush` (150-180 km/h car from behind), fakes, and tests exist. Last results: test/fair.mjs all pass in city and rural; on hwy `cutout_static`, `cargo`, `wrong_way` fail only because they almost never arm (0-3 in 6x45 s), `rush`, `cutout_brake`, `truck_drift`, and in the city `cutout_brake`, `scooter`, are also rare. In long trips (cover.mjs) an event comes every 21-38 s.

TO DO
1. Make the rare ones arm reliably (each kind should arm within ~20-30 s when it is the only one, for a driver doing ordinary things), without teleporting visible vehicles, making anything pop in within plain view (roughly <180 m on the highway), or making them unfair. It is fine for the director to set the scene up beforehand (e.g. let a flatbed or a slower car come up ahead, let the player's leader exist).
2. In long trips on every road type, an event should come about every 15-25 s on 'max' and more often on 'hell', and the attentive driver should meet every kind possible in that road type and weather within about 6-8 minutes. Note some armed events hang waiting for 10-20 s before they trigger, which wastes time.
3. Traffic flow: after an event the highway sometimes crawls at 20-40 km/h for 20-30 s and attentive drivers only average ~62 km/h. Real traffic recovers: target an average of 85+ km/h on a dry highway for a driver wanting 116 km/h, 35+ in the city, 50+ in the country.
4. Consequences behind and beside: verify with tests that (a) braking to a stop at full force with a car following at 0.4 s headway gets rear-ended in most cases, (b) with a follower at 1.7 s or more it does not, (c) gentle early braking (~0.35 g) with a tailgater does not, (d) a blind lane change at 110-130 km/h without looking crashes in a clearly noticeable share (demo: 31%; aim 35-55%), while one done when `laneFree` says free with normal steering almost never does (<2%), (e) fast cars of 150-180 km/h come up from behind regularly on the highway and moving aside in time is safe; holding a steady speed when there is no free lane is safe too.
5. Fairness: attentive driver (1.2 s reaction, normal speed, 2 s headway) crashes in ≤5% of every event kind in dry and rain; distracted driver (2.6 s, tailgating, no looking) crashes in roughly 30-60% overall. When someone crashes, check a sample frame by frame that it was the scripted driver's error, not an impossible situation; watch especially `overtaker`, `cargo`, `door`, `red_runner`, `rush`, `truck_drift`, `cutout_brake`.
6. Rewrite test/sim.test.mjs for the new behaviour (it still tests the old one): physics (braking distances 100-0 about 40-46 m dry, 0-100 about 7-8 s, a normal lane change 2-4 s, wet slides), the consequences in 4, no NaN, no overlapping traffic, no vehicles stuck forever, wrap-around of the road, every event able to arm, trigger and resolve, `latestBrake` working. Whole suite under ~90 s, using a few node processes in parallel if needed.
Contracts others rely on (keep them stable, add but do not rename): ego fields v, psi, beta, a, ay, r, st, p (brake pedal 0-1), th (throttle 0-1), abs, slip, skid, rpm, gear, shift; actor fields s, x, y, h, sway, l, w, kind, color, brake, ind, hazard, flash, horn, role, open, hidden, scared, dark, rush; S.hit {kind, rear, side, lane, speed, v, event}; S.done records {id,name,how,rear,react,early,brake,steer,lift,v0,gap0,rel0,minGap,...}; input {thr, brk, steer, hard, analog}; EVENTS items {id, env, looks, name, tip, follow, clear, sit, arm, tick}; helpers exported from sim.js.

WORKING STYLE: keep each command under a minute (run in parallel in the background, 4 cores shared with other agents), scratch files in /tmp/claude-0/s/023068509043/scratchpad/sim/. Compact readable code with comments in the existing style. Do not spawn further agents. If you need something from another file's owner, put it in your report.
FINISH with a short report: what changed, final test tables (real numbers from runs), anything still failing or unverified, and requests to other owners.

## 2026-12-26T14:50 UTC  Add two new car kinds to traffic

Two new car models are ready in models.js; please add them in traffic.js: SIZE `ev: [4.86, 1.89]`, `old90: [4.40, 1.74]`, and put both into CARS (random mix, about as common as sedan; old90 rarer on the fast lane and never as the 150-180 km/h `rush` car, a little slower on average). Also try to avoid the same kind+color twice in view when spawning (pick again if a neighbour within ~120 m has both). They need the same treatment everywhere a list of car kinds is written out (e.g. door event, SIZE lookups).

## 2026-12-26T14:54 UTC  old90 rare; 2026 traffic mix

Change to my last message: the owner finds old90 much too old for 2026 traffic. Make it very rare (~1% city/highway, ~4% rural), and make the mix a weighted table per road type (kind → weight) that is easy to extend: new 2026 kinds are coming, names to be announced (likely `ev`, `evsuv`, `sedan18`, `suv20`). `ev` stays for now at about a quarter of the cars.
