// Basement evidence: the suitcase under the Hobby room's west window. Position and look are approximate.
import * as THREE from 'three';
import { box, paint, join } from './house.js?v=12';

const handle = () => paint(new THREE.TorusGeometry(.075, .012, 6, 12, Math.PI).scale(1, .6, 1).translate(0, .47, 0), 0x22252a, .9);

export const items = [ {
  id: 'ev-suitcase', name: 'Suitcase', plain: 'Hard-shell suitcase', level: 0, x: 437, y: 541, h: 0,
  rotY: Math.PI / 2 + .06, size: [.68, .52, .23], tilt: .5,
  build() {
    return join([
      box(.68, .45, .1, 0, .245, -.058, 0x3d5270), box(.68, .45, .1, 0, .245, .058, 0x3d5270),
      box(.66, .43, .018, 0, .245, 0, 0x22252a),
      ...[-.24, .24].map(x => box(.07, .02, .18, x, .01, 0, 0x22252a)),
      ...[-.17, .17].map(x => box(.05, .035, .03, x, .465, .058, 0xbfc2c0)),
      handle()
    ]);
  },
  info: 'A hard-shell suitcase standing beneath the west window.',
  card: {
    title: 'Suitcase and window',
    blocks: [
      ['Where it was reported found', 'Under the middle of three basement windows, where one pane was broken. Scene photos show it standing on its edge. Outside is a window well.'],
      ['What was inside', 'The 2003 court opinion lists a duvet, a pillow sham and a Dr. Seuss book. The case belonged to the family and was normally kept somewhere else.'],
      ['Household explanation', 'John Ramsey has said he broke the window the year before, after losing his keys. He has also said the suitcase should not have been there.'],
      ['Intruder reading', 'Detective Lou Smit argued that someone came in this way and used the suitcase to climb out. Debris in the well reportedly looked recently disturbed.'],
      ['The spider web', 'Detectives noted an undisturbed web across part of the window, suggesting an intruder had not used it. Police also said a mark on the case was not a shoe print. The first officer reported no obvious sign of forced entry.'],
      ['In this model', 'Position and look are approximate.']
    ],
    sources: [
      { name: 'CBS News', url: 'https://www.cbsnews.com/news/jonbenet-ramsey-case-colorado-ransom-note-evidence-48-hours' },
      { name: 'Deseret News', url: 'https://www.deseret.com/2000/3/20/19497101/did-an-intruder-kill-jonbenet-br-detective-says-the-evidence-doesn-t-point-to-parents-br-br/' },
      { name: 'AOL', url: 'https://www.aol.com/evidence-found-scene-jonben-t-184101500.html' }
    ]
  }
} ];
