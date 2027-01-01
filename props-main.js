// Main floor: ordinary grabbable items and fixed set dressing. Nothing here is part of the case.
import * as THREE from 'three';
import { box, cyl, ball, paint, join, mx, mz } from './house.js?v=8';

const torus = (r, t, x, y, z, col, seg = 16, arc = Math.PI * 2) => paint(new THREE.TorusGeometry(r, t, 6, seg, arc).translate(x, y, z), col);
const disc = (r, x, y, z, col, n = 12) => paint(new THREE.CircleGeometry(r, n).translate(x, y, z), col);

const mug = col => () => join([cyl(.042, .038, .095, 0, .0475, 0, col), cyl(.034, .034, .004, 0, .096, 0, 0x3a2618), torus(.028, .007, .048, .05, 0, col, 12)]);
const book = (w, t, d, col) => () => join([box(w, .008, d, 0, .004, 0, col), box(w - .012, t - .016, d - .012, .006, t / 2, 0, 0xf1ead6), box(w, .008, d, 0, t - .004, 0, col), box(.008, t, d, -w / 2 + .004, t / 2, 0, col)]);
const books = () => join([box(.24, .035, .17, 0, .0175, 0, 0x3f5d55), box(.22, .03, .16, .006, .05, .004, 0x7b3b32), box(.19, .028, .14, -.008, .079, -.003, 0x4a5673)]);
const plate = rim => () => join([cyl(.075, .065, .01, 0, .005, 0, 0xf4f1e8, 20), cyl(.125, .09, .012, 0, .016, 0, 0xf4f1e8, 20), torus(.11, .004, 0, 0, 0, rim, 20).rotateX(Math.PI / 2).translate(0, .023, 0)]);
const candle = col => () => join([cyl(.055, .065, .018, 0, .009, 0, 0xb08d44), cyl(.028, .028, .17, 0, .103, 0, col), cyl(.002, .002, .018, 0, .197, 0, 0x2b2422, 5), ball(.011, 0, .212, 0, 0xffc45a)]);
const vase = (col, band) => () => join([cyl(.055, .042, .05, 0, .025, 0, col), cyl(.038, .055, .12, 0, .11, 0, col), cyl(.045, .038, .03, 0, .185, 0, band), cyl(.056, .056, .012, 0, .052, 0, band)]);
const ornament = col => () => join([ball(.045, 0, .045, 0, col), cyl(.013, .013, .018, 0, .094, 0, 0xc9a24a, 8), torus(.011, .002, 0, .112, 0, 0xc9a24a, 8)]);
const gift = (w, h, d, col, rib) => () => join([box(w, h, d, 0, h / 2, 0, col), box(w + .006, h + .004, .03, 0, h / 2, 0, rib), box(.03, h + .006, d + .006, 0, h / 2, 0, rib), torus(.028, .009, -.026, h + .022, 0, rib, 10), torus(.028, .009, .026, h + .022, 0, rib, 10)]);

const globe = () => join([cyl(.05, .058, .035, 0, .0175, 0, 0x5b3322), cyl(.043, .043, .008, 0, .039, 0, 0xf6f7f4),
  paint(new THREE.ConeGeometry(.022, .05, 8).translate(-.008, .068, 0), 0x2c5a40), ball(.009, .022, .052, .006, 0xb8352f),
  // glass shown as two thin hoops so the scene inside stays visible
  torus(.054, .0025, 0, .087, 0, 0xcfe6f0, 12), torus(.054, .0025, 0, 0, 0, 0xcfe6f0, 12).rotateY(Math.PI / 2).translate(0, .087, 0)]);

const frame = () => join([box(.2, .16, .016, 0, .08, 0, 0x8a6a32), box(.172, .132, .004, 0, .08, .009, 0x9fbcd0), box(.172, .045, .004, 0, .037, .011, 0x6e8b5a),
  disc(.017, .045, .115, .0125, 0xf2c75c), paint(new THREE.CircleGeometry(.05, 3, Math.PI / 2).translate(-.028, .08, .0135), 0x55657a), box(.04, .1, .008, 0, .05, -.035, 0x5b4636)]);

