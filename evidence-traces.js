// Prints, traces and entry points from the record. Positions are approximate; anything you can't carry is marked `fixed`.
import * as THREE from 'three';
import { box, cyl, paint, join } from './house.js?v=11';

const COURT = { name: 'U.S. District Court (N.D. Ga.), 2003 ruling, via Justia', url: 'https://law.justia.com/cases/federal/district-courts/FSupp2/253/1323/2567726/' };
const AE = { name: 'A&E', url: 'https://www.aetv.com/articles/jonbenet-ramsey-case-evidence' };
const DESERET = { name: 'Deseret News (2000)', url: 'https://www.deseret.com/2000/3/20/19497101/did-an-intruder-kill-jonbenet-br-detective-says-the-evidence-doesn-t-point-to-parents-br-br/' };
const FOX = { name: 'Fox News (2001)', url: 'https://www.foxnews.com/story/piles-of-evidence-lead-in-many-directions' };
const CBS = { name: 'CBS News', url: 'https://www.cbsnews.com/news/jonbenet-ramsey-case-colorado-ransom-note-evidence-48-hours' };
const TIMES = { name: 'Seattle Times (1999)', url: 'https://archive.seattletimes.com/archive/19991014/2988876/the-jonbenet-ramsey-case----some-of-the-evidence' };
const BUSTLE = { name: 'Bustle', url: 'https://www.bustle.com/articles/184816-the-broken-window-in-jonbenet-ramseys-house-is-part-of-the-intruder-theory' };
const KDVR = { name: 'Denver7: the brother’s legal team’s list', url: 'https://www.denver7.com/news/local-news/70-points-burke-ramsey-says-prove-his-innocence-' };
const note = t => ['In this model', t];
const leaf = (x, z, a, c = 0x7a5230) => box(.05, .004, .032, x, .004, z, c, a), nut = (x, z, a) => box(.035, .018, .016, x, .01, z, 0xf1efe8, a);

