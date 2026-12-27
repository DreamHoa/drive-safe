// Keep one temperament for the vehicle's lifetime, including retries. The
// original reaction time supplies variation without drawing another scene seed.
const styles = {
  //                speed  gap   reaction  launch  delay  amber braking threshold
  steady:         [1.00,  1.20,  0.92,    1.00,   0.48,  3.1],
  learner:        [0.86,  1.36,  1.12,    0.76,   1.05,  4.0],
  impatient:      [1.07,  0.76,  0.84,    1.14,   0.23,  2.0],
  distracted:     [0.98,  1.04,  1.38,    0.94,   1.65,  2.5],
  professional:   [0.98,  1.14,  0.93,    0.95,   0.62,  2.7],
  heavy:          [0.96,  1.26,  1.04,    0.84,   0.95,  2.3],
};

export function assignDriver(a) {
  const p = (a.id * 0.618034 + a.rt) % 1;
  const name = a.quick ? 'impatient' : a.kind === 'jeepney' || a.kind === 'taxi' ? 'professional'
    : a.big ? 'heavy' : p < 0.16 ? 'learner' : p < 0.34 ? 'impatient' : p < 0.48 ? 'distracted' : 'steady';
  const [speed, gap, reaction, launch, delay, amber] = styles[name];
  a.driver = { name, launch, delay: delay * (0.8 + (a.id % 9) / 20), amber };
  a.rt *= reaction;
  if (a.role !== 'traffic') return;
  a.T = Math.max(0.65, a.T * gap);
  if (!a.quick) a.v0 *= speed;
  a.quick = name === 'impatient';
  a.close = a.quick && p < 0.28;
}

// After a real stop, wait for the leader to move before starting the reaction
// clock. A second stop resets the clock. Never mask negative acceleration.
export function pullAway(S, a) {
  if (a.u > 0.15) { a.readyAt = undefined; return; }
  if (a.a <= 0) { a.readyAt = undefined; return; }
  if (a.idle < 0.6 && a.readyAt === undefined) return;
  a.readyAt ??= S.t + a.driver.delay;
  if (S.t < a.readyAt) { a.a = 0; a.u = 0; a.brake = true; }
}
