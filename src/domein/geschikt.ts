import type { Uitkomst, Variant } from './lezen';
import { MAX_BREEDTE, MAX_HOOGTE, MIN_STEKEN } from './raster';

export const MAX_KLEUREN_PER_RIJ = 3;
/** Bij 15% kwijt is de score 75, de grens. Bij twijfel keuren we goed. */
export const MIN_SCORE = 75;

export const score = (verlies: number): number => Math.max(0, Math.round(100 - verlies * (25 / 0.15)));

/** Waarom deze breedte niet geschikt is, in gewone taal. Een lege lijst is goedgekeurd. */
export function redenen({ steken, rijen, vakjes, verlies }: Variant): string[] {
  const uit: string[] = [];
  if (new Set(vakjes.flat()).size < 2) uit.push('We zien maar één kleur. Kies een plaatje met meer verschil tussen licht en donker.');
  if (steken < MIN_STEKEN || steken > MAX_BREEDTE || rijen < MIN_STEKEN || rijen > MAX_HOOGTE) {
    uit.push(`Eén motief wordt ${steken} steken breed en ${rijen} rijen hoog. Het moet tussen ${MIN_STEKEN} en ${MAX_HOOGTE} rijen hoog zijn.`);
  }
  const teVeel = vakjes.map((rij) => new Set(rij).size).filter((n) => n > MAX_KLEUREN_PER_RIJ);
  if (teVeel.length) {
    uit.push(
      `${teVeel.length === 1 ? 'Er is 1 rij' : `Er zijn ${teVeel.length} rijen`} met ${Math.max(...teVeel)} kleuren. Meer dan ${MAX_KLEUREN_PER_RIJ} kleuren in een rij is niet goed te haken.`,
    );
  }
  if (score(verlies) < MIN_SCORE) uit.push('Er vallen te veel kleine delen weg, dus het motief is niet meer te herkennen.');
  return uit;
}

export type Oordeel = Readonly<{
  /** Het nummer van de breedte die we aanraden, of null als er geen enkele geschikt is. */
  advies: number | null;
  /** Per breedte de redenen waarom die niet kan. */
  perVariant: readonly (readonly string[])[];
}>;

/** Raadt de eerste geschikte breedte aan: precies zoals de vakjes, dan 30, dan 44. */
export function beoordeel(uitkomst: Uitkomst): Oordeel {
  const perVariant = uitkomst.varianten.map(redenen);
  const eerste = perVariant.findIndex((r) => r.length === 0);
  return { advies: eerste < 0 ? null : eerste, perVariant };
}
