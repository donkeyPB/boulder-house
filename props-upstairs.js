// Second and third floor set dressing. All items are ordinary, invented objects.
import * as THREE from 'three';
import { box, cyl, ball, paint, join, mx, mz, LEVEL, WALL_H, ROOMS, U } from './house.js?v=12';

const b = (w, h, d, x, y, z, c, ry = 0) => box(w, h, d, x, y, z, c, ry);
const c = (r0, r1, h, x, y, z, col, n = 12) => cyl(r0, r1, h, x, y, z, col, n);
// disc or rod lying along the x or z axis
const rod = (r, len, x, y, z, col, axis, n = 10) => {
  const g = new THREE.CylinderGeometry(r, r, len, n);
  axis === 'x' ? g.rotateZ(Math.PI / 2) : g.rotateX(Math.PI / 2);
  return paint(g.translate(x, y, z), col, .85);
};
const item = (id, name, level, x, y, h, size, info, build, rotY = 0) => ({ id, name, level, x, y, h, rotY, size, info, build: () => join(build()) });

export const items = [
  item('second-books-1', 'Stack of books', 2, 632, 583, .85, [.17, .1, .12], 'Three plain clothbound books.', () => [
    b(.17, .035, .12, 0, .0175, 0, 0x7b3b32), b(.16, .03, .115, 0, .05, 0, 0x3f5d55), b(.15, .035, .11, 0, .0825, 0, 0xb99a5b)]),
  item('second-plane-1', 'Model plane', 2, 667, 499, .538, [.3, .1, .26], 'A small painted model airplane.', () => [
    rod(.025, .26, 0, .05, 0, 0xd8d5cc, 'x'), b(.07, .012, .26, .02, .05, 0, 0x3a5f8a), b(.04, .008, .1, -.11, .058, 0, 0x3a5f8a),
    b(.04, .05, .008, -.11, .085, 0, 0xb8352f), rod(.008, .012, .137, .05, 0, 0x333333, 'x'), b(.004, .09, .012, .146, .05, 0, 0x5b4636),
    b(.02, .03, .08, .04, .015, 0, 0x333333)]),
  item('second-game-1', 'Board game box', 2, 566, 558, .54, [.4, .07, .28], 'A board game called Lighthouse Hop, with made-up cover art.', () => [
    b(.4, .06, .28, 0, .03, 0, 0x2f5d7c), b(.36, .004, .24, 0, .062, 0, 0xe8dcb4), b(.07, .004, .15, -.09, .065, 0, 0xb8352f),
    c(.045, .045, .004, -.09, .066, -.07, 0xd8b04a), c(.05, .05, .004, .07, .065, .02, 0x4f7a5c, 6), b(.11, .004, .025, .08, .065, -.07, 0x2f5d7c, .3)]),
  item('second-radio-1', 'Table radio', 2, 530, 530, .6, [.26, .15, .115], 'A tabletop radio with two dials.', () => [
    b(.26, .15, .1, 0, .075, 0, 0x6b4a33), b(.12, .11, .006, -.055, .075, .052, 0xc9b58c), b(.09, .035, .006, .065, .105, .052, 0xf0ead6),
    rod(.017, .014, .04, .05, .056, 0x2b2422, 'z'), rod(.017, .014, .095, .05, .056, 0x2b2422, 'z')]),
  item('third-brush-1', 'Hairbrush', 3, 514, 580, .85, [.22, .05, .07], 'A wooden hairbrush.', () => [
    b(.1, .02, .065, .05, .03, 0, 0x7a5236), b(.11, .016, .025, -.055, .03, 0, 0x7a5236), b(.085, .02, .05, .05, .01, 0, 0x2b2422)]),
  item('second-soap-1', 'Soap dish', 2, 541, 461.2, .82, [.09, .04, .12], 'A dish with a bar of soap.', () => [
    b(.09, .015, .12, 0, .0075, 0, 0x9fc0c4), b(.055, .025, .08, 0, .027, 0, 0xf2e6c4)]),
  item('second-towel-1', 'Folded towel', 2, 540, 418, .8, [.3, .07, .112], 'A neatly folded bath towel.', () => [
    b(.3, .035, .11, 0, .0175, 0, 0xd9e2e0), b(.29, .035, .105, 0, .052, 0, 0xc9d6d4), b(.04, .002, .107, .09, .07, 0, 0x6f9296)]),
  item('second-blocks-1', 'Wooden blocks', 2, 486, 540, .45, [.18, .12, .07], 'A few painted wooden blocks.', () => [
    b(.06, .06, .06, -.05, .03, 0, 0xb8352f), b(.06, .06, .06, .02, .03, 0, 0x3a5f8a, .15), b(.06, .06, .06, -.015, .09, 0, 0xd8b04a, -.2)]),
  item('second-car-1', 'Toy car', 2, 495, 545, .45, [.14, .07, .08], 'A small wooden toy car.', () => [
    b(.14, .03, .07, 0, .033, 0, 0x4f7a5c), b(.07, .03, .065, -.01, .063, 0, 0xd8b04a),
    ...[[-.045, -.038], [.045, -.038], [-.045, .038], [.045, .038]].map(([x, z]) => rod(.018, .012, x, .018, z, 0x2b2422, 'z', 8))]),
  item('second-globe-1', 'Desk globe', 2, 505, 580, 1.1, [.2, .27, .2], 'A small globe on a stand.', () => [
    c(.06, .07, .02, 0, .01, 0, 0x6b5a3c), c(.008, .008, .07, 0, .055, 0, 0x6b5a3c, 8), ball(.09, 0, .175, 0, 0x4a7f9c),
    b(.06, .05, .012, .02, .2, .082, 0x7f9a62), b(.012, .06, .05, -.082, .16, .01, 0x7f9a62)]),
  item('second-plant-1', 'Potted plant', 2, 426.8, 422, 1, [.18, .24, .18], 'A leafy plant in a clay pot.', () => [
    c(.065, .045, .1, 0, .05, 0, 0xa8603f), ball(.06, 0, .15, 0, 0x3f6b45), ball(.042, .045, .175, .01, 0x4d7a50), ball(.042, -.04, .19, -.01, 0x568557)]),
  item('second-soapbox-1', 'Box of laundry soap', 2, 290, 310, .939, [.18, .24, .115], 'A plain box of laundry soap with no brand.', () => [
    b(.18, .24, .09, 0, .12, 0, 0x6f93b0), b(.13, .08, .004, 0, .13, .047, 0xf0ead6), c(.022, .022, .004, -.03, .2, .047, 0xd8b04a, 8)]),
  item('second-keepsake-1', 'Jewelry box', 2, 190, 388, .85, [.16, .1, .11], 'A small wooden jewelry box.', () => [
    b(.16, .07, .11, 0, .035, 0, 0x5b3322), b(.17, .025, .12, 0, .0825, 0, 0x6b3f2a), b(.02, .02, .006, 0, .06, .058, 0xd8b04a)]),
  item('third-clock-1', 'Alarm clock', 3, 692, 537, .62, [.1, .12, .05], 'A wind-up alarm clock with two bells.', () => [
    rod(.048, .045, 0, .058, 0, 0x8a3f36, 'z', 14), rod(.039, .004, 0, .058, .024, 0xf5f1e4, 'z', 14),
    b(.004, .028, .002, 0, .07, .027, 0x222222), b(.022, .004, .002, .009, .058, .027, 0x222222),
    b(.012, .014, .02, -.028, .007, 0, 0x9da3a3), b(.012, .014, .02, .028, .007, 0, 0x9da3a3),
    c(.012, .02, .016, -.028, .108, 0, 0xb08d44, 8), c(.012, .02, .016, .028, .108, 0, 0xb08d44, 8)]),
  item('third-glasses-1', 'Reading glasses', 3, 692, 483, .62, [.13, .035, .05], 'A pair of reading glasses.', () => [
    ...[-.033, .033].flatMap(x => [b(.05, .004, .004, x, .033, .022, 0x2b2422), b(.05, .004, .004, x, .004, .022, 0x2b2422),
      b(.004, .03, .004, x - .024, .018, .022, 0x2b2422), b(.004, .03, .004, x + .024, .018, .022, 0x2b2422),
      b(.004, .004, .05, x * 1.76, .03, -.001, 0x2b2422)]), b(.02, .004, .004, 0, .028, .022, 0x2b2422)]),
  item('third-perfume-1', 'Perfume bottle', 3, 505, 580, .85, [.07, .14, .05], 'A glass perfume bottle with no label.', () => [
    b(.07, .085, .045, 0, .0425, 0, 0xc79bb0), c(.012, .012, .02, 0, .095, 0, 0xb08d44, 8), ball(.018, 0, .118, 0, 0xe8e2d0)]),
  item('third-mug-1', 'Mug', 3, 308, 540, .75, [.12, .1, .09], 'A plain ceramic mug.', () => [
    c(.042, .038, .095, 0, .0475, 0, 0x586e84, 14), c(.034, .034, .003, 0, .096, 0, 0x3a281c, 14),
    b(.03, .012, .012, .052, .072, 0, 0x586e84), b(.012, .045, .012, .064, .05, 0, 0x586e84), b(.03, .012, .012, .05, .028, 0, 0x586e84)]),
  item('third-shoebox-1', 'Shoe box', 3, 228, 377, .83, [.32, .12, .2], 'A plain cardboard shoe box.', () => [
    b(.31, .095, .19, 0, .0475, 0, 0xb4956a), b(.32, .03, .2, 0, .105, 0, 0x9a7d55), b(.08, .04, .004, 0, .05, .097, 0xf0ead6)]),
  // toys, a small chess set and books that open (fixed things show their page when looked at)
  ...(() => {
    const piece = (id, name, dx, dy, col, h, top) => item('i2-' + id, name, 3, 294 + dx, 540 + dy, .762, [.04, h + .03, .04], 'A turned wooden chess piece.', () => [
      c(.012, .018, .012, 0, .006, 0, col, 12), c(.006, .012, h, 0, .012 + h / 2, 0, col, 10), ...top(h, col)]);
    const head = (h, col) => [ball(.01, 0, h + .018, 0, col)], cross = (h, col) => [ball(.01, 0, h + .018, 0, col), b(.004, .022, .004, 0, h + .036, 0, col), b(.016, .004, .004, 0, h + .038, 0, col)];
    const horse = (h, col) => [b(.016, .022, .03, 0, h + .018, .006, col)], crown = (h, col) => [c(.014, .008, .016, 0, h + .018, 0, col, 8)];
    const dark = 0x3a2418, light = 0xe6d3a8, sq = .0325 * 22.7;
    const board = { ...item('i2-chessboard', 'Chessboard', 3, 294, 540, .75, [.3, .012, .3], 'A small wooden chessboard, a game left part way through.', () => [b(.3, .008, .3, 0, .004, 0, 0x5b3322),
      ...Array.from({ length: 64 }, (_, i) => b(.0325, .003, .0325, (i % 8 - 3.5) * .0325, .0095, ((i >> 3) - 3.5) * .0325, (i % 8 + (i >> 3)) % 2 ? dark : light))]), fixed: true };
    const book = (id, level, x, y, h, col, page, rot = 0) => ({ ...item('i2-' + id, 'Open book', level, x, y, h, [.3, .035, .21], page, () => [
      b(.3, .008, .21, 0, .004, 0, col), ...[-1, 1].flatMap(k => [b(.138, .016, .198, k * .07, .016, 0, 0xf4efe0),
        ...Array.from({ length: 9 }, (_, i) => b(i % 4 === 3 ? .07 : .11, .001, .005, k * .07 - (i % 4 === 3 ? .02 : 0), .0247, -.075 + i * .018, 0x6d675c))])], rot), fixed: true });
    return [board,
      piece('pawn-1', 'Chess pawn', -1.5 * sq, -.5 * sq, light, .022, head), piece('pawn-2', 'Chess pawn', .5 * sq, 1.5 * sq, light, .022, head), piece('pawn-3', 'Chess pawn', -.5 * sq, -1.5 * sq, dark, .022, head),
      piece('knight', 'Chess knight', 1.5 * sq, -2.5 * sq, dark, .028, horse), piece('queen', 'Chess queen', 2.5 * sq, 2.5 * sq, light, .045, crown), piece('king', 'Chess king', -2.5 * sq, -3.5 * sq, dark, .05, cross),
      item('i2-robot', 'Toy robot', 2, 476, 524, 0, [.14, .23, .09], 'A tin toy robot with a wind-up key.', () => [b(.1, .09, .07, 0, .095, 0, 0x8c9aa0), b(.07, .06, .055, 0, .175, 0, 0x8c9aa0), ...[-1, 1].flatMap(k => [b(.03, .05, .04, k * .028, .025, 0, 0x4a5673), b(.022, .085, .03, k * .063, .095, 0, 0xa3362f), ball(.009, k * .017, .182, .03, 0xf2c75c)]), c(.004, .004, .025, 0, .217, 0, 0x2b2422, 6), ball(.008, 0, .233, 0, 0xb8352f)]),
      item('i2-ball', 'Rubber ball', 2, 458, 535, 0, [.14, .14, .14], 'A red and blue rubber ball.', () => [ball(.07, 0, .07, 0, 0xb8352f), c(.0705, .0705, .022, 0, .07, 0, 0x3f6d8e, 20)]),
      book('book-garden', 1, 641, 624, .5, 0x3f5d55, 'Open at a page headed “Overwintering bulbs”: Lift them before the ground hardens, brush off the soil and store them in dry sawdust somewhere cool. Look in on them once a month.', .3),
      book('book-boats', 1, 303, 524, .75, 0x44586b, 'Open at a page headed “Knots for small boats”: The round turn and two half hitches will hold a dinghy to a ring through any ordinary tide, and comes undone when you want it to.', -.15),
      book('book-story', 2, 486, 546, .45, 0x7a2f2b, 'Open at a story: “The lighthouse keeper’s cat counted the ships each evening. One night there was one more than usual, small and green, with a lantern shaped like a pear.”', .1)];
  })(),
  // the big storage shelves in the dressing room: everything can be taken down and looked at
  item('store-suitcase', 'Suitcase', 3, 222, 377, .025, [.6, .2, .4], 'A brown travel case. Empty, with a blank luggage tag.', () => [b(.6, .18, .4, 0, .1, 0, 0x6a4026), b(.1, .03, .03, 0, .1, .21, 0x3a2418), b(.05, .19, .404, -.18, .1, 0, 0x3a2418), b(.05, .19, .404, .18, .1, 0, 0x3a2418)]),
  item('store-picnic', 'Picnic basket', 3, 243.5, 377, .025, [.42, .32, .28], 'A wicker picnic basket with a folding handle.', () => [b(.42, .2, .28, 0, .1, 0, 0xa9793f), b(.43, .02, .29, 0, .21, 0, 0x8a5f30), b(.02, .1, .02, -.2, .26, 0, 0x8a5f30), b(.02, .1, .02, .2, .26, 0, 0x8a5f30), b(.42, .02, .02, 0, .31, 0, 0x8a5f30)]),
  item('store-train', 'Boxed toy train', 3, 259, 377, .025, [.4, .1, .26], 'A boxed toy train set with made-up cover art.', () => [b(.4, .09, .26, 0, .045, 0, 0xa8322b), b(.34, .004, .2, 0, .092, 0, 0xe8dcb4), b(.2, .004, .06, 0, .095, .02, 0x2f5d7c)]),
  item('store-gift-red', 'Wrapped gift', 3, 216, 377, .425, [.3, .2, .22], 'A gift still in red paper. The tag is blank.', () => [b(.3, .17, .22, 0, .085, 0, 0xa3262a), b(.304, .174, .03, 0, .085, 0, 0xd9b45a), b(.03, .174, .224, 0, .085, 0, 0xd9b45a), b(.07, .04, .05, 0, .19, 0, 0xd9b45a)]),
  item('store-gift-green', 'Wrapped gift', 3, 227, 377, .425, [.2, .28, .2], 'A tall gift in green paper with a red bow.', () => [b(.2, .24, .2, 0, .12, 0, 0x1f5a3a), b(.204, .244, .03, 0, .12, 0, 0xb0221c), b(.03, .244, .204, 0, .12, 0, 0xb0221c), b(.07, .04, .05, 0, .26, 0, 0xb0221c)]),
  item('store-wrap', 'Rolls of gift wrap', 3, 241.5, 377, .425, [.72, .12, .14], 'Part-used rolls of Christmas paper held with a rubber band.', () => [rod(.03, .72, 0, .03, -.032, 0xa3262a, 'x'), rod(.03, .7, 0, .03, .032, 0x1f5a3a, 'x'), rod(.03, .71, .01, .086, 0, 0xd9b45a, 'x')]),
  item('store-ornaments', 'Box of ornaments', 3, 259.5, 377, .425, [.32, .11, .24], 'Spare tree ornaments in a divided box.', () => [b(.32, .07, .24, 0, .035, 0, 0xb08c5c), ...[-.1, 0, .1].flatMap((x, i) => [-.05, .05].map((z, k) => ball(.04, x, .075, z, [0xb21f1f, 0xd0a03a, 0x1f5a3a][(i + k) % 3])))]),
  item('store-hatbox', 'Hat box', 3, 215.5, 377, .825, [.32, .2, .32], 'A round striped hat box.', () => [c(.15, .15, .17, 0, .085, 0, 0xe8ddd0, 20), c(.16, .16, .045, 0, .178, 0, 0xb5677a, 20)]),
  item('store-camera', 'Film camera', 3, 241, 377, .825, [.15, .11, .1], 'A 35 mm film camera. There is no film inside.', () => [b(.145, .09, .05, 0, .045, 0, 0x1c1d1f), b(.145, .022, .05, 0, .09, 0, 0xb9bcbc), rod(.033, .05, 0, .045, .05, 0x111213, 'z')]),
  item('store-album', 'Photo album', 3, 250, 377, .825, [.3, .05, .3], 'A padded photo album. These pages are blank.', () => [b(.3, .045, .29, 0, .0225, 0, 0x6a2430), b(.285, .034, .294, .008, .0225, 0, 0xefe8d6), b(.2, .003, .03, 0, .047, 0, 0xc9a24a)]),
  item('store-binoculars', 'Binoculars', 3, 260, 377, .825, [.18, .08, .15], 'A pair of field binoculars.', () => [rod(.03, .14, -.045, .035, 0, 0x1f2122, 'z'), rod(.03, .14, .045, .035, 0, 0x1f2122, 'z'), b(.06, .02, .05, 0, .04, 0, 0x2b2d2e)]),
  item('store-sweaters', 'Folded sweaters', 3, 216, 377, 1.225, [.36, .22, .3], 'Three folded winter sweaters.', () => [b(.36, .07, .3, 0, .035, 0, 0x2f4a66), b(.35, .07, .29, 0, .105, 0, 0xe9e0d0), b(.34, .07, .29, 0, .175, 0, 0x7a2f2b)]),
  item('store-blanket', 'Plaid blanket', 3, 231, 377, 1.225, [.44, .16, .34], 'A folded wool blanket.', () => [b(.44, .15, .34, 0, .075, 0, 0x8a2b2a), b(.06, .152, .344, -.1, .075, 0, 0x1f3a2c), b(.06, .152, .344, .1, .075, 0, 0x1f3a2c)]),
  item('store-puzzle', 'Jigsaw puzzle', 3, 246.5, 377, 1.225, [.36, .06, .26], 'A jigsaw puzzle of a lakeside cabin.', () => [b(.36, .055, .26, 0, .0275, 0, 0x2f5f72), b(.33, .003, .23, 0, .057, 0, 0x9fc0a4)]),
  item('store-thermos', 'Thermos flask', 3, 260, 377, 1.225, [.1, .3, .1], 'A steel flask with a cup lid.', () => [c(.045, .045, .24, 0, .12, 0, 0x2f5a46, 18), c(.04, .046, .06, 0, .27, 0, 0xb9bfc0, 18)]),
  item('store-racket', 'Tennis racket', 3, 222, 377, 1.625, [.68, .04, .28], 'A tennis racket with a worn grip.', () => [rod(.016, .34, .18, .02, 0, 0x3a2418, 'x'), ...Array.from({ length: 20 }, (_, i) => { const a = i / 20 * Math.PI * 2; return b(.045, .02, .02, -.17 + Math.cos(a) * .16, .02, Math.sin(a) * .125, 0x8a3a2a, -a + Math.PI / 2); }), b(.3, .004, .003, -.17, .02, 0, 0xe9e4d6), b(.003, .004, .24, -.17, .02, 0, 0xe9e4d6)]),
  item('store-bear', 'Stuffed bear', 3, 243, 377, 1.625, [.24, .34, .22], 'An old stuffed bear, kept but no longer played with.', () => [ball(.1, 0, .1, 0, 0x9a6a3c), ball(.075, 0, .24, 0, 0x9a6a3c), ball(.03, 0, .225, .065, 0xc99a68), ball(.028, -.06, .3, 0, 0x9a6a3c), ball(.028, .06, .3, 0, 0x9a6a3c), ball(.045, -.07, .04, .08, 0x9a6a3c), ball(.045, .07, .04, .08, 0x9a6a3c)]),
  item('store-skates', 'Ice skates', 3, 258, 377, 1.625, [.26, .24, .3], 'A pair of white ice skates tied by the laces.', () => [-1, 1].flatMap(s => [b(.08, .07, .25, s * .06, .065, 0, 0xefece4), b(.075, .15, .09, s * .06, .15, -.075, 0xefece4), b(.006, .03, .27, s * .06, .015, 0, 0xb9bfc0)])),
];

