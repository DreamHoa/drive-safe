// Every kind of danger there is. Each one lives in a file of its own in list/; how to write one: README.md here.
// A new one: a file in list/, its import here, and its name at the end of MORE. The order counts when two are equally rare.
import { lead_brake } from './list/lead_brake.js';
import { cutout_brake } from './list/cutout_brake.js';
import { cutout_static } from './list/cutout_static.js';
import { cut_in } from './list/cut_in.js';
import { truck_drift } from './list/truck_drift.js';
import { cargo } from './list/cargo.js';
import { debris } from './list/debris.js';
import { stopped } from './list/stopped.js';
import { jam } from './list/jam.js';
import { dog } from './list/dog.js';
import { runner } from './list/runner.js';
import { wrong_way } from './list/wrong_way.js';
import { rush } from './list/rush.js';
import { ped_bus } from './list/ped_bus.js';
import { child } from './list/child.js';
import { scooter } from './list/scooter.js';
import { door } from './list/door.js';
import { pull_out } from './list/pull_out.js';
import { left_turn } from './list/left_turn.js';
import { red_runner } from './list/red_runner.js';
import { overtaker } from './list/overtaker.js';
import { cow } from './list/cow.js';
import { tricycle } from './list/tricycle.js';
import { close_follow } from './list/close_follow.js';
import { blind_spot } from './list/blind_spot.js';
import { merge_both } from './list/merge_both.js';
import { pothole_hwy } from './list/pothole_hwy.js';
import { blowout } from './list/blowout.js';
import { closure } from './list/closure.js';
import { ramp_merge } from './list/ramp_merge.js';
import { missed_exit } from './list/missed_exit.js';
import { filter_moto } from './list/filter_moto.js';
import { amber_stop } from './list/amber_stop.js';
import { bus_pull } from './list/bus_pull.js';
import { bike_side } from './list/bike_side.js';
import { ambulance } from './list/ambulance.js';
import { swing } from './list/swing.js';
import { meet } from './list/meet.js';
import { trike_turn } from './list/trike_turn.js';
import { gap_ped } from './list/gap_ped.js';
import { street_dog } from './list/street_dog.js';
import { curve_line } from './list/curve_line.js';
import { slow_farm } from './list/slow_farm.js';
import { bend_stop } from './list/bend_stop.js';
import { bend_walk } from './list/bend_walk.js';
import { pothole_rural } from './list/pothole_rural.js';
import { narrow } from './list/narrow.js';
import { unlit } from './list/unlit.js';
import { water_rock } from './list/water_rock.js';

export const CORE = [
  lead_brake, cutout_brake, cutout_static, cut_in, truck_drift, cargo, debris, stopped,
  jam, dog, runner, wrong_way, rush, ped_bus, child, scooter,
  door, pull_out, left_turn, red_runner, overtaker, cow, tricycle,
];
export const MORE = [
  close_follow, blind_spot, merge_both, pothole_hwy, blowout, closure, ramp_merge, missed_exit,
  filter_moto, amber_stop, bus_pull, bike_side, ambulance, swing, meet, trike_turn,
  gap_ped, street_dog, curve_line, slow_farm, bend_stop, bend_walk, pothole_rural, narrow,
  unlit, water_rock,
];
export const EVENTS = [...CORE, ...MORE];
export const byId = Object.fromEntries(EVENTS.map((s) => [s.id, s]));
