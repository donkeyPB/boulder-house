// Collects the evidence objects and the notebook pages.
import { items as note } from './evidence-ransom-note.js?v=12';
import { items as cellar } from './evidence-basement.js?v=12';
import { items as kitchen } from './evidence-kitchen.js?v=12';
import { items as household } from './evidence-household.js?v=12';
import { items as traces, outside, materials } from './evidence-traces.js?v=12';
import { page as timeline } from './evidence-timeline.js?v=12';
import { page as dna } from './evidence-dna.js?v=12';
import { page as views } from './evidence-views.js?v=12';
import { page as house } from './evidence-house.js?v=12';
export const evidence = [...note, ...cellar, ...kitchen, ...household, ...traces];
export const notebookPages = [timeline, views, materials, outside, dna, house];
