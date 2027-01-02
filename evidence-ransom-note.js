// Three overlapping handwritten sheets on a lower tread of the spiral stair. Scribble marks only, no readable words.
import { box, join } from './house.js?v=11';

// spiral tread 2 (of 16): mid angle and top height, matching house.js
const A = (120 + 300 * (2.5 / 16)) * Math.PI / 180, R = .7 * 22.7;
const SRC = {
  court: { name: 'U.S. District Court (N.D. Ga.), 2003 ruling, via Justia', url: 'https://law.justia.com/cases/federal/district-courts/FSupp2/253/1323/2567726/' },
  cbs: { name: 'CBS News', url: 'https://www.cbsnews.com/news/jonbenet-ramsey-case-colorado-ransom-note-evidence-48-hours' },
  ae: { name: 'A&E', url: 'https://www.aetv.com/articles/jonbenet-ramsey-ransom-note' }
};

function sheet(x, z, y, turn, lines, seed) {
  const g = [box(.216, .002, .279, 0, .001, 0, 0xf2eedf)];
  for (let i = 0; i < lines; i++) {
    // each line is two uneven strokes with a gap, like a run of handwriting
    const lz = -.112 + i * (.224 / (lines - 1)), a = .05 + ((i * 7 + seed) % 5) * .012, b = .03 + ((i * 11 + seed) % 6) * .011;
    g.push(box(a, .0006, .0035, -.088 + a / 2, .0023, lz, 0x25272d, ((i + seed) % 3 - 1) * .025));
    g.push(box(b, .0006, .0035, -.078 + a + b / 2, .0023, lz + .0008, 0x25272d, ((i * 2 + seed) % 3 - 1) * .03));
  }
  return join(g).rotateY(turn).translate(x, y, z);
}

export const items = [{
  id: 'evidence-ransom-note', name: 'Ransom note', plain: 'Handwritten sheets', level: 1,
  x: 373 + Math.cos(A) * R, y: 352 + Math.sin(A) * R, h: 3 * 2.5 / 16,
  rotY: Math.atan2(Math.cos(A), Math.sin(A)), // long side points out from the stair post
  size: [.26, .012, .32], tilt: 1.25,
  build() { return join([sheet(-.022, .014, 0, .13, 6, 1), sheet(.018, -.012, .0032, -.1, 6, 3), sheet(0, .004, .0064, .025, 11, 2)]); },
  info: 'Three handwritten sheets on a stair tread.',
  card: {
    title: 'Ransom note',
    blocks: [
      ['Where it was reported found', 'Patsy Ramsey reported finding it near the bottom of the spiral stairs on December 26, 1996.'],
      ['What it is', 'About two and a half handwritten pages on three sheets, addressed to John Ramsey, demanding $118,000. A 2003 federal court opinion said the paper came from a pad in the house.'],
      ['How it’s read', 'Handwriting is disputed. Six examiners consulted by police, prosecutors and the defense did not identify Patsy Ramsey; a federal court described their consensus as that she probably did not write it. Two experts in a civil suit said they were certain she did, but neither had examined the original; the court excluded one and barred the other from claiming certainty.'],
      ['In this model', 'Position and look are approximate. The marks are not real words.']
    ],
    sources: [SRC.court, SRC.cbs, SRC.ae]
  }
}];
