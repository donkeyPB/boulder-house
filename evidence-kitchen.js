// Kitchen and breakfast room evidence. Position and look are approximate.
import * as THREE from 'three';
import { box, cyl, ball, paint, join } from './house.js?v=12';

const bowl = () => {
  // one profile, outside then inside, so the bowl is open at the top
  const profile = [[0, 0], [.05, 0], [.085, .025], [.105, .07], [.097, .07], [.078, .03], [.045, .012], [0, .012]]
    .map(p => new THREE.Vector2(p[0], p[1]));
  const chunks = Array.from({ length: 14 }, (_, i) => {
    const r = i < 9 ? .048 : .022, a = i * (i < 9 ? .698 : 1.257);
    return box(.026, .02, .022, Math.cos(a) * r, i < 9 ? .024 : .043, Math.sin(a) * r, i % 3 ? 0xf0c93f : 0xe3b32c, i * .7);
  });
  const handle = paint(new THREE.BoxGeometry(.13, .006, .012).rotateZ(.5).translate(.095, .083, 0), 0xc4c8c8);
  const scoop = paint(new THREE.SphereGeometry(.018, 8, 4).scale(1.3, .35, 1).translate(.04, .052, 0), 0xc4c8c8);
  return join([paint(new THREE.LatheGeometry(profile, 16), 0xf4f1e8), ...chunks, handle, scoop]);
};

const flashlight = () => join([
  paint(new THREE.CylinderGeometry(.026, .026, .24, 12).rotateZ(Math.PI / 2).translate(-.035, .036, 0), 0x222426),
  paint(new THREE.CylinderGeometry(.036, .028, .075, 12).rotateZ(-Math.PI / 2).translate(.122, .036, 0), 0x1b1d1f),
  paint(new THREE.CylinderGeometry(.031, .031, .004, 12).rotateZ(Math.PI / 2).translate(.161, .036, 0), 0xcfd6d8),
  paint(new THREE.CylinderGeometry(.029, .029, .022, 12).rotateZ(Math.PI / 2).translate(-.165, .036, 0), 0x1b1d1f),
  box(.028, .008, .016, .04, .064, 0, 0x55595c)
]);

export const items = [
  {
    id: 'ev-pineapple-bowl', name: 'Bowl of pineapple', plain: 'White bowl', level: 1, x: 481, y: 554, h: .75, rotY: 0,
    size: [.27, .12, .21], tilt: .35, build: bowl, info: 'A white bowl of pineapple with a spoon.',
    card: {
      title: 'Bowl of pineapple',
      blocks: [
        ['Where it was reported found', 'On the table in the breakfast room, by the kitchen, with a large serving spoon in it.'],
        ['Why it matters', 'The autopsy noted fruit material that may have been pineapple, eaten some time before she died. Her parents said they did not remember giving her any.'],
        ['Prints', 'Fingerprints of two family members were reported on the bowl. In a family kitchen that shows little by itself.'],
        ['What is unsettled', 'Who served it, when, and what that says about the evening.'],
        ['In this model', 'It sits on the breakfast room table, beside the kitchen; the exact spot is a guess. Position and look are approximate.']
      ],
      sources: [{ name: 'Crime + Investigation', url: 'https://www.crimeandinvestigation.co.uk/articles/unsolved-murder-jonbenet-ramsey' }, { name: 'Rolling Stone', url: 'https://www.rollingstone.com/culture/culture-news/the-case-of-jonbenet-ramsey-everything-we-learned-from-part-two-106495/' }]
    }
  },
  {
    id: 'ev-tea-glass', name: 'Glass with a tea bag', plain: 'Drinking glass', level: 1, x: 489.5, y: 556.5, h: .755, rotY: 0, size: [.08, .13, .08], tilt: .2,
    build: () => join([cyl(.036, .03, .12, 0, .06, 0, 0xcfdcdc, 16), box(.035, .03, .012, 0, .02, 0, 0x8a5a2e)]), info: 'An empty glass with a used tea bag in it.',
    card: { title: 'Glass with a tea bag', blocks: [
      ['What was reported', 'A glass holding a tea bag stood beside the pineapple bowl. A family member’s fingerprints were reported on it.'],
      ['Why people mention it', 'Some read the glass and the bowl as a late snack that evening. Nobody has shown who set them out, or when.'],
      ['How solid is this', 'Weaker than most entries here. It comes from interviews and a book, as collected on an amateur archive.'],
      ['In this model', 'Its place on the table and its look are approximate.']], sources: [{ name: 'A Candy Rose archive (amateur)', url: 'http://www.acandyrose.com/s-evidence-pineapple.htm' }] }
  },
  {
    id: 'ev-flashlight', name: 'Flashlight', plain: 'Black flashlight', level: 1, x: 455, y: 480, h: .94, rotY: .35,
    size: [.34, .075, .075], tilt: .35, build: flashlight, info: 'A black metal flashlight.',
    card: {
      title: 'Flashlight',
      blocks: [
        ['Where it was reported found', 'A heavy black flashlight was reportedly seen on the kitchen counter on the morning of December 26, 1996.'],
        ['What happened to it', 'It was reportedly sent to the Colorado Bureau of Investigation lab for testing.'],
        ['What is unsettled', 'Some investigators thought it might have been used as a weapon. That was never established.'],
        ['In this model', 'It lies on the kitchen counter. Position and look are approximate.']
      ],
      sources: [{ name: 'Deseret News (1998)', url: 'https://www.deseret.com/1998/1/12/19357421/missing-flashlight-found-as-police-retrace-steps-in-jonbenet-case/' }]
    }
  }
];
