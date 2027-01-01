// Household items referred to in the record: the note pad and pen.
import { box, cyl, join } from './house.js?v=10';

// Pad is slightly short of true legal length so it sits within the 0.35 m table top.
const pad = () => join([
  box(.21, .004, .32, 0, .002, 0, 0x9a8a6a),
  box(.206, .012, .316, 0, .01, 0, 0xfbfaf4),
  box(.206, .004, .03, 0, .018, -.143, 0xd9b84a),
  ...Array.from({ length: 13 }, (_, i) => box(.19, .0006, .0014, 0, .0163, -.11 + i * .02, 0x9db4cc)),
  box(.0014, .0008, .28, -.07, .0164, .016, 0xc98a86),
  // felt-tip pen lying across the blank page
  ...[cyl(.0065, .0065, .1, 0, 0, 0, 0x2b2b2e, 8), cyl(.0072, .0072, .042, 0, .071, 0, 0x151517, 8), cyl(.003, .0055, .012, 0, -.056, 0, 0x151517, 8)]
    .map(g => g.rotateZ(Math.PI / 2).rotateY(-1.1).translate(.035, .0235, .03))
]);

export const items = [{
  id: 'evidence-notepad', name: 'Notepad and felt-tip pen', plain: 'Notepad and pen', level: 1, x: 664, y: 422, h: .78,
  rotY: 0, size: [.21, .031, .32], tilt: .35, build: pad,
  info: 'A lined notepad with a felt-tip pen on it.',
  card: {
    title: 'Notepad and pen',
    blocks: [
      ['What was reported', 'A 2003 federal court opinion said the ransom note’s paper came from a pad in the house. A 1999 newspaper report said lab tests concluded a pen from the home was used to write it.'],
      ['The pen', 'The 2003 court opinion says the pen was found back in its usual place by the kitchen telephone. Pages missing from the middle of the pad were never found.'],
      ['Practice page', 'The pad also held a page that started like a letter to “Mr. and Mrs.” Many read it as a first try at the note.'],
      ['Why it matters', 'Whoever wrote the note appears to have used what was already in the house. That alone doesn’t show who it was.'],
    ['In this model', 'Where the pad was kept is a guess. Its look and the pen’s look are approximate, and the page is left blank.']
    ],
    sources: [
      { name: 'A&E', url: 'https://www.aetv.com/articles/jonbenet-ramsey-case-evidence' },
      { name: 'Seattle Times (1999)', url: 'https://archive.seattletimes.com/archive/19991014/2988876/the-jonbenet-ramsey-case----some-of-the-evidence' }
    ]
  }
}];
