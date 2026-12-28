import { isKleurletter, type Kleurletter } from './kleuren';

// De maat van één motief. Bij een verspringend motief is dat één laag.
export const MIN_STEKEN = 8;
export const MAX_BREEDTE = 45;
export const MAX_HOOGTE = 60;

/** Het motief als vakjes: elk vakje is één steek. rijen[0] is de bovenste rij, van links naar rechts. */
export type Raster = Readonly<{
  breedte: number;
  hoogte: number;
  rijen: readonly (readonly Kleurletter[])[];
}>;

/** Maakt een raster van tekstrijen zoals 'AABBA', met de bovenste rij eerst. Weigert een verkeerde maat of letter. */
export function maakRaster(tekstrijen: readonly string[]): Raster {
  const hoogte = tekstrijen.length;
  const breedte = tekstrijen[0]?.length ?? 0;
  if (breedte < MIN_STEKEN || breedte > MAX_BREEDTE) {
    throw new Error(`Een motief is ${MIN_STEKEN} tot en met ${MAX_BREEDTE} steken breed, dit is ${breedte}`);
  }
  if (hoogte < MIN_STEKEN || hoogte > MAX_HOOGTE) {
    throw new Error(`Een motief is ${MIN_STEKEN} tot en met ${MAX_HOOGTE} rijen hoog, dit is ${hoogte}`);
  }
  const rijen = tekstrijen.map((rij) => {
    if (rij.length !== breedte) throw new Error('Alle rijen van een motief moeten even breed zijn');
    return [...rij].map((letter) => {
      if (!isKleurletter(letter)) throw new Error(`Kleurletter ${letter} bestaat niet; gebruik A tot en met F`);
      return letter;
    });
  });
  return { breedte, hoogte, rijen };
}
