import type { Kleurletter } from './kleuren';
import type { Raster } from './raster';

type Leesrichting = 'rechts-naar-links' | 'heen-en-weer';

type Techniekgegevens = Readonly<{ id: string; naam: string; leesrichting: Leesrichting; komtLater: boolean }>;

// In de volgorde waarin ze gebouwd worden.
export const TECHNIEKEN = [
  { id: 'standaard', naam: 'Standaard steken (tapestry)', leesrichting: 'rechts-naar-links', komtLater: false },
  { id: 'overlay', naam: 'Overlay mozaïek', leesrichting: 'rechts-naar-links', komtLater: true },
  { id: 'overlay-negatief', naam: 'Overlay mozaïek met negatieve steek', leesrichting: 'rechts-naar-links', komtLater: true },
  { id: 'inset', naam: 'Inset mozaïek', leesrichting: 'heen-en-weer', komtLater: true },
] as const satisfies readonly Techniekgegevens[];

export type Techniek = (typeof TECHNIEKEN)[number]['id'];

export function techniekgegevens(techniek: Techniek): Techniekgegevens {
  return TECHNIEKEN.find((t) => t.id === techniek)!;
}

/** Een vakje in haakvolgorde. Toer 1 is de onderste rij, steek 1 is rechts. */
export type Vakje = Readonly<{ toer: number; steek: number; letter: Kleurletter }>;

/** Alle vakjes in de volgorde waarin je ze haakt (rechtshandig). */
export function leesvolgorde(raster: Raster, techniek: Techniek): Vakje[] {
  const { naam, leesrichting } = techniekgegevens(techniek);
  // Heen en weer (inset) wordt uitgewerkt als die techniek gebouwd wordt.
  if (leesrichting === 'heen-en-weer') throw new Error(`${naam} komt later`);
  return [...raster.rijen].reverse().flatMap((rij, r) =>
    [...rij].reverse().map((letter, s) => ({ toer: r + 1, steek: s + 1, letter })),
  );
}