export const items = [
  { id: 'ev-boot-print', name: 'Hi-Tec boot print', plain: 'Mark in the floor mold', level: 0, x: 664, y: 626, h: 0, rotY: -.35, size: [.16, .02, .34], fixed: true, decal: 'boot',
    build: () => box(.001, .001, .001, 0, 0, 0, 0x444444),
    card: { title: 'Hi-Tec boot print', blocks: [
      ['What was found', 'Part of a shoe print in mold on the floor of this room, showing the “Hi-Tec” brand name. The 2003 court opinion describes several recent, unidentified prints in the basement mold.'],
      ['Intruder reading', 'Detective Lou Smit saw it as a sign that an outsider had been down here. The opinion says the parents did not own Hi-Tec shoes.'],
      ['The other reading', 'In 2002 a newspaper reported that the print came from a family member and had nothing to do with the killing. Boulder’s police chief would not confirm it, and the family’s lawyer disputed it. The 2003 opinion still called it unidentified.'],
      ['What it can’t show', 'When it was made. It may have been there before that night.'],
      note('The exact spot, angle and look are approximate.')], sources: [COURT, AE, DESERET] } },
  { id: 'ev-palm-print', name: 'Palm print', plain: 'Smudge on the door', level: 0, x: 658, y: 588, h: 1.2, size: [.16, .2, .03], fixed: true, decal: 'palm', onDoor: [658, 590, 0],
    build: () => box(.001, .001, .001, 0, 0, 0, 0x444444),
    card: { title: 'Palm print on the cellar door', blocks: [
      ['What was found', 'A palm print on the door of this storage room. The 2003 court opinion said it did not match John or Patsy Ramsey and was unidentified.'],
      ['Later report', 'In 2002 the Rocky Mountain News, citing an unnamed source, reported that it belonged to a relative and was unrelated to the killing.'],
      ['Why it matters less than it seems', 'A print shows that someone touched the door. It doesn’t show when.'],
      note('Its place on the door and its look are approximate.')], sources: [COURT, AE] } },
  { id: 'ev-peanut', name: 'Packing foam and a leaf', plain: 'Bits on the floor', level: 0, x: 684, y: 640, h: 0, rotY: .6, size: [.12, .03, .1], tilt: .6,
    build: () => join([nut(.02, 0, .4), leaf(-.03, .02, .9)]), info: 'A foam packing peanut and a dry leaf.',
    card: { title: 'Packing foam and a leaf', blocks: [
      ['What was found', 'A leaf and bits of foam packing like those in the window well outside were found in this room, reported as about 60 feet from the window.'],
      ['Intruder reading', 'The 2003 opinion said this fits someone coming in through the window and walking here.'],
      ['Keep in mind', 'Small bits also travel on ordinary shoes and boxes, and this was a storage basement.'],
      note('The exact spot is a guess.')], sources: [COURT, DESERET] } },
  { id: 'ev-paint-tray', name: 'Paint tray and brushes', plain: 'Tray of art supplies', level: 0, x: 640, y: 570, h: 0, rotY: Math.PI / 2, size: [.42, .08, .26], tilt: .7,
    build: () => join([box(.42, .012, .26, 0, .006, 0, 0xd8d3c4), box(.01, .06, .26, .2, .03, 0, 0xd8d3c4), box(.01, .06, .26, -.2, .03, 0, 0xd8d3c4), box(.42, .06, .01, 0, .03, .125, 0xd8d3c4), box(.42, .06, .01, 0, .03, -.125, 0xd8d3c4), ...[0x7a2f2b, 0x2c3440, 0x8a5233].map((c, i) => box(.18, .01, .01, -.08, .02, -.06 + i * .05, c, i * .1))]), info: 'A tray of paints and brushes.',
    card: { title: 'Paint tray and brushes', blocks: [
      ['What was reported', 'The cord used in the killing was tied to the middle piece of a broken paintbrush. Another piece of that brush was in a paint tray by the boiler room. Reports differ on whether it was just inside or just outside the door. The remaining end was never found.'],
      ['Whose it was', 'The brush was reported to be one of Patsy Ramsey’s art supplies.'],
      ['Two readings', 'Someone in the house knew where it was. Or an intruder used what was at hand, as with the notepad and pen.'],
      note('The tray’s place and contents are approximate. The broken brush is not shown.')], sources: [COURT, AE, TIMES] } },
  { id: 'ev-window', name: 'Basement window and window well', plain: 'Basement window', level: 0, x: 431.5, y: 541, h: 1.45, size: [.12, .78, 1.7], fixed: true, decal: 'glass',
    build: () => join([leaf(.25, -.5, .4), leaf(.42, .1, 1.4, 0x8a6238), leaf(.2, .62, 2.2), nut(.5, -.3, .2), nut(.32, .42, 1.1), nut(.14, .2, 2)].map(g => g.translate(0, -1.45, 0))),
    card: { title: 'Window and window well', blocks: [
      ['What was found', 'There are three small windows here. A pane in the middle one was broken, and it was open that morning. Leaves and foam packing had gathered in the well outside, and looked cleared from the middle sill. There were leaves and debris on this floor below it, and a piece of glass by the suitcase.'],
      ['Intruder reading', 'Green plants were caught under the heavy grate outside, as if it had been lifted lately. Lou Smit pointed to a scuff on the wall below the middle window. Police tests showed a person could climb through.'],
      ['The other reading', 'John Ramsey said he broke the pane himself months earlier, when locked out. Detectives noted an undisturbed spider web across part of the opening.'],
      note('The crack, leaves and foam are placed by guess.')], sources: [COURT, AE, DESERET, BUSTLE] } },
  { id: 'ev-latch', name: 'Cellar door latch', plain: 'Wooden latch', level: 0, x: 661, y: 588, h: 2.03, size: [.14, .05, .04], fixed: true,
    build: () => join([box(.13, .034, .018, 0, .025, 0, 0x9a7146), cyl(.006, .006, .024, 0, .013, 0, 0x8d9092, 8)]),
    card: { title: 'Latch at the top of the cellar door', blocks: [
      ['What was reported', 'This door was held shut by a small wooden latch high on the frame. The first officer to come down found it closed and did not open the door.'],
      ['One reading', 'A latched door gave him little reason to think anyone was inside. Whoever left last had to close it behind them, and had to notice it up here.'],
      ['The other reading', 'The room should have been checked. It was not opened until early afternoon.'],
      note('Its size and exact place are approximate.')], sources: [{ name: 'Fox News', url: 'https://www.foxnews.com/us/michael-ruiz-inside-seven-hours-turned-jonbenet-ramsey-disappearance-mystery' }, { name: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Killing_of_JonBen%C3%A9t_Ramsey' }] } },
  { id: 'ev-scuff', name: 'Scuff on the wall', plain: 'Mark on the wall', level: 0, x: 427.9, y: 541, h: .85, size: [.05, .5, .3], fixed: true, decal: 'scuff',
    build: () => box(.001, .001, .001, 0, 0, 0, 0x444444),
    card: { title: 'Scuff below the window', blocks: [
      ['What was reported', 'A mark on the wall under the middle window, near the suitcase.'],
      ['Intruder reading', 'It could come from someone climbing in or out.'],
      ['What it can’t show', 'When it was made. Walls in a play and storage room pick up marks.'],
      note('Its shape is approximate.')], sources: [AE, KDVR] } },
  { id: 'ev-grate', name: 'Fireplace grate', plain: 'Iron grate', level: 0, x: 600, y: 422, h: 0, size: [.5, .3, .22], tilt: .6,
    build: () => join([...[0, 1, 2, 3, 4, 5].map(i => box(.018, .02, .3, -.2 + i * .08, .14, 0, 0x26282a)), box(.46, .02, .02, 0, .12, .1, 0x26282a), box(.46, .02, .02, 0, .12, -.1, 0x26282a), ...[[-.2, .1], [.2, .1], [-.2, -.1], [.2, -.1]].map(([a, b]) => box(.02, .12, .02, a, .06, b, 0x26282a))]), info: 'A heavy iron fireplace grate.',
    card: { title: 'Fireplace grate by a closet', blocks: [
      ['What was reported', 'The 2003 court opinion says John Ramsey noticed a fireplace grate propped in front of a closet in the basement that morning.'],
      ['Why it is listed', 'It looked out of place to him. Nobody has shown who put it there, or that it means anything.'],
      note('Which closet is not stated, so this spot is a guess.')], sources: [COURT] } },
  { id: 'ev-pry', name: 'Pry mark', plain: 'Damaged door frame', level: 1, x: 391, y: 501, h: 1.02, size: [.06, .12, .05], fixed: true, decal: 'pry',
    build: () => box(.001, .001, .001, 0, 0, 0, 0x444444),
    card: { title: 'Pry mark on a kitchen door', blocks: [
      ['What was reported', 'Marks like those left by a pry tool were reported on the frame of a door to the kitchen.'],
      ['The other reading', 'Their age was never established, and police still reported no sign of forced entry.'],
      note('Which door, and where on the frame, are our best guess.')], sources: [TIMES, FOX] } },
  { id: 'ev-rope', name: 'Rope in a paper sack', plain: 'Paper sack', level: 2, x: 262, y: 396, h: 0, rotY: .5, size: [.4, .33, .3], tilt: .5,
    build: () => join([box(.3, .26, .17, 0, .13, 0, 0xa37c4f), cyl(.1, .1, .04, 0, .28, 0, 0xcfc8b4)]), info: 'A brown paper sack with a rope inside.',
    card: { title: 'Rope in a paper sack', blocks: [
      ['What was found', 'A rope inside a brown paper sack, in a guest bedroom near JonBenét’s room. The parents said neither was theirs.'],
      ['Related traces', 'Small pieces of brown paper sack were reported in JonBenét’s bed.'],
      ['What is unsettled', 'This rope was not the cord used in the killing. Who brought it in, and when, was never established.'],
      note('Which guest bedroom, and where in it, are our best guess.')], sources: [COURT, CBS, KDVR] } },
  { id: 'ev-butler-door', name: 'Door found ajar', plain: 'Back door', level: 1, x: 369.4, y: 500.6, h: 1.1, size: [.1, .3, .05], fixed: true,
    build: () => box(.001, .001, .001, 0, 0, 0, 0x444444),
    card: { title: 'The butler door', blocks: [
      ['What was found', 'The 2003 court opinion says this door, close to the spiral stairs where the ransom note lay, was found ajar that morning. Elsewhere it describes a door from the kitchen, so the exact door is not certain.'],
      ['Other ways in', 'It adds that at least seven windows and one door were found open, and that the alarm was not set.'],
      ['The other reading', 'A police sergeant checked the outside doors and windows and reported no sign of forced entry. A pry mark on a kitchen door was also reported.'],
      note('This door to the back patio stands in for the butler door. Others place it on the north side, by the pantry. Both open in this model.')], sources: [COURT, FOX] } },
  { id: 'ev-alarm', name: 'Alarm keypad', plain: 'Keypad', level: 1, x: 695, y: 427.1, h: 1.3, size: [.11, .14, .03], fixed: true,
    build: () => join([box(.11, .14, .022, 0, .07, 0, 0xe6e2d6), box(.08, .026, .004, 0, .112, .011, 0x26302a), ...Array.from({ length: 12 }, (_, i) => box(.019, .012, .006, -.026 + i % 3 * .026, .082 - Math.floor(i / 3) * .018, .012, 0xbdb9ac))]),
    card: { title: 'House alarm', blocks: [
      ['What was reported', 'The house had an alarm, but it was not set that night, according to the 2003 court opinion.'],
      ['Why it matters', 'Opening a door or window would not have set anything off.'],
      note('We don’t know where the keypad was. This one is placed by guess.')], sources: [COURT] } },
  { id: 'ev-bat', name: 'Baseball bat', plain: 'Baseball bat', level: 1, x: 604, y: 357.4, h: -.285, rotY: .5, size: [.86, .07, .07],
    build: () => join([cyl(.033, .024, .5, 0, 0, 0, 0xb98d5c).rotateZ(Math.PI / 2).translate(-.17, .034, 0), cyl(.024, .013, .32, 0, 0, 0, 0xb98d5c).rotateZ(Math.PI / 2).translate(.24, .034, 0)]), info: 'A baseball bat lying by the wall.',
    card: { title: 'Baseball bat outside', blocks: [
      ['What was found', 'A baseball bat on the north side of the house. The 2003 court opinion says it was not owned by the family, and that fibers on it were consistent with the basement carpet.'],
      ['Intruder reading', 'Someone could have carried it out of the basement.'],
      ['The other reading', 'Children’s bats were kept outdoors here, and who this one belonged to has been disputed. It was never shown to be the weapon.'],
      note('Family interviews place it near the pantry door and a downspout. The exact spot is not surveyed.')], sources: [COURT] } },
  { id: 'ev-well', name: 'Window well and grate', plain: 'Edge of the window well', level: 1, x: 400.2, y: 540.9, h: -.29, size: [.13, .09, 2.1], fixed: true,
    build: () => box(.001, .001, .001, 0, 0, 0, 0x444444),
    card: { title: 'Window well and grate', blocks: [
      ['What it is', 'A brick well below ground with three basement windows, covered by a removable metal grate. The middle window had a broken pane and was open that morning. Lift the grate to look down at them.'],
      ['Where it leads', 'Into the train room, not the wine cellar. The wine cellar, where she was found, was a separate room with no windows.'],
      ['Intruder reading', 'Green plants were caught under the grate, as if it had been lifted lately. Leaves and packing foam had been cleared from the middle sill, and foam from here turned up in the basement.'],
      ['The other reading', 'John Ramsey said he had broken that window himself months earlier, when he was locked out. A spider web by the well has been cited as a sign nobody had passed.'],
      note('The well’s place, size and bars follow written descriptions. No clear photo was available to us.')], sources: [COURT, AE, BUSTLE] } },
  { id: 'ev-frost', name: 'Snow and frost', plain: 'Frosty ground', level: 1, x: 776, y: 533, h: -.43, size: [.5, .06, .5], fixed: true,
    build: () => box(.001, .001, .001, 0, 0, 0, 0x444444),
    card: { title: 'No footprints in the snow', blocks: [
      ['What was reported', 'A police sergeant wrote that he saw no fresh footprints in the snow or in the frost on the grass.'],
      ['The other reading', 'The snow was old and patchy. The 2003 court opinion says the walkways had none on them, so someone keeping to the walks would leave no prints.'],
      ['The weather', 'It was about 10 °F before dawn. The moon was nearly full.'],
      note('Where each patch lay is a guess. The moon is placed where it really stood at midnight; whether clouds covered it is not known to us.')], sources: [COURT, FOX] } }
];

export const outside = {
  title: 'Outside',
  blocks: [
    ['Was it searched?', 'Yes. Police treated the grounds as part of the scene, and several disputed clues come from outside. You can walk out through the front door, the pantry door and the patio door.'],
    ['Snow and frost', 'Sergeant Paul Reichenbach reported no fresh footprints in the snow or in the frost on the grass. Others answer that the walkways were bare. The 2003 court opinion says there was no snow on them, so no footprints would show.'],
    ['Window well', 'Behind the house, under a removable metal grate. Green plants were caught beneath the grate, and leaves and packing foam had been moved on the sill.'],
    ['Baseball bat', 'Found on the north side of the house. Fibers on it were reportedly consistent with the basement carpet. The parents said it wasn’t theirs; whether it belonged to the family has been disputed.'],
    ['Christmas lights', 'Two windows were reported slightly open so that cords for outdoor lights could pass through. Which windows is not clear.'],
    ['Doors and windows', 'Police reported no forced entry. But several windows and a door were found open or unlocked, and a pry mark was reported on a kitchen door.'],
    ['A scream', 'A neighbor across the street reported hearing a scream in the early hours. That memory has since been questioned. Tests suggested a basement vent could carry sound to the street better than up through the house.']
  ],
  sources: [COURT, FOX, DESERET, BUSTLE]
};
export const materials = {
  title: 'Traces',
  blocks: [
    ['Cord', 'The white cord was never traced to anything in the house.'],
    ['Duct tape', 'John Ramsey said he took a piece of tape from his daughter’s mouth. No matching roll was found in the house.'],
    ['Fibers on the tape', 'Four fibers were reported to be consistent with a jacket Patsy Ramsey wore that night. Everyday contact at home could also explain that.'],
    ['Fibers nobody matched', 'The 2003 opinion says brown cotton fibers on the tape, cord and paintbrush matched nothing in the house. Dark animal hairs on the tape were not matched either.'],
    ['Garland', 'Fibers consistent with the Christmas garland on the spiral stairs were reported in the autopsy.'],
    ['Blanket and nightgown', 'A white blanket was found in the cellar, with a nightgown nearby. They are described here in words only.'],
    ['In her bedroom', 'The court’s account says there was no sign of a struggle and the bed was not wet. Fibers consistent with the cord were reported in the bed.'],
    ['How the scene was handled', 'Only the bedroom was sealed at first. Friends moved through the house and kitchen surfaces were wiped. That makes many small traces hard to read.'],
    ['Basement lights', 'The opinion says they were already on when the basement was first searched, at about 6:15 a.m.'],
    ['Items listed in warrants', 'Police took or listed a golf club, a baseball bat, rope, pens and markers, and computers, among other things.'],
    ['Practice page', 'The notepad also held a page that began like a letter to “Mr. and Mrs.” It is often called a practice note.'],
    ['Keep in mind', 'Much of this comes from one side’s court filings or from unnamed sources. Few lab reports have been made public.']
  ],
  sources: [COURT, TIMES, FOX]
};
