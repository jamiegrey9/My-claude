// Created by Jamie Farshadi (jamie.farshadi@nhs.net)
// The mock patient: one shape description shared by the drawing (mannequin) and the phantom (CT data).
// Patient coordinates: u (mm) from the top of the head toward the feet, y lateral (+y = patient's left),
// h height above the tabletop. Adult, supine, head first, arms raised above the head.

// torso half-width a and half-height b along u (superellipse cross-section resting on the table)
export const TORSO = [
  [280, 72, 60], [300, 130, 78], [330, 178, 96], [380, 192, 106], [460, 182, 112], [560, 170, 114],
  [640, 162, 112], [720, 158, 110], [820, 164, 108], [900, 178, 104], [980, 182, 100], [1050, 170, 92],
];
export function torsoAB(u) {
  const T = TORSO;
  if (u <= T[0][0]) return { a: T[0][1], b: T[0][2] };
  for (let i = 1; i < T.length; i++) if (u <= T[i][0]) {
    const t = (u - T[i - 1][0]) / (T[i][0] - T[i - 1][0]), s = t * t * (3 - 2 * t);
    return { a: T[i - 1][1] + (T[i][1] - T[i - 1][1]) * s, b: T[i - 1][2] + (T[i][2] - T[i - 1][2]) * s };
  }
  return { a: T[T.length - 1][1], b: T[T.length - 1][2] };
}
export const HEAD = { uc: 112, l: 112, a: 74, b: 92, h: 104 };
export const NECK = { u0: 205, u1: 300, r: 56, h: 84 };
// legs: [u, y offset, radius]
export const LEGS = [[1000, 92, 92], [1100, 98, 86], [1260, 104, 62], [1300, 104, 58], [1450, 104, 50], [1660, 104, 34], [1700, 104, 32]];
export const FEET = { u: 1712, y: 104 };
// arms: [u, y, h, radius] from shoulder to fingertips, elbows bent so the hands rest above the head
export const ARMS = [[330, 172, 118, 52], [250, 205, 140, 47], [60, 214, 160, 40], [40, 205, 162, 38], [-120, 96, 178, 31], [-190, 62, 176, 27], [-250, 44, 172, 22]];

// Scan plan (chest, abdomen and pelvis): lung apices to the pubic symphysis
export const SCAN = { u0: 330, u1: 1010 };
export const SCOUT = { u0: 180, u1: 1120 };