export function dress(add) {
  // q: place a box at plan x,y with its centre h metres above the floor
  const q = (l, x, y, h, w, t, d, col) => add(l, box(w, t, d, mx(x), LEVEL[l] + h, mz(y), col));
  const off = m => m * U;

  // curtains: level, wall axis, wall coordinate, window from, to, side into the room, colour, hem height
  const curtains = [
    [2, 'x', 300, 210, 250, 1, 0x6d7f62], [2, 'x', 300, 310, 340, 1, 0xb9b39c], [2, 'y', 181, 330, 370, 1, 0x6d7f62],
    [2, 'x', 415, 440, 480, 1, 0xb98a4f, 1.02], [2, 'x', 415, 655, 690, 1, 0x58748c], [2, 'y', 703, 480, 520, -1, 0x58748c], [2, 'y', 703, 545, 575, -1, 0x58748c],
    [2, 'x', 590, 445, 490, -1, 0xb98a4f], [2, 'x', 590, 545, 592, -1, 0xc58f7a], [2, 'x', 590, 632, 668, -1, 0x2f4f86], [2, 'x', 510, 210, 240, -1, 0xd8d5cc],
    [2, 'x', 510, 295, 340, -1, 0xe4ddd2], // Child's bedroom: plain
    [3, 'y', 182, 380, 405, 1, 0xa59a8a], [3, 'x', 509, 372, 408, -1, 0xa59a8a], [3, 'x', 557, 275, 325, -1, 0x8f6d66],
    [3, 'x', 437, 455, 495, 1, 0x8f6d66], [3, 'x', 587, 440, 480, -1, 0x8f6d66], [3, 'x', 587, 552, 578, -1, 0x8f6d66], [3, 'x', 587, 627, 653, -1, 0x8f6d66]
  ];
  for (const [l, ax, at, a, z, s, col, hem = .9] of curtains) {
    const d = at + s * off(.14), h = 2.3 - hem, mid = hem + h / 2;
    const put = (along, depth, y, len, t, thick, color) => ax === 'x' ? q(l, along, depth, y, len, t, thick, color) : q(l, depth, along, y, thick, t, len, color);
    for (const [edge, dir] of [[a, -1], [z, 1]]) for (let i = 0; i < 3; i++)
      put(edge + dir * off(.02 + i * .06), d + s * off(i % 2 * .02), mid, .065, h, .03, col);
    put((a + z) / 2, d, 2.32, (z - a) / U + .42, .025, .025, 0x6b5a3c);
  }

  // Child's bedroom: one lamp on the low cabinet, nothing else
  if (0) { const X = mx(285), Z = mz(440), Y = LEVEL[2] + .8;
    add(2, cyl(.08, .09, .025, X, Y + .012, Z, 0xbfb4a2)); add(2, cyl(.015, .015, .24, X, Y + .14, Z, 0xbfb4a2, 8)); add(2, cyl(.09, .14, .18, X, Y + .34, Z, 0xf3e6c8)); }

  // mirrors: flat pale panels (level, plan x, y, centre height, width, height, faces along x)
  for (const [l, x, y, h, w, t, alongX] of [[2, 546.2, 455, 1.5, .45, .6, true], [3, 245.1, 440, 1.45, .7, .7, true], [3, 326.9, 420, 1.45, .45, .6, true], [3, 514, 585.1, 1.45, .8, .75, false]]) {
    q(l, x, y, h, alongX ? .02 : w + .05, t + .05, alongX ? w + .05 : .02, 0x8a7458);
    q(l, x + (alongX ? (x > 300 ? 1 : -1) * off(.012) : 0), y + (alongX ? 0 : -off(.012)), h, alongX ? .008 : w, t, alongX ? w : .008, 0xd5e2e8);
  }

  // wall pictures with abstract shapes (level, wall face, centre along wall, axis of the wall, facing, colour)
  for (const [l, face, along, ax, s, col] of [
    [2, 511.9, 545, 'x', 1, 0xb8352f], [2, 423.9, 556, 'y', 1, 0x4f7a5c], [2, 406.1, 255, 'x', -1, 0xb99a5b],
    [2, 508.1, 540, 'x', -1, 0x4a5673], [3, 422.9, 545, 'y', 1, 0x3f5d55]]) {
    const p = (a, depth, h, len, t, thick, color) => ax === 'x' ? q(l, along + off(a), face + s * off(depth), h, len, t, thick, color) : q(l, face + s * off(depth), along + off(a), h, thick, t, len, color);
    p(0, 0, 1.55, .55, .42, .02, 0x5b4636); p(0, .012, 1.55, .49, .36, .006, 0xeee8d8);
    p(-.1, .018, 1.58, .14, .2, .004, col); p(.07, .019, 1.5, .2, .09, .004, 0xd8b04a); p(.11, .02, 1.63, .08, .08, .004, 0x2b2422);
  }

  // towel rails with a hanging towel (level, x, y, axis of the wall, towel colour)
  for (const [l, x, y, ax, col] of [[2, 499.9, 466, 'y', 0xc9d6d4], [2, 253, 459.9, 'x', 0xd8cbb8], [2, 215, 456.1, 'x', 0xc9d6d4], [3, 215, 414.9, 'x', 0xd8cbb8]]) {
    const w = ax === 'x';
    q(l, x, y, 1.2, w ? .45 : .025, .025, w ? .025 : .45, 0x9da3a3);
    q(l, x, y, 1.03, w ? .28 : .035, .34, w ? .035 : .28, col);
  }

  // closet rails along a wall running north-south (level, x, from y, to y)
  for (const [l, x, a, z] of [[3, 389.5, 437, 468]]) {
    const len = (z - a) / U, mid = (a + z) / 2;
    q(l, x, mid, 1.72, .025, .025, len, 0x9da3a3); q(l, x, mid, 1.84, .32, .03, len, 0xe9e4d6);
    for (let i = 0; i < 5; i++) {
      const y = a + (i + .6) * (z - a) / 5.2;
      q(l, x, y, 1.67, .3, .02, .015, 0x6b5a3c);
      q(l, x, y, 1.32, .3, .68, .06, [0x58748c, 0x8a8478, 0x7a4a42, 0xc9b58c, 0x3f5d55][i]);
    }
  }

  // ceiling lights, every upstairs room except the Child's bedroom
  for (const r of ROOMS) if (r.level >= 2 && r.name !== 'JonBenét’s room') {
    const X = mx((r.r[0] + r.r[2]) / 2), Z = mz((r.r[1] + r.r[3]) / 2), top = LEVEL[r.level] + WALL_H[r.level];
    add(r.level, cyl(.09, .09, .02, X, top - .012, Z, 0xb08d44, 10));
    add(r.level, cyl(.16, .1, .07, X, top - .057, Z, 0xf7ecc4, 10));
  }
}
