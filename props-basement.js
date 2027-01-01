// Basement props: ordinary household things only. Storage cellar gets nothing here.
import * as THREE from 'three';
import { box, cyl, ball, paint, join, mx, mz, LEVEL } from './house.js';

const item = (id, name, x, y, h, size, build, info, rotY = 0) => ({ id: 'base-' + id, name, level: 0, x, y, h, rotY, size, build, info });
// cylinder lying along x or z
const rod = (r, len, x, y, z, col, axis = 'x', n = 10) => {
  const g = new THREE.CylinderGeometry(r, r, len, n);
  if (axis === 'x') g.rotateZ(Math.PI / 2); else g.rotateX(Math.PI / 2);
  return paint(g.translate(x, y, z), col, .85);
};
// open half ring standing upright, for handles
const arch = (r, t, x, y, z, col, sy = 1) => paint(new THREE.TorusGeometry(r, t, 5, 12, Math.PI).scale(1, sy, 1).translate(x, y, z), col, .9);

export const items = [
  item('toolbox', 'Toolbox', 465, 580, .45, [.42, .24, .2], () => join([
    box(.42, .15, .2, 0, .075, 0, 0xa8362c), box(.43, .03, .21, 0, .165, 0, 0x8e2c24),
    arch(.09, .01, 0, .178, 0, 0x2b2b2b, .55),
    box(.04, .04, .012, -.12, .14, .105, 0xc8c8c2), box(.04, .04, .012, .12, .14, .105, 0xc8c8c2)
  ]), 'A red metal toolbox with its lid latched.'),

  item('paint-can', 'Paint can', 486, 582, .35, [.2, .24, .2], () => join([
    cyl(.095, .095, .19, 0, .095, 0, 0xb9bcba, 16), cyl(.097, .097, .09, 0, .095, 0, 0xe6dfc8, 16),
    cyl(.1, .1, .012, 0, .194, 0, 0x9a9e9c, 16), arch(.097, .004, 0, .15, 0, 0x6f7270, .9)
  ]), 'A part-used can of house paint with the lid pressed on.'),

  item('train-engine', 'Toy train engine', 580, 560.9, .86, [.22, .12, .07], () => join([
    box(.22, .02, .065, 0, .025, 0, 0x222426),
    ...[-.07, 0, .07].flatMap(x => [-.035, .035].map(z => rod(.018, .008, x, .018, z, 0x151616, 'z'))),
    rod(.028, .13, .03, .063, 0, 0x2f4a3c), box(.07, .07, .062, -.07, .07, 0, 0x8e2c24),
    box(.082, .01, .07, -.07, .11, 0, 0x222426), cyl(.012, .009, .035, .07, .102, 0, 0x151616, 8),
    ball(.012, .03, .09, 0, 0xc9a44a)
  ]), 'A small model steam engine from the train table.'),

  item('screw-jar', 'Jar of screws', 503, 517, 1.8, [.11, .16, .11], () => join([
    cyl(.052, .052, .02, 0, .01, 0, 0xbfd0cc), cyl(.05, .05, .09, 0, .065, 0, 0x8c8f90),
    cyl(.052, .052, .02, 0, .12, 0, 0xbfd0cc), cyl(.045, .045, .022, 0, .141, 0, 0xc9a44a),
    ...Array.from({ length: 8 }, (_, i) => box(.008, .045, .008, Math.cos(i * .8) * .051, .05 + (i % 3) * .022, Math.sin(i * .8) * .051, 0x5e6163, i))
  ]), 'A glass jar filled with mixed screws.'),

  item('spray-bottle', 'Spray bottle', 436, 497, 1.8, [.09, .26, .09], () => join([
    cyl(.042, .045, .16, 0, .08, 0, 0x6f93a8), cyl(.018, .04, .04, 0, .18, 0, 0x6f93a8),
    cyl(.018, .018, .02, 0, .21, 0, 0xe8e6de, 8), box(.075, .035, .03, .012, .237, 0, 0xe8e6de),
    box(.012, .05, .014, .03, .2, 0, 0xe8e6de)
  ]), 'A plastic spray bottle with a trigger top.'),

  item('radio', 'Old radio', 590, 582, 1.7, [.34, .34, .13], () => join([
    box(.34, .2, .12, 0, .1, 0, 0x6b4a33), box(.17, .15, .008, -.07, .1, .063, 0xc7b48a),
    ...[0, 1, 2, 3, 4].map(i => box(.16, .008, .006, -.07, .05 + i * .025, .068, 0x4a3a2a)),
    box(.11, .05, .008, .095, .14, .063, 0xf0e2b0),
    rod(.022, .02, .065, .06, .068, 0x222426, 'z'), rod(.022, .02, .13, .06, .068, 0x222426, 'z'),
    cyl(.004, .004, .14, .14, .27, -.03, 0xbfc2c0, 6)
  ]), 'A tabletop radio with a cloth speaker front and two dials.'),

  item('train-car-box', 'Model railcar box', 611, 582, 1.7, [.26, .09, .11], () => join([
    box(.26, .085, .11, 0, .0425, 0, 0x3f5d55), box(.2, .055, .006, 0, .045, .057, 0xe0d4b8),
    box(.09, .022, .004, -.02, .04, .062, 0x8e2c24), box(.262, .012, .112, 0, .086, 0, 0x2f463f)
  ]), 'A cardboard box for a model railway wagon.'),

  item('detergent', 'Detergent bottle', 540, 427, .95, [.18, .3, .1], () => join([
    box(.16, .2, .09, 0, .1, 0, 0xd9822f), box(.09, .05, .09, -.035, .225, 0, 0xd9822f),
    box(.03, .07, .04, .06, .235, 0, 0xd9822f), box(.09, .025, .04, .03, .27, 0, 0xd9822f),
    cyl(.028, .028, .045, -.045, .272, 0, 0x2f5d8a, 10), box(.11, .09, .004, 0, .1, .047, 0xf4f1e8)
  ]), 'A large bottle of laundry detergent.'),

  item('towels', 'Folded towels', 520, 427, .95, [.4, .17, .3], () => join([
    box(.4, .055, .3, 0, .0275, 0, 0xe8e2d2), box(.38, .055, .29, .006, .0825, 0, 0x8fb0b8),
    box(.36, .055, .28, -.006, .1375, 0, 0xd8b9a8), box(.36, .008, .03, -.006, .169, .07, 0xf4f1e8)
  ]), 'A neat stack of clean bath towels.'),

  item('soap-dish', 'Bar of soap in a dish', 495.5, 429, .85, [.11, .05, .08], () => join([
    box(.11, .014, .08, 0, .007, 0, 0xe9e6da), box(.075, .028, .048, 0, .028, 0, 0xe3c66a)
  ]), 'A bar of laundry soap in a small dish.'),

  item('laundry-basket', 'Laundry basket', 548, 450, 0, [.45, .3, .34], () => join([
    box(.4, .02, .29, 0, .01, 0, 0xb99a5b),
    ...[-1, 1].flatMap(s => [box(.45, .26, .02, 0, .13, s * .155, 0xc9a96a), box(.02, .26, .29, s * .215, .13, 0, 0xb99a5b),
      box(.47, .025, .03, 0, .265, s * .16, 0x8a6f42), box(.03, .025, .35, s * .22, .265, 0, 0x8a6f42)]),
    box(.26, .09, .2, -.05, .065, .01, 0xdfe3d6, .25), box(.18, .08, .18, .09, .1, -.02, 0x58748c, -.3)
  ]), 'A woven basket holding a few clothes waiting to be washed.'),

  item('storage-tin', 'Storage tin', 432, 422, 1.9, [.24, .12, .18], () => join([
    box(.23, .09, .17, 0, .045, 0, 0x44586b), box(.24, .028, .18, 0, .103, 0, 0xb9bcba),
    box(.15, .045, .004, 0, .048, .087, 0xe0d4b8)
  ]), 'A lidded metal tin of the kind used for odds and ends.'),

  item('thermos', 'Thermos flask', 462, 422, 1.9, [.1, .3, .1], () => join([
    cyl(.048, .048, .2, 0, .1, 0, 0x2c5a40), cyl(.049, .049, .025, 0, .2, 0, 0xc8c8c2),
    cyl(.036, .044, .03, 0, .228, 0, 0xc8c8c2), cyl(.04, .04, .06, 0, .272, 0, 0x8e2c24)
  ]), 'A vacuum flask with a screw-on cup.'),

  item('shoebox', 'Shoebox', 420, 465, .5, [.34, .13, .2], () => join([
    box(.32, .1, .185, 0, .05, 0, 0xa88a50), box(.34, .032, .2, 0, .114, 0, 0x8a6f42),
    box(.11, .05, .004, .05, .05, .095, 0xe9e4d6)
  ]), 'A shoebox kept for spare bits and pieces.', .2),

  item('bucket', 'Bucket', 642, 548, 0, [.3, .34, .3], () => join([
    cyl(.14, .11, .26, 0, .13, 0, 0x8d979a, 16), cyl(.148, .148, .016, 0, .26, 0, 0xaab2b4, 16),
    cyl(.128, .128, .004, 0, .27, 0, 0x4a5254, 16), arch(.14, .006, 0, .24, 0, 0x55595b, .7)
  ]), 'A galvanised utility bucket.')
];

