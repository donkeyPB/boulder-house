// The garden, paths and street edge round the house: where you can walk, and what is underfoot. Metres; x runs east, z runs south.
import { BOX, LAMP } from './outside-data.js?v=10';
export { LAMP };
const ramp = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a))), PY = 2.115, P0 = 1.4, P1 = 2.83;
// height of the ground; the same shape the model was built on (art/ext.py)
function lawn(x, y) {
  if (x < 12.2) return x > -11.7 ? -.3 : -.3 - .06 * ramp(-11.7, -17, x);
  if (y >= P0 && y <= P1) return x < 16.2 ? -.3 - .3 * ramp(13.6, 16.2, x) : x < 17.1 ? -.6 - .38 * ramp(16.2, 17.1, x) : x < 18.7 ? -.98 - .1 * ramp(17.1, 18.7, x) : x < 19.6 ? -1.08 - .38 * ramp(18.7, 19.6, x) : x < 20.4 ? -1.46 - .04 * ramp(19.6, 20.4, x) : -1.5;
  return x < 16.55 ? -.3 - .3 * ramp(13.6, 16.55, x) : x < 16.8 ? -.56 : x < 19 ? -.98 - .1 * ramp(16.8, 19, x) : x < 19.25 ? -1.05 : x < 20.4 ? -1.46 - .04 * ramp(19.25, 20.4, x) : -1.5;
}
export function outGround(x, z) { // null where nobody can stand
  const y = -z; if (x > 22.9 || x < -20.9 || y > 12.2 || y < -13.7 || x < -16.5 && y < -3) return null;
  if (x > 11.55 && x < 13.02 && Math.abs(y - PY) < .99) return 0; // the porch
  const r = Math.hypot((x - 12.9) / .78, y - PY); if (x >= 12.9 && r < 1.12) return -.1; if (x >= 12.9 && r < 1.55) return -.2; // broad curved steps
  if (Math.abs(x - 5.771) < .75 && y > 5.6 && y < 6.5 || Math.abs(x + 2.645) < .75 && y < -.1 && y > -1.01) return -.15; // back door steps
  return lawn(x, y);
}
export const outFloor = (x, z) => { // what it sounds like to walk on
  const y = -z;
  if (x > 11.5 && x < 20.4 && y > P0 - .3 && y < P1 + .3 || x > -7.6 && x < .78 && y > -8.7 && y < .4 || Math.abs(x - 5.77) < .8 && y < 6.5 && y > 5.5) return 'concrete';
  if (x > 20.4 && x < 21.9 || x < -11.6 && y > -.45) return 'concrete'; return 'lawn';
};
// named places; spot is where the map drops you, yaw which way you face, tag where its label sits on the map
const Z = (name, spot, yaw, tag) => ({ name, out: true, level: 1, spot, yaw, tag });
export const ZONES = [Z('Front garden', [18.2, -1.05, -2.1], Math.PI / 2, [15.2, 0]), Z('Back patio', [-5.6, -.3, 7.4], -.75, [-4.4, 6.6]), Z('North side', [9.4, -.3, -8.2], Math.PI / 2 - .25, [2.6, -8.3]), Z('Garage and alley', [-18.6, -.36, -6.6], -Math.PI / 2 - .12, [-14.4, -4.2]), Z('South garden', [13.6, -.3, 11.6], .75, [5, 11.7]), { ...Z('Window well', [-2.45, -.28, 1.8], -Math.PI / 2, [-2.1, 2.7]), pitch: -.75 }];
export function outZone(x, z) { const y = -z; if (outGround(x, z) === null) return null; if (x > -3.2 && x < -.9 && y > -3.4 && y < -.7) return ZONES[5]; return ZONES[x > 11.5 && y > -9 ? 0 : x < -11.5 && y > -.5 ? 3 : y > 3.6 ? 2 : x < .8 ? 1 : 4]; }
// walls you can't walk through: [x1, y1, x2, y2]
const W = [[-16.5, 12.3, 14.4, 12.3], [-16.4, -13.8, 14.4, -13.8], [-16.4, -13.8, -16.4, -.45], [-16.4, -.45, -11.6, -.45], [14.4, 12.3, 22.9, 12.3], [14.4, -13.8, 22.9, -13.8], [22.95, -13.8, 22.95, 12.3], [-20.95, -3, -20.95, 12.3], [-20.95, -3, -16.4, -3], [-20.95, 12.3, -16.5, 12.3],
  [11.7, 1.285, 12.95, 1.285], [11.7, 2.945, 12.95, 2.945], [12.81, 1.145, 12.81, 1.44], [12.81, 2.79, 12.81, 3.085]];
export const outSolids = W.map(([a, b, c, d]) => ({ x1: a, z1: -b, x2: c, z2: -d, y0: -2.2, y1: 2.4, out: true }));
export const outBoxes = BOX.map(([a, b, c, d]) => ({ x0: a, z0: -d, x1: c, z1: -b, y0: -2, y1: 1.4, out: true }));
// the three doors that open, and the room behind each
export const DOORS = [{ room: 'Vestibule', x: 11.67, z: -2.115, face: [1, 0] }, { room: 'Pantry hall', x: 5.77, z: -5.68, face: [0, -1] }, { room: 'West hall', x: -2.65, z: .13, face: [0, 1] }];