const handset = () => join([box(.052, .03, .17, 0, .022, 0, 0xe6e1d0), box(.06, .03, .055, 0, .015, .082, 0xe6e1d0), box(.06, .03, .055, 0, .015, -.082, 0xe6e1d0),
  box(.03, .004, .07, 0, .039, .005, 0x55605c), cyl(.006, .006, .06, .018, .025, -.1, 0x2b2b2b, 6)]);

const keys = () => join([torus(.02, .003, 0, 0, 0, 0xc0c4c4, 14).rotateX(Math.PI / 2).translate(0, .004, -.025),
  ...[-.5, .05, .55].flatMap((a, i) => [box(.009, .004, .055, 0, 0, .028, [0xc9a24a, 0xb9bfc0, 0xa8905a][i]), cyl(.012, .012, .005, 0, 0, .006, 0xb9bfc0, 10), box(.012, .004, .006, .008, 0, .048, 0xb9bfc0)]
    .map(g => g.rotateY(a).translate(0, .004 + i * .002, -.012)))]);

const magazine = () => join([box(.21, .008, .28, 0, .004, 0, 0xe9e4d6), box(.206, .002, .276, 0, .009, 0, 0x2f6f73),
  box(.16, .002, .035, 0, .0105, -.1, 0xf2ead2), box(.09, .002, .09, -.03, .0105, .01, 0xd98a4b),
  disc(.036, 0, 0, 0, 0xf2c75c).rotateX(-Math.PI / 2).translate(.05, .012, .055), box(.12, .002, .012, -.02, .0105, .11, 0xf2ead2)]);

const kettle = () => join([cyl(.075, .095, .12, 0, .06, 0, 0xa3362f, 16), cyl(.045, .075, .03, 0, .135, 0, 0xa3362f, 16), ball(.016, 0, .162, 0, 0x222222),
  cyl(.012, .022, .11, 0, 0, 0, 0xa3362f, 8).rotateZ(-.85).translate(.115, .105, 0), torus(.072, .009, 0, .13, 0, 0x222222, 14, Math.PI)]);

const item = (id, name, x, y, h, size, build, info, rotY = 0) => ({ id: 'main-' + id, name, level: 1, x, y, h, rotY, size, build, info });
const MANTEL = 1.102;

