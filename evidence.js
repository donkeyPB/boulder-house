// Collects the evidence objects and the notebook pages.
import { items as note } from './evidence-ransom-note.js';
import { items as cellar } from './evidence-basement.js';
import { items as kitchen } from './evidence-kitchen.js';
import { items as household } from './evidence-household.js';
import { page as timeline } from './evidence-timeline.js';
import { page as dna } from './evidence-dna.js';
import { page as views } from './evidence-views.js';
import { page as house } from './evidence-house.js';
export const evidence = [...note, ...cellar, ...kitchen, ...household];
export const notebookPages = [timeline, views, dna, house];