export function dress(add) {
  const Y = LEVEL[0];
  const B = (w, h, d, x, y, z, col, ry) => add(0, box(w, h, d, mx(x), Y + y, mz(z), col, ry));
  const R = (r, len, x, y, z, col, axis) => add(0, rod(r, len, mx(x), Y + y, mz(z), col, axis, 8));

  // ceiling pipes: copper pair, a drain line and a branch to the boiler, with straps
  R(.028, 12.8, 555, 2.38, 478, 0x9a6a45);
  R(.022, 12.8, 555, 2.38, 482.5, 0xa9764f);
  R(.055, 7.4, 504, 2.33, 493, 0x55585a);
  R(.028, 3.2, 686, 2.38, 515, 0x9a6a45, 'z');
  R(.028, 2.4, 500, 2.38, 451, 0x8d9092, 'z');
  for (let x = 425; x <= 685; x += 37) B(.03, .09, .18, x, 2.455, 480.2, 0x3a3d3d);
  for (const x of [440, 490, 540]) B(.035, .14, .15, x, 2.43, 493, 0x3a3d3d);

  // laundry lines with pegs and two small cloths
  for (const z of [445, 462]) {
    R(.004, (557 - 493) / 22.7, 525, 2.04, z, 0xd8d5ca);
    for (const x of [500, 517, 536, 549]) B(.014, .055, .02, x, 2.03, z, 0xb99a5b);
  }
  B(.32, .34, .012, 508.5, 1.855, 445, 0xdfe3d6);
  B(.24, .28, .012, 542.5, 1.885, 462, 0x8fa9b8);

  // pegboard on the hobby room north wall: hammer, mallet, wrenches, level, brush (no blades)
  const z = 488.9, f = 490;
  B(1.3, .8, .025, 470, 1.45, z, 0xa58a5e);
  B(1.34, .03, .035, 470, 1.865, z, 0x6b5a3c); B(1.34, .03, .035, 470, 1.035, z, 0x6b5a3c);
  for (const [x, wood] of [[450, true], [457, false]]) {
    B(.03, .3, .025, x, 1.53, f, wood ? 0x8a6242 : 0x3a3d3d);
    B(wood ? .13 : .12, wood ? .045 : .08, .045, x, 1.7, f, wood ? 0x44484a : 0xb99a5b);
  }
  [[465, .24], [469, .2], [473, .16]].forEach(([x, h]) => {
    B(.022, h, .012, x, 1.7 - h / 2, f, 0xaab0b2);
    for (const s of [-1, 1]) B(.014, .04, .012, x + s * .42, 1.71, f, 0xaab0b2);
    B(.045, .045, .012, x, 1.7 - h, f, 0xaab0b2);
  });
  B(.5, .05, .025, 476, 1.2, f, 0xd9a830); B(.04, .025, .006, 476, 1.2, 490.4, 0x9ac27a);
  B(.03, .14, .02, 482, 1.68, f, 0x8a6242); B(.06, .04, .022, 482, 1.595, f, 0xaab0b2); B(.055, .06, .018, 482, 1.55, f, 0x4a3a2a);
  for (const x of [450, 457, 465, 469, 473, 482]) B(.012, .012, .03, x, 1.76, f, 0x3a3d3d);

  // clutter on top of the shelving (clear of the grabbable items)
  const boxAt = (x, zz, top, w, h, d, col, ry = 0) => {
    B(w, h, d, x, top + h / 2, zz, col, ry);
    B(w * .18, .004, d + .004, x, top + h + .002, zz, 0x8a6f42, ry);
  };
  boxAt(436, 512, 1.8, .34, .24, .34, 0xb99a5b);
  boxAt(500, 562, 1.8, .34, .22, .4, 0xa88a50);
  boxAt(500, 573, 1.8, .3, .18, .24, 0xb99a5b, .1);
  add(0, cyl(.07, .07, .16, mx(436), Y + 1.88, mz(504.5), 0x8a8478, 10));
  boxAt(448, 422, 1.9, .42, .26, .34, 0xb99a5b);
  boxAt(470, 422, 1.9, .14, .2, .3, 0xa88a50);
  add(0, cyl(.08, .08, .18, mx(603), Y + 1.79, mz(582), 0x5d7079, 10));

  // floor boxes: utility storage west wall and boiler room corner
  boxAt(412, 445, 0, .42, .38, .42, 0xb99a5b);
  boxAt(412, 445, .38, .34, .28, .34, 0xa88a50, .2);
  boxAt(412, 434.5, 0, .38, .3, .36, 0xa88a50);
  boxAt(693, 579, 0, .4, .34, .4, 0xb99a5b);

  // floor drain in the laundry
  add(0, cyl(.11, .11, .008, mx(522), Y + .006, mz(457), 0x6f7270, 16));
  for (let i = -2; i <= 2; i++) B(.15 - Math.abs(i) * .02, .004, .012, 522, .012, 457 + i * .75, 0x2b2b2b);

  // brick window well outside the hobby room window (wall x = 426, window y 522-560, sill 1.5)
  B(.62, .1, 1.9, 418.2, 1.28, 541, 0x6f6a60);                       // gravel bed
  for (let i = 0; i < 26; i++) add(0, box(.05, .025, .045, mx(413 + (i * 7) % 11), Y + 1.34, mz(523 + (i * 13) % 37), [0x8a8478, 0x9b9a94, 0x5f5a52][i % 3], i));
  const brick = [0x8d4a3a, 0x9c5642, 0x7f4034];
  for (let c = 0; c < 14; c++) {
    const y = 1.33 + c * .095 + .044, off = c % 2 ? .12 : 0;
    for (let k = 0; k < 8; k++) {                                     // back face, along y
      const a = Math.max(-.95, -.95 + k * .24 - off), b = Math.min(.95, -.95 + (k + 1) * .24 - off);
      if (b - a > .03) B(.1, .088, b - a - .01, 410, y, 541 + (a + b) / 2 * 22.7, brick[(c + k) % 3]);
    }
    for (const side of [-1, 1]) for (let k = 0; k < 2; k++) B(.25, .088, .1, 415 + k * 5.9, y, 541 + side * 20.4, brick[(c + k + 1) % 3]);
  }
}