export const items = [
  item('mug-1', 'Coffee mug', 438, 468, .94, [.12, .1, .09], mug(0x3f6d8e), 'A blue mug left on the kitchen counter.'),
  item('mug-2', 'Coffee mug', 497, 543, .75, [.12, .1, .09], mug(0xb99a5b), 'A mustard mug on the breakfast table.', 2.2),
  item('mug-3', 'Coffee mug', 311, 516, .75, [.12, .1, .09], mug(0x5b6d4f), 'A green mug at the corner of the study desk.', -.6),
  item('kettle', 'Kettle', 413, 423, .93, [.24, .22, .19], kettle, 'A red stovetop kettle.', -.4),
  item('plate-1', 'Plate', 478, 535, .75, [.25, .03, .25], plate(0x44586b), 'A plate with a blue rim.'),
  item('plate-2', 'Plate', 522, 637, .75, [.25, .03, .25], plate(0x7a2f2b), 'A dinner plate with a red rim.'),
  item('plate-3', 'Plate', 560, 653, .75, [.25, .03, .25], plate(0x7a2f2b), 'A dinner plate with a red rim.'),
  item('candle-1', 'Candle', 541, 645, .75, [.13, .23, .13], candle(0xf1e6c8), 'A cream candle in a brass holder.'),
  item('candle-2', 'Candle', 687, 508, 1.0, [.13, .23, .13], candle(0xa3362f), 'A red candle on the piano.'),
  item('vase-1', 'Vase', 556, 644, .75, [.12, .2, .12], vase(0x3f6d8e, 0xe0d4b8), 'A blue vase on the dining table.'),
  item('vase-2', 'Vase', 669, 422, .78, [.12, .2, .12], vase(0xd8cfb6, 0x596f63), 'A cream vase on the hall table.'),
  item('keys', 'Keys', 659, 422, .78, [.08, .012, .1], keys, 'A ring of three keys.', .5),
  item('globe', 'Snow globe', 560, 494, MANTEL, [.12, .14, .12], globe, 'A small snow globe with a fir tree inside.', Math.PI / 2),
  item('frame', 'Picture frame', 560, 506, MANTEL, [.2, .16, .08], frame, 'A framed abstract landscape.', Math.PI / 2),
  item('magazine', 'Magazine', 613, 535, .42, [.21, .013, .28], magazine, 'An issue of an invented title with a geometric cover.', .25),
  item('book-1', 'Book', 627, 532, .42, [.15, .04, .21], book(.15, .04, .21, 0x7b3b32), 'A hardback with a plain red cover.', -.3),
  item('book-2', 'Book', 645, 617, .5, [.14, .035, .2], book(.14, .035, .2, 0x3f5d55), 'A green book in the sunroom.', .7),
  item('books', 'Stack of books', 688, 497, 1.0, [.24, .095, .17], books, 'Three books stacked on the piano.', Math.PI / 2),
  item('book-3', 'Book', 294, 520, .75, [.16, .045, .22], book(.16, .045, .22, 0x4a5673), 'A blue book on the study desk.', .15),
  item('handset', 'Telephone handset', 538, 562, .9, [.06, .045, .25], handset, 'A cordless telephone handset.', .3),
  item('ornament-1', 'Ornament', 628, 541, .42, [.09, .115, .09], ornament(0xb8352f), 'A red tree ornament waiting to be hung.'),
  item('ornament-2', 'Ornament', 610, 652, .95, [.09, .115, .09], ornament(0xd8b04a), 'A gold ornament on the sideboard.'),
  item('gift-1', 'Wrapped gift', 670, 567, 0, [.3, .17, .22], gift(.3, .14, .22, 0xa3362f, 0xf0ead6), 'A present in red paper.', .5),
  item('gift-2', 'Wrapped gift', 677, 552, 0, [.22, .2, .2], gift(.22, .17, .2, 0x2c5a40, 0xd8b04a), 'A present in green paper.', -.35),
  item('gift-3', 'Wrapped gift', 694, 548, 0, [.2, .13, .26], gift(.2, .1, .26, 0x44586b, 0xe0d4b8), 'A present in blue paper.', .15)
];

