// A thud: the car shakes, picture and sound follow.
export function jolt(S, k) { S.bump = { t: S.t, k }; S.ego.a -= 5 * k; S.ego.ay += 6 * k; } // S.bump: thud and shake for sound and picture
