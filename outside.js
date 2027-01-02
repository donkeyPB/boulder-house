// The garden, paths and street edge round the house: where you can walk, and what is underfoot. Metres; x runs east, z runs south.
import { BOX, LAMP } from './outside-data.js?v=12';
export { LAMP };
const ramp = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a))), PY = 2.115, P0 = 1.4, P1 = 2.83;
// height of the ground: the same numbers the model is built on (G, TERR, BANK, LOTE in art/ext.py); change both together
const along = k => x => { if (x <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (x < k[i][0]) { const [a, p] = k[i - 1], [b, q] = k[i]; return p + (q - p) * (x - a) / (b - a); } return k[k.length - 1][1]; };
const terr = along([[13.6, -.3], [16.55, -.6], [16.8, -.98], [19, -1.08], [19.25, -1.46], [20.4, -1.5]]), bank = along([[13.6, -.3], [15, -.42], [19, -1.25], [20.4, -1.5]]), N0 = 12.7, S0 = -14.2; // our terraces; the plain grassy bank next door; where our lot ends
function lawn(x, y) {
  if (x < 12.2) return x > -11.7 ? -.3 : -.3 - .06 * ramp(-11.7, -17, x);
  if (x >= 20.4) return x > 23.1 && x < 31.5 ? -1.62 : -1.5; // sidewalks, kerbs, and the street between them
  if (y >= P0 && y <= P1) return x < 16.2 ? -.3 - .3 * ramp(13.6, 16.2, x) : x < 17.1 ? -.6 - .38 * ramp(16.2, 17.1, x) : x < 18.7 ? -.98 - .1 * ramp(17.1, 18.7, x) : x < 19.6 ? -1.08 - .38 * ramp(18.7, 19.6, x) : -1.46 - .04 * ramp(19.6, 20.4, x);
  if (y > S0 + .1 && y < N0 - .1 && (y < P0 - .05 || y > P1 + .05)) { if (x > 16.51 && x < 16.81) return -.56; if (x > 18.97 && x < 19.27) return -1.05; } // on top of the stone walls, 5 cm into the stones so the step up stays under the 45 cm a person can climb
  const t = Math.max(ramp(N0, N0 + 2.5, y), ramp(-S0, -S0 + 2.5, -y)); return terr(x) * (1 - t) + bank(x) * t;
}
const END = 36; // how far up and down the street you can go
export function outGround(x, z) { // null where nobody can stand
  const y = -z; if (x > 35.6 || x < -20.9 || Math.abs(y) > END) return null;
  if (x < 14.4 ? y > 12.2 || y < -13.7 : false) { if (x < 12 || y < 12.4 && y > -13.9) return null; } // behind the fences, and the yards next door
  if (x < -16.5 && y < -3) return null;
  if (x > 11.55 && x < 13.02 && Math.abs(y - PY) < .99) return 0; // the porch
  const r = Math.hypot((x - 12.9) / .78, y - PY); if (x >= 12.9 && r < 1.12) return -.1; if (x >= 12.9 && r < 1.55) return -.2; // broad curved steps
  if (Math.abs(x - 5.771) < .75 && y > 5.6 && y < 6.5 || Math.abs(x + 2.645) < .75 && y < -.1 && y > -1.01) return -.15; // back door steps
  return lawn(x, y);
}
export const outFloor = (x, z) => { // what it sounds like to walk on
  const y = -z;
  if (x > 11.5 && x < 20.4 && y > P0 - .3 && y < P1 + .3 || x > -7.6 && x < .78 && y > -8.7 && y < .4 || Math.abs(x - 5.77) < .8 && y < 6.5 && y > 5.5) return 'concrete';
  if (x > 20.4 && x < 21.9 || x > 22.95 && x < 31.65 || x > 32.7 && x < 34.2 || x < -11.6 && y > -.45) return 'concrete';
  if (x > 11.9 && x < 20.4 && (Math.abs(y - 21.5) < .575 || Math.abs(y + 24) < .575) || x > 34.2 && [11.675, -4.425, 30, -21].some(q => Math.abs(y - q) < .575)) return 'concrete'; return 'lawn'; // front walks next door and across the street
};
// named places; spot is where the map drops you, yaw which way you face, tag where its label sits on the map
const Z = (name, spot, yaw, tag) => ({ name, out: true, level: 1, spot, yaw, tag });
export const ZONES = [Z('Front garden', [18.2, -1.05, -2.1], Math.PI / 2, [15.2, 0]), Z('Back patio', [-5.6, -.3, 7.4], -.75, [-4.4, 6.6]), Z('North side', [9.4, -.3, -8.2], Math.PI / 2 - .25, [2.6, -8.3]), Z('Garage and alley', [-18.6, -.36, -6.6], -Math.PI / 2 - .12, [-14.4, -4.2]), Z('South garden', [13.6, -.3, 11.6], .75, [5, 11.7]), { ...Z('Window well', [-2.45, -.28, 1.8], -Math.PI / 2, [-2.1, 2.7]), pitch: -.75 }, Z('Street', [27.3, -1.62, -1.2], Math.PI / 2, [21.5, 0])];
export function outZone(x, z) { const y = -z; if (outGround(x, z) === null) return null; if (x > -3.2 && x < -.9 && y > -3.4 && y < -.7) return ZONES[5]; if (x > 20.4 || x > 11.5 && (y > 12.5 || y < -14)) return ZONES[6]; return ZONES[x > 11.5 && y > -9 ? 0 : x < -11.5 && y > -.5 ? 3 : y > 3.6 ? 2 : x < .8 ? 1 : 4]; }
// walls you can't walk through: [x1, y1, x2, y2]
const W = [[-16.5, 12.3, 14.4, 12.3], [-16.4, -13.8, 14.4, -13.8], [-16.4, -13.8, -16.4, -.45], [-16.4, -.45, -11.6, -.45], [11.9, 12.3, 11.9, 36.1], [11.9, -13.8, 11.9, -36.1], [11.9, 36.1, 35.7, 36.1], [11.9, -36.1, 35.7, -36.1], [35.7, -36.1, 35.7, 36.1], [-20.95, -3, -20.95, 12.3], [-20.95, -3, -16.4, -3], [-20.95, 12.3, -16.5, 12.3],
  [11.7, 1.285, 12.95, 1.285], [11.7, 2.945, 12.95, 2.945], [12.81, 1.145, 12.81, 1.44], [12.81, 2.79, 12.81, 3.085]];
export const outSolids = W.map(([a, b, c, d]) => ({ x1: a, z1: -b, x2: c, z2: -d, y0: -2.2, y1: 2.4, out: true }));
// street trees, the trees and pine on the lawns next door, and the two further street lamps: x, y, half width
const MORE = [[22.5, 10.8, .2], [22.5, -12.5, .2], [16, -21, .2], [13, 18.5, .2], [18, 20, .28], [22.5, 27.5, .15], [22.5, -34, .15]].map(([x, y, r]) => [x - r, y - r, x + r, y + r]);
export const outBoxes = [...BOX, ...MORE].map(([a, b, c, d]) => ({ x0: a, z0: -d, x1: c, z1: -b, y0: -2, y1: 1.4, out: true }));
// the three doors that open, and the room behind each
export const DOORS = [{ room: 'Vestibule', x: 11.67, z: -2.115, face: [1, 0] }, { room: 'Pantry hall', x: 5.77, z: -5.68, face: [0, -1] }, { room: 'West hall', x: -2.65, z: .13, face: [0, 1] }];