export function dress(add) {
  const put = (...g) => g.forEach(q => add(1, q));
  // box at plan position, size in metres, base height y
  const P = (x, y, w, h, d, base, col, ox = 0, oz = 0) => put(box(w, h, d, mx(x) + ox, base + h / 2, mz(y) + oz, col));
  // flat art on a wall: plan point on the wall line, facing angle; local +z points into the room
  const onWall = (x, y, ry, h, geoms) => geoms.forEach(g => add(1, g.translate(0, 0, .072).rotateY(ry).translate(mx(x), h, mz(y))));
  const E = Math.PI / 2, W = -Math.PI / 2, S = 0, N = Math.PI;

  // garland along the main stair rail, with bows
  const tuft = (r, x, y, z, col) => paint(new THREE.IcosahedronGeometry(r, 0).translate(x, y, z), col, .8);
  for (let i = 0; i <= 70; i++) {
    const t = i / 70, x = mx(652 - 80 * t), y = 3 * t + .93 - Math.abs(Math.sin(t * Math.PI * 7)) * .1, z = mz(437) + .03;
    put(tuft(.075, x, y, z + Math.sin(i * 2.1) * .025, i % 2 ? 0x2c5a40 : 0x3b7049));
    if (i % 6 === 3) put(tuft(.024, x, y + .02, z + .07, 0xb8352f));
  }
  for (let i = 0; i <= 7; i++) { const t = i / 7, x = mx(652 - 80 * t), y = 3 * t + .93, z = mz(437) + .11; put(box(.11, .05, .025, x, y, z, 0xa3362f), box(.03, .14, .02, x - .025, y - .08, z, 0xa3362f), box(.03, .14, .02, x + .025, y - .08, z, 0xa3362f)); }

  // wreaths: front door (inside face) and above the fireplace
  const wreath = () => [torus(.2, .055, 0, 0, .05, 0x2c5a40, 14), torus(.2, .03, 0, 0, .09, 0x3b7049, 14),
    ...[0, 1, 2, 3, 4, 5].map(i => tuft(.022, Math.cos(i * 1.05) * .2, Math.sin(i * 1.05) * .2, .125, 0xb8352f)),
    box(.12, .06, .03, 0, -.21, .12, 0xa3362f), box(.035, .12, .02, -.03, -.28, .115, 0xa3362f), box(.035, .12, .02, .03, -.28, .115, 0xa3362f)];
  onWall(707, 452, W, 1.55, wreath());
  onWall(553, 500, E, 1.75, wreath()); // on the chimney breast

  // curtains: two folded panels and a rod per window
  const curtains = (x, y, ry, width, col) => {
    const g = [box(width + .5, .03, .03, 0, 2.33, .09, 0xb08d44)];
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.push(box(.065, 1.9, i % 2 ? .05 : .08, s * (width / 2 - .03 + i * .062), 1.36, .06, col));
    onWall(x, y, ry, 0, g);
  };
  curtains(703, 535, W, 70 / 22.7, 0xd9c9a0);
  curtains(505, 716, N, 50 / 22.7, 0x8a3b34);
  curtains(577, 716, N, 50 / 22.7, 0x8a3b34);
  curtains(462, 655, E, 50 / 22.7, 0x8a3b34);
  curtains(424, 540, E, 50 / 22.7, 0xc9b58c);
  curtains(300, 557, N, 50 / 22.7, 0x44586b);

  // wall pictures with abstract shapes
  const art = (w, h, bg, a, b) => [box(w + .07, h + .07, .03, 0, 0, .015, 0x6b4a2a), box(w, h, .01, 0, 0, .032, bg),
    box(w * .45, h * .35, .006, -w * .18, -h * .18, .04, a), disc(h * .2, w * .18, h * .12, .045, b, 16), box(w * .8, .025, .006, 0, h * .3, .04, 0x2b2422)];
  onWall(578, 479, S, 1.6, art(.6, .45, 0xe0d4b8, 0x44586b, 0xd98a4b));
  onWall(678, 479, S, 1.55, art(.45, .6, 0x9fbcd0, 0x3f5d55, 0xf2c75c));
  onWall(632, 590, N, 1.6, art(.75, .5, 0xd8cfb6, 0x7a2f2b, 0x596f63));
  onWall(540, 590, S, 1.55, art(.8, .55, 0xc7b48a, 0x2c5a40, 0x7a2f2b));
  onWall(550, 545, W, 1.55, art(.5, .4, 0xf1ead6, 0xb8352f, 0x3f6d8e));
  onWall(237, 515, E, 1.55, art(.5, .4, 0xc2b9a5, 0x4a5673, 0xb99a5b));

  // kitchen wall cabinets over the north counter
  for (let i = 0; i < 4; i++) {
    const x = 442 + i * 15.6;
    P(x, 415, .68, .7, .32, 1.45, 0xe9e4d6, 0, .23);
    P(x, 415, .56, .58, .012, 1.51, 0xf1eee4, 0, .396);
    P(x, 415, .025, .1, .02, 1.57, 0x8d8d88, i % 2 ? -.22 : .22, .41);
  }
  // sink and tap set in the counter
  P(465, 421, .62, .006, .36, .94, 0xb9bfc0, 0, .04);
  P(465, 421, .5, .004, .27, .946, 0x6f7a7c, 0, .05);
  put(cyl(.015, .02, .22, mx(465), 1.05, mz(421) - .165, 0xb9bfc0, 8), box(.022, .022, .17, mx(465), 1.16, mz(421) - .08, 0xb9bfc0),
    box(.07, .015, .015, mx(465) - .1, .975, mz(421) - .165, 0xb9bfc0), box(.07, .015, .015, mx(465) + .1, .975, mz(421) - .165, 0xb9bfc0));

  // fireplace (faces east): mantel, chimney breast, surround, hearth, logs and embers
  P(560, 500, .52, .05, .94, 1.05, 0x6b3f2a, -.02);
  P(553, 500, .1, 1.6, .6, 1.1, 0xd8cfb6);
  for (const s of [-1, 1]) P(560, 500, .04, .72, .09, 0, 0x8d4a38, .225, s * .3);
  P(560, 500, .04, .12, .69, .6, 0x8d4a38, .225);
  P(560, 500, .38, .025, .9, 0, 0x6f6b63, .39);
  P(560, 500, .06, .06, .36, .03, 0x4a3022, .23);
  P(560, 500, .05, .05, .28, .09, 0x5b3d28, .235);
  for (let i = 0; i < 5; i++) put(tuft(.028, mx(560) + .25, .06, mz(500) - .12 + i * .06, i % 2 ? 0xe8742c : 0xf2a93c));

  // tall clock face on the front of the hall case (faces south)
  onWall(604, 443, S, 0, [disc(.14, 0, 1.68, .08, 0xb08d44, 24), disc(.12, 0, 1.68, .083, 0xf4f1e8, 24),
    ...Array.from({ length: 12 }, (_, i) => box(.008, .022, .003, 0, .098, 0, 0x2b2422).rotateZ(-i * Math.PI / 6).translate(0, 1.68, .086)),
    box(.01, .065, .003, 0, .028, 0, 0x2b2422).rotateZ(-1.05).translate(0, 1.68, .089), box(.007, .095, .003, 0, .043, 0, 0x2b2422).rotateZ(1.05).translate(0, 1.68, .092),
    box(.2, .62, .012, 0, .9, .084, 0x3a2418), cyl(.006, .006, .38, 0, 1.0, .095, 0xc9a24a, 6), disc(.055, 0, .78, .097, 0xc9a24a, 16)]);

  // plate rack on the west wall of the spiral stair hall
  const rack = [box(.9, .025, .09, 0, 0, .045, 0x7a5236), box(.9, .025, .09, 0, .38, .045, 0x7a5236), box(.9, .02, .02, 0, .07, .085, 0x7a5236), box(.9, .02, .02, 0, .45, .085, 0x7a5236)];
  for (const s of [-1, 1]) rack.push(box(.03, .72, .09, s * .45, .26, .045, 0x7a5236));
  for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) { const x = -.28 + i * .28, y = .13 + r * .38; rack.push(disc(.115, x, y, .04, 0xf4f1e8, 18), disc(.07, x, y, .043, [0x44586b, 0x7a2f2b, 0x3f5d55][(i + r) % 3], 14), disc(.045, x, y, .046, 0xf4f1e8, 12)); }
  // (the detailed house has its own plate rack over the hall table)

  // coat hooks above the mudroom bench (south wall, faces north)
  const hooks = [box(1.1, .09, .025, 0, 0, .012, 0x6b3f2a)];
  for (let i = 0; i < 5; i++) { const x = -.44 + i * .22; hooks.push(box(.025, .025, .09, x, -.01, .065, 0xb08d44), tuft(.02, x, .002, .11, 0xb08d44)); }
  hooks.push(box(.28, .62, .07, -.44, -.34, .07, 0x44586b), box(.24, .5, .07, .22, -.28, .07, 0x7a2f2b));
  onWall(335, 461, N, 1.6, hooks);
}
