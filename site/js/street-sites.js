// Offsets along the road from the middle of the block. Rendering uses z = -s.
// Even blocks use the Philippine A tile, odd blocks use B, including below zero.
export const BUS_STOP = 55.5;
export const JEEP_STOP = { A: -56, B: 40 };
export const STALLS = {
  A: [[20, 0x2f8f5b], [-36, 0xd9722c], [-104, 0x2f6cb0], [74, 0x2f6cb0]],
  B: [[-60, 0xd9722c], [38, 0x2f6cb0], [-108, 0x2f8f5b]],
};
export const tileOf = (block) => block % 2 ? 'B' : 'A';
export const stopAt = (country, block) => country === 'ph' ? JEEP_STOP[tileOf(block)] : BUS_STOP;
