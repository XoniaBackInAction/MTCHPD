import { leesPlaatje } from './domein/lezen';
import { maakMozaiek } from './domein/mozaiek';

// Het rekenwerk dat even kan duren.
export const taken = { leesPlaatje, maakMozaiek };

export type Taken = typeof taken;
export type Vraag = { nummer: number; taak: keyof Taken; gegevens: unknown[] };
export type Antwoord = { nummer: number; uitkomst?: unknown; fout?: string };
